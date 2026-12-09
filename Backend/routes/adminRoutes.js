const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  getUsers,
  getUser,
  verifyUser,
  suspendUser,
  reactivateUser
} = require('../controllers/adminController');
const { getAnalytics } = require('../controllers/analyticsController');

const router = express.Router();

// Apply protect and authorize middleware to all routes
router.use(protect);
router.use(authorize('admin'));

// Admin analytics route
router.get('/analytics', getAnalytics);

// Admin user management routes
router
  .route('/users')
  .get(getUsers);

router
  .route('/users/:id')
  .get(getUser);

router
  .route('/users/:id/verify')
  .put(verifyUser);

router
  .route('/users/:id/suspend')
  .put(suspendUser);

router
  .route('/users/:id/reactivate')
  .put(reactivateUser);

module.exports = router;