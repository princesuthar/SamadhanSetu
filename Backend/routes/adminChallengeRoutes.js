
const express = require('express');

const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const {
  reviewChallenge,
  assignChallenge
} = require('../controllers/adminChallengeController');

const router = express.Router();

// Every route here is admin-only
router.use(protect);
router.use(authorize('admin'));

// Review submitted challenges
// PUT /api/admin/challenges/:id/review
router.put('/challenges/:id/review', reviewChallenge);

// Assign approved challenges to universities
// PUT /api/admin/assign/:id
router.put('/assign/:id', assignChallenge);

module.exports = router;
