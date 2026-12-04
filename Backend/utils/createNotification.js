const Notification = require('../models/Notification');

/**
 * Creates a notification for a user
 * @param {ObjectId|String} userId - The user ID to notify
 * @param {String} title - Notification title
 * @param {String} message - Notification message
 * @param {String} type - Notification type (assignment, challenge, collaboration, verification, admin)
 * @param {ObjectId} relatedId - Optional related document ID
 * @returns {Promise<Object|null>} The created notification or null on invalid input/error
 */
const createNotification = async (userId, title, message, type = 'admin', relatedId = null) => {
  if (!userId || !title || !message) {
    return null;
  }

  try {
    const notification = await Notification.create({
      userId,
      title,
      message,
      type,
      relatedId
    });

    return notification;
  } catch (error) {
    console.error('Failed to create notification:', error.message);
    return null;
  }
};

module.exports = createNotification;