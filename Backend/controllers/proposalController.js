const asyncHandler = require('express-async-handler');
const Proposal = require('../models/Proposal');
const Team = require('../models/Team');
const University = require('../models/University');
const Challenge = require('../models/Challenge');
const User = require('../models/User');
const createNotification = require('../utils/createNotification');
const { syncChallengeStatus } = require('../utils/syncChallengeStatus');
const { getOptionalModel } = require('../utils/optionalModel');

// @desc    Submit a proposal for a challenge (or resubmit after a rejection)
// @route   POST /api/proposals
// @access  Private (university only)
const createProposal = asyncHandler(async (req, res) => {
  const { challengeId, solutionDescription, technologies, budget, timeline } = req.body;

  // Validate required fields
  if (!challengeId || !solutionDescription) {
    return res.status(400).json({
      success: false,
      message: 'Please provide challengeId and solutionDescription'
    });
  }

  // Verify university profile exists
  const university = await University.findOne({ user: req.user._id });
  if (!university) {
    return res.status(404).json({ success: false, message: 'University profile not found' });
  }

  // Verify challenge exists and is accepted by this university
  const challenge = await Challenge.findById(challengeId);
  if (!challenge) {
    return res.status(404).json({ success: false, message: 'Challenge not found' });
  }

  if (String(challenge.assignedUniversity) !== String(university._id)) {
    return res.status(403).json({ success: false, message: 'Challenge not assigned to your university' });
  }

  if (challenge.status !== 'accepted') {
    return res.status(400).json({ success: false, message: 'Challenge must be accepted before submitting a proposal' });
  }

  // Verify team exists for this challenge
  const team = await Team.findOne({ challenge: challengeId, university: university._id });
  if (!team) {
    return res.status(400).json({ success: false, message: 'Team must be created before submitting a proposal' });
  }

  // A proposal that is waiting for review or already approved cannot be replaced
  const existingProposal = await Proposal.findOne({ challenge: challengeId, university: university._id });
  if (existingProposal && existingProposal.status !== 'rejected') {
    return res.status(400).json({ success: false, message: 'Proposal already exists for this challenge' });
  }

  let proposal;
  const isResubmission = Boolean(existingProposal);

  if (existingProposal) {
    // Resubmission after a rejection: reuse the same record and send it back for review
    existingProposal.team = team._id;
    existingProposal.solutionDescription = solutionDescription;
    existingProposal.technologies = Array.isArray(technologies) ? technologies : [];
    existingProposal.budget = Number(budget) || 0;
    existingProposal.timeline = timeline || '';
    existingProposal.status = 'submitted';
    existingProposal.adminRemarks = '';
    existingProposal.reviewedAt = undefined;
    proposal = await existingProposal.save();
  } else {
    proposal = await Proposal.create({
      challenge: challengeId,
      university: university._id,
      team: team._id,
      solutionDescription,
      technologies: Array.isArray(technologies) ? technologies : [],
      budget: Number(budget) || 0,
      timeline: timeline || '',
      status: 'submitted'
    });
  }

  // Notify admin
  const admins = await User.find({ role: 'admin' }).select('_id');
  await Promise.all(
    admins.map((admin) =>
      createNotification(
        admin._id,
        isResubmission ? 'Proposal Resubmitted' : 'New Proposal Submitted',
        `University ${university.universityName} ${isResubmission ? 'resubmitted' : 'submitted'} a proposal for "${challenge.title}"`,
        'challenge',
        proposal._id
      )
    )
  );

  res.status(201).json({ success: true, data: proposal });
});

// @desc    Get proposal for a challenge
// @route   GET /api/proposals/challenge/:challengeId
// @access  Private (university, admin)
const getProposalByChallenge = asyncHandler(async (req, res) => {
  const { challengeId } = req.params;

  let query = Proposal.findOne({ challenge: challengeId })
    .populate('university', 'universityName')
    .populate('team', 'teamName members facultyMentor');

  // If university role, verify they own the proposal
  if (req.user.role === 'university') {
    const university = await University.findOne({ user: req.user._id });
    if (!university) {
      return res.status(404).json({ success: false, message: 'University profile not found' });
    }
    query = query.where('university').equals(university._id);
  }

  const proposal = await query;

  if (!proposal) {
    return res.status(404).json({ success: false, message: 'Proposal not found' });
  }

  res.status(200).json({ success: true, data: proposal });
});

