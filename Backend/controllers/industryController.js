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
  const { companyName, description, category, website, location, size } = req.body;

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
    industry.companyName = companyName || industry.companyName;
    industry.description = description || industry.description;
    industry.category = category || industry.category;
    industry.website = website || industry.website;
    industry.location = location || industry.location;
    industry.size = size || industry.size;

    const updatedIndustry = await industry.save();

    res.status(200).json({
      success: true,
      data: updatedIndustry
    });
  } else {
    // Create new profile
    const industry = await Industry.create({
      user: req.user.id,
      companyName,
      description,
      category,
      website,
      location,
      size
    });

    res.status(201).json({
      success: true,
      data: industry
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