const express = require('express');
const db = require('../config/database');
const router = express.Router();

router.get('/', (req, res) => {
  const banners = db.prepare(`SELECT * FROM banners WHERE status = 'active' ORDER BY sort, id`).all();
  res.json({ success: true, data: banners });
});

module.exports = router;
