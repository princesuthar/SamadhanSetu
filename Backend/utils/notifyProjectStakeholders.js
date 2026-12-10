const User = require('../models/User');
const createNotification = require('./createNotification');

const notifyProjectStakeholders = async ({
  challenge,
  citizenTitle,
  citizenMessage,
  adminTitle,
  adminMessage,
  relatedId
}) => {
  if (!challenge) return;

  const admins = await User.find({ role: 'admin' }).select('_id');
  const recipients = new Map();

  if (challenge.submittedBy) {
    recipients.set(String(challenge.submittedBy), {
      userId: challenge.submittedBy,
      title: citizenTitle,
      message: citizenMessage
    });
  }

  admins.forEach((admin) => {
    if (admin._id) {
      const key = String(admin._id);
      if (!recipients.has(key)) {
        recipients.set(key, {
          userId: admin._id,
          title: adminTitle,
          message: adminMessage
        });
      }
    }
  });

  await Promise.all(
    [...recipients.values()].map(({ userId, title, message }) =>
      createNotification(userId, title, message, 'challenge', relatedId)
    )
  );
};

module.exports = notifyProjectStakeholders;
