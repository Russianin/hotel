/* День 15: создание таблиц базы данных и добавление тестовых данных */

const { getDb } = require('./database');
const pad = (value) => String(value).padStart(2, '0');
function localISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function addDays(days) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return localISO(date);
}
const rooms = [
  {
    slug: 'standard',
    name: 'Стандарт',
    title: 'Тихая комната',
    category: 'standard',
    tagline: 'Всё, что нужно, — и ни одной лишней детали.',
    description:
      'Небольшая, но продуманная до мелочей комната на втором этаже. Окна выходят во внутренний двор, поэтому вместо городского шума здесь слышно только птиц и шелест лип.\n\nКровать с льняным бельём, тёплый свет, кофемашина и полка с книгами о Москве — всё для спокойного вечера после долгой прогулки.',
    price: 9900,
    area: 18,
    capacity: 2,
    beds: 'Кровать queen-size',
    floor: '2 этаж',
    image: '/images/room-standard.jpg',
    badge: null,
    features: [
      'Wi-Fi 300 Мбит/с',
      'Кондиционер',
      'Смарт-телевизор',
      'Кофемашина',
      'Халаты и тапочки',
      'Душ',
      'Сейф',
      'Мини-бар',
    ],
    gallery: [
      {
        src: '/images/room-standard.jpg',
        alt: 'Кровать с льняным бельём в номере «Стандарт»',
      },
      {
        src: '/images/bath-2.jpg',
        alt: 'Ванная комната с большой ванной и растениями',
      },
      {
        src: '/images/city-view.jpg',
        alt: 'Светлая гостиная зона с видом на город',
      },
    ],
    sort_order: 1,
  },
  {
    slug: 'superior',
    name: 'Супериор',
    title: 'Свет утра',
    category: 'superior',
    tagline: 'Больше воздуха, больше света, больше тишины.',
    description:
      'Комната на третьем этаже с высокими потолками и двумя окнами. Утром солнце попадает на кровать, а вечером пространство наполняет мягкий свет настольных ламп.\n\nЗдесь есть всё для неспешного утра: кофемашина, чайный набор, уютное кресло у окна и большая ванная с дождевым душем.',
    price: 13500,
    area: 24,
    capacity: 2,
    beds: 'Кровать king-size',
    floor: '3 этаж',
    image: '/images/room-superior.jpg',
    badge: 'Часто выбирают',
    features: [
      'Wi-Fi 300 Мбит/с',
      'Кондиционер',
      'Смарт-телевизор',
      'Кофемашина и чайная станция',
      'Халаты и тапочки',
      'Дождевой душ',
      'Сейф',
      'Мини-бар',
    ],
    gallery: [
      {
        src: '/images/room-superior.jpg',
        alt: 'Номер «Супериор» с большим окном и тёплым светом',
      },
      {
        src: '/images/bath-3.jpg',
        alt: 'Светлая ванная комната с душем и цветами',
      },
      {
        src: '/images/breakfast.jpg',
        alt: 'Завтрак в ресторане отеля',
      },
    ],
    sort_order: 2,
  },
  {
    slug: 'deluxe',
    name: 'Делюкс',
    title: 'Оливковая гостиная',
    category: 'deluxe',
    tagline: 'Маленькая гостиная для больших вечеров.',
    description:
      'Делюкс — это небольшая гостиная, спальня и окно-эркер с видом на тихий переулок. Диван раскладывается, поэтому номер подходит для семьи с ребёнком или друзей, путешествующих вместе.\n\nВечером приятно выключить верхний свет, включить лампу у кресла и остаться наедине с книгой.',
    price: 17800,
    area: 32,
    capacity: 3,
    beds: 'Кровать king-size + диван',
    floor: '4 этаж',
    image: '/images/room-deluxe.jpg',
    badge: null,
    features: [
      'Wi-Fi 300 Мбит/с',
      'Кондиционер',
      'Смарт-телевизор',
      'Кофемашина',
      'Гостиная зона',
      'Ванна и душ',
      'Халаты и тапочки',
      'Сейф',
    ],
    gallery: [
      {
        src: '/images/room-deluxe.jpg',
        alt: 'Номер «Делюкс» с кроватью и мягкой мебелью',
      },
      {
        src: '/images/bath-1.jpg',
        alt: 'Ванная комната с чёрно-белым полом и растениями',
      },
      {
        src: '/images/lounge.jpg',
        alt: 'Гостиная зона отеля с мягким диваном',
      },
    ],
    sort_order: 3,
  },
  {
    slug: 'suite',
    name: 'Люкс',
    title: 'Библиотека',
    category: 'suite',
    tagline: 'Личная библиотека, ванна у окна и вид на крыши.',
    description:
      'Самый простой способ почувствовать себя дома: 45 квадратных метров, отдельная гостиная, ванна у окна и собственная библиотека. Из окон видны крыши Хамовников и купола храма Христа Спасителя.\n\nВ люксе есть проигрыватель винила, чайная станция и всё, чтобы не хотелось уходить.',
    price: 24500,
    area: 45,
    capacity: 3,
    beds: 'Кровать king-size',
    floor: '5 этаж',
    image: '/images/room-suite.jpg',
    badge: 'Выбор гостей',
    features: [
      'Wi-Fi 300 Мбит/с',
      'Панорамные окна',
      'Гостиная 18 м²',
      'Ванна у окна',
      'Проигрыватель винила',
      'Кофемашина',
      'Халаты и тапочки',
      'Сейф',
    ],
    gallery: [
      {
        src: '/images/room-suite.jpg',
        alt: 'Люкс «Библиотека» с дизайнерским изголовьем и большим окном',
      },
      {
        src: '/images/bath-4.jpg',
        alt: 'Ванная комната люкса с деревянными деталями',
      },
      {
        src: '/images/lobby.jpg',
        alt: 'Библиотека с камином в лобби отеля',
      },
    ],
    sort_order: 4,
  },
  {
    slug: 'family',
    name: 'Семейный',
    title: 'Гнездо',
    category: 'family',
    tagline: 'Место, где всей семье хватает воздуха.',
    description:
      'Просторные апартаменты на пятом этаже для семьи или компании друзей: большая кровать, отдельная зона с диваном и двери, которые можно закрыть, чтобы отдохнуть друг от друга.\n\nМы заранее подготовим детскую кроватку, стульчик и всё необходимое для маленьких гостей — просто напишите нам.',
    price: 21000,
    area: 40,
    capacity: 4,
    beds: 'Кровать king-size + диван-кровать',
    floor: '5 этаж',
    image: '/images/room-family.jpg',
    badge: null,
    features: [
      'Wi-Fi 300 Мбит/с',
      'Кондиционер',
      'Смарт-телевизор',
      'Детская кроватка по запросу',
      'Две отдельные зоны',
      'Ванна и душ',
      'Кофемашина',
      'Сейф',
    ],
    gallery: [
      {
        src: '/images/room-family.jpg',
        alt: 'Семейный номер с большой кроватью и мягким креслом',
      },
      {
        src: '/images/bath-3.jpg',
        alt: 'Ванная комната семейного номера',
      },
      {
        src: '/images/atmosphere.jpg',
        alt: 'Общая гостиная отеля с растениями и диванами',
      },
    ],
    sort_order: 5,
  },
  {
    slug: 'comfort',
    name: 'Комфорт',
    title: 'Теплый свет',
    category: 'superior',
    tagline: 'Чуть больше места и очень мягкий плед.',
    description:
      'Комната для тех, кто приезжает на пару ночей и ценит тишину больше площади. Окна выходят на тихие крыши и кроны деревьев.\n\nКровать с льняным бельем, кресло для чтения и чайник с травяным сбором.',
    price: 11900,
    area: 21,
    capacity: 2,
    beds: 'Кровать queen-size',
    floor: '3 этаж',
    image: '/images/city-view.jpg',
    badge: null,
    features: [
      'Wi-Fi 300 Мбит/с',
      'Кондиционер',
      'Смарт-телевизор',
      'Чайник и травяной сбор',
      'Халаты и тапочки',
      'Душ',
      'Сейф',
      'Рабочий стол',
    ],
    gallery: [
      { src: '/images/city-view.jpg', alt: 'Комната «Комфорт» с видом на город' },
      { src: '/images/bath-1.jpg', alt: 'Ванная комната номера «Комфорт»' },
      { src: '/images/city-view.jpg', alt: 'Вид из окна номера «Комфорт»' },
    ],
    sort_order: 6,
  },
  {
    slug: 'studio',
    name: 'Студия',
    title: 'Свой уголок',
    category: 'deluxe',
    tagline: 'Жилая комната с кухонной зоной у окна.',
    description:
      'Студия для долгих поездок: утром сварить кофе, днем поработать за столом у окна, вечером устроить ужин на двоих.\n\nКухонная зона с плитой и холодильником, диван, кровать king-size и полка с пластинками.',
    price: 15900,
    area: 28,
    capacity: 2,
    beds: 'Кровать king-size и диван',
    floor: '4 этаж',
    image: '/images/lounge.jpg',
    badge: null,
    features: [
      'Wi-Fi 300 Мбит/с',
      'Кондиционер',
      'Кухонная зона',
      'Кофемашина',
      'Смарт-телевизор',
      'Ванна',
      'Сейф',
      'Обеденный стол',
    ],
    gallery: [
      { src: '/images/lounge.jpg', alt: 'Студия с зоной отдыха и диваном' },
      { src: '/images/atmosphere.jpg', alt: 'Гостиная зона студии с растениями' },
      { src: '/images/bath-4.jpg', alt: 'Ванная комната студии' },
    ],
    sort_order: 7,
  },
  {
    slug: 'junior',
    name: 'Джуниор люкс',
    title: 'Утренний сад',
    category: 'suite',
    tagline: 'Светлая комната с видом на яблоню во дворе.',
    description:
      'Джуниор люкс на углу второго этажа: рядом библиотека с камином, а из окон видно старый сад.\n\nКровать king-size, зона отдыха с креслами и отдельная гардеробная. Ванная с ванной и видом в сад.',
    price: 19500,
    area: 32,
    capacity: 3,
    beds: 'Кровать king-size и кресла',
    floor: '2 этаж',
    image: '/images/lobby.jpg',
    badge: null,
    features: [
      'Wi-Fi 300 Мбит/с',
      'Кондиционер',
      'Смарт-телевизор',
      'Кофемашина',
      'Ванна',
      'Халаты и тапочки',
      'Гардеробная',
      'Сейф',
    ],
    gallery: [
      { src: '/images/lobby.jpg', alt: 'Джуниор люкс с библиотекой и камином' },
      { src: '/images/restaurant.jpg', alt: 'Ресторан отеля' },
      { src: '/images/bath-2.jpg', alt: 'Ванная комната с видом в сад' },
    ],
    sort_order: 8,
  },
];
const reviews = [
  {
    author: 'Анна',
    city: 'Москва',
    rating: 5,
    text: 'Приехали на два дня, чтобы просто выспаться и погулять. В «Тихом доме» действительно тихо: окна во двор, никакого шума, только дождь по подоконнику. Завтраки — отдельная любовь.',
    room: 'Люкс «Библиотека»',
    created_at: '2026-10-18T09:24:00.000Z',
  },
  {
    author: 'Дмитрий',
    city: 'Санкт-Петербург',
    rating: 5,
    text: 'Останавливался в командировке на неделю. Удобно, что можно оставить машину во дворе, а до Кропоткинской дойти за семь минут. Но главное — здесь правда чувствуешь себя гостем дома, а не постояльцем отеля.',
    room: 'Супериор «Свет утра»',
    created_at: '2026-10-02T16:10:00.000Z',
  },
  {
    author: 'Мария',
    city: 'Казань',
    rating: 5,
    text: 'Возила маму на выходные. Персонал помог с трансфером и заранее забронировал столик. В люксе есть ванна у окна — мама сказала, что это лучший вид на Москву, который она видела.',
    room: 'Люкс «Библиотека»',
    created_at: '2026-09-21T12:45:00.000Z',
  },
  {
    author: 'Илья',
    city: 'Москва',
    rating: 4,
    text: 'Брали делюкс на годовщину. Очень атмосферно, много деталей, хороший кофе. Единственное — в выходные сложно найти парковку, но нам помогли припарковаться во дворе.',
    room: 'Делюкс «Оливковая гостиная»',
    created_at: '2026-09-08T19:30:00.000Z',
  },
  {
    author: 'Софья',
    city: 'Нижний Новгород',
    rating: 5,
    text: 'Жили с двумя детьми в семейном номере. Всё продумано: кроватка уже стояла, в ванной детские принадлежности, а в гостиной достаточно места, чтобы играть. Обязательно вернёмся.',
    room: 'Семейный «Гнездо»',
    created_at: '2026-08-26T10:05:00.000Z',
  },
  {
    author: 'Алексей',
    city: 'Екатеринбург',
    rating: 5,
    text: 'Редкое место, где дизайн не спорит с комфортом. Удобная кровать, отличный свет, тишина. Завтрак приносят в номер без наценки — мелочь, которая многое говорит об отеле.',
    room: 'Стандарт «Тихая комната»',
    created_at: '2026-08-11T08:15:00.000Z',
  },
];
const demoBookings = [
  { roomSlug: 'standard', checkIn: addDays(2), checkOut: addDays(4), guests: 2, name: 'Демо-гость', email: 'demo1@example.com', phone: '+7 900 000-00-01' },
  { roomSlug: 'suite', checkIn: addDays(5), checkOut: addDays(8), guests: 2, name: 'Демо-гость', email: 'demo2@example.com', phone: '+7 900 000-00-02' },
  { roomSlug: 'family', checkIn: addDays(1), checkOut: addDays(3), guests: 3, name: 'Демо-гость', email: 'demo3@example.com', phone: '+7 900 000-00-03' },
];
const users = [
  { name: 'Анна', email: 'anna@example.com', phone: '+7 910 111-22-33' },
  { name: 'Дмитрий', email: 'dmitry@example.com', phone: '+7 921 222-33-44' },
  { name: 'Мария', email: 'maria@example.com', phone: '+7 987 333-44-55' },
  { name: 'Илья', email: 'ilya@example.com', phone: '+7 916 444-55-66' },
  { name: 'Софья', email: 'sofya@example.com', phone: '+7 831 555-66-77' },
  { name: 'Алексей', email: 'alexey@example.com', phone: '+7 343 666-77-88' },
  { name: 'Демо-гость', email: 'demo1@example.com', phone: '+7 900 000-00-01' },
  { name: 'Демо-гость', email: 'demo2@example.com', phone: '+7 900 000-00-02' },
  { name: 'Демо-гость', email: 'demo3@example.com', phone: '+7 900 000-00-03' },
];

