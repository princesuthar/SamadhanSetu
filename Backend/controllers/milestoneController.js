const asyncHandler = require('express-async-handler');
const Milestone = require('../models/Milestone');
const Project = require('../models/Project');
const University = require('../models/University');
const Challenge = require('../models/Challenge');
const User = require('../models/User');
const createNotification = require('../utils/createNotification');

// @desc    Add milestone to project
// @route   POST /api/projects/:id/milestones
// @access  Private (university only)
const addMilestone = asyncHandler(async (req, res) => {
  const { id } = req.params; // project ID
  const { title, description, dueDate } = req.body;

  if (!title) {
    return res.status(400).json({ success: false, message: 'Milestone title is required' });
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
    title,
    description: description || '',
    dueDate: dueDate ? new Date(dueDate) : null,
    status: 'pending',
    evidence: []
  });

  res.status(201).json({ success: true, data: milestone });
});

// @desc    Get milestones for a project
// @route   GET /api/projects/:id/milestones
// @access  Private (university, admin, citizen)
const getMilestones = asyncHandler(async (req, res) => {
  const { id } = req.params; // project ID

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

  const milestone = await Milestone.findById(id).populate('project');
  if (!milestone) {
    return res.status(404).json({ success: false, message: 'Milestone not found' });
  }

  // Verify ownership via project
  const university = await University.findOne({ user: req.user._id });
  if (!university || String(milestone.project.university) !== String(university._id)) {
    return res.status(403).json({ success: false, message: 'Not authorized to update this milestone' });
  }

  if (title) milestone.title = title;
  if (description !== undefined) milestone.description = description;
  if (dueDate) milestone.dueDate = new Date(dueDate);
  if (status) {
    if (!['pending', 'in_progress', 'completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }
    milestone.status = status;
  }
  if (evidence) {
    if (!Array.isArray(evidence)) {
      return res.status(400).json({ success: false, message: 'Evidence must be an array' });
    }
    milestone.evidence = evidence;
  }

  await milestone.save();

  // Notify admin and citizen if milestone completed
  if (status === 'completed') {
    const challenge = await Challenge.findById(milestone.project.challenge);
    if (challenge) {
      const admins = await User.find({ role: 'admin' }).select('_id');
      await Promise.all(
        admins.map((admin) =>
          createNotification(
            admin._id,
            'Milestone Completed',
            `Milestone "${milestone.title}" completed for project "${milestone.project.title}"`,
            'challenge',
            milestone._id
          )
        )
      );

      await createNotification(
        challenge.submittedBy,
        'Milestone Completed',
        `Milestone "${milestone.title}" completed for your challenge "${challenge.title}"`,
        'challenge',
        milestone._id
      );
    }
  }

  res.status(200).json({ success: true, data: milestone });
});

// @desc    Delete milestone
// @route   DELETE /api/milestones/:id
// @access  Private (university only)
const deleteMilestone = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const milestone = await Milestone.findById(id).populate('project');
  if (!milestone) {
    return res.status(404).json({ success: false, message: 'Milestone not found' });
  }

  // Verify ownership via project
  const university = await University.findOne({ user: req.user._id });
  if (!university || String(milestone.project.university) !== String(university._id)) {
    return res.status(403).json({ success: false, message: 'Not authorized to delete this milestone' });
  }

  await milestone.deleteOne();

  res.status(200).json({ success: true, message: 'Milestone deleted' });
});

module.exports = { addMilestone, getMilestones, updateMilestone, deleteMilestone };