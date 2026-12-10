const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Milestone = require('../models/Milestone');
const Project = require('../models/Project');
const University = require('../models/University');
const Challenge = require('../models/Challenge');
const notifyProjectStakeholders = require('../utils/notifyProjectStakeholders');
const { syncProjectProgress } = require('../services/projectProgressService');

const isValidObjectId = (id) =>
  typeof id === 'string' && /^[a-fA-F0-9]{24}$/.test(id) && mongoose.Types.ObjectId.isValid(id);

function parseDueDate(value) {
  if (value === undefined || value === null || value === '') return { date: null };
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? { error: true } : { date };
}

function isValidEvidence(evidence) {
  return Array.isArray(evidence) && evidence.every((item) => {
    if (!item || typeof item.url !== 'string' || !item.url.trim()) return false;
    try {
      const url = new URL(item.url);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (error) {
      return false;
    }
  });
}

async function notifyMilestoneChange(milestone, project, title, changeDescription) {
  const challenge = await Challenge.findById(project.challenge);
  if (!challenge) return;

  await notifyProjectStakeholders({
    challenge,
    citizenTitle: title,
    citizenMessage: `Milestone "${milestone.title}" was ${changeDescription} for your challenge "${challenge.title}".`,
    adminTitle: title,
    adminMessage: `Milestone "${milestone.title}" was ${changeDescription} for project "${project.title}".`,
    relatedId: milestone._id
  });
}
const { uploadToCloudinary, deleteFromCloudinary } = require('../config/cloudinary');

const MAX_EVIDENCE_PER_MILESTONE = 10;

// Checks that the logged-in university owns the project. Returns true or false.
const ownsProject = async (userId, project) => {
  const university = await University.findOne({ user: userId });
  return Boolean(university) && String(project.university) === String(university._id);
};

// @desc    Add milestone to project
// @route   POST /api/projects/:id/milestones
// @access  Private (university only)
const addMilestone = asyncHandler(async (req, res) => {
  const { id } = req.params; // project ID
  const { title, description, dueDate, evidence } = req.body;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid project ID' });
  }
  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ success: false, message: 'Milestone title is required' });
  }
  if (title.trim().length > 150) {
    return res.status(400).json({ success: false, message: 'Milestone title cannot exceed 150 characters' });
  }
  if (description !== undefined && typeof description !== 'string') {
    return res.status(400).json({ success: false, message: 'Milestone description must be a string' });
  }
  if (description && description.length > 1000) {
    return res.status(400).json({ success: false, message: 'Milestone description cannot exceed 1000 characters' });
  }
  const parsedDueDate = parseDueDate(dueDate);
  if (parsedDueDate.error) {
    return res.status(400).json({ success: false, message: 'Due date must be a valid date' });
  }
  if (evidence !== undefined && !isValidEvidence(evidence)) {
    return res.status(400).json({
      success: false,
      message: 'Evidence must be an array of entries with valid HTTP or HTTPS URLs'
    });
  }

  const project = await Project.findById(id);
  if (!project) {
    return res.status(404).json({ success: false, message: 'Project not found' });
  }

  // Verify ownership
  if (!(await ownsProject(req.user._id, project))) {
    return res.status(403).json({ success: false, message: 'Not authorized to add milestones to this project' });
  }

  const milestone = await Milestone.create({
    project: id,
    title: title.trim(),
    description: description || '',
    dueDate: parsedDueDate.date,
    status: 'pending',
    evidence: evidence || []
  });
  await syncProjectProgress(project);
  await notifyMilestoneChange(milestone, project, 'Milestone Created', 'created');

  res.status(201).json({ success: true, data: milestone });
});

// @desc    Get milestones for a project
// @route   GET /api/projects/:id/milestones
// @access  Private (university, admin, citizen)
const getMilestones = asyncHandler(async (req, res) => {
  const { id } = req.params; // project ID
  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid project ID' });
  }

  const project = await Project.findById(id);
  if (!project) {
    return res.status(404).json({ success: false, message: 'Project not found' });
  }

  // Verify access
  if (req.user.role === 'university') {
    if (!(await ownsProject(req.user._id, project))) {
      return res.status(403).json({ success: false, message: 'Not authorized to view milestones for this project' });
    }
  } else if (req.user.role === 'citizen') {
    const challenge = await Challenge.findById(project.challenge);
    if (!challenge || String(challenge.submittedBy) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized to view milestones for this project' });
    }
  }

  const milestones = await Milestone.find({ project: id }).sort({ dueDate: 1, createdAt: 1 });

  res.status(200).json({ success: true, count: milestones.length, data: milestones });
});

