
const express = require('express');
const authRoutes = require('./authRoutes');
const universityRoutes = require('./universityRoutes');
const challengeRoutes = require('./challengeRoutes');
const industryRoutes = require('./industryRoutes');
const notificationRoutes = require('./notificationRoutes');
const adminRoutes = require('./adminRoutes');
const adminChallengeRoutes = require('./adminChallengeRoutes');
const collaborationRoutes = require('./collaborationRoutes');
const teamRoutes = require('./teamRoutes');
const proposalRoutes = require('./proposalRoutes');
const projectRoutes = require('./projectRoutes');

const router = express.Router();

// Health check for deployment monitoring
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'samadhansetu-api'
  });
});

// Mount routes
router.use('/auth', authRoutes);
router.use('/universities', universityRoutes);
router.use('/challenges', challengeRoutes);
router.use('/industry', industryRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminChallengeRoutes);
router.use('/admin', adminRoutes);
router.use('/collaborations', collaborationRoutes);
router.use('/teams', teamRoutes);
router.use('/proposals', proposalRoutes);
router.use('/projects', projectRoutes);

module.exports = router;
