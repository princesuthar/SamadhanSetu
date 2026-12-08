const express = require('express');
const authRoutes = require('./authRoutes');
const universityRoutes = require('./universityRoutes');

const router = express.Router();

// Mount routes
router.use('/auth', authRoutes);
router.use('/universities', universityRoutes);

// Future routes will be added here
// router.use('/industry', industryRoutes);
// router.use('/notifications', notificationRoutes);
// router.use('/admin', adminRoutes);
// router.use('/projects', projectRoutes);
// router.use('/collaborations', collaborationRoutes);
// router.use('/challenges', challengeRoutes);
// router.use('/assignments', assignmentRoutes);

module.exports = router;