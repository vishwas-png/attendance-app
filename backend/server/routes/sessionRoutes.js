const express = require('express');
const router = express.Router();
const { protect, authorizeRole } = require('../middlewares/authMiddleware');
const {
  startSession,
  getActiveSession,
  submitLocationCheck,
  closeSession,
  overrideAttendance,
  getSessionResults,
} = require('../controllers/sessionController');

// Teacher routes
router.post('/start',          protect, authorizeRole('teacher'), startSession);
router.post('/close',          protect, authorizeRole('teacher'), closeSession);
router.post('/override',       protect, authorizeRole('teacher'), overrideAttendance);
router.get('/results/:sessionId', protect, authorizeRole('teacher'), getSessionResults);

// Student routes
router.get('/active/:courseId',   protect, authorizeRole('student'), getActiveSession);
router.post('/location-check',    protect, authorizeRole('student'), submitLocationCheck);

module.exports = router;