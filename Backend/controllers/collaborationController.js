const asyncHandler = require('express-async-handler');
const Collaboration = require('../models/Collaboration');
const Industry = require('../models/Industry');
const User = require('../models/User');
const createNotification = require('../utils/createNotification');
const { getOptionalModel } = require('../utils/optionalModel');

// @desc    Browse approved/active projects for industry collaboration
// @route   GET /api/industry/projects
// @access  Private (Industry, Admin)
const getApprovedProjects = asyncHandler(async (req, res) => {
  const Project = getOptionalModel('Project', '../models/Project');
  if (!Project) {
    return res.status(200).json({
      success: true,
      modelAvailable: false,
      count: 0,
      data: []
    });
  }

  const { search, status } = req.query;
  const query = {};
  if (status && status !== 'all') {
    query.projectStatus = status;
  } else {
    query.projectStatus = { $in: ['approved', 'in_progress', 'active', 'started'] };
  }

  let projectsQuery = Project.find(query).sort({ createdAt: -1 });
  const Challenge = getOptionalModel('Challenge', '../models/Challenge');
  const University = getOptionalModel('University', '../models/University');

  if (Challenge) {
    projectsQuery = projectsQuery.populate({
      path: 'challengeId',
      select: 'title description category district state priority status'
    });
  }
  if (University) {
    projectsQuery = projectsQuery.populate({
      path: 'universityId',
      select: 'universityName location departments expertise'
    });
  }

  let projects = await projectsQuery.lean();

  if (search && search.trim()) {
    const term = search.trim().toLowerCase();
    projects = projects.filter((p) => {
      const title = (p.title || p.challengeId?.title || '').toLowerCase();
      const desc = (p.description || p.challengeId?.description || '').toLowerCase();
      const category = (p.challengeId?.category || '').toLowerCase();
      const uni = (p.universityId?.universityName || '').toLowerCase();
      return title.includes(term) || desc.includes(term) || category.includes(term) || uni.includes(term);
    });
  }

  res.status(200).json({
    success: true,
    modelAvailable: true,
    count: projects.length,
    data: projects
  });
});

// @desc    Send a collaboration request for a project
// @route   POST /api/industry/collaborations
// @access  Private (Verified Industry only)
const createCollaboration = asyncHandler(async (req, res) => {
  if (req.user.accountStatus !== 'verified') {
    return res.status(403).json({
      success: false,
      message: 'Your industry account must be verified before sending collaboration requests.'
    });
  }

  const industry = await Industry.findOne({ user: req.user.id });
  if (!industry) {
    return res.status(400).json({
      success: false,
      message: 'Please complete your Industry Profile before sending collaboration requests.'
    });
  }

  const { projectId, projectTitle, supportType, description, estimatedValue } = req.body;
  if (!projectId || !supportType || !description) {
    return res.status(400).json({
      success: false,
      message: 'Please provide projectId, supportType, and description.'
    });
  }

  const Project = getOptionalModel('Project', '../models/Project');
  let resolvedTitle = projectTitle;
  let universityUserId = null;

  if (Project) {
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    resolvedTitle = resolvedTitle || project.title;

    const University = getOptionalModel('University', '../models/University');
    if (University && project.universityId) {
      const uni = await University.findById(project.universityId).select('userId user');
      universityUserId = uni?.userId || uni?.user || null;
    }
  }

  const existingPending = await Collaboration.findOne({
    industryId: industry._id,
    projectId,
    status: 'pending'
  });
  if (existingPending) {
    return res.status(400).json({
      success: false,
      message: 'You already have a pending collaboration request for this project.'
    });
  }

  const collaboration = await Collaboration.create({
    industryId: industry._id,
    industryUserId: req.user.id,
    projectId,
    projectTitle: resolvedTitle,
    supportType,
    description,
    estimatedValue
  });

  industry.collaborations.push(collaboration._id);
  await industry.save();

  // Notify admins and (if available) the assigned university
  const admins = await User.find({ role: 'admin' }).select('_id');
  await Promise.all(
    admins.map((admin) =>
      createNotification(
        admin._id,
        'New Collaboration Request',
        `${industry.companyName} offered ${supportType} support for a project.`,
        'collaboration',
        collaboration._id
      )
    )
  );

  if (universityUserId) {
    await createNotification(
      universityUserId,
      'New Industry Collaboration Offer',
      `${industry.companyName} offered ${supportType} support for your project.`,
      'collaboration',
      collaboration._id
    );
  }

  res.status(201).json({
    success: true,
    data: collaboration
  });
});

