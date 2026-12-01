const path = require('node:path');
const express = require('express');
const config = require('./config');
const { getDb, closeDb } = require('../src/models/database');
const { initDatabase } = require('../src/models/initDatabase');
const queries = require('../src/models/queries');
const { findOrCreateUser } = queries;
const { CATEGORY_LABELS } = require('./categories');
const {
  cleanText,
  generateReference,
  httpError,
  rateLimit,
  toInt,
  validateEmail,
  validateName,
  validatePhone,
  validateStay,
} = require('./utils');
const { hotel, limits } = config;
initDatabase();
const app = express();
const db = getDb();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
    ].join('; '),
  );
  next();
});
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ extended: false, limit: '32kb' }));
app.use(
  express.static(config.PUBLIC_DIR, {
    etag: true,
    lastModified: true,
    setHeaders(res, filePath) {
      if (/\.(?:woff2|jpg|jpeg|png|svg|webp)$/i.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=2592000, immutable');
      } else {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  }),
);
app.use((req, res, next) => {
  res.locals.hotel = hotel;
  res.locals.currentYear = new Date().getFullYear();
  res.locals.currentPage = '';
  res.locals.bodyClass = '';
  res.locals.pageScript = '';
  res.locals.title = hotel.name;
  res.locals.description = hotel.tagline;
  next();
});
function parseJsonArray(value) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function serializeRoom(row, nights = null) {
  const room = {
    id: row.id,
    slug: row.slug,
    name: row.name,
    title: row.title,
    category: row.category,
    categoryLabel: CATEGORY_LABELS[row.category] || row.category,
    tagline: row.tagline,
    description: row.description,
    price: row.price,
    area: row.area,
    capacity: row.capacity,
    beds: row.beds,
    floor: row.floor,
    image: row.image,
    badge: row.badge,
    features: parseJsonArray(row.features),
    gallery: parseJsonArray(row.gallery),
  };
  if (nights) {
    room.nights = nights;
    room.totalPrice = room.price * nights;
  }
  return room;
}
function isRoomAvailable(roomId, checkIn, checkOut) {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS count
         FROM bookings
        WHERE room_id = ? AND status = 'confirmed'
          AND check_in < ? AND check_out > ?`,
    )
    .get(roomId, checkOut, checkIn);
  return row.count === 0;
}
function getRoomRow(slug) {
  return db.prepare('SELECT * FROM rooms WHERE slug = ?').get(slug);
}
function getAverageRating() {
  const row = db
    .prepare('SELECT COUNT(*) AS count, ROUND(AVG(rating), 1) AS average FROM reviews WHERE approved = 1')
    .get();
  return { count: row.count, average: row.average || 0 };
}
function validateCategory(value) {
  if (!value) return null;
  if (!Object.prototype.hasOwnProperty.call(CATEGORY_LABELS, value)) {
    throw httpError(400, 'Неизвестная категория номера');
  }
  return value;
}
function sortRooms(rooms, sort) {
  const copy = [...rooms];
  switch (sort) {
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price);
    case 'area-desc':
      return copy.sort((a, b) => b.area - a.area);
    default:
      return copy.sort((a, b) => a.id - b.id);
  }
}
const api = express.Router();
api.use(express.json({ limit: '32kb' }));
api.get('/health', (req, res) => {
  res.json({ status: 'ok', rooms: db.prepare('SELECT COUNT(*) AS count FROM rooms').get().count });
});
api.get('/rooms', (req, res, next) => {
  try {
    const { checkIn, checkOut } = req.query;
    const hasDates = Boolean(checkIn || checkOut);
    let stay = null;
    if (hasDates) {
      stay = validateStay(checkIn, checkOut);
    }
    const guests = toInt(req.query.guests);
    if (guests !== null && (guests < 1 || guests > limits.maxGuests)) {
      throw httpError(400, 'Некорректное количество гостей');
    }
    const category = validateCategory(req.query.category);
    const maxPrice = toInt(req.query.maxPrice);
    const sort = String(req.query.sort || 'recommended');
    const availableOnly = ['1', 'true', 'yes'].includes(String(req.query.availableOnly));
    const limit = toInt(req.query.limit);
    let rows = db.prepare('SELECT * FROM rooms ORDER BY sort_order ASC, id ASC').all();
    if (category) rows = rows.filter((row) => row.category === category);
    if (maxPrice !== null) rows = rows.filter((row) => row.price <= maxPrice);
    if (guests !== null) rows = rows.filter((row) => row.capacity >= guests);
    let rooms = rows.map((row) => serializeRoom(row, stay ? stay.nights : null));
    if (stay) {
      rooms = rooms.map((room) => {
        const available = room.capacity >= (guests || 1) && isRoomAvailable(room.id, stay.checkIn, stay.checkOut);
        return { ...room, available };
      });
      if (availableOnly) rooms = rooms.filter((room) => room.available);
    }
    rooms = sortRooms(rooms, sort);
    if (limit && limit > 0) rooms = rooms.slice(0, limit);
    res.json({
      rooms,
      meta: {
        count: rooms.length,
        dates: stay ? { checkIn: stay.checkIn, checkOut: stay.checkOut, nights: stay.nights } : null,
        guests,
        category,
      },
    });
  } catch (error) {
    next(error);
  }
});
api.get('/rooms/:slug', (req, res, next) => {
  try {
    const row = getRoomRow(req.params.slug);
    if (!row) throw httpError(404, 'Номер не найден');
    const { checkIn, checkOut } = req.query;
    let stay = null;
    if (checkIn || checkOut) stay = validateStay(checkIn, checkOut);
    const guests = toInt(req.query.guests);
    const room = serializeRoom(row, stay ? stay.nights : null);
    if (stay) {
      room.available =
        room.capacity >= (guests || 1) && isRoomAvailable(room.id, stay.checkIn, stay.checkOut);
      room.availability = {
        checkIn: stay.checkIn,
        checkOut: stay.checkOut,
        nights: stay.nights,
        available: room.available,
      };
    }
    const today = new Date().toISOString().slice(0, 10);
    room.bookedRanges = db
      .prepare(
        `SELECT check_in AS checkIn, check_out AS checkOut
           FROM bookings
          WHERE room_id = ? AND status = 'confirmed' AND check_out >= ?
          ORDER BY check_in ASC
          LIMIT 30`,
      )
      .all(row.id, today);
    res.json({ room, rating: getAverageRating() });
  } catch (error) {
    next(error);
  }
});
api.get('/availability', (req, res, next) => {
  try {
    const slug = String(req.query.roomSlug || '');
    const row = slug ? getRoomRow(slug) : null;
    if (!row) throw httpError(404, 'Номер не найден');
    const stay = validateStay(req.query.checkIn, req.query.checkOut);
    const guests = toInt(req.query.guests, 1);
    if (guests < 1 || guests > limits.maxGuests) throw httpError(400, 'Некорректное количество гостей');
    let available = true;
    let reason = null;
    if (guests > row.capacity) {
      available = false;
      reason = `Номер рассчитан максимум на ${row.capacity} гостей`;
    } else if (!isRoomAvailable(row.id, stay.checkIn, stay.checkOut)) {
      available = false;
      reason = 'На выбранные даты номер уже занят';
    }
    res.json({
      available,
      reason,
      checkIn: stay.checkIn,
      checkOut: stay.checkOut,
      nights: stay.nights,
      guests,
      nightlyPrice: row.price,
      totalPrice: row.price * stay.nights,
      room: { slug: row.slug, name: row.name, title: row.title, capacity: row.capacity },
    });
  } catch (error) {
    next(error);
  }
});
api.post('/bookings', rateLimit({ max: 6, windowMs: 60_000 }), (req, res, next) => {
  try {
    const body = req.body || {};
    if (body.consent !== true && body.consent !== 'on' && body.consent !== 'true') {
      throw httpError(400, 'Необходимо согласие на обработку персональных данных', {
        consent: 'Подтвердите согласие',
      });
    }
    const row = getRoomRow(String(body.roomSlug || ''));
    if (!row) throw httpError(404, 'Номер не найден');
    const stay = validateStay(body.checkIn, body.checkOut);
    const guests = toInt(body.guests, 1);
    if (guests < 1 || guests > row.capacity) {
      throw httpError(400, `Этот номер вмещает не более ${row.capacity} гостей`, {
        guests: 'Слишком много гостей',
      });
    }
    const name = validateName(body.name);
    const email = validateEmail(body.email);
    const phone = validatePhone(body.phone);
    const comment = cleanText(body.comment, 500);
    if (comment.length > 500) throw httpError(400, 'Комментарий слишком длинный', { comment: 'Максимум 500 символов' });
    const totalPrice = row.price * stay.nights;
    let reference = generateReference();
    db.exec('BEGIN IMMEDIATE');
    let booking;
    try {
      if (!isRoomAvailable(row.id, stay.checkIn, stay.checkOut)) {
        throw httpError(409, 'К сожалению, этот номер только что забронировали. Выберите другие даты.');
      }
      const userId = findOrCreateUser(email, name, phone);
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const exists = db.prepare('SELECT id FROM bookings WHERE reference = ?').get(reference);
        if (!exists) break;
        reference = generateReference();
      }
      const result = db
        .prepare(
          `INSERT INTO bookings
             (reference, user_id, room_id, check_in, check_out, guests, nights, total_price, guest_name, email, phone, comment, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')`,
        )
        .run(
          reference,
          userId,
          row.id,
          stay.checkIn,
          stay.checkOut,
          guests,
          stay.nights,
          totalPrice,
          name,
          email,
          phone,
          comment || null,
        );
      booking = { id: Number(result.lastInsertRowid), reference };
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    console.log(`[booking] ${reference}: ${row.slug}, ${stay.checkIn} → ${stay.checkOut}, ${totalPrice} ₽`);
    res.status(201).json({
      message: 'Бронь подтверждена. Номер брони сохранён — покажите его на стойке при заезде.',
      booking: {
        reference: booking.reference,
        checkIn: stay.checkIn,
        checkOut: stay.checkOut,
        nights: stay.nights,
        guests,
        totalPrice,
        status: 'confirmed',
        guestName: name,
        email,
        room: {
          slug: row.slug,
          name: row.name,
          title: row.title,
          image: row.image,
          price: row.price,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});
const REQUEST_TOPICS = new Set(['booking', 'event', 'press', 'other']);
api.post('/requests', rateLimit({ max: 5, windowMs: 60_000 }), (req, res, next) => {
  try {
    const body = req.body || {};
    if (body.consent !== true && body.consent !== 'on' && body.consent !== 'true') {
      throw httpError(400, 'Необходимо согласие на обработку персональных данных', {
        consent: 'Подтвердите согласие',
      });
    }
    const name = validateName(body.name);
    const email = validateEmail(body.email, false);
    const phone = validatePhone(body.phone, false);
    if (!email && !phone) {
      throw httpError(400, 'Оставьте e-mail или телефон для ответа', { email: 'Укажите контакт' });
    }
    const message = cleanText(body.message, 2000);
    if (message.length < 10) throw httpError(400, 'Расскажите чуть подробнее — минимум 10 символов', { message: 'Слишком короткое сообщение' });
    if (message.length > 2000) throw httpError(400, 'Сообщение слишком длинное', { message: 'Максимум 2000 символов' });
    const topic = REQUEST_TOPICS.has(body.topic) ? body.topic : 'other';
    queries.saveContactMessage({ name, email, phone, topic, message });
    res.status(201).json({
      message: 'Спасибо! Мы получили сообщение и ответим в течение рабочего дня.',
    });
  } catch (error) {
    next(error);
  }
});
api.post('/subscribe', rateLimit({ max: 5, windowMs: 60_000 }), (req, res, next) => {
  try {
    const body = req.body || {};
    const email = validateEmail(body.email);
    const exists = db.prepare('SELECT id FROM subscribers WHERE email = ?').get(email);
    if (!exists) {
      const subscriberUserId = findOrCreateUser(email, null, null);
      db.prepare('INSERT INTO subscribers (email, user_id) VALUES (?, ?)').run(email, subscriberUserId);
    }
    res.status(exists ? 200 : 201).json({
      message: 'Готово! Будем присылать вам тихие новости — не чаще раза в месяц.',
    });
  } catch (error) {
    next(error);
  }
});
api.get('/reviews', (req, res, next) => {
  try {
    const limit = Math.min(toInt(req.query.limit, 20) || 20, 50);
    const reviews = db
      .prepare(
        `SELECT id, author, city, rating, text, room, created_at AS createdAt
           FROM reviews
          WHERE approved = 1
          ORDER BY created_at DESC
          LIMIT ?`,
      )
      .all(limit);
    res.json({ reviews, ...getAverageRating() });
  } catch (error) {
    next(error);
  }
});
/* День 15: CRUD-маршруты для товаров (номеров) и обращений */
api.get('/products', (req, res) => {
  res.json({ products: queries.getAllProducts() });
});
api.get('/products/:id', (req, res, next) => {
  try {
    const product = queries.getProductById(Number(req.params.id));
    if (!product) throw httpError(404, 'Продукт не найден');
    res.json({ product });
  } catch (error) {
    next(error);
  }
});
api.post('/products', (req, res, next) => {
  try {
    const body = req.body || {};
    if (!body.slug || !body.name || !body.price) {
      throw httpError(400, 'Укажите slug, name и price', { slug: 'Обязательное поле' });
    }
    const product = queries.createProduct(body);
    res.status(201).json({ message: 'Продукт создан', product });
  } catch (error) {
    next(error);
  }
});
api.put('/products/:id', (req, res, next) => {
  try {
    const product = queries.updateProduct(Number(req.params.id), req.body || {});
    if (!product) throw httpError(404, 'Продукт не найден');
    res.json({ message: 'Продукт обновлен', product });
  } catch (error) {
    next(error);
  }
});
api.delete('/products/:id', (req, res, next) => {
  try {
    const deleted = queries.deleteProduct(Number(req.params.id));
    if (!deleted) throw httpError(404, 'Продукт не найден');
    res.json({ message: 'Продукт удален' });
  } catch (error) {
    next(error);
  }
});
api.post('/contact', (req, res, next) => {
  try {
    const body = req.body || {};
    if (body.consent !== true && body.consent !== 'on' && body.consent !== 'true') {
      throw httpError(400, 'Необходимо согласие на обработку персональных данных', {
        consent: 'Подтвердите согласие',
      });
    }
    const name = validateName(body.name);
    const email = validateEmail(body.email, false);
    const phone = validatePhone(body.phone, false);
    if (!email && !phone) {
      throw httpError(400, 'Оставьте e-mail или телефон для ответа', { email: 'Укажите контакт' });
    }
    const message = cleanText(body.message, 2000);
    if (message.length < 10) throw httpError(400, 'Расскажите чуть подробнее — минимум 10 символов', { message: 'Слишком короткое сообщение' });
    const topic = REQUEST_TOPICS.has(body.topic) ? body.topic : 'other';
    const saved = queries.saveContactMessage({ name, email, phone, topic, message });
    res.status(201).json({
      message: 'Спасибо! Мы получили сообщение и ответим в течение рабочего дня.',
      saved,
    });
  } catch (error) {
    next(error);
  }
});
api.get('/contact', (req, res) => {
  res.json({ count: queries.getContactMessagesCount() });
});
api.use((req, res, next) => {
  next(httpError(404, 'API-метод не найден'));
});
app.use('/api', api);
const page = (name) => path.join(config.PUBLIC_DIR, name);
app.get('/', (req, res) => res.sendFile(page('index.html')));
app.get('/rooms', (req, res) => res.sendFile(page('rooms.html')));
app.get('/rooms/:slug', (req, res, next) => {
  if (!getRoomRow(req.params.slug)) return next(httpError(404, 'Номер не найден'));
  res.sendFile(page('room.html'));
});
app.get('/about', (req, res) => res.sendFile(page('about.html')));
app.get('/contacts', (req, res) => res.sendFile(page('contacts.html')));
app.get('/booking', (req, res) => res.redirect(302, '/rooms'));
app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API-метод не найден' });
  }
  next(httpError(404, 'Страница не найдена'));
});
app.use((error, req, res, next) => {
  const status = error.status || 500;
  if (status >= 500) console.error('[error]', error);
  if (req.path.startsWith('/api/')) {
    return res.status(status).json({
      error: status >= 500 ? 'Внутренняя ошибка сервера' : error.message,
      ...(error.fields ? { fields: error.fields } : {}),
    });
  }
  if (status === 404) {
    return res.status(404).sendFile(path.join(config.PUBLIC_DIR, '404.html'));
  }
  res.status(status).send('Что-то пошло не так. Попробуйте обновить страницу.');
});
const server = app.listen(config.PORT, () => {
  console.log(`\n  Тихий дом · http://localhost:${config.PORT}`);
  console.log(`  База данных: ${path.relative(config.ROOT, config.DB_PATH)}\n`);
});
function shutdown(signal) {
  console.log(`\n${signal}: останавливаем сервер…`);
  server.close(() => {
    closeDb();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
module.exports = app;
