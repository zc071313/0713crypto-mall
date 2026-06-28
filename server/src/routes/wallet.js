const express = require('express');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get user wallets
router.get('/', authMiddleware(), (req, res) => {
  const wallets = db.prepare('SELECT * FROM wallets WHERE user_id = ?').all(req.user.id);
  res.json({ success: true, data: wallets });
});

// Generate wallet (simulate - creates a local wallet for demo)
router.post('/generate', authMiddleware(), async (req, res) => {
  try {
    const { ethers } = require('ethers');
    const wallet = ethers.Wallet.createRandom();
    const address = wallet.address;

    db.prepare('UPDATE users SET wallet_address = ? WHERE id = ?').run(address, req.user.id);
    db.prepare(`INSERT OR REPLACE INTO wallets (user_id, currency, address) VALUES (?, 'ETH', ?)`).run(req.user.id, address);

    res.json({
      success: true,
      message: '钱包已生成（演示用，请勿存入实体资产）',
      data: {
        address,
        privateKey: wallet.privateKey, // In production, NEVER return private key
        mnemonic: wallet.mnemonic?.phrase
      }
    });
  } catch (err) {
    console.error('Wallet generate error:', err);
    res.status(500).json({ success: false, message: '钱包生成失败' });
  }
});

// Connect wallet (bind existing address)
router.post('/connect', authMiddleware(), (req, res) => {
  const { address } = req.body;
  if (!address) return res.status(400).json({ success: false, message: '地址必填' });

  db.prepare('UPDATE users SET wallet_address = ? WHERE id = ?').run(address.toLowerCase(), req.user.id);
  db.prepare(`INSERT OR REPLACE INTO wallets (user_id, currency, address) VALUES (?, 'USDT', ?)`).run(req.user.id, address.toLowerCase());

  res.json({ success: true, message: '钱包已绑定' });
});

// Get platform wallet for payment
router.get('/platform-address', (req, res) => {
  const config = db.prepare(`SELECT value FROM platform_config WHERE key = 'platform_wallet_address'`).get();
  res.json({ success: true, data: { address: config?.value || '0xDemoPlatformWalletAddress123456789ABC' } });
});

module.exports = router;
