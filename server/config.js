const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const hotel = {
  name: 'Тихий дом',
  tagline: 'Бутик-отель, в котором город затихает',
  legalName: 'ООО «Тихий дом»',
  address: 'Москва, Тихий переулок, 7',
  addressFull: '119034, Москва, Тихий переулок, 7, стр. 1',
  district: 'Хамовники',
  metro: 'Кропоткинская',
  metroMinutes: 7,
  phone: '+7 (495) 120-17-07',
  phoneHref: '+74951201707',
  email: 'stay@tihiy-dom.ru',
  checkIn: '15:00',
  checkOut: '12:00',
  founded: 2014,
  roomsTotal: 12,
  coordinates: { lat: 55.7412, lng: 37.5931 },
  social: {
    telegram: 'https://t.me/',
    vk: 'https://vk.com/',
  },
};
module.exports = {
  ROOT,
  PORT: Number(process.env.PORT) || 3000,
  DB_PATH: process.env.DB_PATH || path.join(ROOT, 'data', 'database.db'),
  PUBLIC_DIR: path.join(ROOT, 'public'),
  hotel,
  limits: {
    maxNights: 30,
    maxGuests: 6,
    bookingWindowDays: 365,
  },
};
