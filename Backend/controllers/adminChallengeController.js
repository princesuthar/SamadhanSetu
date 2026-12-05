const asyncHandler = require('express-async-handler');
const Challenge = require('../models/Challenge');

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

// What each review action does to the challenge status
const ACTION_TO_STATUS = {
  approve: 'approved',
  reject: 'rejected',
  needs_info: 'needs_info'
};

// Default required expertise by category (from the README matching table).
// Categories not listed here need the admin to choose the expertise explicitly.
const DEFAULT_EXPERTISE = {
  Water: ['Civil Engineering', 'Environmental Science'],
  'Waste Management': ['Environmental Science', 'Civil Engineering'],
  Education: ['Computer Science', 'Information Technology'],
  Agriculture: ['Agriculture', 'Biotechnology'],
  Electricity: ['Electrical Engineering']
};

// @desc    Admin reviews a submitted challenge: approve, reject or request more info
// @route   PUT /api/admin/challenges/:id/review
// @access  Private (admin only)
// Body (JSON): {
//   action: "approve" | "reject" | "needs_info",   (required)
//   remarks: "text",                               (required for reject / needs_info)
//   priority: "low" | "medium" | "high",           (optional)
//   requiredExpertise: ["Civil Engineering", ...]  (approve only; defaulted from category if omitted)
// }
const reviewChallenge = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return fail(res, 400, 'Invalid challenge id');
  }

  // ----- Validate input -----
  const action = clean(req.body.action);
  if (!Object.keys(ACTION_TO_STATUS).includes(action)) {
    return fail(res, 400, `Invalid action. Allowed: ${Object.keys(ACTION_TO_STATUS).join(', ')}`);
  }

  const remarks = clean(req.body.remarks);
  if (remarks.length > 1000) {
    return fail(res, 400, 'Remarks cannot exceed 1000 characters');
  }
  if ((action === 'reject' || action === 'needs_info') && !remarks) {
    return fail(res, 400, 'Remarks are required when rejecting or requesting more information');
  }

  let priority;
  if (req.body.priority !== undefined && req.body.priority !== '') {
    priority = clean(req.body.priority);
    if (!Challenge.PRIORITIES.includes(priority)) {
      return fail(res, 400, `Invalid priority. Allowed: ${Challenge.PRIORITIES.join(', ')}`);
    }
  }

  let expertiseInput;
  if (req.body.requiredExpertise !== undefined) {
    if (!Array.isArray(req.body.requiredExpertise)) {
      return fail(res, 400, 'requiredExpertise must be an array');
    }
    expertiseInput = [...new Set(req.body.requiredExpertise.map(clean))].filter(Boolean);
    const invalid = expertiseInput.find((e) => !Challenge.EXPERTISE.includes(e));
    if (invalid) {
      return fail(res, 400, `Invalid expertise "${invalid}". Allowed: ${Challenge.EXPERTISE.join(', ')}`);
    }
  }

  // ----- Load and check the challenge -----
  const challenge = await Challenge.findById(id);
  if (!challenge) {
    return fail(res, 404, 'Challenge not found');
  }
  if (challenge.status !== 'submitted') {
    return fail(res, 400, `Only submitted challenges can be reviewed (current status: ${challenge.status})`);
  }

  // ----- Required expertise is needed to approve (matching depends on it) -----
  let requiredExpertise;
  if (action === 'approve') {
    requiredExpertise = expertiseInput && expertiseInput.length ? expertiseInput : DEFAULT_EXPERTISE[challenge.category];
    if (!requiredExpertise || requiredExpertise.length === 0) {
      return fail(res, 400, `Please select requiredExpertise for the "${challenge.category}" category`);
    }
  }

  // ----- Apply the review -----
  const newStatus = ACTION_TO_STATUS[action];
  challenge.status = newStatus;
  challenge.adminRemarks = remarks;
  if (priority) challenge.priority = priority;
  if (requiredExpertise) challenge.requiredExpertise = requiredExpertise;

  challenge.statusHistory.push({
    status: newStatus,
    remarks: remarks || undefined,
    changedBy: req.user._id
  });

  await challenge.save();

  res.status(200).json({ success: true, data: challenge });
});

module.exports = { reviewChallenge };