const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  getNotifications,
  markAsRead,
  deleteNotification
} = require('../controllers/notificationController');

const router = express.Router();

// Apply protect middleware to all routes
router.use(protect);

// Notification routes
router
  .route('/')
  .get(getNotifications);

router
  .route('/:id/read')
  .put(markAsRead);

router
  .route('/:id')
  .delete(deleteNotification);

module.exports = router;