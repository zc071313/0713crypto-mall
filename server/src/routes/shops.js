const express = require('express');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// List approved shops (public)
router.get('/', (req, res) => {
  const { keyword, page = 1, limit = 20 } = req.query;
  let where = ["s.status = 'approved'"];
  let params = [];
  if (keyword) {
    where.push('(s.shop_name LIKE ? OR s.description LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`);
  }
  const whereStr = where.join(' AND ');
  const shops = db.prepare(`
    SELECT s.*, u.nickname as owner_name,
      (SELECT COUNT(*) FROM products p WHERE p.shop_id = s.id AND p.status = 'approved') as product_count,
      (SELECT IFNULL(SUM(sales), 0) FROM products p WHERE p.shop_id = s.id) as total_sales
    FROM shops s JOIN users u ON u.id = s.user_id
    WHERE ${whereStr} ORDER BY s.created_at DESC LIMIT ? OFFSET ?
  `).all([...params, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)]);
  const { total } = db.prepare(`SELECT COUNT(*) as total FROM shops s WHERE ${whereStr}`).get(params);
  res.json({ success: true, data: { shops, pagination: { total, page: parseInt(page), limit: parseInt(limit) } } });
});

// Shop detail (public)
router.get('/:id', (req, res) => {
  const shop = db.prepare(`
    SELECT s.*, u.nickname as owner_name, u.phone as owner_phone,
      (SELECT COUNT(*) FROM products p WHERE p.shop_id = s.id AND p.status = 'approved') as product_count,
      (SELECT IFNULL(SUM(sales), 0) FROM products p WHERE p.shop_id = s.id) as total_sales,
      (SELECT AVG(r.rating) FROM reviews r WHERE r.shop_id = s.id) as avg_rating
    FROM shops s JOIN users u ON u.id = s.user_id WHERE s.id = ?
  `).get(req.params.id);
  if (!shop) return res.status(404).json({ success: false, message: '店铺不存在' });
  res.json({ success: true, data: shop });
});

// Merchant: Get my shop (allow user + merchant role)
router.get('/merchant/my', authMiddleware(['user', 'merchant']), (req, res) => {
  const shop = db.prepare(`
    SELECT s.*,
      (SELECT COUNT(*) FROM products p WHERE p.shop_id = s.id) as product_count,
      (SELECT COUNT(*) FROM products p WHERE p.shop_id = s.id AND p.status = 'approved') as approved_count,
      (SELECT COUNT(*) FROM products p WHERE p.shop_id = s.id AND p.status = 'pending') as pending_count
    FROM shops s WHERE s.user_id = ?
  `).get(req.user.id);
  if (!shop) return res.status(404).json({ success: false, message: '店铺不存在' });
  res.json({ success: true, data: shop });
});

// User: Apply to open a shop
router.post('/merchant/apply', authMiddleware(['user']), (req, res) => {
  const { shop_name, description } = req.body;
  if (!shop_name || shop_name.trim().length < 2) {
    return res.status(400).json({ success: false, message: '店铺名称至少2个字符' });
  }
  const existing = db.prepare('SELECT id, status FROM shops WHERE user_id = ?').get(req.user.id);
  if (existing) {
    return res.status(400).json({ success: false, message: `您已有店铺，状态：${existing.status}` });
  }
  const info = db.prepare(`
    INSERT INTO shops (user_id, shop_name, description, status)
    VALUES (?, ?, ?, 'pending')
  `).run(req.user.id, shop_name.trim(), description || '');
  res.json({ success: true, message: '开店申请已提交，等待管理员审核', data: { shopId: info.lastInsertRowid } });
});

// Merchant: Update shop
router.put('/merchant/my', authMiddleware(['merchant']), (req, res) => {
  const { shop_name, description, shop_logo, shop_banner, notice } = req.body;
  const shop = db.prepare('SELECT id FROM shops WHERE user_id = ?').get(req.user.id);
  if (!shop) return res.status(404).json({ success: false, message: '店铺不存在' });
  db.prepare(`
    UPDATE shops SET
      shop_name = COALESCE(?, shop_name),
      description = COALESCE(?, description),
      shop_logo = COALESCE(?, shop_logo),
      shop_banner = COALESCE(?, shop_banner),
      notice = COALESCE(?, notice),
      updated_at = CURRENT_TIMESTAMP
    WHERE user_id = ?
  `).run(shop_name, description, shop_logo, shop_banner, notice, req.user.id);
  res.json({ success: true, message: '店铺信息已更新' });
});

// Merchant: Get shop stats (dashboard)
router.get('/merchant/stats', authMiddleware(['merchant']), (req, res) => {
  const shop = db.prepare('SELECT id FROM shops WHERE user_id = ? AND status = ?').get(req.user.id, 'approved');
  if (!shop) return res.status(404).json({ success: false, message: '店铺不存在或未审核通过' });

  const today = new Date().toISOString().split('T')[0];

  const todayRevenue = db.prepare(`
    SELECT IFNULL(SUM(o.shop_amount), 0) as total
    FROM orders o WHERE o.shop_id = ? AND o.payment_status = 'paid' AND DATE(o.created_at) = ?
  `).get(shop.id, today)?.total || 0;

  const monthRevenue = db.prepare(`
    SELECT IFNULL(SUM(o.shop_amount), 0) as total
    FROM orders o WHERE o.shop_id = ? AND o.payment_status = 'paid' AND strftime('%Y-%m', o.created_at) = strftime('%Y-%m', 'now')
  `).get(shop.id)?.total || 0;

  const pendingOrders = db.prepare(`
    SELECT COUNT(*) as count FROM orders WHERE shop_id = ? AND order_status = 'pending'
  `).get(shop.id)?.count || 0;

  const totalOrders = db.prepare(`
    SELECT COUNT(*) as count FROM orders WHERE shop_id = ?
  `).get(shop.id)?.count || 0;

  const recentOrders = db.prepare(`
    SELECT id, order_no, total_amount, order_status, created_at
    FROM orders WHERE shop_id = ? ORDER BY created_at DESC LIMIT 10
  `).all(shop.id);

  res.json({
    success: true,
    data: { todayRevenue, monthRevenue, pendingOrders, totalOrders, recentOrders }
  });
});

// Merchant: Toggle shop status (approved/disabled only)
router.put('/merchant/status', authMiddleware(['merchant']), (req, res) => {
  const { status } = req.body;
  if (!['approved', 'disabled'].includes(status)) {
    return res.status(400).json({ success: false, message: '状态错误' });
  }
  db.prepare('UPDATE shops SET status = ? WHERE user_id = ?').run(status, req.user.id);
  res.json({ success: true, message: '店铺状态已更新' });
});


module.exports = router;
