const express = require('express');
const authRoutes = require('./authRoutes');

const router = express.Router();

// Mount routes
router.use('/auth', authRoutes);

// M1 - Citizen and Challenge Management
router.use('/challenges', require('./challengeRoutes'));

// Future routes will be added here
// router.use('/industry', industryRoutes);
// router.use('/notifications', notificationRoutes);
// router.use('/admin', adminRoutes);
// router.use('/projects', projectRoutes);
// router.use('/collaborations', collaborationRoutes);
// router.use('/challenges', challengeRoutes);
// router.use('/assignments', assignmentRoutes);

module.exports = router;