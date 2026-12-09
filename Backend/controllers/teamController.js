const asyncHandler = require('express-async-handler');
const Team = require('../models/Team');
const University = require('../models/University');
const Challenge = require('../models/Challenge');
const createNotification = require('../utils/createNotification');

// @desc    Create a team for a challenge
// @route   POST /api/teams
// @access  Private (university only)
const createTeam = asyncHandler(async (req, res) => {
  const { challengeId, teamName, members, facultyMentor } = req.body;

  // Validate required fields
  if (!challengeId || !teamName || !members || !facultyMentor) {
    return res.status(400).json({
      success: false,
      message: 'Please provide challengeId, teamName, members, and facultyMentor'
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
    return res.status(400).json({ success: false, message: 'Challenge must be accepted before creating a team' });
  }

  // Check if team already exists for this challenge
  const existingTeam = await Team.findOne({ challenge: challengeId, university: university._id });
  if (existingTeam) {
    return res.status(400).json({ success: false, message: 'Team already exists for this challenge' });
  }

  // Validate members array
  if (!Array.isArray(members) || members.length === 0) {
    return res.status(400).json({ success: false, message: 'At least one team member is required' });
  }

  for (const member of members) {
    if (!member.name || !member.email) {
      return res.status(400).json({ success: false, message: 'Each member must have name and email' });
    }
  }

  // Validate faculty mentor
  if (!facultyMentor.name || !facultyMentor.email) {
    return res.status(400).json({ success: false, message: 'Faculty mentor must have name and email' });
  }

  const team = await Team.create({
    university: university._id,
    challenge: challengeId,
    teamName,
    members,
    facultyMentor
  });

  res.status(201).json({ success: true, data: team });
});

// @desc    Get team for a challenge
// @route   GET /api/teams/challenge/:challengeId
// @access  Private (university, admin)
const getTeamByChallenge = asyncHandler(async (req, res) => {
  const { challengeId } = req.params;

  let query = Team.findOne({ challenge: challengeId }).populate('university', 'universityName');

  // If university role, verify they own the team
  if (req.user.role === 'university') {
    const university = await University.findOne({ user: req.user._id });
    if (!university) {
      return res.status(404).json({ success: false, message: 'University profile not found' });
    }
    query = query.where('university').equals(university._id);
  }

  const team = await query;

  if (!team) {
    return res.status(404).json({ success: false, message: 'Team not found' });
  }

  res.status(200).json({ success: true, data: team });
});

// @desc    Update team
// @route   PUT /api/teams/:id
// @access  Private (university only)
const updateTeam = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { teamName, members, facultyMentor } = req.body;

  const team = await Team.findById(id);
  if (!team) {
    return res.status(404).json({ success: false, message: 'Team not found' });
  }

  // Verify ownership
  const university = await University.findOne({ user: req.user._id });
  if (!university || String(team.university) !== String(university._id)) {
    return res.status(403).json({ success: false, message: 'Not authorized to update this team' });
  }

  if (teamName) team.teamName = teamName;
  if (members) {
    if (!Array.isArray(members) || members.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one team member is required' });
    }
    for (const member of members) {
      if (!member.name || !member.email) {
        return res.status(400).json({ success: false, message: 'Each member must have name and email' });
      }
    }
    team.members = members;
  }
  if (facultyMentor) {
    if (!facultyMentor.name || !facultyMentor.email) {
      return res.status(400).json({ success: false, message: 'Faculty mentor must have name and email' });
    }
    team.facultyMentor = facultyMentor;
  }

  await team.save();

  res.status(200).json({ success: true, data: team });
});

module.exports = { createTeam, getTeamByChallenge, updateTeam };