// @desc    Update milestone
// @route   PUT /api/projects/milestones/:id
// @access  Private (university only)
const updateMilestone = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, description, dueDate, status, evidence } = req.body;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid milestone ID' });
  }
  if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
    return res.status(400).json({ success: false, message: 'Milestone title cannot be empty' });
  }
  if (title && title.trim().length > 150) {
    return res.status(400).json({ success: false, message: 'Milestone title cannot exceed 150 characters' });
  }
  if (description !== undefined && typeof description !== 'string') {
    return res.status(400).json({ success: false, message: 'Milestone description must be a string' });
  }
  if (description && description.length > 1000) {
    return res.status(400).json({ success: false, message: 'Milestone description cannot exceed 1000 characters' });
  }
  if (status !== undefined && !['pending', 'in_progress', 'completed'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status' });
  }
  const parsedDueDate = dueDate === undefined ? null : parseDueDate(dueDate);
  if (parsedDueDate?.error) {
    return res.status(400).json({ success: false, message: 'Due date must be a valid date' });
  }
  if (evidence !== undefined && !isValidEvidence(evidence)) {
    return res.status(400).json({
      success: false,
      message: 'Evidence must be an array of entries with valid HTTP or HTTPS URLs'
    });
  }

  const milestone = await Milestone.findById(id).populate('project');
  if (!milestone) {
    return res.status(404).json({ success: false, message: 'Milestone not found' });
  }
  if (!milestone.project) {
    return res.status(404).json({ success: false, message: 'Milestone project not found' });
  }

  // Verify ownership via project
  if (!(await ownsProject(req.user._id, milestone.project))) {
    return res.status(403).json({ success: false, message: 'Not authorized to update this milestone' });
  }

  const previousStatus = milestone.status;
  const currentEvidence = (milestone.evidence || []).map((item) => [
    String(item.name || '').trim(),
    String(item.url || '').trim()
  ]);
  const requestedEvidence = evidence?.map((item) => [
    String(item.name || '').trim(),
    String(item.url || '').trim()
  ]);
  const statusChanged = status !== undefined && status !== previousStatus;
  const hasChanges = (
    (title !== undefined && milestone.title !== title.trim()) ||
    (description !== undefined && (milestone.description || '') !== description) ||
    (dueDate !== undefined &&
      (milestone.dueDate ? new Date(milestone.dueDate).getTime() : null) !==
        (parsedDueDate.date ? parsedDueDate.date.getTime() : null)) ||
    statusChanged ||
    (evidence !== undefined &&
      JSON.stringify(currentEvidence) !== JSON.stringify(requestedEvidence))
  );

  if (title !== undefined) milestone.title = title.trim();
  if (description !== undefined) milestone.description = description;
  if (dueDate !== undefined) milestone.dueDate = parsedDueDate.date;
  if (status !== undefined) milestone.status = status;
  if (evidence !== undefined) milestone.evidence = evidence;

  await milestone.save();
  await syncProjectProgress(milestone.project);

  if (hasChanges) {
    const notificationTitle = statusChanged
      ? status === 'completed'
        ? 'Milestone Completed'
        : 'Milestone Status Updated'
      : 'Milestone Updated';
    const changeDescription = statusChanged
      ? status === 'completed'
        ? 'completed'
        : `updated to ${status.replace('_', ' ')}`
      : 'updated';

    await notifyMilestoneChange(
      milestone,
      milestone.project,
      notificationTitle,
      changeDescription
    );
  }

  res.status(200).json({ success: true, data: milestone });
});

