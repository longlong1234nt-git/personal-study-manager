// src/routes/focusRoutes.js
const router = require('express').Router();
const auth = require('../middleware/auth');
const focus = require('../controllers/focusController');

router.use(auth);

router.get('/current',  focus.current);  // ⬅️ giờ đã có
router.post('/start',   focus.start);
router.post('/stop',    focus.stop);
router.post('/',        focus.store);
router.get('/today',    focus.today);
router.get('/summary',  focus.summary);

// (tuỳ chọn) nếu dùng nút Restart ở FE:
router.post('/restart', focus.restart);

module.exports = router;

