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
    query = query
      .populate('submittedBy', 'name email')
      .populate('assignedUniversity', 'universityName');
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
    { path: 'assignedUniversity', select: 'universityName' },
    { path: 'statusHistory.changedBy', select: 'name role' }
  ]);

  res.status(200).json({ success: true, data: challenge });
});

// @desc    Edit and resubmit a challenge that the admin marked as "needs_info"
// @route   PUT /api/challenges/:id
// @access  Private (citizen who owns it)
// Body (multipart/form-data): any of title, description, category, state, district,
// villageOrCity, location; optional removeImages (publicId, repeat the key for many);
// optional new files in "images". The challenge goes back to status "submitted".
const updateChallenge = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return fail(res, 400, 'Invalid challenge id');
  }

  const challenge = await Challenge.findById(id);
  if (!challenge) {
    return fail(res, 404, 'Challenge not found');
  }
  if (String(challenge.submittedBy) !== String(req.user._id)) {
    return fail(res, 403, 'Not authorized to edit this challenge');
  }
  if (challenge.status !== 'needs_info') {
    return fail(res, 400, 'Only challenges that need more information can be edited');
  }

  // ----- Validate the fields that were sent (only these may be changed) -----
  const updates = {};
  for (const field of ['title', 'description', 'category', 'state', 'district', 'villageOrCity', 'location']) {
    if (req.body[field] === undefined) continue;
    const value = clean(req.body[field]);

    if (!value && field !== 'location') {
      return fail(res, 400, `${field} cannot be empty`);
    }
    if (field === 'title' && (value.length < 5 || value.length > 150)) {
      return fail(res, 400, 'Title must be between 5 and 150 characters');
    }
    if (field === 'description' && (value.length < 20 || value.length > 2000)) {
      return fail(res, 400, 'Description must be between 20 and 2000 characters');
    }
    if (field === 'category' && !Challenge.CATEGORIES.includes(value)) {
      return fail(res, 400, `Invalid category. Allowed: ${Challenge.CATEGORIES.join(', ')}`);
    }
    if (field === 'location' && value.length > 300) {
      return fail(res, 400, 'Location cannot exceed 300 characters');
    }
    updates[field] = value;
  }

  // ----- Work out which existing files to keep / remove -----
  const removeIds = [].concat(req.body.removeImages || []).filter((v) => typeof v === 'string');
  const removed = challenge.images.filter((img) => removeIds.includes(img.publicId));
  const kept = challenge.images.filter((img) => !removeIds.includes(img.publicId));
  const newFiles = req.files || [];

  if (kept.length + newFiles.length > 5) {
    return fail(res, 400, 'A challenge can have a maximum of 5 files in total');
  }
  if (Object.keys(updates).length === 0 && removed.length === 0 && newFiles.length === 0) {
    return fail(res, 400, 'No changes provided');
  }

  // ----- Upload new files -----
  const results = await Promise.allSettled(newFiles.map((file) => uploadToCloudinary(file)));
  const uploaded = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  const failed = results.find((r) => r.status === 'rejected');

  if (failed) {
    await Promise.all(uploaded.map((img) => deleteFromCloudinary(img.publicId, img.resourceType)));
    console.error('Challenge file upload failed:', failed.reason && failed.reason.message);
    return fail(res, 502, 'File upload failed. Please try again');
  }

  // ----- Apply changes and resubmit -----
  Object.assign(challenge, updates);
  challenge.images = [...kept.map((img) => img.toObject()), ...uploaded];
  challenge.status = 'submitted';
  challenge.statusHistory.push({
    status: 'submitted',
    remarks: 'Resubmitted by citizen',
    changedBy: req.user._id
  });

  try {
    await challenge.save();
  } catch (error) {
    await Promise.all(uploaded.map((img) => deleteFromCloudinary(img.publicId, img.resourceType)));
    throw error;
  }

  // Only delete removed files from Cloudinary after the save succeeded
  await Promise.all(removed.map((img) => deleteFromCloudinary(img.publicId, img.resourceType)));

  res.status(200).json({ success: true, data: challenge });
});

