const express = require('express');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Public: List products with search/filter
router.get('/', (req, res) => {
  try {
    const { keyword, category_id, shop_id, sort = 'latest', page = 1, limit = 20, min_price, max_price, is_featured } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let where = ['p.status = \'approved\'', 's.status = \'approved\''];
    let params = [];

    if (keyword) {
      where.push('(p.name LIKE ? OR p.description LIKE ?)');
      params.push(`%${keyword}%`, `%${keyword}%`);
    }
    if (category_id) {
      where.push('p.category_id = ?');
      params.push(parseInt(category_id));
    }
    if (shop_id) {
      where.push('p.shop_id = ?');
      params.push(parseInt(shop_id));
    }
    if (min_price) {
      where.push('CAST(p.price AS REAL) >= ?');
      params.push(parseFloat(min_price));
    }
    if (max_price) {
      where.push('CAST(p.price AS REAL) <= ?');
      params.push(parseFloat(max_price));
    }
    if (is_featured === '1') {
      where.push('p.is_featured = 1');
    }

    let orderBy = 'p.created_at DESC';
    if (sort === 'price_asc') orderBy = 'CAST(p.price AS REAL) ASC';
    else if (sort === 'price_desc') orderBy = 'CAST(p.price AS REAL) DESC';
    else if (sort === 'sales') orderBy = 'p.sales DESC';

    const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const query = `
      SELECT p.*, s.shop_name, s.shop_logo,
        c.name as category_name
      FROM products p
      JOIN shops s ON s.id = p.shop_id
      LEFT JOIN categories c ON c.id = p.category_id
      ${whereStr}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `;

    const products = db.prepare(query).all([...params, parseInt(limit), offset]);
    
    const countQuery = `
      SELECT COUNT(*) as total FROM products p
      JOIN shops s ON s.id = p.shop_id
      ${whereStr}
    `;
    const { total } = db.prepare(countQuery).get(params);

    const data = products.map(p => ({
      ...p,
      images: JSON.parse(p.images || '[]'),
      specs: JSON.parse(p.specs || '[]')
    }));

    res.json({
      success: true,
      data: {
        products: data,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(total / parseInt(limit))
        }
      }
    });
  } catch (err) {
    console.error('Products error:', err);
    res.status(500).json({ success: false, message: '获取商品列表失败' });
  }
});

// Public: Featured products
router.get('/featured', (req, res) => {
  const products = db.prepare(`
    SELECT p.*, s.shop_name, s.shop_logo
    FROM products p JOIN shops s ON s.id = p.shop_id
    WHERE p.status = 'approved' AND p.is_featured = 1
    ORDER BY p.sales DESC LIMIT 10
  `).all();
  res.json({ success: true, data: products.map(p => ({ ...p, images: JSON.parse(p.images || '[]') })) });
});

// Public: Product detail
router.get('/:id', (req, res) => {
  const product = db.prepare(`
    SELECT p.*, s.id as shop_id, s.shop_name, s.shop_logo, s.shop_banner, s.description as shop_desc, s.status as shop_status,
      c.name as category_name
    FROM products p
    JOIN shops s ON s.id = p.shop_id
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.id = ?
  `).get(req.params.id);

  if (!product) return res.status(404).json({ success: false, message: '商品不存在' });

  const reviews = db.prepare(`
    SELECT r.*, u.nickname, u.avatar FROM reviews r
    JOIN users u ON u.id = r.user_id
    WHERE r.product_id = ? AND r.status = 'show'
    ORDER BY r.created_at DESC LIMIT 20
  `).all(req.params.id);

  res.json({
    success: true,
    data: {
      ...product,
      images: JSON.parse(product.images || '[]'),
      specs: JSON.parse(product.specs || '[]'),
      reviews: reviews.map(r => ({ ...r, images: JSON.parse(r.images || '[]') })),
      review_count: reviews.length,
      avg_rating: reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : 5
    }
  });
});

