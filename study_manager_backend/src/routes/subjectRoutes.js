const router = require('express').Router();
const auth = require('../middleware/auth');
const ctrl = require('../controllers/subjectController');

router.use(auth);
router.get('/', ctrl.getSubjects);
router.post('/', ctrl.createSubject);
router.put('/:id', ctrl.updateSubject);
router.delete('/:id', ctrl.deleteSubject);

module.exports = router;
