const express = require('express');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Public: List categories
router.get('/', (req, res) => {
  const { parent_id } = req.query;
  let categories;
  if (parent_id === null || parent_id === undefined || parent_id === '') {
    categories = db.prepare('SELECT * FROM categories WHERE (parent_id IS NULL OR parent_id = 0) ORDER BY sort').all();
  } else {
    categories = db.prepare('SELECT * FROM categories WHERE parent_id = ? ORDER BY sort').all([parseInt(parent_id)]);
  }
  res.json({ success: true, data: categories });
});

// Admin: All categories
router.get('/all', authMiddleware(['admin']), (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort, id').all();
  res.json({ success: true, data: categories });
});

// Admin: Create category
router.post('/', authMiddleware(['admin']), (req, res) => {
  const { name, icon, parent_id, sort_order } = req.body;
  if (!name) return res.status(400).json({ success: false, message: '分类名称必填' });
  const result = db.prepare('INSERT INTO categories (name, icon, parent_id, sort) VALUES (?, ?, ?, ?)').run(name, icon || null, parent_id || null, sort_order || 0);
  res.status(201).json({ success: true, message: '分类创建成功', data: { id: result.lastInsertRowid } });
});

// Admin: Update category
router.put('/:id', authMiddleware(['admin']), (req, res) => {
  const { name, icon, sort_order } = req.body;
  db.prepare('UPDATE categories SET name = COALESCE(?, name), icon = COALESCE(?, icon), sort = COALESCE(?, sort) WHERE id = ?')
    .run(name, icon, sort_order, req.params.id);
  res.json({ success: true, message: '分类已更新' });
});

// Admin: Delete category
router.delete('/:id', authMiddleware(['admin']), (req, res) => {
  db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: '分类已删除' });
});

module.exports = router;