// Merchant: My products
router.get('/merchant/list', authMiddleware(['merchant']), (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const shop = db.prepare('SELECT id FROM shops WHERE user_id = ?').get(req.user.id);
  if (!shop) return res.status(404).json({ success: false, message: '店铺不存在' });

  let where = ['p.shop_id = ?'];
  let params = [shop.id];

  if (status) {
    where.push('p.status = ?');
    params.push(status);
  }

  const whereStr = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const products = db.prepare(`
    SELECT p.*, c.name as category_name
    FROM products p LEFT JOIN categories c ON c.id = p.category_id
    ${whereStr} ORDER BY p.created_at DESC LIMIT ? OFFSET ?
  `).all([...params, parseInt(limit), (parseInt(page) - 1) * parseInt(limit)]);

  const { total } = db.prepare(`SELECT COUNT(*) as total FROM products p ${whereStr}`).get(params);

  res.json({
    success: true,
    data: {
      products: products.map(p => ({ ...p, images: JSON.parse(p.images || '[]') })),
      pagination: { total, page: parseInt(page), limit: parseInt(limit) }
    }
  });
});

// Merchant: Create product
router.post('/', authMiddleware(['merchant']), (req, res) => {
  try {
    const shop = db.prepare('SELECT id FROM shops WHERE user_id = ? AND status = \'approved\'').get(req.user.id);
    if (!shop) return res.status(403).json({ success: false, message: '店铺未通过审核或不存在' });

    const { name, description, category_id, price, original_price, stock, images, specs, weight } = req.body;
    if (!name || !price || !stock) {
      return res.status(400).json({ success: false, message: '请填写必填项' });
    }

    const result = db.prepare(`
      INSERT INTO products (shop_id, category_id, name, description, price, original_price, stock, images, specs, weight, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `).run(
      shop.id, category_id || null, name, description || '', price,
      original_price || null, stock, JSON.stringify(images || []),
      JSON.stringify(specs || []), weight || 0
    );

    res.status(201).json({ success: true, message: '商品已提交，等待平台审核', data: { id: result.lastInsertRowid } });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(500).json({ success: false, message: '创建商品失败' });
  }
});

// Merchant: Update product
router.put('/:id', authMiddleware(['merchant']), (req, res) => {
  const shop = db.prepare('SELECT id FROM shops WHERE user_id = ?').get(req.user.id);
  if (!shop) return res.status(403).json({ success: false, message: '店铺不存在' });

  const product = db.prepare('SELECT * FROM products WHERE id = ? AND shop_id = ?').get(req.params.id, shop.id);
  if (!product) return res.status(404).json({ success: false, message: '商品不存在' });

  const { name, description, category_id, price, original_price, stock, images, specs, weight } = req.body;

  db.prepare(`
    UPDATE products SET
      name = COALESCE(?, name),
      description = COALESCE(?, description),
      category_id = COALESCE(?, category_id),
      price = COALESCE(?, price),
      original_price = COALESCE(?, original_price),
      stock = COALESCE(?, stock),
      images = COALESCE(?, images),
      specs = COALESCE(?, specs),
      weight = COALESCE(?, weight),
      status = 'pending',
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    name, description, category_id, price, original_price, stock,
    images ? JSON.stringify(images) : null,
    specs ? JSON.stringify(specs) : null,
    weight, req.params.id
  );

  res.json({ success: true, message: '商品已更新，重新提交审核' });
});

// Merchant: Toggle product online/offline
router.put('/:id/status', authMiddleware(['merchant']), (req, res) => {
  const { status } = req.body;
  const shop = db.prepare('SELECT id FROM shops WHERE user_id = ?').get(req.user.id);
  const product = db.prepare('SELECT * FROM products WHERE id = ? AND shop_id = ?').get(req.params.id, shop?.id);
  if (!product) return res.status(404).json({ success: false, message: '商品不存在' });

  if (status === 'offline') {
    db.prepare('UPDATE products SET status = \'offline\' WHERE id = ?').run(req.params.id);
  } else {
    db.prepare('UPDATE products SET status = \'approved\' WHERE id = ?').run(req.params.id);
  }
  res.json({ success: true, message: '状态已更新' });
});

// Merchant: Delete product
router.delete('/:id', authMiddleware(['merchant']), (req, res) => {
  const shop = db.prepare('SELECT id FROM shops WHERE user_id = ?').get(req.user.id);
  db.prepare('DELETE FROM products WHERE id = ? AND shop_id = ?').run(req.params.id, shop?.id);
  res.json({ success: true, message: '商品已删除' });
});

module.exports = router;
