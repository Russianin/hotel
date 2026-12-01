/* День 15: CRUD-функции (Create, Read, Update, Delete) */
/* products — каталог номеров отеля (то, что продает гостиница) */

const { getDb } = require('./database');

function parseRoom(row) {
  if (!row) return null;
  return {
    ...row,
    features: JSON.parse(row.features || '[]'),
    gallery: JSON.parse(row.gallery || '[]'),
  };
}

function findOrCreateUser(email, name, phone) {
  const existing = getDb().prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return existing.id;
  const result = getDb().prepare('INSERT INTO users (name, email, phone) VALUES (?, ?, ?)').run(name || null, email, phone || null);
  return Number(result.lastInsertRowid);
}

/* ---------- Read ---------- */

function getAllProducts() {
  return getDb().prepare('SELECT * FROM rooms ORDER BY sort_order ASC, id ASC').all().map(parseRoom);
}

function getProductById(id) {
  return parseRoom(getDb().prepare('SELECT * FROM rooms WHERE id = ?').get(id));
}

function getProductBySlug(slug) {
  return parseRoom(getDb().prepare('SELECT * FROM rooms WHERE slug = ?').get(slug));
}

function getContactMessages() {
  return getDb().prepare('SELECT id, name, topic, status, created_at AS createdAt FROM requests ORDER BY created_at DESC').all();
}

function getContactMessageById(id) {
  return getDb().prepare('SELECT * FROM requests WHERE id = ?').get(id);
}

function getContactMessagesCount() {
  return getDb().prepare('SELECT COUNT(*) AS count FROM requests').get().count;
}

/* ---------- Create ---------- */

function createProduct(data) {
  const result = getDb()
    .prepare(
      `INSERT INTO rooms
         (slug, name, title, category, tagline, description, price, area, capacity, beds, floor, image, badge, features, gallery, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      data.slug,
      data.name,
      data.title || '',
      data.category || 'standard',
      data.tagline || '',
      data.description || '',
      data.price,
      data.area || 18,
      data.capacity || 2,
      data.beds || '',
      data.floor || '',
      data.image || '',
      data.badge || null,
      JSON.stringify(data.features || []),
      JSON.stringify(data.gallery || []),
      data.sort_order || 0,
    );
  return getProductById(Number(result.lastInsertRowid));
}

function saveContactMessage(data) {
  const userId = data.email ? findOrCreateUser(data.email, data.name, data.phone) : null;
  const result = getDb()
    .prepare('INSERT INTO requests (name, email, phone, topic, message, user_id) VALUES (?, ?, ?, ?, ?, ?)')
    .run(data.name, data.email || null, data.phone || null, data.topic || 'other', data.message, userId);
  return getContactMessageById(Number(result.lastInsertRowid));
}

/* ---------- Update ---------- */

function updateProduct(id, data) {
  const current = getProductById(id);
  if (!current) return null;
  getDb()
    .prepare(
      `UPDATE rooms
          SET name = ?, title = ?, category = ?, tagline = ?, description = ?, price = ?,
              area = ?, capacity = ?, beds = ?, floor = ?, image = ?, badge = ?
        WHERE id = ?`,
    )
    .run(
      data.name ?? current.name,
      data.title ?? current.title,
      data.category ?? current.category,
      data.tagline ?? current.tagline,
      data.description ?? current.description,
      data.price ?? current.price,
      data.area ?? current.area,
      data.capacity ?? current.capacity,
      data.beds ?? current.beds,
      data.floor ?? current.floor,
      data.image ?? current.image,
      data.badge ?? current.badge,
      id,
    );
  return getProductById(id);
}

function updateContactMessageStatus(id, status) {
  const result = getDb().prepare('UPDATE requests SET status = ? WHERE id = ?').run(status, id);
  return result.changes > 0 ? getContactMessageById(id) : null;
}

/* ---------- Delete ---------- */

function deleteProduct(id) {
  return getDb().prepare('DELETE FROM rooms WHERE id = ?').run(id).changes > 0;
}

function deleteContactMessage(id) {
  return getDb().prepare('DELETE FROM requests WHERE id = ?').run(id).changes > 0;
}

module.exports = {
  findOrCreateUser,
  getAllProducts,
  getProductById,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  saveContactMessage,
  getContactMessages,
  getContactMessageById,
  getContactMessagesCount,
  updateContactMessageStatus,
  deleteContactMessage,
};
