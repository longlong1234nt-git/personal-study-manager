const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');

router.use(auth); // Yêu cầu đăng nhập

router.get('/profile', userController.getProfile);
router.put('/profile', userController.updateProfile);
router.put('/parent-pin',  userController.updateParentPin);
router.post('/verify-pin',  userController.verifyParentPin);

module.exports = router;