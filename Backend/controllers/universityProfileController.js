const asyncHandler = require('express-async-handler');
const University = require('../models/University');
const { EXPERTISE_LIST } = require('../constants/expertise');

const PROFILE_FIELDS = [
  'universityName',
  'description',
  'website',
  'contactPerson',
  'phone',
  'address',
  'departments',
];

// Copy only the allowed fields from the request body (ignores anything else, e.g. "user")
const pickProfileFields = (body) => {
  const data = {};
  PROFILE_FIELDS.forEach((field) => {
    if (body[field] !== undefined) data[field] = body[field];
  });
  return data;
};

// Trim, remove duplicates, and check every item against the shared expertise list
const cleanExpertise = (list) => {
  const cleaned = [...new Set(list.map((item) => String(item).trim()))];
  const invalid = cleaned.filter((item) => !EXPERTISE_LIST.includes(item));
  return { cleaned, invalid };
};

// @desc    Create the logged-in university's profile
// @route   POST /api/universities/profile
// @access  Private (university)
const createProfile = asyncHandler(async (req, res) => {
  const existing = await University.findOne({ user: req.user._id });
  if (existing) {
    return res.status(400).json({
      success: false,
      message: 'Profile already exists. Use PUT /api/universities/profile to update it.',
    });
  }

  const data = pickProfileFields(req.body);
  if (!data.universityName) {
    return res.status(400).json({ success: false, message: 'University name is required' });
  }

  // Expertise is optional at registration, but must be valid if sent
  if (req.body.expertise !== undefined) {
    if (!Array.isArray(req.body.expertise)) {
      return res.status(400).json({ success: false, message: 'expertise must be an array' });
    }
    const { cleaned, invalid } = cleanExpertise(req.body.expertise);
    if (invalid.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid expertise: ${invalid.join(', ')}`,
        allowed: EXPERTISE_LIST,
      });
    }
    data.expertise = cleaned;
  }

  const profile = await University.create({ ...data, user: req.user._id });
  res.status(201).json({ success: true, data: profile });
});

// @desc    Get the logged-in university's profile
// @route   GET /api/universities/profile
// @access  Private (university)
const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await University.findOne({ user: req.user._id });
  if (!profile) {
    return res.status(404).json({ success: false, message: 'Profile not found. Create one first.' });
  }
  res.status(200).json({ success: true, data: profile });
});

// @desc    Update the logged-in university's profile (including departments)
// @route   PUT /api/universities/profile
// @access  Private (university)
const updateProfile = asyncHandler(async (req, res) => {
  const profile = await University.findOne({ user: req.user._id });
  if (!profile) {
    return res.status(404).json({ success: false, message: 'Profile not found. Create one first.' });
  }

  profile.set(pickProfileFields(req.body));
  await profile.save(); // runs the schema validators
  res.status(200).json({ success: true, data: profile });
});

// @desc    List all allowed expertise values (for dropdowns and checkboxes)
// @route   GET /api/universities/expertise/options
// @access  Private (any logged-in user)
const getExpertiseOptions = (req, res) => {
  res.status(200).json({ success: true, data: EXPERTISE_LIST });
};

// @desc    Get the logged-in university's expertise
// @route   GET /api/universities/expertise
// @access  Private (university)
const getMyExpertise = asyncHandler(async (req, res) => {
  const profile = await University.findOne({ user: req.user._id });
  if (!profile) {
    return res.status(404).json({ success: false, message: 'Profile not found. Create one first.' });
  }
  res.status(200).json({ success: true, data: profile.expertise });
});

// @desc    Replace the logged-in university's expertise list
// @route   PUT /api/universities/expertise
// @access  Private (university)
// Body: { "expertise": ["Civil Engineering", "Agriculture"] }
const updateMyExpertise = asyncHandler(async (req, res) => {
  const { expertise } = req.body;
  if (!Array.isArray(expertise)) {
    return res.status(400).json({ success: false, message: 'expertise must be an array' });
  }

  const { cleaned, invalid } = cleanExpertise(expertise);
  if (invalid.length > 0) {
    return res.status(400).json({
      success: false,
      message: `Invalid expertise: ${invalid.join(', ')}`,
      allowed: EXPERTISE_LIST,
    });
  }

  const profile = await University.findOne({ user: req.user._id });
  if (!profile) {
    return res.status(404).json({ success: false, message: 'Profile not found. Create one first.' });
  }

  profile.expertise = cleaned;
  await profile.save();
  res.status(200).json({ success: true, data: profile.expertise });
});

module.exports = {
  createProfile,
  getMyProfile,
  updateProfile,
  getExpertiseOptions,
  getMyExpertise,
  updateMyExpertise,
};