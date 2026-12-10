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
  const university = await University.findOne({ user: req.user._id });
  if (!university || String(project.university) !== String(university._id)) {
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
    const university = await University.findOne({ user: req.user._id });
    if (!university || String(project.university) !== String(university._id)) {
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
// @route   PUT /api/milestones/:id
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
  const university = await University.findOne({ user: req.user._id });
  if (!university || String(milestone.project.university) !== String(university._id)) {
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

// @desc    Delete milestone
// @route   DELETE /api/milestones/:id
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
  const university = await University.findOne({ user: req.user._id });
  if (!university || String(milestone.project.university) !== String(university._id)) {
    return res.status(403).json({ success: false, message: 'Not authorized to delete this milestone' });
  }

  await milestone.deleteOne();
  await syncProjectProgress(milestone.project);
  await notifyMilestoneChange(milestone, milestone.project, 'Milestone Removed', 'removed');

  res.status(200).json({ success: true, message: 'Milestone deleted' });
});

module.exports = { addMilestone, getMilestones, updateMilestone, deleteMilestone };