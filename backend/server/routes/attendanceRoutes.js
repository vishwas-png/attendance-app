const express = require('express');
const router = express.Router();
const { protect, authorizeRole } = require('../middlewares/authMiddleware');
const {
  markAttendance,
  getCourseStudents,
  getStudentAttendanceForCourse,
} = require('../controllers/attendanceController');

// Teacher routes
router.get(
  '/course/:courseId/students',
  protect,
  authorizeRole('teacher'),
  getCourseStudents
);

router.post(
  '/mark',
  protect,
  authorizeRole('teacher'),
  markAttendance
);

// Student routes
router.get(
  '/student/:courseId',
  protect,
  authorizeRole('student'),
  getStudentAttendanceForCourse
);

module.exports = router;