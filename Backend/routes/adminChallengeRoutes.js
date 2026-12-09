const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { reviewChallenge } = require('../controllers/adminChallengeController');

const router = express.Router();

// Every route here is admin-only
router.use(protect);
router.use(authorize('admin'));

// PUT /api/admin/challenges/:id/review - approve, reject or request more info
router.put('/challenges/:id/review', reviewChallenge);

module.exports = router;