// @desc    Upload evidence files for a milestone
// @route   POST /api/projects/milestones/:id/evidence
// @access  Private (university only)
// Body: multipart/form-data, files in the field "images" (JPG, PNG, WEBP, PDF; 5 MB each; up to 5 files)
const addEvidence = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (files.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Please attach at least one file in the "images" field'
    });
  }

  const milestone = await Milestone.findById(req.params.id).populate('project');
  if (!milestone) {
    return res.status(404).json({ success: false, message: 'Milestone not found' });
  }

  if (!(await ownsProject(req.user._id, milestone.project))) {
    return res.status(403).json({ success: false, message: 'Not authorized to add evidence to this milestone' });
  }

  if (milestone.evidence.length + files.length > MAX_EVIDENCE_PER_MILESTONE) {
    return res.status(400).json({
      success: false,
      message: `A milestone can hold at most ${MAX_EVIDENCE_PER_MILESTONE} evidence files`
    });
  }

  // Upload every file; if any fails, remove the ones that did upload
  const results = await Promise.allSettled(
    files.map((file) => uploadToCloudinary(file, 'samadhansetu/milestones'))
  );
  const uploaded = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  const failed = results.find((r) => r.status === 'rejected');

  const cleanup = () =>
    Promise.all(
      uploaded.map((item) =>
        deleteFromCloudinary(
          item.publicId || item.public_id,
          item.resourceType || item.resource_type || 'image'
        )
      )
    );

  if (failed) {
    await cleanup();
    return res.status(502).json({
      success: false,
      message: `File upload failed: ${failed.reason?.message || 'unknown error'}`
    });
  }

  const newEvidence = uploaded.map((item, index) => ({
    name: files[index].originalname,
    url: item.url || item.secure_url,
    publicId: item.publicId || item.public_id,
    resourceType: item.resourceType || item.resource_type || 'image'
  }));

  if (newEvidence.some((item) => !item.url)) {
    await cleanup();
    return res.status(500).json({ success: false, message: 'Upload finished but no file URL was returned' });
  }

  milestone.evidence.push(...newEvidence);

  try {
    await milestone.save();
  } catch (err) {
    await cleanup();
    throw err;
  }

  res.status(201).json({
    success: true,
    data: { _id: milestone._id, evidence: milestone.evidence }
  });
});

// @desc    Remove one evidence file from a milestone
// @route   DELETE /api/projects/milestones/:id/evidence/:evidenceId
// @access  Private (university only)
const deleteEvidence = asyncHandler(async (req, res) => {
  const { id, evidenceId } = req.params;

  const milestone = await Milestone.findById(id).populate('project');
  if (!milestone) {
    return res.status(404).json({ success: false, message: 'Milestone not found' });
  }

  if (!(await ownsProject(req.user._id, milestone.project))) {
    return res.status(403).json({ success: false, message: 'Not authorized to change this milestone' });
  }

  const item = milestone.evidence.id(evidenceId);
  if (!item) {
    return res.status(404).json({ success: false, message: 'Evidence file not found' });
  }

  const { publicId, resourceType } = item;
  milestone.evidence.pull(evidenceId);
  await milestone.save();

  // Remove the file from Cloudinary only after the database change succeeded
  if (publicId) {
    await deleteFromCloudinary(publicId, resourceType || 'image');
  }

  res.status(200).json({
    success: true,
    data: { _id: milestone._id, evidence: milestone.evidence }
  });
});

// @desc    Delete milestone
// @route   DELETE /api/projects/milestones/:id
// @access  Private (university only)
const deleteMilestone = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid milestone ID' });
  }

  const milestone = await Milestone.findById(id).populate('project');
  if (!milestone) {
    return res.status(404).json({ success: false, message: 'Milestone not found' });
  }
  if (!milestone.project) {
    return res.status(404).json({ success: false, message: 'Milestone project not found' });
  }

  // Verify ownership via project
  if (!(await ownsProject(req.user._id, milestone.project))) {
    return res.status(403).json({ success: false, message: 'Not authorized to delete this milestone' });
  }

  const files = milestone.evidence.filter((item) => item.publicId);

  await milestone.deleteOne();

  // Clean up the uploaded files too
  await Promise.all(
    files.map((item) => deleteFromCloudinary(item.publicId, item.resourceType || 'image'))
  );
  await syncProjectProgress(milestone.project);
  await notifyMilestoneChange(milestone, milestone.project, 'Milestone Removed', 'removed');

  res.status(200).json({ success: true, message: 'Milestone deleted' });
});

module.exports = {
  addMilestone,
  getMilestones,
  updateMilestone,
  addEvidence,
  deleteEvidence,
  deleteMilestone
};