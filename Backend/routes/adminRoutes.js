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

const router = express.Router();

// Apply protect and authorize middleware to all routes
router.use(protect);
router.use(authorize('admin'));

// Admin user management routes
router
  .route('/')
  .get(getUsers);

router
  .route('/:id')
  .get(getUser);

router
  .route('/:id/verify')
  .put(verifyUser);

router
  .route('/:id/suspend')
  .put(suspendUser);

router
  .route('/:id/reactivate')
  .put(reactivateUser);

module.exports = router;