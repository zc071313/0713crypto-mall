const express = require('express');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.get('/me', authMiddleware(), (req, res) => {
  const user = db.prepare(`
    SELECT u.id, u.email, u.role, u.nickname, u.avatar, u.phone, u.wallet_address, u.referral_code, u.created_at,
      s.id as shop_id, s.shop_name, s.status as shop_status
    FROM users u LEFT JOIN shops s ON s.user_id = u.id WHERE u.id = ?
  `).get(req.user.id);
  res.json({ success: true, data: user });
});

router.put('/profile', authMiddleware(), (req, res) => {
  const { nickname, phone, avatar } = req.body;
  db.prepare(`UPDATE users SET nickname = COALESCE(?, nickname), phone = COALESCE(?, phone), avatar = COALESCE(?, avatar) WHERE id = ?`)
    .run(nickname, phone, avatar, req.user.id);
  res.json({ success: true, message: '资料更新成功' });
});

router.get('/addresses', authMiddleware(), (req, res) => {
  const addresses = db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC').all(req.user.id);
  res.json({ success: true, data: addresses });
});

router.post('/addresses', authMiddleware(), (req, res) => {
  const { receiver_name, phone, province, city, district, detail, is_default } = req.body;
  if (!receiver_name || !phone || !province || !city || !district || !detail) {
    return res.status(400).json({ success: false, message: '请填写完整的收货地址信息' });
  }
  if (is_default) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id);
  }
  const result = db.prepare(`INSERT INTO addresses (user_id, receiver_name, phone, province, city, district, detail, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(req.user.id, receiver_name, phone, province, city, district, detail, is_default ? 1 : 0);
  res.status(201).json({ success: true, message: '地址添加成功', data: { id: result.lastInsertRowid } });
});

router.put('/addresses/:id', authMiddleware(), (req, res) => {
  const { id } = req.params;
  const { receiver_name, phone, province, city, district, detail, is_default } = req.body;
  if (is_default) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user.id);
  }
  db.prepare(`UPDATE addresses SET receiver_name = COALESCE(?, receiver_name), phone = COALESCE(?, phone), province = COALESCE(?, province), city = COALESCE(?, city), district = COALESCE(?, district), detail = COALESCE(?, detail), is_default = ? WHERE id = ? AND user_id = ?`)
    .run(receiver_name, phone, province, city, district, detail, is_default ? 1 : 0, id, req.user.id);
  res.json({ success: true, message: '地址更新成功' });
});

router.delete('/addresses/:id', authMiddleware(), (req, res) => {
  db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ success: true, message: '地址删除成功' });
});

router.get('/cart', authMiddleware(), (req, res) => {
  const items = db.prepare(`
    SELECT c.id, c.quantity, c.spec, c.created_at,
      p.id as product_id, p.name as product_name, p.price, p.images, p.stock, p.status, p.shop_id,
      s.shop_name
    FROM cart c
    JOIN products p ON p.id = c.product_id
    JOIN shops s ON s.id = p.shop_id
    WHERE c.user_id = ? AND p.status = 'approved'
  `).all(req.user.id);

  const cartItems = items.map(item => ({
    ...item,
    images: JSON.parse(item.images || '[]'),
    spec: JSON.parse(item.spec || '{}')
  }));
  res.json({ success: true, data: cartItems });
});

router.post('/cart', authMiddleware(), (req, res) => {
  const { product_id, quantity = 1, spec = '{}' } = req.body;
  const product = db.prepare('SELECT id, stock FROM products WHERE id = ? AND status = \'approved\'').get([product_id]);
  if (!product) return res.status(404).json({ success: false, message: '商品不存在或已下架' });
  if (product.stock < quantity) return res.status(400).json({ success: false, message: '库存不足' });

  const existing = db.prepare('SELECT id, quantity FROM cart WHERE user_id = ? AND product_id = ? AND spec = ?')
    .get(req.user.id, product_id, spec);
  if (existing) {
    const newQty = existing.quantity + quantity;
    if (newQty > product.stock) return res.status(400).json({ success: false, message: '库存不足' });
    db.prepare('UPDATE cart SET quantity = ? WHERE id = ?').run(newQty, existing.id);
    return res.json({ success: true, message: '购物车数量已更新' });
  }

  db.prepare('INSERT INTO cart (user_id, product_id, quantity, spec) VALUES (?, ?, ?, ?)')
    .run(req.user.id, product_id, quantity, spec);
  res.status(201).json({ success: true, message: '已添加到购物车' });
});

router.put('/cart/:id', authMiddleware(), (req, res) => {
  const { quantity } = req.body;
  const cartItem = db.prepare('SELECT c.*, p.stock FROM cart c JOIN products p ON p.id = c.product_id WHERE c.id = ? AND c.user_id = ?')
    .get(req.params.id, req.user.id);
  if (!cartItem) return res.status(404).json({ success: false, message: '购物车项不存在' });
  if (quantity > cartItem.stock) return res.status(400).json({ success: false, message: '库存不足' });

  if (quantity <= 0) {
    db.prepare('DELETE FROM cart WHERE id = ?').run(req.params.id);
    return res.json({ success: true, message: '已从购物车移除' });
  }
  db.prepare('UPDATE cart SET quantity = ? WHERE id = ?').run(quantity, req.params.id);
  res.json({ success: true, message: '数量已更新' });
});

router.delete('/cart/:id', authMiddleware(), (req, res) => {
  db.prepare('DELETE FROM cart WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
  res.json({ success: true, message: '已移除' });
});

router.get('/reviews/:productId', (req, res) => {
  const reviews = db.prepare(`
    SELECT r.*, u.nickname, u.avatar
    FROM reviews r JOIN users u ON u.id = r.user_id
    WHERE r.product_id = ? AND r.status = 'show'
    ORDER BY r.created_at DESC LIMIT 50
  `).all(req.params.productId);
  const data = reviews.map(r => ({ ...r, images: JSON.parse(r.images || '[]') }));
  res.json({ success: true, data });
});

module.exports = router;
