const express = require('express');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// ========== MERCHANT MANAGEMENT ==========
router.get('/merchants', authMiddleware(['admin']), (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  let where = [];
  let params = [];
  if (status) { where.push('s.status = ?'); params.push(status); }

  const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const merchants = db.prepare(`
    SELECT u.id, u.email, u.nickname, u.phone, u.status as user_status, u.created_at, u.role as user_role,
      s.id as shop_id, s.shop_name, s.description, s.status, s.reject_reason, s.created_at as shop_created_at,
      (SELECT COUNT(*) FROM products p WHERE p.shop_id = s.id) as product_count
    FROM shops s JOIN users u ON u.id = s.user_id
    ${whereStr}
    ORDER BY s.created_at DESC LIMIT ? OFFSET ?
  `).all([...params, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)]);

  const { total } = db.prepare(`SELECT COUNT(*) as total FROM shops s JOIN users u ON u.id = s.user_id ${whereStr}`)
    .get(params);

  res.json({ success: true, data: { merchants, pagination: { total, page: parseInt(page), limit: parseInt(limit) } } });
});

router.put('/merchants/:id/verify', authMiddleware(['admin']), (req, res) => {
  const { status, reject_reason } = req.body;
  if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ success: false, message: '状态错误' });
  const shop = db.prepare('SELECT user_id FROM shops WHERE id = ?').get(req.params.id);
  if (!shop) return res.status(404).json({ success: false, message: '店铺不存在' });
  db.prepare('UPDATE shops SET status = ?, reject_reason = ? WHERE id = ?').run(status, reject_reason || '', req.params.id);
  // 审核通过时同步升级用户角色为 merchant
  if (status === 'approved') {
    db.prepare("UPDATE users SET role = 'merchant' WHERE id = ?").run(shop.user_id);
  }
  res.json({ success: true, message: status === 'approved' ? '商家已通过审核' : '商家已拒绝' });
});

// 冻结/解冻商家
router.put('/merchants/:id/freeze', authMiddleware(['admin']), (req, res) => {
  const { freeze } = req.body; // true=冻结, false=解冻
  const shop = db.prepare('SELECT user_id FROM shops WHERE id = ?').get(req.params.id);
  if (!shop) return res.status(404).json({ success: false, message: '店铺不存在' });
  const newStatus = freeze ? 'frozen' : 'active';
  db.prepare('UPDATE users SET status = ? WHERE id = ?').run(newStatus, shop.user_id);
  res.json({ success: true, message: freeze ? '商家已冻结' : '商家已解冻' });
});

// 删除商家（删除店铺及其商品，用户降级为普通用户）
router.delete('/merchants/:id', authMiddleware(['admin']), (req, res) => {
  const shop = db.prepare('SELECT user_id, id FROM shops WHERE id = ?').get(req.params.id);
  if (!shop) return res.status(404).json({ success: false, message: '店铺不存在' });

  // 删除该店铺的商品
  db.prepare('DELETE FROM products WHERE shop_id = ?').run(shop.id);
  // 删除该店铺的财务记录
  db.prepare('DELETE FROM finance_logs WHERE shop_id = ?').run(shop.id);
  // 删除该店铺的提现记录
  db.prepare('DELETE FROM withdrawals WHERE shop_id = ?').run(shop.id);
  // 删除店铺
  db.prepare('DELETE FROM shops WHERE id = ?').run(shop.id);
  // 用户角色降回普通用户
  db.prepare("UPDATE users SET role = 'user' WHERE id = ?").run(shop.user_id);

  res.json({ success: true, message: '商家已删除' });
});

// ========== PRODUCT AUDIT ==========
router.get('/products/pending', authMiddleware(['admin']), (req, res) => {
  const products = db.prepare(`
    SELECT p.*, s.shop_name, c.name as category_name
    FROM products p JOIN shops s ON s.id = p.shop_id LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.status = 'pending' ORDER BY p.created_at ASC
  `).all();
  res.json({ success: true, data: products.map(p => ({ ...p, images: JSON.parse(p.images || '[]') })) });
});

