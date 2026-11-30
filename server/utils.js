const crypto = require('node:crypto');
const { limits } = require('./config');
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const pad = (value) => String(value).padStart(2, '0');
function localISO(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function todayISO() {
  return localISO();
}
function addDaysISO(isoDate, days) {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
function isValidISODate(value) {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function nightsBetween(checkIn, checkOut) {
  const start = Date.UTC(...checkIn.split('-').map(Number).map((part, index) => (index === 1 ? part - 1 : part)));
  const end = Date.UTC(...checkOut.split('-').map(Number).map((part, index) => (index === 1 ? part - 1 : part)));
  return Math.round((end - start) / 86_400_000);
}
function httpError(status, message, fields) {
  const error = new Error(message);
  error.status = status;
  if (fields) error.fields = fields;
  return error;
}
function validateStay(checkIn, checkOut) {
  const fields = {};
  if (!isValidISODate(checkIn)) fields.checkIn = 'Укажите корректную дату заезда';
  if (!isValidISODate(checkOut)) fields.checkOut = 'Укажите корректную дату выезда';
  if (Object.keys(fields).length) throw httpError(400, 'Проверьте выбранные даты', fields);
  const today = todayISO();
  if (checkIn < today) throw httpError(400, 'Дата заезда уже прошла — выберите другую', { checkIn: 'Дата в прошлом' });
  const maxCheckIn = addDaysISO(today, limits.bookingWindowDays);
  if (checkIn > maxCheckIn) {
    throw httpError(400, 'Мы принимаем брони не более чем за год', { checkIn: 'Слишком далёкая дата' });
  }
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1) throw httpError(400, 'Дата выезда должна быть позже даты заезда', { checkOut: 'Минимум одна ночь' });
  if (nights > limits.maxNights) {
    throw httpError(400, `Максимальная длительность проживания — ${limits.maxNights} ночей`, { checkOut: 'Слишком долгое проживание' });
  }
  return { checkIn, checkOut, nights };
}
function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim().slice(0, maxLength + 1);
}
function validateName(value) {
  const name = cleanText(value, 80);
  if (name.length < 2) throw httpError(400, 'Пожалуйста, укажите имя', { name: 'Слишком короткое имя' });
  if (name.length > 80) throw httpError(400, 'Имя слишком длинное', { name: 'Максимум 80 символов' });
  return name;
}
function validateEmail(value, required = true) {
  const email = cleanText(value, 120).toLowerCase();
  if (!email && !required) return '';
  if (!EMAIL.test(email) || email.length > 120) {
    throw httpError(400, 'Проверьте адрес электронной почты', { email: 'Некорректный e-mail' });
  }
  return email;
}
function validatePhone(value, required = true) {
  const phone = cleanText(value, 30);
  if (!phone && !required) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15 || !/^[+\d\s()\-]+$/.test(phone)) {
    throw httpError(400, 'Проверьте номер телефона', { phone: 'Некорректный телефон' });
  }
  return phone;
}
function toInt(value, fallback = null) {
  if (value === undefined || value === null || value === '') return fallback;
  const number = Number.parseInt(String(value), 10);
  return Number.isFinite(number) ? number : fallback;
}
function generateReference() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const bytes = crypto.randomBytes(6);
  for (const byte of bytes) suffix += alphabet[byte % alphabet.length];
  return `TD-${suffix}`;
}
function rateLimit({ max = 8, windowMs = 60_000 } = {}) {
  const hits = new Map();
  return function limiter(req, res, next) {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const entry = hits.get(key);
    if (!entry || now > entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
    } else {
      entry.count += 1;
      if (entry.count > max) {
        res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
        return res.status(429).json({ error: 'Слишком много запросов. Попробуйте через минуту.' });
      }
    }
    if (hits.size > 5000) {
      for (const [ip, item] of hits) {
        if (now > item.resetAt) hits.delete(ip);
      }
    }
    next();
  };
}
module.exports = {
  addDaysISO,
  cleanText,
  generateReference,
  httpError,
  isValidISODate,
  nightsBetween,
  rateLimit,
  todayISO,
  toInt,
  validateEmail,
  validateName,
  validatePhone,
  validateStay,
};
