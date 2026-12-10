const Milestone = require('../models/Milestone');

async function syncProjectProgress(project) {
  const milestones = await Milestone.find({ project: project._id }).select('status');
  const totalMilestones = milestones.length;
  const completedMilestones = milestones.filter(
    (milestone) => milestone.status === 'completed'
  ).length;

  const progress = totalMilestones
    ? Math.min(100, Math.round((completedMilestones / totalMilestones) * 100))
    : 0;
  const status =
    totalMilestones > 0 && completedMilestones === totalMilestones
      ? 'completed'
      : 'in_progress';

  if (project.progress !== progress || project.status !== status) {
    project.progress = progress;
    project.status = status;
    await project.save();
  }
  return project;
}

module.exports = { syncProjectProgress };
