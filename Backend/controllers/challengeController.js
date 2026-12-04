const asyncHandler = require('express-async-handler');
const Challenge = require('../models/Challenge');
const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

// Trim a value coming from multipart/form-data (always strings, may be undefined)
const clean = (value) => (typeof value === 'string' ? value.trim() : '');

// @desc    Submit a new challenge (with optional images / PDFs)
// @route   POST /api/challenges
// @access  Private (citizen only)
const createChallenge = asyncHandler(async (req, res) => {
  // Only pick the fields a citizen is allowed to set.
  // status, priority, requiredExpertise, assignedUniversity, adminRemarks and
  // submittedBy are never taken from the request body.
  const title = clean(req.body.title);
  const description = clean(req.body.description);
  const category = clean(req.body.category);
  const state = clean(req.body.state);
  const district = clean(req.body.district);
  const villageOrCity = clean(req.body.villageOrCity);
  const location = clean(req.body.location);

  // ----- Validation (never trust the frontend alone) -----
  const missing = [];
  if (!title) missing.push('title');
  if (!description) missing.push('description');
  if (!category) missing.push('category');
  if (!state) missing.push('state');
  if (!district) missing.push('district');
  if (!villageOrCity) missing.push('villageOrCity');
  if (missing.length) {
    return fail(res, 400, `Please provide: ${missing.join(', ')}`);
  }

  if (title.length < 5 || title.length > 150) {
    return fail(res, 400, 'Title must be between 5 and 150 characters');
  }
  if (description.length < 20 || description.length > 2000) {
    return fail(res, 400, 'Description must be between 20 and 2000 characters');
  }
  if (!Challenge.CATEGORIES.includes(category)) {
    return fail(res, 400, `Invalid category. Allowed: ${Challenge.CATEGORIES.join(', ')}`);
  }
  if (location.length > 300) {
    return fail(res, 400, 'Location cannot exceed 300 characters');
  }

  // ----- Upload files (already validated by uploadChallengeFiles middleware) -----
  const files = req.files || [];
  const results = await Promise.allSettled(files.map((file) => uploadToCloudinary(file)));

  const uploaded = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  const failed = results.find((r) => r.status === 'rejected');

  if (failed) {
    // Remove anything that did upload, so we don't leave orphan files behind
    await Promise.all(uploaded.map((img) => deleteFromCloudinary(img.publicId, img.resourceType)));
    console.error('Challenge file upload failed:', failed.reason && failed.reason.message);
    return fail(res, 502, 'File upload failed. Please try again');
  }

  // ----- Save -----
  try {
    const challenge = await Challenge.create({
      title,
      description,
      category,
      state,
      district,
      villageOrCity,
      location,
      images: uploaded,
      submittedBy: req.user._id
    });

    return res.status(201).json({ success: true, data: challenge });
  } catch (error) {
    await Promise.all(uploaded.map((img) => deleteFromCloudinary(img.publicId, img.resourceType)));
    throw error;
  }
});

// @desc    List challenges (citizen: own only, admin: all). Optional ?status= filter
// @route   GET /api/challenges
// @access  Private (citizen, admin)
const getChallenges = asyncHandler(async (req, res) => {
  const filter = {};

  // Access control: a citizen can only ever see their own challenges
  if (req.user.role === 'citizen') {
    filter.submittedBy = req.user._id;
  }

  // Optional status filter, e.g. /api/challenges?status=approved
  const { status } = req.query;
  if (status !== undefined && status !== '') {
    if (typeof status !== 'string' || !Challenge.STATUSES.includes(status)) {
      return fail(res, 400, `Invalid status. Allowed: ${Challenge.STATUSES.join(', ')}`);
    }
    filter.status = status;
  }

  let query = Challenge.find(filter).select('-statusHistory').sort({ createdAt: -1 });

  // Admin needs to know who submitted each challenge
  if (req.user.role === 'admin') {
    query = query.populate('submittedBy', 'name email');
  }

  const challenges = await query;

  res.status(200).json({ success: true, count: challenges.length, data: challenges });
});

// @desc    Get one challenge's full details (owner citizen or admin only)
// @route   GET /api/challenges/:id
// @access  Private (citizen, admin)
const getChallengeById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return fail(res, 400, 'Invalid challenge id');
  }

  const challenge = await Challenge.findById(id);
  if (!challenge) {
    return fail(res, 404, 'Challenge not found');
  }

  // Ownership check: only the citizen who submitted it, or an admin
  const isAdmin = req.user.role === 'admin';
  const isOwner = String(challenge.submittedBy) === String(req.user._id);
  if (!isAdmin && !isOwner) {
    return fail(res, 403, 'Not authorized to view this challenge');
  }

  // Populate only after access is confirmed
  await challenge.populate([
    { path: 'submittedBy', select: 'name email' },
    { path: 'statusHistory.changedBy', select: 'name role' }
  ]);

  res.status(200).json({ success: true, data: challenge });
});

module.exports = { createChallenge, getChallenges, getChallengeById };