// @desc    Admin review proposal (approve/reject)
// @route   PUT /api/proposals/admin/:id/review
// @access  Private (admin only)
const reviewProposal = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { action, adminRemarks } = req.body; // 'approve' or 'reject'

  if (!action || !['approve', 'reject'].includes(action)) {
    return res.status(400).json({ success: false, message: 'Action must be "approve" or "reject"' });
  }

  const proposal = await Proposal.findById(id)
    .populate('university', 'universityName user')
    .populate('challenge', 'title');

  if (!proposal) {
    return res.status(404).json({ success: false, message: 'Proposal not found' });
  }

  if (proposal.status !== 'submitted') {
    return res.status(409).json({ success: false, message: 'Proposal has already been reviewed' });
  }

  const Project = action === 'approve'
    ? getOptionalModel('Project', '../models/Project')
    : null;
  if (action === 'approve' && !Project) {
    return res.status(503).json({
      success: false,
      message: 'Project creation is unavailable. Please try again later.'
    });
  }

  const updatedProposal = await Proposal.findOneAndUpdate(
    { _id: proposal._id, status: 'submitted' },
    {
      $set: {
        status: action === 'approve' ? 'approved' : 'rejected',
        adminRemarks: adminRemarks || '',
        reviewedAt: new Date()
      }
    },
    { new: true, runValidators: true }
  );
  if (!updatedProposal) {
    return res.status(409).json({ success: false, message: 'Proposal has already been reviewed' });
  }

  if (action === 'approve') {
    try {
      const existingProject = await Project.findOne({ proposal: updatedProposal._id });
      if (!existingProject) {
        await Project.create({
          challenge: proposal.challenge._id,
          university: proposal.university._id,
          proposal: proposal._id,
          team: proposal.team,
          title: `Solution for: ${proposal.challenge.title}`,
          status: 'in_progress',
          progress: 0
        });
      }
    } catch (error) {
      await Proposal.updateOne(
        { _id: updatedProposal._id, status: 'approved' },
        { $set: { status: 'submitted', adminRemarks: '', reviewedAt: null } }
      );
      throw error;
    }
  }

  // Stage 5: the challenge moves to in_progress once its proposal is approved
  if (action === 'approve') {
    await syncChallengeStatus(
      proposal.challenge._id,
      'in_progress',
      'Proposal approved, project started',
      req.user._id,
      ['accepted']
    );
  }

  // Notify university
  await createNotification(
    proposal.university.user,
    `Proposal ${action === 'approve' ? 'Approved' : 'Rejected'}`,
    `Your proposal for "${proposal.challenge.title}" has been ${action === 'approve' ? 'approved' : 'rejected'} by admin.${adminRemarks ? ` Remarks: ${adminRemarks}` : ''}`,
    'challenge',
    proposal._id
  );

  // If approved, notify citizen
  if (action === 'approve') {
    const challenge = await Challenge.findById(proposal.challenge._id);
    if (challenge) {
      await createNotification(
        challenge.submittedBy,
        'Proposal Approved',
        `The proposal for your challenge "${challenge.title}" has been approved. Project implementation will begin.`,
        'challenge',
        proposal._id
      );
    }
  }

  res.status(200).json({
    success: true,
    data: {
      ...updatedProposal.toObject(),
      university: proposal.university,
      challenge: proposal.challenge
    }
  });
});

// @desc    Get all proposals (admin only)
// @route   GET /api/proposals/admin
// @access  Private (admin only)
const getAllProposals = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && status !== 'all') {
    filter.status = status;
  }

  const proposals = await Proposal.find(filter)
    .populate('university', 'universityName')
    .populate('challenge', 'title category priority')
    .populate('team', 'teamName')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: proposals.length, data: proposals });
});

module.exports = { createProposal, getProposalByChallenge, reviewProposal, getAllProposals };