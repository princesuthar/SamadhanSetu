const express = require('express');
const authRoutes = require('./authRoutes');

const router = express.Router();

// Mount routes
router.use('/auth', authRoutes);
router.use('/industry', require('./industryRoutes'));
router.use('/notifications', require('./notificationRoutes'));

// Future routes will be added here
router.use('/admin', require('./adminRoutes'));
router.use('/collaborations', require('./collaborationRoutes'));
// router.use('/projects', projectRoutes);
// router.use('/challenges', challengeRoutes);
// router.use('/assignments', assignmentRoutes);

module.exports = router;