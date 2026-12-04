const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadChallengeFiles } = require('../middleware/uploadMiddleware');
const { createChallenge } = require('../controllers/challengeController');

const router = express.Router();

// Every challenge route requires a logged-in user
router.use(protect);

// POST /api/challenges - citizen submits a challenge (multipart/form-data, files in "images")
router.post('/', authorize('citizen'), uploadChallengeFiles, createChallenge);

module.exports = router;