require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const shopRoutes = require('./routes/shops');
const categoryRoutes = require('./routes/categories');
const financeRoutes = require('./routes/finance');
const adminRoutes = require('./routes/admin');
const bannerRoutes = require('./routes/banners');
const uploadRoutes = require('./routes/upload');
const walletRoutes = require('./routes/wallet');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files for uploads
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}
app.use('/uploads', express.static(uploadDir));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/wallet', walletRoutes);

// 兼容前端无 /api 前缀的路径（Vite proxy 后直连）
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/products', productRoutes);
app.use('/orders', orderRoutes);
app.use('/shops', shopRoutes);
app.use('/categories', categoryRoutes);
app.use('/finance', financeRoutes);
app.use('/admin', adminRoutes);
app.use('/banners', bannerRoutes);
app.use('/upload', uploadRoutes);
app.use('/wallet', walletRoutes);

// 前端路径兼容：/merchant/* → shopRoutes
app.use('/merchant', shopRoutes);
// 前端路径兼容：/merchant/orders → orders merchant list
// (前端实际用的是 /merchant/orders，后端是 /orders/merchant/list，需加 rewrite 或改前端)
// 此处加 /merchant/orders → ordersRoutes 的 /merchant/list

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', time: new Date().toISOString(), version: '1.0.0' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err.message);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal server error' });
});

// 前端静态文件服务（已禁用 - 前后端分离部署）
// const distPath = path.join(__dirname, '../../client/dist');
// if (fs.existsSync(distPath)) {
//   app.use('/cryptomall', express.static(distPath));
//   app.get('/cryptomall/*', (req, res) => {
//     res.sendFile(path.join(distPath, 'index.html'));
//   });
//   console.log('✓ Serving frontend from', distPath);
// }

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found' });
});

