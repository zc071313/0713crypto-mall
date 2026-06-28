const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('鍙敮鎸?jpg/png/gif/webp/svg 鏍煎紡'));
    }
  }
});

router.post('/image', authMiddleware(), upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: '璇烽€夋嫨鍥剧墖鏂囦欢' });
  const url = `/uploads/${req.file.filename}`;
  res.json({ success: true, data: { url, filename: req.file.filename } });
});

router.post('/images', authMiddleware(), upload.array('images', 9), (req, res) => {
  if (!req.files || req.files.length === 0) return res.status(400).json({ success: false, message: '璇烽€夋嫨鍥剧墖鏂囦欢' });
  const urls = req.files.map(f => `/uploads/${f.filename}`);
  res.json({ success: true, data: { urls } });
});

module.exports = router;
