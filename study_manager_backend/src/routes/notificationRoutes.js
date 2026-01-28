// src/routes/notificationRoutes.js
const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
const controller = require('../controllers/notificationController');

router.get('/', requireAuth, controller.list);

module.exports = router;
