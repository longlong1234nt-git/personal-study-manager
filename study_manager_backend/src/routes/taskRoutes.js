//src/routes/taskRoutes.js
const express = require('express');
const router = express.Router();

const taskController = require('../controllers/taskController');
const noteController = require('../controllers/noteController');
const auth = require('../middleware/auth');

// Mọi route đều yêu cầu JWT
router.use(auth);

// Tasks
router.post('/', taskController.createTask);      // POST /api/tasks
router.get('/', taskController.getTasks);         // GET  /api/tasks
router.get('/:taskId', taskController.getTaskById); // GET  /api/tasks/:taskId
router.put('/:taskId', taskController.updateTask);  // PUT  /api/tasks/:taskId
router.delete('/:taskId', taskController.deleteTask); // DELETE /api/tasks/:taskId

// Notes gắn với Task
router.post('/:taskId/notes', noteController.createNoteForTask); // POST /api/tasks/:taskId/notes
router.get('/:taskId/notes', noteController.getNotesForTask);    // GET  /api/tasks/:taskId/notes

module.exports = router;
