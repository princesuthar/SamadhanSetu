const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  getIndustryProfile,
  upsertIndustryProfile,
  getAllIndustries
} = require('../controllers/industryController');

const router = express.Router();

// Apply protect middleware to all routes
router.use(protect);

// Industry profile routes
router
  .route('/profile')
  .get(getIndustryProfile)
  .post(authorize('industry'), upsertIndustryProfile);

// Admin routes for industries
router
  .route('/')
  .get(authorize('admin'), getAllIndustries);

module.exports = router;