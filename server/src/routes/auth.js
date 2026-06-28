const express = require('express');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { generateToken, generateReferralCode, authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.post('/register', [
  body('email').isEmail().withMessage('请输入有效的邮箱'),
  body('password').isLength({ min: 6 }).withMessage('密码至少6位'),
  body('role').isIn(['user', 'merchant']).withMessage('角色错误'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password, role, nickname, referral_code } = req.body;

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get([email]);
    if (existing) {
      return res.status(400).json({ success: false, message: '该邮箱已注册' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userReferralCode = generateReferralCode();

    const result = db.prepare(`
      INSERT INTO users (email, password_hash, role, nickname, referral_code, referred_by, email_verified)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `).run(email, hashedPassword, role, nickname || email.split('@')[0], userReferralCode, referral_code || null);

    if (role === 'merchant') {
      db.prepare(`INSERT INTO shops (user_id, shop_name, description, status) VALUES (?, ?, ?, 'pending')`)
        .run(result.lastInsertRowid, nickname || email.split('@')[0] + '的店铺', '商家入驻中，等待平台审核');
    }

    db.prepare(`INSERT INTO wallets (user_id, currency, balance) VALUES (?, 'USDT', '0')`).run(result.lastInsertRowid);

    if (referral_code) {
      const referrer = db.prepare('SELECT id FROM users WHERE referral_code = ?').get([referral_code]);
      if (referrer) {
        db.prepare(`INSERT INTO commissions (user_id, amount, type, status) VALUES (?, ?, 'referral', 'settled')`)
          .run(referrer.id, '5.00');
      }
    }

    const { token, refreshToken } = generateToken(result.lastInsertRowid, role);

    res.status(201).json({
      success: true,
      message: '注册成功',
      data: {
        token,
        refreshToken,
        user: {
          id: result.lastInsertRowid,
          email,
          role,
          nickname: nickname || email.split('@')[0],
          referral_code: userReferralCode
        }
      }
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ success: false, message: '注册失败' });
  }
});

router.post('/login', [
  body('email').isEmail(),
  body('password').notEmpty(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get([email]);
    if (!user) {
      return res.status(401).json({ success: false, message: '邮箱或密码错误' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ success: false, message: '邮箱或密码错误' });
    }

    if (user.status === 'frozen') {
      return res.status(403).json({ success: false, message: '账户已被冻结' });
    }

    const { token, refreshToken } = generateToken(user.id, user.role);

    res.json({
      success: true,
      message: '登录成功',
      data: {
        token,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          nickname: user.nickname,
          avatar: user.avatar,
          referral_code: user.referral_code,
          wallet_address: user.wallet_address
        }
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: '登录失败' });
  }
});

router.post('/refresh', (req, res) => {
  try {
    const { refreshToken: rt } = req.body;
    if (!rt) return res.status(400).json({ success: false, message: '缺少 refresh token' });

    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(rt, process.env.JWT_REFRESH_SECRET || 'refresh_secret');

    if (decoded.type !== 'refresh') {
      return res.status(401).json({ success: false, message: '无效的 refresh token' });
    }

    const { token, refreshToken: newRt } = generateToken(decoded.userId, decoded.role);
    res.json({ success: true, data: { token, refreshToken: newRt } });
  } catch (err) {
    res.status(401).json({ success: false, message: 'Refresh token 无效或已过期' });
  }
});

router.get('/me', authMiddleware(), (req, res) => {
  const user = db.prepare(`
    SELECT u.id, u.email, u.role, u.nickname, u.phone, u.wallet_address, u.referral_code, u.created_at,
      s.id as shop_id, s.shop_name, s.status as shop_status
    FROM users u
    LEFT JOIN shops s ON s.user_id = u.id
    WHERE u.id = ?
  `).get([req.user.id]);

  res.json({ success: true, data: user });
});

router.put('/profile', authMiddleware(), (req, res) => {
  try {
    const { nickname, phone, avatar } = req.body;
    db.prepare(`UPDATE users SET nickname = COALESCE(?, nickname), phone = COALESCE(?, phone), avatar = COALESCE(?, avatar), updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .run(nickname, phone, avatar, req.user.id);
    res.json({ success: true, message: '资料更新成功' });
  } catch (err) {
    res.status(500).json({ success: false, message: '更新失败' });
  }
});

router.put('/wallet', authMiddleware(), (req, res) => {
  try {
    const { wallet_address } = req.body;
    if (!wallet_address) return res.status(400).json({ success: false, message: '钱包地址不能为空' });

    db.prepare(`UPDATE users SET wallet_address = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .run(wallet_address, req.user.id);

    db.prepare(`INSERT OR REPLACE INTO wallets (user_id, currency, address) VALUES (?, 'USDT', ?)`)
      .run(req.user.id, wallet_address);

    res.json({ success: true, message: '钱包地址绑定成功' });
  } catch (err) {
    res.status(500).json({ success: false, message: '绑定失败' });
  }
});

router.put('/password', authMiddleware(), async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get([req.user.id]);

    const valid = await bcrypt.compare(oldPassword, user.password_hash);
    if (!valid) return res.status(400).json({ success: false, message: '原密码错误' });

    const hashed = await bcrypt.hash(newPassword, 10);
    db.prepare(`UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`)
      .run(hashed, req.user.id);

    res.json({ success: true, message: '密码修改成功' });
  } catch (err) {
    res.status(500).json({ success: false, message: '修改失败' });
  }
});

module.exports = router;
