const asyncHandler = require('express-async-handler');
const Project = require('../models/Project');
const Proposal = require('../models/Proposal');
const University = require('../models/University');
const Challenge = require('../models/Challenge');
const User = require('../models/User');
const createNotification = require('../utils/createNotification');

// @desc    Get project by challenge ID
// @route   GET /api/projects/challenge/:challengeId
// @access  Private (university, admin, citizen - for tracking)
const getProjectByChallenge = asyncHandler(async (req, res) => {
  const { challengeId } = req.params;

  let query = Project.findOne({ challenge: challengeId })
    .populate('university', 'universityName')
    .populate('team', 'teamName members facultyMentor')
    .populate('proposal', 'solutionDescription technologies budget timeline');

  // If university role, verify they own the project
  if (req.user.role === 'university') {
    const university = await University.findOne({ user: req.user._id });
    if (!university) {
      return res.status(404).json({ success: false, message: 'University profile not found' });
    }
    query = query.where('university').equals(university._id);
  }

  // If citizen role, verify they submitted the challenge
  if (req.user.role === 'citizen') {
    const challenge = await Challenge.findById(challengeId);
    if (!challenge || String(challenge.submittedBy) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this project' });
    }
  }

  const project = await query;

  if (!project) {
    return res.status(404).json({ success: false, message: 'Project not found' });
  }

  res.status(200).json({ success: true, data: project });
});

// @desc    Update project progress
// @route   PUT /api/projects/:id/progress
// @access  Private (university only)
const updateProgress = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { progress, status } = req.body; // progress: 0-100, status: 'in_progress' | 'completed'

  const project = await Project.findById(id);
  if (!project) {
    return res.status(404).json({ success: false, message: 'Project not found' });
  }

  // Verify ownership
  const university = await University.findOne({ user: req.user._id });
  if (!university || String(project.university) !== String(university._id)) {
    return res.status(403).json({ success: false, message: 'Not authorized to update this project' });
  }

  if (progress !== undefined) {
    if (typeof progress !== 'number' || progress < 0 || progress > 100) {
      return res.status(400).json({ success: false, message: 'Progress must be a number between 0 and 100' });
    }
    project.progress = progress;
  }

  if (status) {
    if (!['in_progress', 'completed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be "in_progress" or "completed"' });
    }
    project.status = status;
  }

  // Auto-complete if progress reaches 100%
  if (project.progress === 100 && project.status !== 'completed') {
    project.status = 'completed';
  }

  await project.save();

  // Notify admin and citizen
  const challenge = await Challenge.findById(project.challenge);
  if (challenge) {
    const admins = await User.find({ role: 'admin' }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createNotification(
          admin._id,
          'Project Progress Updated',
          `Project "${project.title}" progress updated to ${project.progress}%`,
          'challenge',
          project._id
        )
      )
    );

    await createNotification(
      challenge.submittedBy,
      'Project Progress Updated',
      `Your challenge "${challenge.title}" project progress: ${project.progress}%`,
      'challenge',
      project._id
    );
  }

  res.status(200).json({ success: true, data: project });
});

// @desc    Submit final report
// @route   PUT /api/projects/:id/final-report
// @access  Private (university only)
const submitFinalReport = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { summary, fileUrl } = req.body;

  if (!summary) {
    return res.status(400).json({ success: false, message: 'Summary is required' });
  }

  const project = await Project.findById(id);
  if (!project) {
    return res.status(404).json({ success: false, message: 'Project not found' });
  }

  // Verify ownership
  const university = await University.findOne({ user: req.user._id });
  if (!university || String(project.university) !== String(university._id)) {
    return res.status(403).json({ success: false, message: 'Not authorized to submit final report for this project' });
  }

  if (project.status !== 'completed' && project.progress < 100) {
    return res.status(400).json({ success: false, message: 'Project must be completed or at 100% progress before submitting final report' });
  }

  project.finalReport = {
    summary,
    fileUrl: fileUrl || '',
    submittedAt: new Date()
  };
  project.status = 'completed';
  project.progress = 100;
  await project.save();

  // Notify admin and citizen
  const challenge = await Challenge.findById(project.challenge);
  if (challenge) {
    const admins = await User.find({ role: 'admin' }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createNotification(
          admin._id,
          'Final Report Submitted',
          `Final report submitted for project "${project.title}"`,
          'challenge',
          project._id
        )
      )
    );

    await createNotification(
      challenge.submittedBy,
      'Project Completed',
      `The project for your challenge "${challenge.title}" has been completed and the final report is available.`,
      'challenge',
      project._id
    );
  }

  res.status(200).json({ success: true, data: project });
});

// @desc    Get all projects (admin only)
// @route   GET /api/admin/projects
// @access  Private (admin only)
const getAllProjects = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && status !== 'all') {
    filter.status = status;
  }

  const projects = await Project.find(filter)
    .populate('university', 'universityName')
    .populate('challenge', 'title category priority')
    .populate('team', 'teamName')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: projects.length, data: projects });
});

module.exports = { getProjectByChallenge, updateProgress, submitFinalReport, getAllProjects };