const db = require('./config/database');

console.log('🗄️  Initializing CryptoMall Database...\n');

db.exec(`
-- ==================== USERS TABLE ====================
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'merchant', 'admin')),
  nickname TEXT,
  avatar TEXT,
  phone TEXT,
  wallet_address TEXT,
  status TEXT DEFAULT 'active' CHECK(status IN ('active', 'frozen', 'pending')),
  email_verified INTEGER DEFAULT 0,
  referral_code TEXT UNIQUE,
  referred_by TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ==================== SHOPS TABLE ====================
CREATE TABLE IF NOT EXISTS shops (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  shop_name TEXT NOT NULL,
  shop_logo TEXT,
  shop_banner TEXT,
  description TEXT,
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'disabled')),
  reject_reason TEXT,
  notice TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ==================== CATEGORIES TABLE ====================
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  icon TEXT,
  parent_id INTEGER,
  sort_order INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK(status IN ('active', 'hidden')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_id) REFERENCES categories(id)
);

-- ==================== PRODUCTS TABLE ====================
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL,
  category_id INTEGER,
  name TEXT NOT NULL,
  description TEXT,
  price TEXT NOT NULL,
  original_price TEXT,
  stock INTEGER DEFAULT 0,
  sales INTEGER DEFAULT 0,
  images TEXT DEFAULT '[]',
  specs TEXT DEFAULT '[]',
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'offline')),
  reject_reason TEXT,
  is_featured INTEGER DEFAULT 0,
  weight REAL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (shop_id) REFERENCES shops(id),
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- ==================== ADDRESSES TABLE ====================
CREATE TABLE IF NOT EXISTS addresses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  receiver_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  province TEXT NOT NULL,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  detail TEXT NOT NULL,
  is_default INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ==================== CART TABLE ====================
CREATE TABLE IF NOT EXISTS cart (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity INTEGER DEFAULT 1,
  spec TEXT DEFAULT '{}',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- ==================== ORDERS TABLE ====================
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT UNIQUE NOT NULL,
  user_id INTEGER NOT NULL,
  address_id INTEGER,
  total_amount TEXT NOT NULL,
  freight TEXT DEFAULT '0',
  commission TEXT DEFAULT '0',
  shop_amount TEXT DEFAULT '0',
  payment_method TEXT NOT NULL CHECK(payment_method IN ('USDT', 'ETH', 'BTC', 'TRX')),
  payment_status TEXT DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid', 'paid', 'refunded', 'partial_refund')),
  order_status TEXT DEFAULT 'pending' CHECK(order_status IN ('pending', 'paid', 'shipped', 'delivered', 'completed', 'cancelled', 'refunding')),
  payment_tx_hash TEXT,
  payment_confirmed_at DATETIME,
  shipped_at DATETIME,
  delivered_at DATETIME,
  completed_at DATETIME,
  logistics_company TEXT,
  tracking_no TEXT,
  note TEXT,
  referral_code TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (address_id) REFERENCES addresses(id)
);

-- ==================== ORDER ITEMS TABLE ====================
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  shop_id INTEGER NOT NULL,
  product_name TEXT NOT NULL,
  product_image TEXT,
  price TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  specs TEXT DEFAULT '{}',
  subtotal TEXT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (shop_id) REFERENCES shops(id)
);

-- ==================== REVIEWS TABLE ====================
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  shop_id INTEGER NOT NULL,
  rating INTEGER DEFAULT 5,
  content TEXT,
  images TEXT DEFAULT '[]',
  status TEXT DEFAULT 'show' CHECK(status IN ('show', 'hidden')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (shop_id) REFERENCES shops(id)
);

-- ==================== WALLETS TABLE ====================
CREATE TABLE IF NOT EXISTS wallets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  currency TEXT NOT NULL CHECK(currency IN ('USDT', 'ETH', 'BTC', 'TRX')),
  balance TEXT DEFAULT '0',
  locked_balance TEXT DEFAULT '0',
  address TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ==================== WITHDRAWALS TABLE ====================
CREATE TABLE IF NOT EXISTS withdrawals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  amount TEXT NOT NULL,
  fee TEXT DEFAULT '0',
  actual_amount TEXT NOT NULL,
  currency TEXT NOT NULL,
  to_address TEXT NOT NULL,
  tx_hash TEXT,
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'processing', 'completed', 'rejected')),
  note TEXT,
  processed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ==================== COMMISSIONS TABLE ====================
CREATE TABLE IF NOT EXISTS commissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  order_id INTEGER,
  amount TEXT NOT NULL,
  currency TEXT DEFAULT 'USDT',
  type TEXT DEFAULT 'referral' CHECK(type IN ('referral', 'platform')),
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'settled', 'cancelled')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- ==================== BANNERS TABLE ====================
CREATE TABLE IF NOT EXISTS banners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  image TEXT NOT NULL,
  link_type TEXT CHECK(link_type IN ('product', 'category', 'url', 'none')),
  link_value TEXT,
  sort_order INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active' CHECK(status IN ('active', 'hidden')),
  start_time DATETIME,
  end_time DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ==================== ACTIVITIES TABLE ====================
CREATE TABLE IF NOT EXISTS activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT CHECK(type IN ('discount', 'reduce', 'coupon')),
  config TEXT DEFAULT '{}',
  status TEXT DEFAULT 'active' CHECK(status IN ('active', 'paused', 'ended')),
  start_time DATETIME,
  end_time DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ==================== COUPONS TABLE ====================
CREATE TABLE IF NOT EXISTS coupons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  activity_id INTEGER,
  code TEXT UNIQUE,
  type TEXT CHECK(type IN ('discount', 'reduce')),
  value TEXT NOT NULL,
  min_amount TEXT DEFAULT '0',
  used INTEGER DEFAULT 0,
  status TEXT DEFAULT 'unused' CHECK(status IN ('unused', 'used', 'expired')),
  expired_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (activity_id) REFERENCES activities(id)
);

-- ==================== PLATFORM CONFIG TABLE ====================
CREATE TABLE IF NOT EXISTS platform_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT UNIQUE NOT NULL,
  value TEXT,
  description TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ==================== NOTIFICATIONS TABLE ====================
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  type TEXT DEFAULT 'system',
  is_read INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ==================== FINANCE LOGS TABLE ====================
CREATE TABLE IF NOT EXISTS finance_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  shop_id INTEGER,
  order_id INTEGER,
  type TEXT NOT NULL CHECK(type IN ('income', 'expense', 'withdraw', 'commission', 'platform_fee')),
  amount TEXT NOT NULL,
  currency TEXT DEFAULT 'USDT',
  balance_before TEXT,
  balance_after TEXT,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ==================== OPERATIONS LOG ====================
CREATE TABLE IF NOT EXISTS operations_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id INTEGER,
  detail TEXT,
  ip TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_products_shop ON products(shop_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_no ON orders(order_no);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_commissions_user ON commissions(user_id);
CREATE INDEX IF NOT EXISTS idx_withdrawals_user ON withdrawals(user_id);
CREATE INDEX IF NOT EXISTS idx_finance_logs_user ON finance_logs(user_id);
`);

