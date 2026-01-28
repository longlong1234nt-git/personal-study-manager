const express = require('express');
const router = express.Router();
const userSettingController = require('../controllers/userSettingController');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

router.get('/', userSettingController.getSettings);
router.put('/', userSettingController.updateSettings);

module.exports = router;