
const asyncHandler = require('express-async-handler');
const Challenge = require('../models/Challenge');
const University = require('../models/University');
const User = require('../models/User');
const { rankUniversities } = require('../services/matchingService');
const createNotification = require('../utils/createNotification');

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

const clean = (value) =>
  typeof value === 'string' ? value.trim() : '';

// What each review action does to the challenge status
const ACTION_TO_STATUS = {
  approve: 'approved',
  reject: 'rejected',
  needs_info: 'needs_info'
};

// Default required expertise by category
const DEFAULT_EXPERTISE = {
  Water: ['Civil Engineering', 'Environmental Science'],
  'Waste Management': ['Environmental Science', 'Civil Engineering'],
  Education: ['Computer Science', 'Information Technology'],
  Agriculture: ['Agriculture', 'Biotechnology'],
  Electricity: ['Electrical Engineering']
};

// ----------------------------------------------------
// M1 - ADMIN CHALLENGE REVIEW
// PUT /api/admin/challenges/:id/review
// ----------------------------------------------------
const reviewChallenge = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return fail(res, 400, 'Invalid challenge id');
  }

  // Validate action
  const action = clean(req.body?.action);

  if (!Object.keys(ACTION_TO_STATUS).includes(action)) {
    return fail(
      res,
      400,
      `Invalid action. Allowed: ${Object.keys(ACTION_TO_STATUS).join(', ')}`
    );
  }

  // Validate remarks
  const remarks = clean(req.body?.remarks);

  if (remarks.length > 1000) {
    return fail(res, 400, 'Remarks cannot exceed 1000 characters');
  }

  if ((action === 'reject' || action === 'needs_info') && !remarks) {
    return fail(
      res,
      400,
      'Remarks are required when rejecting or requesting more information'
    );
  }

  // Validate priority
  let priority;

  if (req.body.priority !== undefined && req.body.priority !== '') {
    priority = clean(req.body.priority);

    if (!Challenge.PRIORITIES.includes(priority)) {
      return fail(
        res,
        400,
        `Invalid priority. Allowed: ${Challenge.PRIORITIES.join(', ')}`
      );
    }
  }

  // Validate required expertise
  let expertiseInput;

  if (req.body.requiredExpertise !== undefined) {
    if (!Array.isArray(req.body.requiredExpertise)) {
      return fail(res, 400, 'requiredExpertise must be an array');
    }

    expertiseInput = [
      ...new Set(req.body.requiredExpertise.map(clean))
    ].filter(Boolean);

    const invalid = expertiseInput.find(
      (expertise) => !Challenge.EXPERTISE.includes(expertise)
    );

    if (invalid) {
      return fail(
        res,
        400,
        `Invalid expertise "${invalid}". Allowed: ${Challenge.EXPERTISE.join(', ')}`
      );
    }
  }

  // Find challenge
  const challenge = await Challenge.findById(id);

  if (!challenge) {
    return fail(res, 404, 'Challenge not found');
  }

  if (challenge.status !== 'submitted') {
    return fail(
      res,
      400,
      `Only submitted challenges can be reviewed (current status: ${challenge.status})`
    );
  }

  // Expertise is required for matching after approval
  let requiredExpertise;

  if (action === 'approve') {
    requiredExpertise =
      expertiseInput && expertiseInput.length
        ? expertiseInput
        : DEFAULT_EXPERTISE[challenge.category];

    if (!requiredExpertise || requiredExpertise.length === 0) {
      return fail(
        res,
        400,
        `Please select requiredExpertise for the "${challenge.category}" category`
      );
    }
  }

  // Apply review
  const newStatus = ACTION_TO_STATUS[action];

  challenge.status = newStatus;
  challenge.adminRemarks = remarks;

  if (priority) {
    challenge.priority = priority;
  }

  if (requiredExpertise) {
    challenge.requiredExpertise = requiredExpertise;
  }

  challenge.statusHistory.push({
    status: newStatus,
    remarks: remarks || undefined,
    changedBy: req.user._id
  });

  await challenge.save();

  const notificationDetails = {
    approve: { title: 'Challenge Approved', decision: 'approved' },
    reject: { title: 'Challenge Rejected', decision: 'rejected' },
    needs_info: { title: 'Challenge Needs More Information', decision: 'needs more information' }
  }[action];
  await createNotification(
    challenge.submittedBy,
    notificationDetails.title,
    `Your challenge "${challenge.title}" has been ${notificationDetails.decision}.${remarks ? ` Admin remarks: ${remarks}` : ''}`,
    'challenge',
    challenge._id
  );

  res.status(200).json({
    success: true,
    data: challenge
  });
});

