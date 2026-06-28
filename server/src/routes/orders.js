const express = require('express');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Generate order number
const genOrderNo = () => 'CM' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 5).toUpperCase();

// User: Create order
router.post('/', authMiddleware(['user', 'merchant']), (req, res) => {
  try {
    const { address_id, cart_ids, items, payment_method, note, referral_code } = req.body;
    
    if (!address_id) return res.status(400).json({ success: false, message: '请选择收货地址' });
    if ((!cart_ids || cart_ids.length === 0) && (!items || items.length === 0)) {
      return res.status(400).json({ success: false, message: '请选择商品' });
    }

    // Get address
    const address = db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get([address_id, req.user.id]);
    if (!address) return res.status(400).json({ success: false, message: '收货地址无效' });

    // Get cart items
    let orderItems = [];
    let totalAmount = 0;

    if (cart_ids && cart_ids.length > 0) {
      const placeholders = cart_ids.map(() => '?').join(',');
      const cartItems = db.prepare(`
        SELECT c.*, p.name as product_name, p.price, p.images, p.stock, p.shop_id, p.status
        FROM cart c JOIN products p ON p.id = c.product_id
        WHERE c.id IN (${placeholders}) AND c.user_id = ?
      `).all([...cart_ids, req.user.id]);

      if (cartItems.length === 0) return res.status(400).json({ success: false, message: '购物车为空' });

      for (const item of cartItems) {
        if (item.status !== 'approved') return res.status(400).json({ success: false, message: `商品"${item.product_name}"已下架` });
        if (item.stock < item.quantity) return res.status(400).json({ success: false, message: `商品"${item.product_name}"库存不足` });
        const subtotal = (parseFloat(item.price) * item.quantity).toFixed(2);
        totalAmount = (parseFloat(totalAmount) + parseFloat(subtotal)).toFixed(2);
        orderItems.push({ ...item, subtotal, product_image: JSON.parse(item.images || '[]')[0] });
      }
    } else if (items) {
      // Direct buy
      for (const item of items) {
        const product = db.prepare('SELECT * FROM products WHERE id = ? AND status = \'approved\'').get([item.product_id]);
        if (!product) return res.status(400).json({ success: false, message: '商品不存在' });
        if (product.stock < item.quantity) return res.status(400).json({ success: false, message: '库存不足' });
        const subtotal = (parseFloat(product.price) * item.quantity).toFixed(2);
        totalAmount = (parseFloat(totalAmount) + parseFloat(subtotal)).toFixed(2);
        orderItems.push({
          ...product,
          quantity: item.quantity,
          subtotal,
          product_name: product.name,
          product_image: JSON.parse(product.images || '[]')[0],
          shop_id: product.shop_id,
          spec: item.spec || '{}'
        });
      }
    }

    // Group by shop for settlement
    const byShop = {};
    for (const item of orderItems) {
      if (!byShop[item.shop_id]) byShop[item.shop_id] = [];
      byShop[item.shop_id].push(item);
    }

    // Calculate commissions
    const configRate = db.prepare(`SELECT value FROM platform_config WHERE key = 'platform_commission_rate'`).get();
    const commissionRate = parseFloat(configRate?.value || 3) / 100;
    const totalCommission = (parseFloat(totalAmount) * commissionRate).toFixed(2);
    const totalShopAmount = (parseFloat(totalAmount) - parseFloat(totalCommission)).toFixed(2);

    const orderNo = genOrderNo();
    
    // Create main order
    const orderResult = db.prepare(`
      INSERT INTO orders (order_no, user_id, address_id, total_amount, payment_method, note, referral_code, commission, shop_amount)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(orderNo, req.user.id, address_id, totalAmount, payment_method || 'USDT', note || '', referral_code || '', totalCommission, totalShopAmount);

    const orderId = orderResult.lastInsertRowid;

    // Insert order items
    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, shop_id, product_name, product_image, price, quantity, specs, subtotal)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Update shop balances
    for (const [shopId, shopItems] of Object.entries(byShop)) {
      const shopSubtotal = shopItems.reduce((s, i) => s + parseFloat(i.subtotal), 0);
      const shopCommission = (shopSubtotal * commissionRate).toFixed(2);
      const shopEarned = (shopSubtotal - parseFloat(shopCommission)).toFixed(2);

      for (const item of shopItems) {
        insertItem.run(orderId, item.id || item.product_id, shopId, item.product_name, item.product_image, item.price, item.quantity, JSON.stringify(item.spec || {}), item.subtotal);
        // Deduct stock
        db.prepare('UPDATE products SET stock = stock - ?, sales = sales + ? WHERE id = ?').run(item.quantity, item.quantity, item.product_id);
      }

      // Credit shop wallet
      db.prepare(`INSERT INTO finance_logs (shop_id, order_id, type, amount, currency, description) VALUES (?, ?, 'income', ?, 'USDT', ?)`)
        .run(parseInt(shopId), orderId, shopEarned, `订单 ${orderNo} 收入`);

      // Platform fee
      db.prepare(`INSERT INTO finance_logs (shop_id, order_id, type, amount, currency, description) VALUES (?, ?, 'platform_fee', ?, 'USDT', ?)`)
        .run(parseInt(shopId), orderId, shopCommission, `订单 ${orderNo} 平台抽成`);
    }

    // Remove from cart
    if (cart_ids && cart_ids.length > 0) {
      const placeholders = cart_ids.map(() => '?').join(',');
      db.prepare(`DELETE FROM cart WHERE id IN (${placeholders}) AND user_id = ?`).run(...cart_ids, req.user.id);
    }

    res.status(201).json({
      success: true,
      message: '订单创建成功',
      data: {
        order_id: orderId,
        order_no: orderNo,
        total_amount: totalAmount,
        commission: totalCommission,
        shop_amount: totalShopAmount
      }
    });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ success: false, message: '创建订单失败' });
  }
});

// User: List orders
router.get('/', authMiddleware(['user', 'merchant']), (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  let where = ['o.user_id = ?'];
  let params = [req.user.id];

  if (status === 'unpaid') where.push('o.payment_status = "unpaid"');
  else if (status === 'paid') where.push('o.payment_status = \'paid\' AND o.order_status = \'pending\'');
  else if (status === 'shipped') where.push('o.order_status = \'shipped\'');
  else if (status === 'delivered') where.push('o.order_status = "delivered"');
  else if (status === 'completed') where.push('o.order_status = \'completed\'');
  else if (status === 'cancelled') where.push('o.order_status = \'cancelled\'');

  const whereStr = where.join(' AND ');
  const orders = db.prepare(`
    SELECT o.*, a.receiver_name, a.phone, a.province, a.city, a.district, a.detail
    FROM orders o LEFT JOIN addresses a ON a.id = o.address_id
    WHERE ${whereStr} ORDER BY o.created_at DESC LIMIT ? OFFSET ?
  `).all([...params, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)]);

  const { total } = db.prepare(`SELECT COUNT(*) as total FROM orders o WHERE ${whereStr}`).get(params);

  // Get items for each order
  const ordersWithItems = orders.map(order => {
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    return {
      ...order,
      items: items.map(i => ({ ...i, images: JSON.parse(i.images || '[]') })),
      address_full: `${order.province} ${order.city} ${order.district} ${order.detail}`
    };
  });

  res.json({
    success: true,
    data: { orders: ordersWithItems, pagination: { total, page: parseInt(page), limit: parseInt(limit) } }
  });
});

// User: Order detail
router.get('/:id', authMiddleware(), (req, res) => {
  const order = db.prepare(`
    SELECT o.*, a.receiver_name, a.phone, a.province, a.city, a.district, a.detail
    FROM orders o LEFT JOIN addresses a ON a.id = o.address_id
    WHERE o.id = ? AND (o.user_id = ? OR ? = 'admin')
  `).get(req.params.id, req.user.id, req.user.role);

  if (!order) return res.status(404).json({ success: false, message: '订单不存在' });

  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);

  res.json({
    success: true,
    data: {
      ...order,
      items: items.map(i => ({ ...i, specs: JSON.parse(i.specs || '{}') })),
      address_full: `${order.province || ''} ${order.city || ''} ${order.district || ''} ${order.detail || ''}`
    }
  });
});

// User: Cancel order
router.put('/:id/cancel', authMiddleware(['user', 'merchant']), (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ success: false, message: '订单不存在' });
  if (order.payment_status !== 'unpaid') return res.status(400).json({ success: false, message: '仅可取消未支付订单' });

  db.prepare('UPDATE orders SET order_status = \'cancelled\', updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.params.id);
  
  // Restore stock
  const items = db.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?').all(req.params.id);
  for (const item of items) {
    db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?').run(item.quantity, item.product_id);
  }

  res.json({ success: true, message: '订单已取消' });
});

// User: Confirm receipt
router.put('/:id/confirm', authMiddleware(['user', 'merchant']), (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ success: false, message: '订单不存在' });
  if (order.order_status !== 'delivered') return res.status(400).json({ success: false, message: '订单状态不允许确认收货' });

  db.prepare('UPDATE orders SET order_status = \'completed\', completed_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.params.id);
  res.json({ success: true, message: '已确认收货' });
});

// User: Pay order (mark as paid manually / simulation)
router.post('/:id/pay', authMiddleware(['user', 'merchant']), (req, res) => {
  const { tx_hash, payment_method } = req.body;
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ success: false, message: '订单不存在' });
  if (order.payment_status !== 'unpaid') return res.status(400).json({ success: false, message: '订单已支付' });

  db.prepare(`UPDATE orders SET payment_status = 'paid', payment_tx_hash = ?, payment_confirmed_at = CURRENT_TIMESTAMP, order_status = 'paid' WHERE id = ?`)
    .run(tx_hash || `sim_${Date.now()}`, req.params.id);

  // Settlement: credit shops
  const items = db.prepare('SELECT shop_id, subtotal FROM order_items WHERE order_id = ?').all(req.params.id);
  const configRate = db.prepare(`SELECT value FROM platform_config WHERE key = 'platform_commission_rate'`).get();
  const rate = parseFloat(configRate?.value || 3) / 100;

  for (const item of items) {
    const commission = (parseFloat(item.subtotal) * rate).toFixed(2);
    const earned = (parseFloat(item.subtotal) - parseFloat(commission)).toFixed(2);
    db.prepare(`UPDATE wallets SET balance = balance + ? WHERE user_id = (SELECT user_id FROM shops WHERE id = ?) AND currency = 'USDT'`)
      .run(earned, item.shop_id);
  }

  res.json({ success: true, message: '支付确认中，链上确认后自动到账' });
});

// User: Review order
router.post('/:id/review', authMiddleware(['user', 'merchant']), (req, res) => {
  const { product_id, rating, content, images } = req.body;
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ? AND order_status = \'pending\'').get(req.params.id, req.user.id);
  if (!order) return res.status(400).json({ success: false, message: '订单未完成或不存在' });

  const product = db.prepare('SELECT shop_id FROM products WHERE id = ?').get([product_id]);
  db.prepare(`INSERT INTO reviews (order_id, user_id, product_id, shop_id, rating, content, images) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .run(req.params.id, req.user.id, product_id, product?.shop_id, rating || 5, content || '', JSON.stringify(images || []));

  res.status(201).json({ success: true, message: '评价成功' });
});

// Merchant: List orders
router.get('/merchant/list', authMiddleware(['merchant']), (req, res) => {
  const shop = db.prepare('SELECT id FROM shops WHERE user_id = ?').get(req.user.id);
  if (!shop) return res.status(404).json({ success: false, message: '店铺不存在' });

  const { status, page = 1, limit = 20 } = req.query;
  let where = ['oi.shop_id = ?'];
  let params = [shop.id];

  if (status === 'paid') { where.push('o.order_status = \'pending\''); }
  else if (status === 'shipped') { where.push('o.order_status = \'shipped\''); }
  else if (status === 'completed') { where.push('o.order_status = \'completed\''); }

  const whereStr = where.join(' AND ');
  const orders = db.prepare(`
    SELECT DISTINCT o.*, a.receiver_name, a.phone, a.province, a.city, a.district, a.detail
    FROM orders o JOIN order_items oi ON oi.order_id = o.id
    LEFT JOIN addresses a ON a.id = o.address_id
    WHERE ${whereStr} ORDER BY o.created_at DESC LIMIT ? OFFSET ?
  `).all([...params, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)]);

  const ordersWithItems = orders.map(order => {
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ? AND shop_id = ?').all(order.id, shop.id);
    return { ...order, items };
  });

  res.json({ success: true, data: ordersWithItems });
});

// Merchant: Ship order
router.put('/:id/ship', authMiddleware(['merchant']), (req, res) => {
  const shop = db.prepare('SELECT id FROM shops WHERE user_id = ?').get(req.user.id);
  const { logistics_company, tracking_no } = req.body;
  const order = db.prepare(`
    SELECT o.* FROM orders o JOIN order_items oi ON oi.order_id = o.id
    WHERE o.id = ? AND oi.shop_id = ?
  `).get(req.params.id, shop?.id);

  if (!order) return res.status(404).json({ success: false, message: '订单不存在' });
  if (order.order_status !== 'paid') return res.status(400).json({ success: false, message: '订单状态不允许发货' });

  db.prepare(`UPDATE orders SET order_status = 'shipped', shipped_at = CURRENT_TIMESTAMP, logistics_company = ?, tracking_no = ? WHERE id = ?`)
    .run(logistics_company || '', tracking_no || '', req.params.id);

  res.json({ success: true, message: '发货成功' });
});

// Merchant: Get stats for dashboard
router.get('/merchant/stats', authMiddleware(['merchant']), (req, res) => {
  const shop = db.prepare('SELECT id FROM shops WHERE user_id = ?').get(req.user.id);
  if (!shop) return res.status(404).json({ success: false, message: '店铺不存在' });

  // Today's revenue
  const today = new Date().toISOString().split('T')[0];
  const todayRevenue = db.prepare(`
    SELECT COALESCE(SUM(CAST(oi.subtotal AS REAL)), 0) as amount
    FROM orders o JOIN order_items oi ON oi.order_id = o.id
    WHERE oi.shop_id = ? AND o.payment_status = 'paid' AND DATE(o.created_at) = ?
  `).get(shop.id, today);

  // Monthly revenue
  const monthStart = today.substring(0, 7) + '-01';
  const monthRevenue = db.prepare(`
    SELECT COALESCE(SUM(CAST(oi.subtotal AS REAL)), 0) as amount
    FROM orders o JOIN order_items oi ON oi.order_id = o.id
    WHERE oi.shop_id = ? AND o.payment_status = 'paid' AND o.created_at >= ?
  `).get(shop.id, monthStart);

  // Pending orders count
  const pendingOrders = db.prepare(`
    SELECT COUNT(DISTINCT o.id) as count
    FROM orders o JOIN order_items oi ON oi.order_id = o.id
    WHERE oi.shop_id = ? AND o.order_status = 'pending' AND o.payment_status = 'paid'
  `).get(shop.id);

  // Total orders count
  const totalOrders = db.prepare(`
    SELECT COUNT(DISTINCT o.id) as count
    FROM orders o JOIN order_items oi ON oi.order_id = o.id
    WHERE oi.shop_id = ? AND o.payment_status = 'paid'
  `).get(shop.id);

  // Recent orders
  const recentOrders = db.prepare(`
    SELECT DISTINCT o.* FROM orders o
    JOIN order_items oi ON oi.order_id = o.id
    WHERE oi.shop_id = ? AND o.payment_status = 'paid'
    ORDER BY o.created_at DESC LIMIT 5
  `).all(shop.id);

  res.json({
    success: true,
    data: {
      todayRevenue: parseFloat(todayRevenue?.amount || 0),
      monthRevenue: parseFloat(monthRevenue?.amount || 0),
      pendingOrders: pendingOrders?.count || 0,
      totalOrders: totalOrders?.count || 0,
      recentOrders
    }
  });
});

// Admin: List all orders
router.get('/admin/list', authMiddleware(['admin']), (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  let where = [];
  let params = [];

  if (status) {
    if (status === 'paid') where.push('o.order_status = \'pending\'');
    else { where.push(`o.order_status = ?`); params.push(status); }
  }

  const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const orders = db.prepare(`
    SELECT o.*, u.nickname as buyer_name, a.receiver_name, a.phone,
      (SELECT s.shop_name FROM shops s JOIN order_items oi ON oi.shop_id = s.id WHERE oi.order_id = o.id LIMIT 1) as shop_name
    FROM orders o LEFT JOIN users u ON u.id = o.user_id LEFT JOIN addresses a ON a.id = o.address_id
    ${whereStr} ORDER BY o.created_at DESC LIMIT ? OFFSET ?
  `).all([...params, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)]);

  const { total } = db.prepare(`SELECT COUNT(*) as total FROM orders o ${whereStr}`).get(params);

  // Attach items for each order
  const ordersWithItems = orders.map(order => {
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    return { ...order, items };
  });

  res.json({ success: true, data: { orders: ordersWithItems, pagination: { total, page: parseInt(page), limit: parseInt(limit) } } });
});

module.exports = router;
