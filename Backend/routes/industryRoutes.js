const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  getIndustryProfile,
  upsertIndustryProfile,
  getAllIndustries
} = require('../controllers/industryController');
const {
  getApprovedProjects,
  createCollaboration,
  getMyCollaborations
} = require('../controllers/collaborationController');

const router = express.Router();

// Apply protect middleware to all routes
router.use(protect);

// Industry profile routes
router
  .route('/profile')
  .get(authorize('industry'), getIndustryProfile)
  .post(authorize('industry'), upsertIndustryProfile);

// Industry project browsing & collaborations
router
  .route('/projects')
  .get(authorize('industry', 'admin'), getApprovedProjects);

router
  .route('/collaborations')
  .get(authorize('industry'), getMyCollaborations)
  .post(authorize('industry'), createCollaboration);

// Admin routes for industries
router
  .route('/')
  .get(authorize('admin'), getAllIndustries);

module.exports = router;