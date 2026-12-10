const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Project = require('../models/Project');
const Proposal = require('../models/Proposal');
const University = require('../models/University');
const Challenge = require('../models/Challenge');
const User = require('../models/User');
const createNotification = require('../utils/createNotification');
const notifyProjectStakeholders = require('../utils/notifyProjectStakeholders');
const { syncProjectProgress } = require('../services/projectProgressService');

const isValidObjectId = (id) =>
  typeof id === 'string' && /^[a-fA-F0-9]{24}$/.test(id) && mongoose.Types.ObjectId.isValid(id);

// @desc    Get project by challenge ID
// @route   GET /api/projects/challenge/:challengeId
// @access  Private (university, admin, citizen - for tracking)
const getProjectByChallenge = asyncHandler(async (req, res) => {
  const { challengeId } = req.params;
  if (!isValidObjectId(challengeId)) {
    return res.status(400).json({ success: false, message: 'Invalid challenge ID' });
  }

  let query = Project.findOne({ challenge: challengeId })
    .populate('university', 'universityName')
    .populate('team', 'teamName');

  // If university role, verify they own the project
  if (req.user.role === 'university') {
    const university = await University.findOne({ user: req.user._id });
    if (!university) {
      return res.status(404).json({ success: false, message: 'University profile not found' });
    }
    query = query.where('university').equals(university._id);
    query = query
      .populate('team', 'teamName members facultyMentor')
      .populate('proposal', 'solutionDescription technologies budget timeline');
  } else if (req.user.role === 'admin') {
    query = query
      .populate('team', 'teamName members facultyMentor')
      .populate('proposal', 'solutionDescription technologies budget timeline');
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

  await syncProjectProgress(project);
  res.status(200).json({ success: true, data: project });
});

// @desc    Get all projects owned by the logged-in university
// @route   GET /api/projects/mine
// @access  Private (university only)
const getMyProjects = asyncHandler(async (req, res) => {
  const university = await University.findOne({ user: req.user._id });
  if (!university) {
    return res.status(404).json({ success: false, message: 'University profile not found' });
  }

  const projects = await Project.find({ university: university._id })
    .populate('challenge', 'title description category district state')
    .populate('university', 'universityName')
    .populate('team', 'teamName')
    .populate('proposal', 'solutionDescription')
    .sort({ updatedAt: -1 });

  await Promise.all(projects.map((project) => syncProjectProgress(project)));
  res.status(200).json({ success: true, count: projects.length, data: projects });
});

// @desc    Update project progress
// @route   PUT /api/projects/:id/progress
// @access  Private (university only)
const updateProgress = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { progress, status } = req.body; // progress: 0-100, status: 'in_progress' | 'completed'

  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid project ID' });
  }

  const project = await Project.findById(id);
  if (!project) {
    return res.status(404).json({ success: false, message: 'Project not found' });
  }

  // Verify ownership
  const university = await University.findOne({ user: req.user._id });
  if (!university || String(project.university) !== String(university._id)) {
    return res.status(403).json({ success: false, message: 'Not authorized to update this project' });
  }

  if (progress !== undefined &&
      (typeof progress !== 'number' || progress < 0 || progress > 100)) {
    return res.status(400).json({ success: false, message: 'Progress must be a number between 0 and 100' });
  }
  if (status !== undefined && !['in_progress', 'completed'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status must be "in_progress" or "completed"' });
  }

  const previousProgress = project.progress;
  const previousStatus = project.status;
  await syncProjectProgress(project);
  if (progress !== undefined && progress !== project.progress) {
    return res.status(400).json({
      success: false,
      message: 'Project progress is calculated from completed milestones.'
    });
  }
  if (status !== undefined && status !== project.status) {
    return res.status(400).json({
      success: false,
      message: 'Project status is calculated from milestone completion.'
    });
  }

  const progressChanged =
    previousProgress !== project.progress || previousStatus !== project.status;
  if (progressChanged) {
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
  }

  res.status(200).json({ success: true, data: project });
});

// @desc    Submit final report
// @route   PUT /api/projects/:id/final-report
// @access  Private (university only)
const submitFinalReport = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { summary, fileUrl } = req.body;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid project ID' });
  }
  if (typeof summary !== 'string' || !summary.trim()) {
    return res.status(400).json({ success: false, message: 'Summary is required' });
  }
  if (fileUrl !== undefined && typeof fileUrl !== 'string') {
    return res.status(400).json({ success: false, message: 'Evidence URL must be a string' });
  }
  if (fileUrl) {
    try {
      const evidenceUrl = new URL(fileUrl);
      if (!['http:', 'https:'].includes(evidenceUrl.protocol)) throw new Error('Unsupported URL protocol');
    } catch (error) {
      return res.status(400).json({ success: false, message: 'Evidence URL must be a valid HTTP or HTTPS URL' });
    }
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

  await syncProjectProgress(project);
  if (project.status !== 'completed' || project.progress !== 100) {
    return res.status(400).json({
      success: false,
      message: 'All project milestones must be completed before submitting the final report.'
    });
  }

  const wasFinalReportSubmitted = Boolean(project.finalReport?.submittedAt);
  project.finalReport = {
    summary: summary.trim(),
    fileUrl: fileUrl || '',
    submittedAt: new Date()
  };
  project.status = 'completed';
  project.progress = 100;
  await project.save();

  if (!wasFinalReportSubmitted) {
    const challenge = await Challenge.findById(project.challenge);
    if (challenge) {
      await notifyProjectStakeholders({
        challenge,
        citizenTitle: 'Project Completed',
        citizenMessage: `The project for your challenge "${challenge.title}" has been completed and the final report is available.`,
        adminTitle: 'Final Report Submitted',
        adminMessage: `Final report submitted for project "${project.title}"`,
        relatedId: project._id
      });
    }
  }

  res.status(200).json({ success: true, data: project });
});

// @desc    Get all projects (admin only)
// @route   GET /api/admin/projects
// @access  Private (admin only)
const getAllProjects = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const projects = await Project.find({})
    .populate('university', 'universityName')
    .populate('challenge', 'title description category priority')
    .populate('team', 'teamName')
    .populate('proposal', 'solutionDescription')
    .sort({ createdAt: -1 });
  await Promise.all(projects.map((project) => syncProjectProgress(project)));
  const filteredProjects = status && status !== 'all'
    ? projects.filter((project) => project.status === status)
    : projects;

  res.status(200).json({
    success: true,
    count: filteredProjects.length,
    data: filteredProjects
  });
});

module.exports = {
  getProjectByChallenge,
  getMyProjects,
  updateProgress,
  submitFinalReport,
  getAllProjects
};