// Seed initial data
console.log('📦 Seeding initial data...');

// Insert platform config
const insertConfig = db.prepare(`INSERT OR IGNORE INTO platform_config (key, value, description) VALUES (?, ?, ?)`);
const configs = [
  ['platform_name', 'CryptoMall', '平台名称'],
  ['platform_logo', '/logo.png', '平台 Logo'],
  ['platform_commission_rate', '3', '平台抽成比例(%)'],
  ['withdrawal_fee_rate', '1', '提现手续费率(%)'],
  ['referral_commission_rate', '5', '推广佣金比例(%)'],
  ['contact_email', 'support@cryptomall.io', '联系邮箱'],
  ['contact_phone', '+86 400-888-9999', '联系电话'],
  ['min_withdraw_amount', '10', '最低提现金额(USDT)'],
  ['usdt_contract_address', '0xdAC17F958D2ee523a2206206994597C13D831ec7', 'USDT合约地址'],
];
configs.forEach(c => insertConfig.run(c[0], c[1], c[2]));

// Insert categories
const insertCategory = db.prepare(`INSERT OR IGNORE INTO categories (id, name, icon, parent_id, sort_order) VALUES (?, ?, ?, ?, ?)`);
const categories = [
  [1, '数码电子', '📱', null, 1],
  [2, '服装鞋包', '👗', null, 2],
  [3, '美妆护肤', '💄', null, 3],
  [4, '食品生鲜', '🍎', null, 4],
  [5, '家居生活', '🏠', null, 5],
  [6, '运动户外', '⚽', null, 6],
  [7, '图书文具', '📚', null, 7],
  [8, '珠宝钟表', '💎', null, 8],
];
categories.forEach(c => insertCategory.run(c[0], c[1], c[2], c[3], c[4]));

// Insert sub-categories
const subCategories = [
  [9, '手机通讯', '📱', 1, 1],
  [10, '电脑办公', '💻', 1, 2],
  [11, '数码配件', '🎧', 1, 3],
  [12, '女装', '👗', 2, 1],
  [13, '男裝', '👔', 2, 2],
  [14, '箱包', '👜', 2, 3],
  [15, '面部护肤', '✨', 3, 1],
  [16, '彩妆', '💄', 3, 2],
];
subCategories.forEach(c => insertCategory.run(c[0], c[1], c[2], c[3], c[4]));

// Insert admin user (password: admin123)
const bcrypt = require('bcrypt');
const adminPassword = bcrypt.hashSync('admin123', 10);
const insertUser = db.prepare(`INSERT OR IGNORE INTO users (id, email, password, role, nickname, status, email_verified) VALUES (?, ?, ?, ?, ?, ?, ?)`);
insertUser.run(1, 'admin@cryptomall.io', adminPassword, 'admin', '平台管理员', 'active', 1);

