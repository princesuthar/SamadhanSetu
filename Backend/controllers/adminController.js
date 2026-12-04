const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Industry = require('../models/Industry');
const createNotification = require('../utils/createNotification');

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

// @desc    Verify user account
// @route   PUT /api/admin/users/:id/verify
// @access  Private (Admin only)
const verifyUser = asyncHandler(async (req, res) => {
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
      message: 'Cannot verify admin accounts'
    });
  }

  user.accountStatus = 'verified';
  await user.save();

  if (user.role === 'industry') {
    await Industry.updateMany({ user: user._id }, { verified: true });
  }

  // Create notification for verified user
  await createNotification(
    user._id,
    'Account Verified',
    'Your account has been verified. You can now access all platform features.',
    'verification',
    user._id
  );

  res.status(200).json({
    success: true,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      accountStatus: user.accountStatus
    }
  });
});

// @desc    Suspend user account
// @route   PUT /api/admin/users/:id/suspend
// @access  Private (Admin only)
const suspendUser = asyncHandler(async (req, res) => {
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
      message: 'Cannot suspend admin accounts'
    });
  }

  user.accountStatus = 'suspended';
  await user.save();

  if (user.role === 'industry') {
    await Industry.updateMany({ user: user._id }, { verified: false });
  }

  // Create notification for suspended user
  await createNotification(
    user._id,
    'Account Suspended',
    'Your account has been suspended. Please contact admin for more information.',
    'verification',
    user._id
  );

  res.status(200).json({
    success: true,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      accountStatus: user.accountStatus
    }
  });
});

// @desc    Reactivate suspended user account
// @route   PUT /api/admin/users/:id/reactivate
// @access  Private (Admin only)
const reactivateUser = asyncHandler(async (req, res) => {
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
      message: 'Cannot reactivate admin accounts'
    });
  }

  user.accountStatus = 'verified';
  await user.save();

  if (user.role === 'industry') {
    await Industry.updateMany({ user: user._id }, { verified: true });
  }

  // Create notification for reactivated user
  await createNotification(
    user._id,
    'Account Reactivated',
    'Your account has been reactivated. You can now access all platform features.',
    'verification',
    user._id
  );

  res.status(200).json({
    success: true,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      accountStatus: user.accountStatus
    }
  });
});

module.exports = {
  getUsers,
  getUser,
  verifyUser,
  suspendUser,
  reactivateUser
};