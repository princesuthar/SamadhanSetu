const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const SocialImpact = require('../models/SocialImpact');
const { getOptionalModel } = require('../utils/optionalModel');
const { syncProjectProgress } = require('../services/projectProgressService');

const isValidObjectId = (id) =>
  typeof id === 'string' &&
  /^[a-fA-F0-9]{24}$/.test(id) &&
  mongoose.Types.ObjectId.isValid(id);

function parseBeneficiariesCount(value) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  if (typeof value !== 'string') return null;

  const rawValue = value.trim();
  if (!/^\d+$/.test(rawValue)) return null;

  const count = Number(rawValue);
  return Number.isSafeInteger(count) && count > 0 ? count : null;
}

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
  } = req.body || {};

  const normalizedProjectTitle = typeof projectTitle === 'string' ? projectTitle.trim() : '';
  const normalizedOutcomeSummary = typeof outcomeSummary === 'string'
    ? outcomeSummary.trim()
    : '';
  const normalizedBeneficiariesCount = parseBeneficiariesCount(beneficiariesCount);

  if (!normalizedProjectTitle || normalizedProjectTitle.length > 200) {
    return res.status(400).json({
      success: false,
      message: 'Project title is required and cannot exceed 200 characters.'
    });
  }
  if (normalizedBeneficiariesCount === null) {
    return res.status(400).json({
      success: false,
      message: 'Beneficiaries count must be a positive whole number.'
    });
  }
  if (!normalizedOutcomeSummary || normalizedOutcomeSummary.length > 1000) {
    return res.status(400).json({
      success: false,
      message: 'Outcome summary is required and cannot exceed 1000 characters.'
    });
  }

  const optionalTextFields = [
    ['category', category],
    ['district', district],
    ['targetGroup', targetGroup],
    ['impactMetrics', impactMetrics]
  ];
  for (const [field, value] of optionalTextFields) {
    if (value !== undefined && value !== null && typeof value !== 'string') {
      return res.status(400).json({
        success: false,
        message: `${field} must be a string.`
      });
    }
  }
  if (typeof targetGroup === 'string' && targetGroup.trim().length > 150) {
    return res.status(400).json({
      success: false,
      message: 'Target group cannot exceed 150 characters.'
    });
  }
  if (typeof impactMetrics === 'string' && impactMetrics.trim().length > 500) {
    return res.status(400).json({
      success: false,
      message: 'Impact metrics cannot exceed 500 characters.'
    });
  }

  const hasProjectId = projectId !== undefined && projectId !== null && projectId !== '';
  if (hasProjectId && !isValidObjectId(projectId)) {
    return res.status(400).json({
      success: false,
      message: 'Project ID is invalid.'
    });
  }

  let resolvedCompletedAt = new Date();
  if (completedAt !== undefined && completedAt !== null && completedAt !== '') {
    resolvedCompletedAt = new Date(completedAt);
    if (Number.isNaN(resolvedCompletedAt.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Completion date must be valid.'
      });
    }
  }

  if (hasProjectId) {
    const Project = getOptionalModel('Project', '../models/Project');
    if (!Project) {
      return res.status(503).json({
        success: false,
        message: 'Project records are unavailable, so project completion cannot be verified.'
      });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }
    await syncProjectProgress(project);
    if (project.status !== 'completed' || project.progress !== 100) {
      return res.status(400).json({
        success: false,
        message: 'All project milestones must be completed before recording project impact.'
      });
    }
  }

  const impact = await SocialImpact.create({
    projectId: hasProjectId ? projectId : undefined,
    projectTitle: normalizedProjectTitle,
    category: typeof category === 'string' ? category.trim() : undefined,
    district: typeof district === 'string' ? district.trim() : undefined,
    beneficiariesCount: normalizedBeneficiariesCount,
    targetGroup: typeof targetGroup === 'string' ? targetGroup.trim() : undefined,
    outcomeSummary: normalizedOutcomeSummary,
    impactMetrics: typeof impactMetrics === 'string' ? impactMetrics.trim() : undefined,
    recordedBy: req.user.id,
    completedAt: resolvedCompletedAt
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
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Social impact record ID is invalid.'
    });
  }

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
