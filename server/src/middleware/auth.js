const jwt = require('jsonwebtoken');
const db = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'crypto_mall_secret';

const authMiddleware = (roles = []) => {
  return (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: '未登录或 Token 缺失' });
      }

      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);

      const user = db.prepare('SELECT id, email, role, nickname, status, wallet_address FROM users WHERE id = ?').get([decoded.userId]);

      if (!user) {
        return res.status(401).json({ success: false, message: '用户不存在' });
      }

      if (user.status === 'frozen') {
        return res.status(403).json({ success: false, message: '账户已被冻结' });
      }

      if (roles.length > 0 && !roles.includes(user.role)) {
        return res.status(403).json({ success: false, message: '权限不足' });
      }

      req.user = user;
      next();
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, message: 'Token 已过期，请重新登录' });
      }
      return res.status(401).json({ success: false, message: '无效的 Token' });
    }
  };
};

// Generate token
const generateToken = (userId, role) => {
  const token = jwt.sign(
    { userId, role },
    JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
  const refreshToken = jwt.sign(
    { userId, role, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET || 'refresh_secret',
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }
  );
  return { token, refreshToken };
};

// Generate referral code
const generateReferralCode = () => {
  return 'CM' + Math.random().toString(36).substring(2, 8).toUpperCase();
};

module.exports = { authMiddleware, generateToken, generateReferralCode };
