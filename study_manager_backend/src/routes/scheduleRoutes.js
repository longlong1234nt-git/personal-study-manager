// src/routes/scheduleRoutes.js
const router = require('express').Router();
const auth = require('../middleware/auth');
const scheduleController = require('../controllers/scheduleController');

router.use(auth);
router.get('/week', scheduleController.week); // ?start=YYYY-MM-DD (thứ Hai)

module.exports = router;
