const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = 'admin123'; // Смените!
const ADMIN_PASSWORD_HASH = bcrypt.hashSync(ADMIN_PASSWORD, 10);

const db = new sqlite3.Database('./database.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS slots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    is_free INTEGER DEFAULT 1,
    student_name TEXT,
    student_phone TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(session({
  secret: 'change-this-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 2 * 60 * 60 * 1000 }
}));

// Middleware: только админ
function requireAdmin(req, res, next) {
  if (req.session.isAdmin) return next();
  res.status(403).json({ error: 'Доступ запрещен' });
}

// ===== Публичные эндпоинты =====

// Получить свободные слоты
app.get('/api/slots', (req, res) => {
  db.all(`SELECT id, date, time FROM slots WHERE is_free = 1 ORDER BY date, time`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Записаться на занятие
app.post('/api/book', (req, res) => {
  const { slotId, name, phone } = req.body;
  if (!slotId || !name || !phone) {
    return res.status(400).json({ error: 'Заполните все поля' });
  }
  db.get(`SELECT * FROM slots WHERE id = ? AND is_free = 1`, [slotId], (err, slot) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!slot) return res.status(400).json({ error: 'Слот уже занят' });
    db.run(
      `UPDATE slots SET is_free = 0, student_name = ?, student_phone = ? WHERE id = ?`,
      [name, phone, slotId],
      function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
      }
    );
  });
});

// ===== Админские эндпоинты =====

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (bcrypt.compareSync(password || '', ADMIN_PASSWORD_HASH)) {
    req.session.isAdmin = true;
    return res.json({ success: true });
  }
  res.status(401).json({ error: 'Неверный пароль' });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

app.get('/api/admin/check', (req, res) => {
  res.json({ isAdmin: !!req.session.isAdmin });
});

// Все слоты (для админа)
app.get('/api/admin/slots', requireAdmin, (req, res) => {
  db.all(`SELECT * FROM slots ORDER BY date, time`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Добавить свободное время
app.post('/api/admin/slots', requireAdmin, (req, res) => {
  const { date, time } = req.body;
  if (!date || !time) return res.status(400).json({ error: 'Укажите дату и время' });
  db.run(`INSERT INTO slots (date, time, is_free) VALUES (?, ?, 1)`, [date, time], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, id: this.lastID });
  });
});

// Отменить занятие (освободить слот)
app.post('/api/admin/cancel/:id', requireAdmin, (req, res) => {
  db.run(
    `UPDATE slots SET is_free = 1, student_name = NULL, student_phone = NULL WHERE id = ?`,
    [req.params.id],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    }
  );
});

// Удалить слот
app.delete('/api/admin/slots/:id', requireAdmin, (req, res) => {
  db.run(`DELETE FROM slots WHERE id = ?`, [req.params.id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true });
  });
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});