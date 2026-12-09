const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { createTeam, getTeamByChallenge, updateTeam } = require('../controllers/teamController');

const router = express.Router();

router.use(protect);

// POST /api/teams - university creates a team
router.post('/', authorize('university'), createTeam);

// GET /api/teams/challenge/:challengeId - get team for a challenge
router.get('/challenge/:challengeId', authorize('university', 'admin'), getTeamByChallenge);

// PUT /api/teams/:id - university updates their team
router.put('/:id', authorize('university'), updateTeam);

module.exports = router;