const asyncHandler = require('express-async-handler');
const Industry = require('../models/Industry');
const User = require('../models/User');

// @desc    Get industry profile
// @route   GET /api/industry/profile
// @access  Private (Industry only)
const getIndustryProfile = asyncHandler(async (req, res) => {
  const industry = await Industry.findOne({ user: req.user.id }).populate('user', 'name email accountStatus');

  if (!industry) {
    return res.status(404).json({
      success: false,
      message: 'Industry profile not found'
    });
  }

  res.status(200).json({
    success: true,
    data: industry
  });
});

// @desc    Create or update industry profile
// @route   POST /api/industry/profile
// @access  Private (Industry only)
const upsertIndustryProfile = asyncHandler(async (req, res) => {
  const {
    companyName,
    description,
    category,
    expertise,
    availableResources,
    website,
    location,
    size
  } = req.body;

  // Validate user role
  if (req.user.role !== 'industry') {
    return res.status(403).json({
      success: false,
      message: 'Only industry users can create industry profiles'
    });
  }

  // Check if user is verified
  if (req.user.accountStatus !== 'verified') {
    return res.status(403).json({
      success: false,
      message: 'Your account is not verified. Please wait for admin approval.'
    });
  }

  // Check if profile already exists
  let industry = await Industry.findOne({ user: req.user.id });

  if (industry) {
    // Update existing profile
    if (companyName !== undefined) industry.companyName = companyName;
    if (description !== undefined) industry.description = description;
    if (category !== undefined) industry.category = category;
    if (expertise !== undefined) industry.expertise = expertise;
    if (availableResources !== undefined) industry.availableResources = availableResources;
    if (website !== undefined) industry.website = website || undefined;
    if (location !== undefined) industry.location = location;
    if (size !== undefined) industry.size = size;
    industry.verified = true;

    const updatedIndustry = await industry.save();

    res.status(200).json({
      success: true,
      data: updatedIndustry
    });
  } else {
    // Create new profile
    const createdIndustry = await Industry.create({
      user: req.user.id,
      companyName,
      description,
      category,
      expertise: Array.isArray(expertise) ? expertise : [],
      availableResources: Array.isArray(availableResources) ? availableResources : [],
      website: website || undefined,
      location,
      size,
      verified: true
    });

    res.status(201).json({
      success: true,
      data: createdIndustry
    });
  }
});

// @desc    Get all industry profiles (admin only)
// @route   GET /api/industry
// @access  Private (Admin only)
const getAllIndustries = asyncHandler(async (req, res) => {
  const industries = await Industry.find({}).populate('user', 'name email accountStatus verified');

  res.status(200).json({
    success: true,
    count: industries.length,
    data: industries
  });
});

module.exports = {
  getIndustryProfile,
  upsertIndustryProfile,
  getAllIndustries
};