async function startServer() {
  try {
    const dbModule = require('./config/database');
    await dbModule.initDatabase();
    console.log('✓ Database ready');

    const db = require('./config/database');
    initTables(db);

    app.listen(PORT, () => {
      console.log(`\n🚀 CryptoMall Server running on http://localhost:${PORT}`);
      console.log(`📦 API Base: http://localhost:${PORT}/api\n`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err.message);
    process.exit(1);
  }
}

async function initTables(db) {
  const { v4: uuidv4 } = require('uuid');
  const bcrypt = require('bcrypt');

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      nickname TEXT,
      role TEXT DEFAULT 'user',
      wallet_address TEXT,
      referral_code TEXT,
      referral_by TEXT,
      status TEXT DEFAULT 'active',
      phone TEXT,
      avatar TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  // Add missing columns to existing tables
  try { db.run(`ALTER TABLE users ADD COLUMN phone TEXT`); } catch(e) { /* ignore if exists */ }
  try { db.run(`ALTER TABLE users ADD COLUMN avatar TEXT`); } catch(e) { /* ignore if exists */ }
  try { db.run(`ALTER TABLE shops ADD COLUMN shop_banner TEXT`); } catch(e) { /* ignore if exists */ }

  db.run(`
    CREATE TABLE IF NOT EXISTS addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      receiver_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      province TEXT NOT NULL,
      city TEXT NOT NULL,
      district TEXT,
      detail TEXT NOT NULL,
      is_default INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      icon TEXT,
      parent_id INTEGER,
      sort INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS shops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      shop_name TEXT NOT NULL,
      shop_logo TEXT,
      description TEXT,
      notice TEXT,
      status TEXT DEFAULT 'pending',
      reject_reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL,
      category_id INTEGER,
      name TEXT NOT NULL,
      description TEXT,
      price TEXT NOT NULL,
      original_price TEXT,
      images TEXT DEFAULT '[]',
      stock INTEGER DEFAULT 0,
      sales INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      reject_reason TEXT,
      is_featured INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shop_id) REFERENCES shops(id),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_no TEXT UNIQUE NOT NULL,
      user_id INTEGER NOT NULL,
      shop_id INTEGER NOT NULL,
      address_id INTEGER NOT NULL,
      total_amount TEXT NOT NULL,
      commission TEXT DEFAULT '0',
      shop_amount TEXT DEFAULT '0',
      payment_method TEXT DEFAULT 'USDT',
      payment_tx_hash TEXT,
      payment_status TEXT DEFAULT 'unpaid',
      logistics_company TEXT,
      tracking_no TEXT,
      order_status TEXT DEFAULT 'unpaid',
      note TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (shop_id) REFERENCES shops(id),
      FOREIGN KEY (address_id) REFERENCES addresses(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      product_image TEXT,
      quantity INTEGER NOT NULL,
      price TEXT NOT NULL,
      subtotal TEXT NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER,
      product_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      rating INTEGER NOT NULL,
      content TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS finance_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      amount TEXT NOT NULL,
      description TEXT,
      order_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shop_id) REFERENCES shops(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS withdrawals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL,
      amount TEXT NOT NULL,
      fee TEXT NOT NULL,
      actual_amount TEXT NOT NULL,
      to_address TEXT NOT NULL,
      tx_hash TEXT,
      status TEXT DEFAULT 'pending',
      reject_reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (shop_id) REFERENCES shops(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      image TEXT NOT NULL,
      link TEXT,
      sort INTEGER DEFAULT 0,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS config (
      key TEXT PRIMARY KEY,
      value TEXT
    )
  `);

  // Check if demo data exists
  const existingUser = db.prepare("SELECT id FROM users LIMIT 1").get();
  if (!existingUser) {
    console.log('  📦 Initializing demo data...');
    await seedDemoData(db);
  }

  console.log('✓ Database tables ready');
}

async function seedDemoData(db) {
  const bcrypt = require('bcrypt');
  const { v4: uuidv4 } = require('uuid');

  // Admin
  const adminHash = await bcrypt.hash('admin123', 10);
  db.run("INSERT INTO users (email, password_hash, nickname, role) VALUES (?, ?, ?, ?)",
    ['admin@cryptomall.io', adminHash, '系统管理员', 'admin']);
  const adminId = db.get("SELECT last_insert_rowid() as id")?.id || 1;

  // Merchant
  const merchantHash = await bcrypt.hash('merchant123', 10);
  db.run("INSERT INTO users (email, password_hash, nickname, role) VALUES (?, ?, ?, ?)",
    ['merchant@cryptomall.io', merchantHash, '旗舰店商家', 'merchant']);
  const merchantId = db.get("SELECT last_insert_rowid() as id")?.id || 2;

  // Merchant shop
  db.run(`INSERT INTO shops (user_id, shop_name, description, status) VALUES (?, ?, ?, ?)`,
    [merchantId, '全球数码旗舰店', '专注高端数码产品的跨境电商', 'approved']);
  const shopId = db.get("SELECT last_insert_rowid() as id")?.id || 1;

  // User
  const userHash = await bcrypt.hash('user123', 10);
  const userRefCode = 'CM' + uuidv4().replace(/-/g, '').substring(0, 6).toUpperCase();
  db.run("INSERT INTO users (email, password_hash, nickname, role, referral_code) VALUES (?, ?, ?, ?, ?)",
    ['user@cryptomall.io', userHash, '张三', 'user', userRefCode]);
  const userId = db.get("SELECT last_insert_rowid() as id")?.id || 3;

  // Categories
  const cats = [
    { name: '数码电子', icon: '📱', id: 1 }, { name: '服饰鞋包', icon: '👗', id: 2 },
    { name: '美妆护肤', icon: '💄', id: 3 }, { name: '食品生鲜', icon: '🍎', id: 4 },
    { name: '家居生活', icon: '🏠', id: 5 }, { name: '运动户外', icon: '⚽', id: 6 },
    { name: '图书文具', icon: '📚', id: 7 }, { name: '奢侈品', icon: '💎', id: 8 },
  ];
  cats.forEach(c => db.run("INSERT INTO categories (name, icon) VALUES (?, ?)", [c.name, c.icon]));

  // Products
  const products = [
    { name: 'iPhone 15 Pro Max 256GB', desc: '全新国行，钛金属设计，A17 Pro芯片', price: '899.00', orig: '999.00', stock: 50, cat: 1, featured: 1 },
    { name: 'MacBook Pro 14寸 M3 Pro', desc: 'M3 Pro芯片，18GB内存，512GB固态', price: '1499.00', orig: '1699.00', stock: 30, cat: 1, featured: 1 },
    { name: 'Sony WH-1000XM5 降噪耳机', desc: '行业顶级降噪，30小时续航', price: '299.00', orig: '349.00', stock: 80, cat: 1, featured: 0 },
    { name: 'Nike Air Jordan 1 Retro High', desc: '经典复刻，黑红配色，限量发售', price: '159.00', orig: '199.00', stock: 120, cat: 2, featured: 1 },
    { name: 'SK-II 护肤精华露 230ml', desc: '神仙水，护肤精华露，焕亮肌肤', price: '199.00', orig: '249.00', stock: 60, cat: 3, featured: 1 },
    { name: '戴森 Dyson V15 吸尘器', desc: '智能无绳吸尘器，激光探测微尘', price: '459.00', orig: '549.00', stock: 25, cat: 5, featured: 0 },
    { name: '阳澄湖大闸蟹礼券 4两10只', desc: '正宗阳澄湖大闸蟹，蟹卡全国通兑', price: '288.00', orig: '328.00', stock: 200, cat: 4, featured: 1 },
    { name: 'Louis Vuitton Neverfull 中号', desc: '经典老花购物袋，奢侈品手袋', price: '1280.00', orig: '1480.00', stock: 10, cat: 8, featured: 1 },
  ];

  products.forEach(p => {
    db.run(`INSERT INTO products (shop_id, category_id, name, description, price, original_price, stock, is_featured, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [shopId, p.cat, p.name, p.desc, p.price, p.orig, p.stock, p.featured, 'approved']);
  });

  // Banners
  const banners = [
    { title: '新用户首单立减 20 USDT', link: '/user', sort: 0 },
    { title: 'iPhone 15 系列限时优惠', link: '/user/category?cat=1', sort: 1 },
    { title: '奢品专区 全场 8 折起', link: '/user/category?cat=8', sort: 2 },
  ];
  banners.forEach((b, i) => {
    db.run("INSERT INTO banners (title, image, link, sort) VALUES (?, ?, ?, ?)",
      [b.title, `https://picsum.photos/seed/crypto${i}/800/400`, b.link, b.sort]);
  });

  // Default address for user
  db.run(`INSERT INTO addresses (user_id, receiver_name, phone, province, city, district, detail, is_default)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [userId, '张三', '138****8888', '北京市', '北京市', '朝阳区', '建国路88号SOHO现代城', 1]);

  // Config
  db.run("INSERT OR IGNORE INTO config (key, value) VALUES ('platform_commission_rate', '3')");
  db.run("INSERT OR IGNORE INTO config (key, value) VALUES ('platform_fee_withdraw_rate', '1')");
  db.run("INSERT OR IGNORE INTO config (key, value) VALUES ('min_withdraw_amount', '10')");
  db.run("INSERT OR IGNORE INTO config (key, value) VALUES ('platform_name', 'CryptoMall')");

  console.log('  ✅ Demo data seeded');
}

startServer();
