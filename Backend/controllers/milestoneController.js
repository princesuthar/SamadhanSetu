const asyncHandler = require('express-async-handler');
const Milestone = require('../models/Milestone');
const Project = require('../models/Project');
const University = require('../models/University');
const Challenge = require('../models/Challenge');
const User = require('../models/User');
const createNotification = require('../utils/createNotification');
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
  const { title, description, dueDate } = req.body;

  if (!title) {
    return res.status(400).json({ success: false, message: 'Milestone title is required' });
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

  const milestone = await Milestone.findById(id).populate('project');
  if (!milestone) {
    return res.status(404).json({ success: false, message: 'Milestone not found' });
  }

  // Verify ownership via project
  if (!(await ownsProject(req.user._id, milestone.project))) {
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

  const milestone = await Milestone.findById(id).populate('project');
  if (!milestone) {
    return res.status(404).json({ success: false, message: 'Milestone not found' });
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