const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  getAllCollaborations,
  respondToCollaboration
} = require('../controllers/collaborationController');

const router = express.Router();

router.use(protect);

router.get('/', authorize('admin', 'university'), getAllCollaborations);
router.put('/:id/respond', authorize('admin', 'university'), respondToCollaboration);

module.exports = router;
