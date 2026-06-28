const express = require('express');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Merchant: Wallet balance
router.get('/balance', authMiddleware(['merchant']), (req, res) => {
  const shop = db.prepare('SELECT id FROM shops WHERE user_id = ?').get(req.user.id);
  if (!shop) return res.status(404).json({ success: false, message: '店铺不存在' });

  const wallet = db.prepare('SELECT * FROM wallets WHERE user_id = ? AND currency = "USDT"').get(req.user.id);
  const totalIncome = db.prepare(`SELECT COALESCE(SUM(CAST(amount AS REAL)), 0) as total FROM finance_logs WHERE shop_id = ? AND type = 'income'`).get(shop.id);
  const totalPlatformFee = db.prepare(`SELECT COALESCE(SUM(CAST(amount AS REAL)), 0) as total FROM finance_logs WHERE shop_id = ? AND type = 'platform_fee'`).get(shop.id);
  const pendingWithdraw = db.prepare(`SELECT COALESCE(SUM(CAST(actual_amount AS REAL)), 0) as total FROM withdrawals WHERE user_id = ? AND status IN ('pending', 'processing')`).get(req.user.id);

  res.json({
    success: true,
    data: {
      balance: wallet?.balance || '0',
      locked: wallet?.locked_balance || '0',
      total_income: totalIncome.total.toFixed(2),
      total_platform_fee: totalPlatformFee.total.toFixed(2),
      pending_withdraw: pendingWithdraw.total.toFixed(2)
    }
  });
});

// Merchant: Finance log
router.get('/logs', authMiddleware(['merchant']), (req, res) => {
  const shop = db.prepare('SELECT id FROM shops WHERE user_id = ?').get(req.user.id);
  const logs = db.prepare(`SELECT * FROM finance_logs WHERE shop_id = ? ORDER BY created_at DESC LIMIT 100`).all(shop?.id);
  res.json({ success: true, data: logs });
});

// Merchant: Withdraw
router.post('/withdraw', authMiddleware(['merchant']), (req, res) => {
  const { amount, to_address } = req.body;
  if (!amount || parseFloat(amount) <= 0) return res.status(400).json({ success: false, message: '提现金额必须大于0' });
  if (!to_address) return res.status(400).json({ success: false, message: '提现地址必填' });

  const wallet = db.prepare('SELECT balance FROM wallets WHERE user_id = ? AND currency = "USDT"').get(req.user.id);
  const config = db.prepare(`SELECT value FROM platform_config WHERE key = 'withdrawal_fee_rate'`).get();
  const feeRate = parseFloat(config?.value || 1) / 100;
  const fee = (parseFloat(amount) * feeRate).toFixed(2);
  const actualAmount = (parseFloat(amount) - parseFloat(fee)).toFixed(2);

  if (parseFloat(wallet?.balance || 0) < parseFloat(amount)) {
    return res.status(400).json({ success: false, message: '余额不足' });
  }

  const configMin = db.prepare(`SELECT value FROM platform_config WHERE key = 'min_withdraw_amount'`).get();
  if (parseFloat(amount) < parseFloat(configMin?.value || 10)) {
    return res.status(400).json({ success: false, message: `最低提现金额为 ${configMin?.value || 10} USDT` });
  }

  // Lock balance
  db.prepare('UPDATE wallets SET balance = balance - ?, locked_balance = locked_balance + ? WHERE user_id = ?')
    .run(amount, amount, req.user.id);

  // Create withdrawal
  const result = db.prepare(`INSERT INTO withdrawals (user_id, amount, fee, actual_amount, currency, to_address) VALUES (?, ?, ?, ?, 'USDT', ?)`)
    .run(req.user.id, amount, fee, actualAmount, to_address);

  res.status(201).json({ success: true, message: '提现申请已提交', data: { id: result.lastInsertRowid, fee, actual_amount: actualAmount } });
});

// Merchant: Withdraw history
router.get('/withdraw/history', authMiddleware(['merchant']), (req, res) => {
  const history = db.prepare('SELECT * FROM withdrawals WHERE user_id = ? ORDER BY created_at DESC LIMIT 50').all(req.user.id);
  res.json({ success: true, data: history });
});

module.exports = router;