// @desc    Admin review challenge (approve, reject, request info, set priority, requiredExpertise)
// @route   PUT /api/admin/challenges/:id/review
// @access  Private (admin only)
const reviewChallenge = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return fail(res, 400, 'Invalid challenge id');
  }

  const challenge = await Challenge.findById(id);
  if (!challenge) {
    return fail(res, 404, 'Challenge not found');
  }

  const { action, priority, requiredExpertise, adminRemarks } = req.body;

  // Validate action
  const validActions = ['approve', 'reject', 'needs_info'];
  if (!action || !validActions.includes(action)) {
    return fail(res, 400, `Invalid action. Must be one of: ${validActions.join(', ')}`);
  }

  // Validate priority if provided
  if (priority && !Challenge.PRIORITIES.includes(priority)) {
    return fail(res, 400, `Invalid priority. Allowed: ${Challenge.PRIORITIES.join(', ')}`);
  }

  // Validate requiredExpertise if provided
  if (requiredExpertise) {
    if (!Array.isArray(requiredExpertise)) {
      return fail(res, 400, 'requiredExpertise must be an array');
    }
    const invalid = requiredExpertise.filter((e) => !Challenge.EXPERTISE.includes(e));
    if (invalid.length > 0) {
      return fail(res, 400, `Invalid expertise: ${invalid.join(', ')}. Allowed: ${Challenge.EXPERTISE.join(', ')}`);
    }
  }

  // Apply changes
  const previousStatus = challenge.status;
  
  if (action === 'approve') {
    challenge.status = 'approved';
  } else if (action === 'reject') {
    challenge.status = 'rejected';
  } else if (action === 'needs_info') {
    challenge.status = 'needs_info';
  }

  if (priority) challenge.priority = priority;
  if (requiredExpertise) challenge.requiredExpertise = requiredExpertise;
  if (adminRemarks !== undefined) challenge.adminRemarks = adminRemarks;

  // Add to status history
  challenge.statusHistory.push({
    status: challenge.status,
    remarks: adminRemarks || `Challenge ${action} by admin`,
    changedBy: req.user._id
  });

  await challenge.save();

  // Populate for response
  await challenge.populate([
    { path: 'submittedBy', select: 'name email' },
    { path: 'statusHistory.changedBy', select: 'name role' }
  ]);

  res.status(200).json({ success: true, data: challenge });
});

// @desc    Admin assign university to challenge
// @route   PUT /api/admin/assign/:id
// @access  Private (admin only)
const assignUniversity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { universityId } = req.body;

  if (!/^[0-9a-fA-F]{24}$/.test(id)) {
    return fail(res, 400, 'Invalid challenge id');
  }
  if (!universityId || !/^[0-9a-fA-F]{24}$/.test(universityId)) {
    return fail(res, 400, 'Valid universityId is required');
  }

  const challenge = await Challenge.findById(id);
  if (!challenge) {
    return fail(res, 404, 'Challenge not found');
  }

  // Verify challenge is in a state that can be assigned
  if (!['approved', 'rejected'].includes(challenge.status)) {
    return fail(res, 400, 'Challenge must be approved or rejected before assignment');
  }

  // Verify university exists and is verified
  const University = require('../models/University');
  const User = require('../models/User');
  
  const university = await University.findById(universityId);
  if (!university) {
    return fail(res, 404, 'University not found');
  }

  const uniUser = await User.findById(university.user);
  if (!uniUser || uniUser.accountStatus !== 'verified') {
    return fail(res, 400, 'University account must be verified');
  }

  challenge.assignedUniversity = universityId;
  challenge.status = 'assigned';
  challenge.statusHistory.push({
    status: 'assigned',
    remarks: `University assigned by admin`,
    changedBy: req.user._id
  });

  await challenge.save();

  // Stage 5 assignment notification: tell the university and the citizen
  try {
    const notifyModule = require('../utils/createNotification');
    const notifyUser = notifyModule.createNotification || notifyModule;
    await notifyUser(
      uniUser._id,
      'New Challenge Assigned',
      `The admin assigned the challenge "${challenge.title}" to your university. Please accept or reject it.`,
      'challenge',
      challenge._id
    );
    await notifyUser(
      challenge.submittedBy,
      'University Assigned',
      `${university.universityName} has been assigned to your challenge "${challenge.title}".`,
      'challenge',
      challenge._id
    );
  } catch (err) {
    console.error('Assignment notification failed:', err.message);
  }

  await challenge.populate([
    { path: 'submittedBy', select: 'name email' },
    { path: 'assignedUniversity', select: 'universityName expertise' },
    { path: 'statusHistory.changedBy', select: 'name role' }
  ]);

  res.status(200).json({ success: true, data: challenge });
});

module.exports = { createChallenge, getChallenges, getChallengeById, updateChallenge, reviewChallenge, assignUniversity };