// ----------------------------------------------------
// M1 + M2 - ADMIN ASSIGNS CHALLENGE TO UNIVERSITY
// PUT /api/admin/assign/:id
// ----------------------------------------------------
const assignChallenge = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const universityId = clean(req.body?.universityId);

  // Validate challenge ID
  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return fail(res, 400, 'Invalid challenge id');
  }

  // Validate university ID
  if (!/^[0-9a-fA-F]{24}$/.test(universityId)) {
    return fail(res, 400, 'Valid universityId is required');
  }

  // Find challenge
  const challenge = await Challenge.findById(id);

  if (!challenge) {
    return fail(res, 404, 'Challenge not found');
  }

  // Allow:
  // 1. Approved challenges
  // 2. Challenges rejected by a university
  let eligible = challenge.status === 'approved';

  if (challenge.status === 'rejected') {
    const latestEntry =
      challenge.statusHistory[challenge.statusHistory.length - 1];

    if (latestEntry?.status === 'rejected') {
      const rejectingUser = await User.findById(latestEntry.changedBy)
        .select('role');

      eligible = rejectingUser?.role === 'university';
    }
  }

  if (!eligible) {
    return fail(
      res,
      400,
      'Only approved challenges or university-rejected challenges can be assigned'
    );
  }

  // Required expertise is needed for matching
  if (!challenge.requiredExpertise?.length) {
    return fail(res, 400, 'Challenge has no required expertise');
  }

  // Find verified university users
  const verifiedUsers = await User.find({
    role: 'university',
    accountStatus: 'verified'
  }).select('_id');

  const verifiedUserIds = verifiedUsers.map((user) => user._id);

  // Find university profiles belonging to verified users
  const universities = await University.find({
    user: { $in: verifiedUserIds }
  });

  // Find universities that previously rejected this challenge
  const rejectedUserIds = challenge.statusHistory
    .filter((entry) => entry.status === 'rejected')
    .map((entry) => entry.changedBy);

  const rejectingUsers = await User.find({
    _id: { $in: rejectedUserIds },
    role: 'university'
  }).select('_id');

  const rejectingUserIds = rejectingUsers.map((user) => user._id);

  const rejectedUniversities = await University.find({
    user: { $in: rejectingUserIds }
  }).select('_id');

  const excludedIds = rejectedUniversities.map(
    (university) => university._id
  );

  // Recalculate matching before allowing assignment
  const matches = rankUniversities(
    challenge.requiredExpertise,
    universities,
    excludedIds
  );

  // Check whether the selected university is recommended
  const selectedMatch = matches.find(
  (match) => String(match.university._id) === universityId
);

  if (!selectedMatch) {
    return fail(
      res,
      400,
      'Selected university is not eligible for this challenge'
    );
  }

  // Load selected university and its associated user
  const selectedUniversity = await University.findById(universityId)
    .populate('user', 'name role accountStatus');

  if (
    !selectedUniversity ||
    !selectedUniversity.user ||
    selectedUniversity.user.role !== 'university' ||
    selectedUniversity.user.accountStatus !== 'verified'
  ) {
    return fail(res, 400, 'University is not verified');
  }

  // Assign university profile ID to the challenge
  challenge.assignedUniversity = selectedUniversity._id;
  challenge.status = 'assigned';

  challenge.statusHistory.push({
    status: 'assigned',
    remarks: `Assigned to ${selectedUniversity.universityName}`,
    changedBy: req.user._id
  });

  await challenge.save();

  // Notify citizen and university user
  await Promise.all([
    createNotification(
      challenge.submittedBy,
      'Challenge Assigned',
      `Your challenge "${challenge.title}" has been assigned to ${selectedUniversity.universityName}.`,
      'assignment'
    ),

    createNotification(
      selectedUniversity.user._id,
      'New Challenge Assigned',
      `A new challenge "${challenge.title}" has been assigned to your university.`,
      'assignment'
    )
  ]);

  res.status(200).json({
    success: true,
    message: 'Challenge assigned successfully',
    data: {
      challengeId: challenge._id,
      challengeTitle: challenge.title,
      status: challenge.status,
      universityId: selectedUniversity._id,
      universityName: selectedUniversity.universityName,
      matchScore: selectedMatch.score
    }
  });
});

// Export both controllers
module.exports = {
  reviewChallenge,
  assignChallenge
};
