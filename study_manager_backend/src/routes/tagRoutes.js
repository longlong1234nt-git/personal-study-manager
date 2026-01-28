//src/routes/tagRoutes.js
const express = require('express');
const router = express.Router();
const tagController = require('../controllers/tagController');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

// Tag CRUD tối thiểu
router.post('/', tagController.createTag);
router.get('/', tagController.getTags);
router.delete('/:tagId', tagController.deleteTag);
// Bulk cho dashboard
router.get('/bulk', tagController.bulkGetTags);
// Gắn / tháo tag cho item (task | note | flashcard)
router.post('/:itemType/:itemId/attach', tagController.attachTag);
router.delete('/:itemType/:itemId/detach/:tagId', tagController.detachTag);

// (Tiện ích) Lấy danh sách tag gắn trên một item
router.get('/:itemType/:itemId/tags', tagController.getTagsForItem);

module.exports = router;
