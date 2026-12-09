const express = require('express');
const authRoutes = require('./authRoutes');

const router = express.Router();

// Health check for deployment monitoring
router.get('/health', (req, res) => {
  res.status(200).json({ success: true, status: 'ok', service: 'samadhansetu-api' });
});

// Mount routes
router.use('/auth', authRoutes);
router.use('/industry', require('./industryRoutes'));
router.use('/notifications', require('./notificationRoutes'));

// M1 - Citizen and Challenge Management
router.use('/challenges', require('./challengeRoutes'));
router.use('/admin', require('./adminChallengeRoutes'));

// Future routes will be added here
router.use('/admin', require('./adminRoutes'));
router.use('/collaborations', require('./collaborationRoutes'));
// router.use('/projects', projectRoutes);
// router.use('/challenges', challengeRoutes);
// router.use('/assignments', assignmentRoutes);

module.exports = router;