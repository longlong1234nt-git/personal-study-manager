// src/routes/uploadRoutes.js
const express = require('express');
const router = express.Router();
const uploadController = require('../controllers/uploadController');

const authMiddleware = require('../middleware/auth'); 

// Định nghĩa route: POST /api/upload/zip
router.post('/zip', authMiddleware, uploadController.importZip);

module.exports = router;