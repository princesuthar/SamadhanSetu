const express = require('express');
const {
  getAssignedChallenges,
  getUniversityMatches,
  acceptChallenge,
  getMyChallenges,
  getMyChallengeById,
} = require('../controllers/universityController');
const {
  createProfile,
  getMyProfile,
  updateProfile,
  getExpertiseOptions,
  getMyExpertise,
  updateMyExpertise,
} = require('../controllers/universityProfileController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

// Assigned challenges (university only)
router.get('/assigned', protect, authorize('university'), getAssignedChallenges);

// Matching (admin only, per WORKFLOW.md)
router.get('/matches/:id', protect, authorize('admin'), getUniversityMatches);

// Challenges assigned to this university
router.get('/challenges', protect, authorize('university'), getMyChallenges);
router.get('/challenges/:id', protect, authorize('university'), getMyChallengeById);

// University accept/reject assigned challenge
router.put('/accept/:id', protect, authorize('university'), acceptChallenge);

// Profile (university only)
router.post('/profile', protect, authorize('university'), createProfile);
router.get('/profile', protect, authorize('university'), getMyProfile);
router.put('/profile', protect, authorize('university'), updateProfile);

// Expertise
router.get('/expertise/options', protect, getExpertiseOptions); // any logged-in user
router.get('/expertise', protect, authorize('university'), getMyExpertise);
router.put('/expertise', protect, authorize('university'), updateMyExpertise);

module.exports = router;