// Insert banners
const insertBanner = db.prepare(`INSERT OR IGNORE INTO banners (id, title, image, link_type, link_value, sort_order, status) VALUES (?, ?, ?, ?, ?, ?, ?)`);
const banners = [
  [1, '欢迎来到 CryptoMall', 'https://picsum.photos/800/400?random=1', 'none', null, 1, 'active'],
  [2, '新人专享 10% 折扣', 'https://picsum.photos/800/400?random=2', 'none', null, 2, 'active'],
  [3, '加密支付 安全无忧', 'https://picsum.photos/800/400?random=3', 'none', null, 3, 'active'],
];
banners.forEach(b => insertBanner.run(b[0], b[1], b[2], b[3], b[4], b[5], b[6]));

// Insert demo merchant
const merchantPassword = bcrypt.hashSync('merchant123', 10);
const insertMerchant = db.prepare(`INSERT OR IGNORE INTO users (id, email, password, role, nickname, status, email_verified) VALUES (?, ?, ?, ?, ?, ?, ?)`);
insertMerchant.run(2, 'merchant@cryptomall.io', merchantPassword, 'merchant', '官方旗舰店', 'active', 1);

// Insert demo shop
const insertShop = db.prepare(`INSERT OR IGNORE INTO shops (id, user_id, shop_name, description, status) VALUES (?, ?, ?, ?, ?)`);
insertShop.run(1, 2, '官方旗舰店', '官方自营店铺，品质保障', 'approved');

// Insert demo products
const insertProduct = db.prepare(`INSERT OR IGNORE INTO products (id, shop_id, category_id, name, description, price, original_price, stock, sales, images, status, is_featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
const products = [
  [1, 1, 9, 'iPhone 15 Pro Max 256G', '全新 iPhone 15 Pro Max，A17 Pro 芯片，钛金属设计', '999.00', '1099.00', 50, 128, JSON.stringify(['https://picsum.photos/600/600?random=10', 'https://picsum.photos/600/600?random=11']), 'approved', 1],
  [2, 1, 10, 'MacBook Pro 14寸 M3', 'Apple M3 Pro 芯片，18GB 内存，512GB SSD', '1499.00', '1699.00', 30, 86, JSON.stringify(['https://picsum.photos/600/600?random=12', 'https://picsum.photos/600/600?random=13']), 'approved', 1],
  [3, 1, 11, 'AirPods Pro 2代', '主动降噪，自适应音频，个性化空间音频', '199.00', '249.00', 200, 342, JSON.stringify(['https://picsum.photos/600/600?random=14']), 'approved', 0],
  [4, 1, 15, 'SK-II 护肤精华套装', '神仙水+小灯泡+大红瓶，焕亮肌肤', '899.00', '1199.00', 80, 67, JSON.stringify(['https://picsum.photos/600/600?random=15']), 'approved', 1],
  [5, 1, 1, '三星 Galaxy S24 Ultra', 'AI 手机，2亿像素，钛金属边框', '899.00', '999.00', 45, 54, JSON.stringify(['https://picsum.photos/600/600?random=16']), 'approved', 0],
  [6, 1, 4, '阳澄湖大闸蟹礼券', '公4两/母3两，各4只，共8只', '388.00', '488.00', 100, 230, JSON.stringify(['https://picsum.photos/600/600?random=17']), 'approved', 1],
  [7, 1, 5, '戴森 V15 吸尘器', '智能无绳吸尘器，激光探测微尘', '499.00', '599.00', 25, 42, JSON.stringify(['https://picsum.photos/600/600?random=18']), 'approved', 0],
  [8, 1, 6, 'Nike Air Jordan 1 Retro', '经典复古篮球鞋，OG 配色', '1299.00', '1499.00', 60, 180, JSON.stringify(['https://picsum.photos/600/600?random=19']), 'approved', 1],
];
products.forEach(p => insertProduct.run(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9], p[10], p[11]));

// Insert demo user
const userPassword = bcrypt.hashSync('user123', 10);
insertMerchant.run(3, 'user@cryptomall.io', userPassword, 'user', '测试用户', 'active', 1);

// Insert demo wallet
const insertWallet = db.prepare(`INSERT OR IGNORE INTO wallets (user_id, currency, balance, address) VALUES (?, ?, ?, ?)`);
insertWallet.run(2, 'USDT', '1000.00', '0xMerchantWallet123456789ABCDEF');
insertWallet.run(2, 'ETH', '5.00', '0xMerchantWallet123456789ABCDEF');
insertWallet.run(3, 'USDT', '500.00', '0xUserWallet123456789ABCDEF');

console.log('✅ Database initialized successfully!');
console.log('');
console.log('📋 Demo accounts:');
console.log('   Admin:    admin@cryptomall.io / admin123');
console.log('   Merchant: merchant@cryptomall.io / merchant123');
console.log('   User:     user@cryptomall.io / user123');
console.log('');
console.log('🗄️  Database path:', db.prepare('PRAGMA database_list').get().file);