// @desc    Get logged-in industry's collaboration requests
// @route   GET /api/industry/collaborations
// @access  Private (Industry only)
const getMyCollaborations = asyncHandler(async (req, res) => {
  const Project = getOptionalModel('Project', '../models/Project');
  let query = Collaboration.find({ industryUserId: req.user.id }).sort({ createdAt: -1 });

  if (Project) {
    query = query.populate('projectId', 'projectStatus progress challengeId universityId');
  }

  const collaborations = await query.lean();

  res.status(200).json({
    success: true,
    count: collaborations.length,
    data: collaborations
  });
});

// @desc    Get all collaborations for Admin / University review
// @route   GET /api/collaborations
// @access  Private (Admin, University)
const getAllCollaborations = asyncHandler(async (req, res) => {
  if (req.user.role === 'university' && req.user.accountStatus !== 'verified') {
    return res.status(403).json({
      success: false,
      message: 'Your university account must be verified to view collaborations.'
    });
  }

  const { status } = req.query;
  const filter = {};
  if (status && status !== 'all') {
    filter.status = status;
  }

  const Project = getOptionalModel('Project', '../models/Project');
  const University = getOptionalModel('University', '../models/University');

  // Scope university view to its own projects when University & Project models exist
  if (req.user.role === 'university' && Project && University) {
    const uni = await University.findOne({ $or: [{ userId: req.user.id }, { user: req.user.id }] });
    if (!uni) {
      return res.status(200).json({ success: true, count: 0, data: [] });
    }
    const uniProjects = await Project.find({ universityId: uni._id }).select('_id');
    filter.projectId = { $in: uniProjects.map((p) => p._id) };
  }

  let query = Collaboration.find(filter)
    .populate('industryId', 'companyName category location website')
    .populate('industryUserId', 'name email')
    .sort({ createdAt: -1 });

  if (Project) {
    query = query.populate('projectId', 'projectStatus progress title');
  }

  const collaborations = await query.lean();

  res.status(200).json({
    success: true,
    count: collaborations.length,
    data: collaborations
  });
});

// @desc    Accept or reject a collaboration request
// @route   PUT /api/collaborations/:id/respond
// @access  Private (Admin, University)
const respondToCollaboration = asyncHandler(async (req, res) => {
  if (req.user.role === 'university' && req.user.accountStatus !== 'verified') {
    return res.status(403).json({
      success: false,
      message: 'Your university account must be verified to review collaborations.'
    });
  }

  const { status, remarks } = req.body;
  if (!['accepted', 'rejected'].includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Status must be either "accepted" or "rejected"'
    });
  }

  const collaboration = await Collaboration.findById(req.params.id);
  if (!collaboration) {
    return res.status(404).json({
      success: false,
      message: 'Collaboration request not found'
    });
  }

  collaboration.status = status;
  collaboration.reviewedBy = req.user.id;
  collaboration.reviewRemarks = remarks || '';
  collaboration.reviewedAt = new Date();
  await collaboration.save();

  await createNotification(
    collaboration.industryUserId,
    `Collaboration ${status === 'accepted' ? 'Accepted' : 'Rejected'}`,
    `Your ${collaboration.supportType} collaboration request has been ${status}.${remarks ? ` Remarks: ${remarks}` : ''}`,
    'collaboration',
    collaboration._id
  );

  res.status(200).json({
    success: true,
    data: collaboration
  });
});

module.exports = {
  getApprovedProjects,
  createCollaboration,
  getMyCollaborations,
  getAllCollaborations,
  respondToCollaboration
};
