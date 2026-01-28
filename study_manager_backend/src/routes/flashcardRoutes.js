// src/routes/flashcardRoutes.js
const router = require('express').Router();
const auth = require('../middleware/auth');
const flashcardController = require('../controllers/flashcardController');

router.post('/:cardId/review', auth, flashcardController.reviewOne);

module.exports = router;
