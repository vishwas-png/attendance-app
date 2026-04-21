const express = require('express');
const router = express.Router();
const { protect, authorizeRole } = require('../middlewares/authMiddleware');
const { getTeacherDashboard, getStudentDashboard } = require('../controllers/dashboardControllers');

// Only teachers can access this
router.get('/teacher', protect, authorizeRole('teacher'), getTeacherDashboard);

// Only students can access this
router.get('/student', protect, authorizeRole('student'), getStudentDashboard);

module.exports = router;