
const mongoose = require('mongoose');
const asyncHandler = require('express-async-handler');

  let Challenge;
  try {
    Challenge = require('../models/Challenge'); // Member 1's model, loaded when the endpoint is called
  } catch (err) {
    return res.status(501).json({ success: false, message: 'Challenge model not available yet' });
  }
const University = require('../models/University');
const User = require('../models/User');

const { rankUniversities } = require('../services/matchingService');

// @desc    Get university recommendations for a challenge
// @route   GET /api/universities/matches/:id
// @access  Private (Admin only)
const getUniversityMatches = asyncHandler(async (req, res) => {
  // Check whether the challenge ID is valid
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid challenge ID'
    });
  }

  // Find the challenge
  const challenge = await Challenge.findById(req.params.id);

  if (!challenge) {
    return res.status(404).json({
      success: false,
      message: 'Challenge not found'
    });
  }

  // Find university users who previously rejected this challenge
  const rejectedByUserIds = challenge.statusHistory
    .filter((entry) => entry.status === 'rejected' && entry.changedBy)
    .map((entry) => entry.changedBy);

  const rejectedUniversityUsers = await User.find({
    _id: { $in: rejectedByUserIds },
    role: 'university'
  }).distinct('_id');

  // Find the University records belonging to those users
  const excludedUniversityIds = await University.find({
    user: { $in: rejectedUniversityUsers }
  }).distinct('_id');

  // Allow approved challenges or challenges most recently rejected by a university
  const latestHistoryEntry =
    challenge.statusHistory[challenge.statusHistory.length - 1];

  const latestRejectionByUniversity =
    latestHistoryEntry &&
    latestHistoryEntry.status === 'rejected' &&
    rejectedUniversityUsers.some(
      (id) => String(id) === String(latestHistoryEntry.changedBy)
    );

  if (
    challenge.status !== 'approved' &&
    !(challenge.status === 'rejected' && latestRejectionByUniversity)
  ) {
    return res.status(400).json({
      success: false,
      message: 'University matches are available only for approved challenges or challenges rejected by a university'
    });
  }

  // Required expertise must be selected by the admin
  if (!challenge.requiredExpertise.length) {
    return res.status(400).json({
      success: false,
      message: 'No required expertise has been assigned to this challenge'
    });
  }

  // Find only verified university accounts
  const verifiedUserIds = await User.find({
    role: 'university',
    accountStatus: 'verified'
  }).distinct('_id');

  const universities = await University.find({
    user: { $in: verifiedUserIds }
  });

  // Calculate scores and exclude universities that rejected this challenge
  const matches = rankUniversities(
    challenge.requiredExpertise,
    universities,
    excludedUniversityIds
  );

  // Return universities from highest to lowest match
  res.status(200).json({
    success: true,
    count: matches.length,
    data: matches.map((match) => ({
      universityId: match.university._id,
      universityName: match.university.universityName,
      expertise: match.university.expertise,
      score: match.score,
      matched: match.matched,
      missing: match.missing
    }))
  });
});

module.exports = { getUniversityMatches };
