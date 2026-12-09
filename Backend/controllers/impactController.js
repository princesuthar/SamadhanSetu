const asyncHandler = require('express-async-handler');
const SocialImpact = require('../models/SocialImpact');
const { getOptionalModel } = require('../utils/optionalModel');

// @desc    Get all recorded social impact entries
// @route   GET /api/admin/impacts
// @access  Private (Admin only)
const getImpacts = asyncHandler(async (req, res) => {
  const impacts = await SocialImpact.find({})
    .populate('recordedBy', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  const totalBeneficiaries = impacts.reduce(
    (sum, item) => sum + (item.beneficiariesCount || 0),
    0
  );

  res.status(200).json({
    success: true,
    count: impacts.length,
    totalBeneficiaries,
    data: impacts
  });
});

// @desc    Record social impact for a completed project/solution
// @route   POST /api/admin/impacts
// @access  Private (Admin only)
const createImpact = asyncHandler(async (req, res) => {
  const {
    projectId,
    projectTitle,
    category,
    district,
    beneficiariesCount,
    targetGroup,
    outcomeSummary,
    impactMetrics,
    completedAt
  } = req.body;

  if (!projectTitle || !beneficiariesCount || !outcomeSummary) {
    return res.status(400).json({
      success: false,
      message: 'Please provide projectTitle, beneficiariesCount, and outcomeSummary'
    });
  }

  let resolvedProjectId = projectId || undefined;
  let resolvedCategory = category;
  let resolvedDistrict = district;

  if (projectId) {
    const Project = getOptionalModel('Project', '../models/Project');
    if (Project) {
      const project = await Project.findById(projectId);
      if (!project) {
        return res.status(404).json({
          success: false,
          message: 'Project not found'
        });
      }
      // Mark project completed when impact is recorded if not already completed
      if (project.status && project.status !== 'completed') {
        project.status = 'completed';
        project.progress = 100;
        await project.save();
      } else if (project.projectStatus && project.projectStatus !== 'completed') {
        project.projectStatus = 'completed';
        project.progress = 100;
        await project.save();
      }
    }
  }

  const impact = await SocialImpact.create({
    projectId: resolvedProjectId,
    projectTitle,
    category: resolvedCategory,
    district: resolvedDistrict,
    beneficiariesCount: Number(beneficiariesCount),
    targetGroup,
    outcomeSummary,
    impactMetrics,
    recordedBy: req.user.id,
    completedAt: completedAt || new Date()
  });

  res.status(201).json({
    success: true,
    data: impact
  });
});

// @desc    Delete a social impact record
// @route   DELETE /api/admin/impacts/:id
// @access  Private (Admin only)
const deleteImpact = asyncHandler(async (req, res) => {
  const impact = await SocialImpact.findByIdAndDelete(req.params.id);

  if (!impact) {
    return res.status(404).json({
      success: false,
      message: 'Social impact record not found'
    });
  }

  res.status(200).json({
    success: true,
    data: {}
  });
});

module.exports = {
  getImpacts,
  createImpact,
  deleteImpact
};
