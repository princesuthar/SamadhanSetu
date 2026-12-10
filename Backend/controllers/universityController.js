const mongoose = require('mongoose');
const asyncHandler = require('express-async-handler');
const Challenge = require('../models/Challenge');
const University = require('../models/University');
const User = require('../models/User');
const notificationModule = require('../utils/createNotification');
const { rankUniversities } = require('../services/matchingService');

// Works whether the helper is exported as a function or as { createNotification }
const createNotification = notificationModule.createNotification || notificationModule;

// @desc    Get challenges assigned to the logged-in university
// @route   GET /api/universities/assigned
// @access  Private (university only)
const getAssignedChallenges = asyncHandler(async (req, res) => {
  const university = await University.findOne({ user: req.user._id }).select('_id');

  if (!university) {
    return res.status(404).json({
      success: false,
      message: 'University profile not found'
    });
  }

  const challenges = await Challenge.find({
    $or: [
      {
        assignedUniversity: university._id
      },
      {
        status: 'rejected',
        $expr: {
          $eq: [
            { $arrayElemAt: ['$statusHistory.changedBy', -1] },
            req.user._id
          ]
        }
      }
    ]
  })
    .select(
      'title category description state district villageOrCity location priority requiredExpertise status createdAt updatedAt'
    )
    .sort({ updatedAt: -1 });

  res.status(200).json({
    success: true,
    count: challenges.length,
    data: challenges
  });
});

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

  const statusHistory = challenge.statusHistory || [];
  const requiredExpertise = challenge.requiredExpertise || [];

  // Find university users who previously rejected this challenge
  const rejectedByUserIds = statusHistory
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
  const latestHistoryEntry = statusHistory[statusHistory.length - 1];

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
  if (!requiredExpertise.length) {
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
    requiredExpertise,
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

// @desc    University accept or reject an assigned challenge
// @route   PUT /api/universities/accept/:id
// @access  Private (university only)
const acceptChallenge = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action } = req.body; // 'accept' or 'reject'

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: 'Invalid challenge ID' });
  }

  if (!action || !['accept', 'reject'].includes(action)) {
    return res.status(400).json({ success: false, message: 'Action must be "accept" or "reject"' });
  }

  // Find the university profile for the logged-in user
  const university = await University.findOne({ user: req.user._id });
  if (!university) {
    return res.status(404).json({ success: false, message: 'University profile not found' });
  }

  const challenge = await Challenge.findById(id);
  if (!challenge) {
    return res.status(404).json({ success: false, message: 'Challenge not found' });
  }

  // Verify this challenge is assigned to this university
  if (String(challenge.assignedUniversity) !== String(university._id)) {
    return res.status(403).json({ success: false, message: 'This challenge is not assigned to your university' });
  }

  // Verify challenge is in 'assigned' status
  if (challenge.status !== 'assigned') {
    return res.status(400).json({ success: false, message: 'Challenge must be in assigned status' });
  }

  if (action === 'accept') {
    challenge.status = 'accepted';
    challenge.statusHistory.push({
      status: 'accepted',
      remarks: 'Challenge accepted by university',
      changedBy: req.user._id
    });
  } else {
    challenge.status = 'rejected';
    challenge.statusHistory.push({
      status: 'rejected',
      remarks: 'Challenge rejected by university',
      changedBy: req.user._id
    });
    // Clear assigned university so admin can reassign
    challenge.assignedUniversity = null;
  }

  await challenge.save();

  // Notify admin
  const admins = await User.find({ role: 'admin' }).select('_id');
  await Promise.all(
    admins.map((admin) =>
      createNotification(
        admin._id,
        `Challenge ${action === 'accept' ? 'Accepted' : 'Rejected'}`,
        `University ${university.universityName} has ${action}ed the challenge "${challenge.title}"`,
        'challenge',
        challenge._id
      )
    )
  );

  // Notify citizen
  await createNotification(
    challenge.submittedBy,
    `Challenge ${action === 'accept' ? 'Accepted' : 'Rejected'}`,
    `The assigned university has ${action}ed your challenge "${challenge.title}"`,
    'challenge',
    challenge._id
  );

  await challenge.populate([
    { path: 'submittedBy', select: 'name email' },
    { path: 'assignedUniversity', select: 'universityName' },
    { path: 'statusHistory.changedBy', select: 'name role' }
  ]);

  res.status(200).json({ success: true, data: challenge });
});

// @desc    List challenges assigned to the logged-in university
// @route   GET /api/universities/challenges
// @access  Private (university only)
// Note: a challenge the university rejected has no assigned university any more, so it leaves this list.
const getMyChallenges = asyncHandler(async (req, res) => {
  const university = await University.findOne({ user: req.user._id });
  if (!university) {
    return res.status(404).json({ success: false, message: 'University profile not found' });
  }

  const challenges = await Challenge.find({ assignedUniversity: university._id })
    .select('-submittedBy') // do not expose the citizen to the university
    .sort({ updatedAt: -1 });

  res.status(200).json({ success: true, count: challenges.length, data: challenges });
});

// @desc    Get one challenge assigned to the logged-in university
// @route   GET /api/universities/challenges/:id
// @access  Private (university only)
const getMyChallengeById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid challenge ID' });
  }

  const university = await University.findOne({ user: req.user._id });
  if (!university) {
    return res.status(404).json({ success: false, message: 'University profile not found' });
  }

  const challenge = await Challenge.findOne({
    _id: req.params.id,
    assignedUniversity: university._id,
  }).select('-submittedBy');

  if (!challenge) {
    return res.status(404).json({ success: false, message: 'Challenge not found for your university' });
  }

  res.status(200).json({ success: true, data: challenge });
});

module.exports = {
  getAssignedChallenges,
  getUniversityMatches,
  acceptChallenge,
  getMyChallenges,
  getMyChallengeById
};