// src/routes/deckRoutes.js
const router = require('express').Router();
const auth = require('../middleware/auth');
const deck = require('../controllers/deckController');
const cards = require('../controllers/flashcardController');

router.use(auth);

router.get('/',        deck.listDecks);
router.post('/',       deck.createDeck);
router.get('/:deckId', deck.getDeck);
router.put('/:deckId', deck.updateDeck);
router.delete('/:deckId', deck.deleteDeck);

router.get('/:deckId/cards',            cards.listInDeck);
router.post('/:deckId/cards',           cards.createInDeck);
router.put('/:deckId/cards/:cardId',    cards.updateFlashcard);
router.delete('/:deckId/cards/:cardId', cards.deleteInDeck);

router.get('/:deckId/review', cards.listDueInDeck);
router.post('/cards/:cardId/review', cards.reviewOne);

module.exports = router;
