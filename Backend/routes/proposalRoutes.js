const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  createProposal,
  getProposalByChallenge,
  reviewProposal,
  getAllProposals
} = require('../controllers/proposalController');

const router = express.Router();

router.use(protect);

// POST /api/proposals - university submits a proposal
router.post('/', authorize('university'), createProposal);

// GET /api/proposals/challenge/:challengeId - get proposal for a challenge
router.get('/challenge/:challengeId', authorize('university', 'admin'), getProposalByChallenge);

// Admin routes
router.get('/admin', authorize('admin'), getAllProposals);
router.put('/admin/:id/review', authorize('admin'), reviewProposal);

module.exports = router;