function initDatabase() {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT,
      email      TEXT NOT NULL UNIQUE,
      phone      TEXT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE TABLE IF NOT EXISTS rooms (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      slug          TEXT NOT NULL UNIQUE,
      name          TEXT NOT NULL,
      title         TEXT NOT NULL,
      category      TEXT NOT NULL,
      tagline       TEXT NOT NULL,
      description   TEXT NOT NULL,
      price         INTEGER NOT NULL CHECK (price > 0),
      area          INTEGER NOT NULL CHECK (area > 0),
      capacity      INTEGER NOT NULL CHECK (capacity > 0),
      beds          TEXT NOT NULL,
      floor         TEXT NOT NULL,
      image         TEXT NOT NULL,
      badge         TEXT,
      features      TEXT NOT NULL DEFAULT '[]',
      gallery       TEXT NOT NULL DEFAULT '[]',
      sort_order    INTEGER NOT NULL DEFAULT 0,
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      reference     TEXT NOT NULL UNIQUE,
      user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      room_id       INTEGER NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT,
      check_in      TEXT NOT NULL,
      check_out     TEXT NOT NULL,
      guests        INTEGER NOT NULL CHECK (guests > 0),
      nights        INTEGER NOT NULL CHECK (nights > 0),
      total_price   INTEGER NOT NULL CHECK (total_price > 0),
      guest_name    TEXT NOT NULL,
      email         TEXT NOT NULL,
      phone         TEXT NOT NULL,
      comment       TEXT,
      status        TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      CHECK (check_out > check_in)
    );
    CREATE INDEX IF NOT EXISTS idx_bookings_room_dates
      ON bookings (room_id, check_in, check_out, status);
    CREATE TABLE IF NOT EXISTS requests (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id       INTEGER REFERENCES users(id) ON DELETE SET NULL,
      name          TEXT NOT NULL,
      email         TEXT,
      phone         TEXT,
      topic         TEXT NOT NULL DEFAULT 'other',
      message       TEXT NOT NULL,
      status        TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'closed')),
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE TABLE IF NOT EXISTS reviews (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id       INTEGER REFERENCES users(id) ON DELETE SET NULL,
      author        TEXT NOT NULL,
      city          TEXT,
      rating        INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      text          TEXT NOT NULL,
      room          TEXT,
      approved      INTEGER NOT NULL DEFAULT 1,
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE TABLE IF NOT EXISTS subscribers (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      email         TEXT NOT NULL UNIQUE,
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);
  
    const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const insertUser = db.prepare('INSERT INTO users (name, email, phone) VALUES (?, ?, ?)');
    for (const user of users) insertUser.run(user.name, user.email, user.phone);
  }
  const roomCount = db.prepare('SELECT COUNT(*) AS count FROM rooms').get().count;
  if (roomCount === 0) {
    const insertRoom = db.prepare(`
      INSERT INTO rooms
        (slug, name, title, category, tagline, description, price, area, capacity, beds, floor, image, badge, features, gallery, sort_order)
      VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const room of rooms) {
      insertRoom.run(
        room.slug,
        room.name,
        room.title,
        room.category,
        room.tagline,
        room.description,
        room.price,
        room.area,
        room.capacity,
        room.beds,
        room.floor,
        room.image,
        room.badge,
        JSON.stringify(room.features),
        JSON.stringify(room.gallery),
        room.sort_order,
      );
    }
  }
  const reviewCount = db.prepare('SELECT COUNT(*) AS count FROM reviews').get().count;
  if (reviewCount === 0) {
    const insertReview = db.prepare(`
      INSERT INTO reviews (author, city, rating, text, room, user_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const review of reviews) {
      const reviewUser = db.prepare('SELECT id FROM users WHERE name = ?').get(review.author);
      insertReview.run(review.author, review.city, review.rating, review.text, review.room, reviewUser ? reviewUser.id : null, review.created_at);
    }
  }
  const bookingCount = db.prepare('SELECT COUNT(*) AS count FROM bookings').get().count;
  if (bookingCount === 0) {
    const insertBooking = db.prepare(`
      INSERT INTO bookings
        (reference, user_id, room_id, check_in, check_out, guests, nights, total_price, guest_name, email, phone, comment, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')
    `);
    let index = 1;
    for (const booking of demoBookings) {
      const room = db.prepare('SELECT id, price FROM rooms WHERE slug = ?').get(booking.roomSlug);
      const bookingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(booking.email);
      if (!room) continue;
      const nights = Math.round((new Date(booking.checkOut) - new Date(booking.checkIn)) / 86_400_000);
      insertBooking.run(
        `DEMO-${String(index).padStart(3, '0')}`,
        bookingUser ? bookingUser.id : null,
        room.id,
        booking.checkIn,
        booking.checkOut,
        booking.guests,
        nights,
        nights * room.price,
        booking.name,
        booking.email,
        booking.phone,
        'Демонстрационная бронь для проверки занятости дат.',
      );
      index += 1;
    }
  }
}
if (require.main === module) {
  seed();
  const db = getDb();
  const summary = {
    rooms: db.prepare('SELECT COUNT(*) AS count FROM rooms').get().count,
    reviews: db.prepare('SELECT COUNT(*) AS count FROM reviews').get().count,
    bookings: db.prepare('SELECT COUNT(*) AS count FROM bookings').get().count,
  };
  console.log('База данных готова:', summary);

}

module.exports = { initDatabase };
