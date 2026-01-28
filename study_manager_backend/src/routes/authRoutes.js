const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { body } = require('express-validator');

// Route để đăng ký
router.post(
  '/register',
  [
    body('email', 'Please enter a valid email.').isEmail().normalizeEmail(),
    body('username', 'Username must not be empty.').not().isEmpty(),
    body('password', 'Password must be at least 6 characters long.').isLength({ min: 6 })
  ],
  authController.register
);

// Route để đăng nhập
router.post('/login', authController.login);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password/:token', authController.resetPassword);

module.exports = router;