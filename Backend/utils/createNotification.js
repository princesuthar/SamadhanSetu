const Notification = require('../models/Notification');
const asyncHandler = require('express-async-handler');

/**
 * Creates a notification for a user
 * @param {ObjectId|String} userId - The user ID to notify
 * @param {String} title - Notification title
 * @param {String} message - Notification message
 * @param {String} type - Notification type (assignment, challenge, collaboration, verification, admin)
 * @param {ObjectId} relatedId - Optional related document ID
 * @returns {Object} The created notification
 */
const createNotification = asyncHandler(async (userId, title, message, type = 'admin', relatedId = null) => {
  const notification = await Notification.create({
    userId,
    title,
    message,
    type,
    relatedId
  });

  return notification;
});

module.exports = createNotification;