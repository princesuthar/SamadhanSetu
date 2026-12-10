const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  getProjectByChallenge,
  getMyProjects,
  updateProgress,
  submitFinalReport,
  getAllProjects
} = require('../controllers/projectController');
const { addMilestone, getMilestones, updateMilestone, deleteMilestone } = require('../controllers/milestoneController');

const router = express.Router();

router.use(protect);

// GET /api/projects/challenge/:challengeId - get project for a challenge
router.get('/challenge/:challengeId', authorize('university', 'admin', 'citizen'), getProjectByChallenge);
router.get('/mine', authorize('university'), getMyProjects);

// PUT /api/projects/:id/progress - university updates progress
router.put('/:id/progress', authorize('university'), updateProgress);

// PUT /api/projects/:id/final-report - university submits final report
router.put('/:id/final-report', authorize('university'), submitFinalReport);

// Admin routes
router.get('/admin', authorize('admin'), getAllProjects);

// Milestone routes (nested under project)
// POST /api/projects/:id/milestones - add milestone
router.post('/:id/milestones', authorize('university'), addMilestone);

// GET /api/projects/:id/milestones - get milestones
router.get('/:id/milestones', authorize('university', 'admin', 'citizen'), getMilestones);

// Milestone individual routes
// PUT /api/projects/milestones/:id - update milestone
router.put('/milestones/:id', authorize('university'), updateMilestone);

// DELETE /api/projects/milestones/:id - delete milestone
router.delete('/milestones/:id', authorize('university'), deleteMilestone);

module.exports = router;