const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadChallengeFiles } = require('../middleware/uploadMiddleware');
const {
  createChallenge,
  getChallenges,
  getChallengeById,
  updateChallenge,
  reviewChallenge,
  assignUniversity
} = require('../controllers/challengeController');

const router = express.Router();

// Every challenge route requires a logged-in user
router.use(protect);

// POST /api/challenges - citizen submits a challenge (multipart/form-data, files in "images")
router.post('/', authorize('citizen'), uploadChallengeFiles, createChallenge);

// GET /api/challenges - citizen: own challenges, admin: all challenges (?status= filter)
router.get('/', authorize('citizen', 'admin'), getChallenges);

// GET /api/challenges/:id - challenge details (owner citizen or admin only)
router.get('/:id', authorize('citizen', 'admin'), getChallengeById);

// PUT /api/challenges/:id - citizen edits and resubmits a "needs_info" challenge
router.put('/:id', authorize('citizen'), uploadChallengeFiles, updateChallenge);

// Admin-only routes
// PUT /api/admin/challenges/:id/review - admin approve/reject/needs_info
router.put('/admin/challenges/:id/review', authorize('admin'), reviewChallenge);

// PUT /api/admin/assign/:id - admin assign university
router.put('/admin/assign/:id', authorize('admin'), assignUniversity);

module.exports = router;