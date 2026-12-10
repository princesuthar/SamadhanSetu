const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Industry = require('../models/Industry');
const createNotification = require('../utils/createNotification');
const sendEmail = require('../utils/sendEmail');

// @desc    Get all users (admin only)
// @route   GET /api/admin/users
// @access  Private (Admin only)
const getUsers = asyncHandler(async (req, res) => {
  const { role, accountStatus, search } = req.query;
  const filter = {};

  if (role && role !== 'all') {
    filter.role = role;
  }
  if (accountStatus && accountStatus !== 'all') {
    filter.accountStatus = accountStatus;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter).select('-password').sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: users.length,
    data: users
  });
});

// @desc    Get single user by ID
// @route   GET /api/admin/users/:id
// @access  Private (Admin only)
const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  res.status(200).json({
    success: true,
    data: user
  });
});

// Shared helper for verify / suspend / reactivate user account actions
async function updateUserAccountStatus(req, res, { nextStatus, actionVerb, title, message }) {
  const user = await User.findById(req.params.id);

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  if (user.role === 'admin') {
    return res.status(403).json({
      success: false,
      message: `Cannot ${actionVerb} admin accounts`
    });
  }

  const statusChanged = user.accountStatus !== nextStatus;
  user.accountStatus = nextStatus;
  await user.save();

  if (user.role === 'industry') {
    await Industry.updateMany({ user: user._id }, { verified: nextStatus === 'verified' });
  }

  if (statusChanged) {
    await Promise.all([
      createNotification(user._id, title, message, 'verification', user._id),
      sendEmail({
        to: user.email,
        subject: `SamadhanSetu — ${title}`,
        text: `Hello ${user.name},\n\n${message}\n\nRegards,\nSamadhanSetu Admin Team`
      })
    ]);
  }

  return res.status(200).json({
    success: true,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      accountStatus: user.accountStatus
    }
  });
}

// @desc    Verify user account
// @route   PUT /api/admin/users/:id/verify
// @access  Private (Admin only)
const verifyUser = asyncHandler(async (req, res) =>
  updateUserAccountStatus(req, res, {
    nextStatus: 'verified',
    actionVerb: 'verify',
    title: 'Account Verified',
    message: 'Your account has been verified. You can now access all platform features.'
  })
);

// @desc    Suspend user account
// @route   PUT /api/admin/users/:id/suspend
// @access  Private (Admin only)
const suspendUser = asyncHandler(async (req, res) =>
  updateUserAccountStatus(req, res, {
    nextStatus: 'suspended',
    actionVerb: 'suspend',
    title: 'Account Suspended',
    message: 'Your account has been suspended. Please contact admin for more information.'
  })
);

// @desc    Reactivate suspended user account
// @route   PUT /api/admin/users/:id/reactivate
// @access  Private (Admin only)
const reactivateUser = asyncHandler(async (req, res) =>
  updateUserAccountStatus(req, res, {
    nextStatus: 'verified',
    actionVerb: 'reactivate',
    title: 'Account Reactivated',
    message: 'Your account has been reactivated. You can now access all platform features.'
  })
);

module.exports = {
  getUsers,
  getUser,
  verifyUser,
  suspendUser,
  reactivateUser
};