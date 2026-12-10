const Challenge = require('../models/Challenge');

// Moves a challenge to a new status and records it in the status history.
// It only acts when the challenge is currently in one of the allowed statuses,
// and it never throws, so it cannot break the request that calls it.
const syncChallengeStatus = async (challengeId, newStatus, remarks, userId, allowedFrom = []) => {
  try {
    const challenge = await Challenge.findById(challengeId);
    if (!challenge || !allowedFrom.includes(challenge.status)) return null;

    challenge.status = newStatus;
    challenge.statusHistory.push({ status: newStatus, remarks, changedBy: userId });
    await challenge.save();
    return challenge;
  } catch (err) {
    console.error('Challenge status sync failed:', err.message);
    return null;
  }
};

module.exports = { syncChallengeStatus };