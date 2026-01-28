// src/routes/calendarRoutes.js
const router = require('express').Router();
const auth = require('../middleware/auth');
const calendar = require('../controllers/calendarController');

router.use(auth);

router.get('/', calendar.listByRange);          // ?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/day/:date', calendar.listByDay);   // ví dụ: /day/2025-11-07
router.get('/week', calendar.listByWeek);       // ?date=YYYY-MM-DD

module.exports = router;
