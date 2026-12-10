const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Industry = require('../models/Industry');
const Collaboration = require('../models/Collaboration');
const Notification = require('../models/Notification');
const SocialImpact = require('../models/SocialImpact');
const { getOptionalModel } = require('../utils/optionalModel');

// Helper to convert aggregation [{ _id, count }] into { [key]: count }
function aggToMap(rows) {
  return rows.reduce((acc, row) => {
    const key = row._id || 'unknown';
    acc[key] = row.count;
    return acc;
  }, {});
}

// @desc    Get platform-wide admin analytics
// @route   GET /api/admin/analytics
// @access  Private (Admin only)
const getAnalytics = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    usersByRoleRows,
    usersByStatusRows,
    totalIndustries,
    totalCollaborations,
    collabByStatusRows,
    collabByTypeRows,
    totalNotifications,
    impactAgg
  ] = await Promise.all([
    User.countDocuments(),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    User.aggregate([{ $group: { _id: '$accountStatus', count: { $sum: 1 } } }]),
    Industry.countDocuments(),
    Collaboration.countDocuments(),
    Collaboration.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Collaboration.aggregate([{ $group: { _id: '$supportType', count: { $sum: 1 } } }]),
    Notification.countDocuments(),
    SocialImpact.aggregate([
      {
        $group: {
          _id: null,
          totalRecorded: { $sum: 1 },
          totalBeneficiaries: { $sum: '$beneficiariesCount' }
        }
      }
    ])
  ]);

  const Challenge = getOptionalModel('Challenge', '../models/Challenge');
  const Project = getOptionalModel('Project', '../models/Project');
  const University = getOptionalModel('University', '../models/University');
  const Proposal = getOptionalModel('Proposal', '../models/Proposal');

  let challenges = { available: false, total: 0, byStatus: {}, byCategory: {}, byDistrict: {} };
  if (Challenge) {
    const [total, byStatusRows, byCategoryRows, byDistrictRows] = await Promise.all([
      Challenge.countDocuments(),
      Challenge.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Challenge.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Challenge.aggregate([{ $group: { _id: '$district', count: { $sum: 1 } } }])
    ]);
    challenges = {
      available: true,
      total,
      byStatus: aggToMap(byStatusRows),
      byCategory: aggToMap(byCategoryRows),
      byDistrict: aggToMap(byDistrictRows)
    };
  }

  let projects = { available: false, total: 0, active: 0, completed: 0, byStatus: {} };
  if (Project) {
    const [total, byStatusRows] = await Promise.all([
      Project.countDocuments(),
      Project.aggregate([
        { $group: { _id: { $ifNull: ['$status', '$projectStatus'] }, count: { $sum: 1 } } }
      ])
    ]);
    const byStatus = aggToMap(byStatusRows);
    projects = {
      available: true,
      total,
      active: byStatus.in_progress || 0,
      completed: byStatus.completed || 0,
      byStatus
    };
  }

  let universitiesCount = 0;
  if (University) {
    universitiesCount = await University.countDocuments();
  }

  let proposals = { available: Boolean(Proposal), total: 0, byStatus: {} };
  if (Proposal) {
    const [total, byStatusRows] = await Promise.all([
      Proposal.countDocuments(),
      Proposal.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
    ]);
    proposals = {
      available: true,
      total,
      byStatus: aggToMap(byStatusRows)
    };
  }

  res.status(200).json({
    success: true,
    data: {
      users: {
        total: totalUsers,
        byRole: aggToMap(usersByRoleRows),
        byStatus: aggToMap(usersByStatusRows)
      },
      organizations: {
        industries: totalIndustries,
        universities: universitiesCount
      },
      collaborations: {
        total: totalCollaborations,
        byStatus: aggToMap(collabByStatusRows),
        bySupportType: aggToMap(collabByTypeRows)
      },
      challenges,
      projects,
      proposals,
      notifications: {
        total: totalNotifications
      },
      impacts: {
        totalRecorded: impactAgg[0]?.totalRecorded || 0,
        totalBeneficiaries: impactAgg[0]?.totalBeneficiaries || 0
      },
      modulesIntegrated: {
        users: true,
        industries: true,
        collaborations: true,
        challenges: Boolean(Challenge),
        universities: Boolean(University),
        proposals: Boolean(Proposal),
        projects: Boolean(Project)
      }
    }
  });
});

module.exports = { getAnalytics };