router.put('/products/:id/audit', authMiddleware(['admin']), (req, res) => {
  const { status, reject_reason } = req.body;
  if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ success: false, message: '状态错误' });
  db.prepare('UPDATE products SET status = ?, reject_reason = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(status, reject_reason || '', req.params.id);
  res.json({ success: true, message: status === 'approved' ? '商品已通过审核' : '商品已拒绝' });
});

router.get('/products/all', authMiddleware(['admin']), (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  let where = [];
  let params = [];
  if (status) { where.push('p.status = ?'); params.push(status); }
  const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const products = db.prepare(`
    SELECT p.*, s.shop_name, c.name as category_name
    FROM products p JOIN shops s ON s.id = p.shop_id LEFT JOIN categories c ON c.id = p.category_id
    ${whereStr} ORDER BY p.created_at DESC LIMIT ? OFFSET ?
  `).all([...params, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)]);
  const { total } = db.prepare(`SELECT COUNT(*) as total FROM products p ${whereStr}`).get(params);
  res.json({ success: true, data: { products: products.map(p => ({ ...p, images: JSON.parse(p.images || '[]') })), pagination: { total, page: parseInt(page), limit: parseInt(limit) } } });
});

// ========== USER MANAGEMENT ==========
router.get('/users', authMiddleware(['admin']), (req, res) => {
  const { role, page = 1, limit = 20 } = req.query;
  let where = ['role != "admin"'];
  let params = [];
  if (role) { where.push('role = ?'); params.push(role); }
  const whereStr = 'WHERE ' + where.join(' AND ');
  const users = db.prepare(`SELECT id, email, role, nickname, avatar, phone, wallet_address, status, created_at FROM users ${whereStr} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
    .all([...params, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)]);
  const { total } = db.prepare(`SELECT COUNT(*) as total FROM users ${whereStr}`).get(params);
  res.json({ success: true, data: { users, pagination: { total, page: parseInt(page), limit: parseInt(limit) } } });
});

router.put('/users/:id/status', authMiddleware(['admin']), (req, res) => {
  const { status } = req.body;
  if (!['active', 'frozen'].includes(status)) return res.status(400).json({ success: false, message: '状态错误' });
  db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ success: true, message: status === 'frozen' ? '用户已冻结' : '用户已解冻' });
});

// ========== PLATFORM CONFIG ==========
router.get('/config', authMiddleware(['admin']), (req, res) => {
  const configs = db.prepare('SELECT * FROM config ORDER BY key').all();
  const configMap = {};
  configs.forEach(c => { configMap[c.key] = c.value; });
  res.json({ success: true, data: configMap });
});

router.put('/config', authMiddleware(['admin']), (req, res) => {
  const updates = req.body;
  const upsert = db.prepare('INSERT OR REPLACE INTO config (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)');
  for (const [key, value] of Object.entries(updates)) {
    upsert.run(key, String(value));
  }
  res.json({ success: true, message: '配置已更新' });
});

// ========== WITHDRAWAL MANAGEMENT ==========
router.get('/withdrawals', authMiddleware(['admin']), (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  let where = [];
  let params = [];
  if (status) { where.push('w.status = ?'); params.push(status); }
  const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const withdrawals = db.prepare(`
    SELECT w.*, u.nickname, u.email
    FROM withdrawals w JOIN users u ON u.id = w.user_id
    ${whereStr} ORDER BY w.created_at DESC LIMIT ? OFFSET ?
  `).all([...params, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)]);
  const { total } = db.prepare(`SELECT COUNT(*) as total FROM withdrawals w ${whereStr}`).get(params);
  res.json({ success: true, data: { withdrawals, pagination: { total, page: parseInt(page), limit: parseInt(limit) } } });
});

router.put('/withdrawals/:id/process', authMiddleware(['admin']), (req, res) => {
  const { status, tx_hash, note } = req.body;
  if (!['completed', 'rejected'].includes(status)) return res.status(400).json({ success: false, message: '状态错误' });

  const withdrawal = db.prepare('SELECT * FROM withdrawals WHERE id = ?').get(req.params.id);
  if (!withdrawal) return res.status(404).json({ success: false, message: '提现记录不存在' });

  db.prepare('UPDATE withdrawals SET status = ?, tx_hash = ?, note = ?, processed_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(status, tx_hash || '', note || '', req.params.id);

  if (status === 'completed') {
    // Already debited when created
  } else {
    // Return balance
    db.prepare('UPDATE wallets SET balance = balance + ?, locked_balance = locked_balance - ? WHERE user_id = ?')
      .run(withdrawal.amount, withdrawal.amount, withdrawal.user_id);
  }

  res.json({ success: true, message: '提现处理完成' });
});

// ========== STATISTICS ==========
router.get('/stats', authMiddleware(['admin']), (req, res) => {
  const totalUsers = db.prepare('SELECT COUNT(*) as n FROM users WHERE role = "user"').get().n;
  const totalMerchants = db.prepare('SELECT COUNT(*) as n FROM users WHERE role = "merchant"').get().n;
  const totalProducts = db.prepare('SELECT COUNT(*) as n FROM products WHERE status = \'pending\'').get().n;
  const totalOrders = db.prepare('SELECT COUNT(*) as n FROM orders').get().n;
  const totalGMV = db.prepare('SELECT COALESCE(SUM(CAST(total_amount AS REAL)), 0) as n FROM orders WHERE payment_status = \'paid\'').get().n;
  const totalCommission = db.prepare('SELECT COALESCE(SUM(CAST(amount AS REAL)), 0) as n FROM finance_logs WHERE type = "platform_fee"').get().n;
  const pendingProducts = db.prepare('SELECT COUNT(*) as n FROM products WHERE status = \'pending\'').get().n;
  const pendingMerchants = db.prepare('SELECT COUNT(*) as n FROM shops WHERE status = \'pending\'').get().n;
  const pendingWithdrawals = db.prepare('SELECT COUNT(*) as n FROM withdrawals WHERE status = \'pending\'').get().n;

  // Recent orders
  const recentOrders = db.prepare(`
    SELECT o.order_no, o.total_amount, o.payment_status, o.order_status, o.created_at,
      u.nickname as buyer_name
    FROM orders o LEFT JOIN users u ON u.id = o.user_id
    ORDER BY o.created_at DESC LIMIT 10
  `).all();

  // Top products
  const topProducts = db.prepare(`
    SELECT name, sales, price, images FROM products WHERE status = 'approved' ORDER BY sales DESC LIMIT 10
  `).all();

  res.json({
    success: true,
    data: {
      summary: { totalUsers, totalMerchants, totalProducts, totalOrders, totalGMV: totalGMV.toFixed(2), totalCommission: totalCommission.toFixed(2) },
      pending: { products: pendingProducts, merchants: pendingMerchants, withdrawals: pendingWithdrawals },
      recentOrders,
      topProducts: topProducts.map(p => ({ ...p, images: JSON.parse(p.images || '[]') }))
    }
  });
});

// ========== BANNER MANAGEMENT ==========
router.get('/banners', authMiddleware(['admin']), (req, res) => {
  const banners = db.prepare('SELECT * FROM banners ORDER BY sort, id').all();
  res.json({ success: true, data: banners });
});

router.post('/banners', authMiddleware(['admin']), (req, res) => {
  const { title, image, link, sort, status } = req.body;
  if (!title || !image) return res.status(400).json({ success: false, message: '标题和图片必填' });
  const result = db.prepare('INSERT INTO banners (title, image, link, sort, status) VALUES (?, ?, ?, ?, ?)')
    .run(title, image, link || '', sort || 0, status || 'active');
  res.status(201).json({ success: true, message: 'Banner已创建', data: { id: result.lastInsertRowid } });
});

router.put('/banners/:id', authMiddleware(['admin']), (req, res) => {
  const { title, image, link, sort, status } = req.body;
  db.prepare('UPDATE banners SET title = COALESCE(?, title), image = COALESCE(?, image), link = COALESCE(?, link), sort = COALESCE(?, sort), status = COALESCE(?, status) WHERE id = ?')
    .run(title, image, link, sort, status, req.params.id);
  res.json({ success: true, message: 'Banner已更新' });
});

router.delete('/banners/:id', authMiddleware(['admin']), (req, res) => {
  db.prepare('DELETE FROM banners WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: 'Banner已删除' });
});

module.exports = router;
