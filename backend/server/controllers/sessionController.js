const { PutCommand, GetCommand, UpdateCommand, QueryCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const dynamoDB = require('../config/dynamodb');
const { v4: uuidv4 } = require('uuid');

// ─── Haversine Formula ────────────────────────────────────
// Calculates distance in meters between two GPS coordinates
const getDistanceInMeters = (lat1, lng1, lat2, lng2) => {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// ─── START SESSION ────────────────────────────────────────
// Teacher clicks "Start Attendance"
// POST /api/session/start
const startSession = async (req, res) => {
  const { courseId, teacherLat, teacherLng } = req.body;

  try {
    // Check if session already active for this course today
    const today = new Date().toISOString().split('T')[0];
    const existing = await dynamoDB.send(new ScanCommand({
      TableName: process.env.SESSIONS_TABLE,
      FilterExpression: 'courseId = :courseId AND #date = :date AND #status = :status',
      ExpressionAttributeNames: {
        '#date': 'date',
        '#status': 'status',
      },
      ExpressionAttributeValues: {
        ':courseId': courseId,
        ':date': today,
        ':status': 'active',
      },
    }));

    if (existing.Items && existing.Items.length > 0) {
      return res.json({
        message: 'Session already active',
        session: existing.Items[0],
      });
    }

    // Create new session
    const sessionId = uuidv4();
    const session = {
      sessionId,
      courseId,
      teacherId: req.user.userId,
      teacherName: req.user.username,
      teacherLat,
      teacherLng,
      date: today,
      status: 'active',
      checkInterval: 15, // minutes between checks
      totalChecks: 4,
      completedChecks: 0,
      startedAt: new Date().toISOString(),
    };

    await dynamoDB.send(new PutCommand({
      TableName: process.env.SESSIONS_TABLE,
      Item: session,
    }));

    res.status(201).json({ message: 'Session started', session });

  } catch (error) {
    console.error('Start session error:', error);
    res.status(500).json({ message: error.message });
  }
};

// ─── GET ACTIVE SESSION ───────────────────────────────────
// Student polls this to check if attendance is in progress
// GET /api/session/active/:courseId
const getActiveSession = async (req, res) => {
  const { courseId } = req.params;
  const today = new Date().toISOString().split('T')[0];

  try {
    const result = await dynamoDB.send(new ScanCommand({
      TableName: process.env.SESSIONS_TABLE,
      FilterExpression: 'courseId = :courseId AND #date = :date AND #status = :status',
      ExpressionAttributeNames: {
        '#date': 'date',
        '#status': 'status',
      },
      ExpressionAttributeValues: {
        ':courseId': courseId,
        ':date': today,
        ':status': 'active',
      },
    }));

    if (!result.Items || result.Items.length === 0) {
      return res.json({ active: false });
    }

    const session = result.Items[0];

    // Check how many location checks student has submitted
    const studentId = req.user.userId;
    const checksResult = await dynamoDB.send(new QueryCommand({
      TableName: process.env.LOCATION_CHECKS_TABLE,
      KeyConditionExpression:
        'studentId = :studentId AND begins_with(#sk, :prefix)',
      ExpressionAttributeNames: { '#sk': 'sessionId#checkNum' },
      ExpressionAttributeValues: {
        ':studentId': studentId,
        ':prefix': `${session.sessionId}#`,
      },
    }));

    const submittedChecks = checksResult.Items || [];
    const nextCheckNum = submittedChecks.length + 1;

    // Calculate when next check is due
    const startedAt = new Date(session.startedAt);
    const nextCheckTime = new Date(
      startedAt.getTime() + (submittedChecks.length * 15 * 60 * 1000)
    );
    const now = new Date();
    const minutesUntilNextCheck = Math.max(
      0,
      Math.round((nextCheckTime - now) / 60000)
    );

    res.json({
      active: true,
      session: {
        sessionId: session.sessionId,
        courseId: session.courseId,
        totalChecks: session.totalChecks,
        completedChecks: submittedChecks.length,
        nextCheckNum,
        minutesUntilNextCheck,
        checksDue: now >= nextCheckTime && nextCheckNum <= session.totalChecks,
      },
    });

  } catch (error) {
    console.error('Get active session error:', error);
    res.status(500).json({ message: error.message });
  }
};

// ─── SUBMIT LOCATION CHECK ────────────────────────────────
// Student submits their location for a check
// POST /api/session/location-check
const submitLocationCheck = async (req, res) => {
  const { sessionId, studentLat, studentLng, checkNum } = req.body;
  const studentId = req.user.userId;

  try {
    // Get session to find teacher's location
    const sessionResult = await dynamoDB.send(new GetCommand({
      TableName: process.env.SESSIONS_TABLE,
      Key: { sessionId },
    }));

    const session = sessionResult.Item;
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }
    if (session.status !== 'active') {
      return res.status(400).json({ message: 'Session is no longer active' });
    }

    // Calculate distance
    const distance = getDistanceInMeters(
      session.teacherLat,
      session.teacherLng,
      studentLat,
      studentLng
    );

    const withinRange = distance <= 50; // 50 meters

    // Save location check
    await dynamoDB.send(new PutCommand({
      TableName: process.env.LOCATION_CHECKS_TABLE,
      Item: {
        studentId,
        'sessionId#checkNum': `${sessionId}#${checkNum}`,
        sessionId,
        checkNum,
        studentLat,
        studentLng,
        distance: Math.round(distance),
        withinRange,
        submittedAt: new Date().toISOString(),
      },
    }));

    res.json({
      message: withinRange ? 'Location verified ✅' : 'Outside range ❌',
      distance: Math.round(distance),
      withinRange,
      checkNum,
    });

  } catch (error) {
    console.error('Location check error:', error);
    res.status(500).json({ message: error.message });
  }
};

// ─── CLOSE SESSION ────────────────────────────────────────
// Teacher clicks "Close Session" — finalizes attendance
// POST /api/session/close
const closeSession = async (req, res) => {
  const { sessionId, courseId } = req.body;

  try {
    // Get session
    const sessionResult = await dynamoDB.send(new GetCommand({
      TableName: process.env.SESSIONS_TABLE,
      Key: { sessionId },
    }));
    const session = sessionResult.Item;
    if (!session) return res.status(404).json({ message: 'Session not found' });

    // Get all enrolled students in this course
    const courseResult = await dynamoDB.send(new GetCommand({
      TableName: process.env.COURSES_TABLE,
      Key: { courseId },
    }));
    const enrolledStudents = courseResult.Item?.enrolledStudents || [];

    const today = new Date().toISOString().split('T')[0];
    const results = [];

    // For each student, check all 4 location checks
    for (const studentId of enrolledStudents) {
      const checksResult = await dynamoDB.send(new QueryCommand({
        TableName: process.env.LOCATION_CHECKS_TABLE,
        KeyConditionExpression:
          'studentId = :studentId AND begins_with(#sk, :prefix)',
        ExpressionAttributeNames: { '#sk': 'sessionId#checkNum' },
        ExpressionAttributeValues: {
          ':studentId': studentId,
          ':prefix': `${sessionId}#`,
        },
      }));

      const checks = checksResult.Items || [];
      const allWithinRange = checks.length === 4 &&
        checks.every(c => c.withinRange === true);

      // Auto mark attendance based on geo checks
      const status = allWithinRange ? 'present' : 'absent';

      await dynamoDB.send(new PutCommand({
        TableName: process.env.ATTENDANCE_TABLE,
        Item: {
          studentId,
          'courseId#date': `${courseId}#${today}`,
          courseId,
          date: today,
          status,
          markedBy: 'system-geo',
          sessionId,
          geoChecks: checks.length,
          allChecksWithinRange: allWithinRange,
          markedAt: new Date().toISOString(),
          canOverride: true,
        },
      }));

      results.push({ studentId, status, checksSubmitted: checks.length });
    }

    // Mark session as closed
    await dynamoDB.send(new PutCommand({
      TableName: process.env.SESSIONS_TABLE,
      Item: { ...session, status: 'closed', closedAt: new Date().toISOString() },
    }));

    res.json({ message: 'Session closed, attendance finalized', results });

  } catch (error) {
    console.error('Close session error:', error);
    res.status(500).json({ message: error.message });
  }
};

// ─── OVERRIDE ATTENDANCE ──────────────────────────────────
// Teacher manually overrides a student's attendance
// POST /api/session/override
const overrideAttendance = async (req, res) => {
  const { studentId, courseId, date, newStatus } = req.body;

  try {
    // Get existing record
    const existing = await dynamoDB.send(new GetCommand({
      TableName: process.env.ATTENDANCE_TABLE,
      Key: {
        studentId,
        'courseId#date': `${courseId}#${date}`,
      },
    }));

    if (!existing.Item) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }

    // Update with override
    await dynamoDB.send(new PutCommand({
      TableName: process.env.ATTENDANCE_TABLE,
      Item: {
        ...existing.Item,
        status: newStatus,
        overriddenBy: req.user.userId,
        overriddenAt: new Date().toISOString(),
        originalStatus: existing.Item.status,
      },
    }));

    res.json({ message: `Attendance updated to ${newStatus}` });

  } catch (error) {
    console.error('Override error:', error);
    res.status(500).json({ message: error.message });
  }
};

// ─── GET SESSION RESULTS ──────────────────────────────────
// Teacher sees results after closing session
// GET /api/session/results/:sessionId
const getSessionResults = async (req, res) => {
  const { sessionId } = req.params;
  const today = new Date().toISOString().split('T')[0];

  try {
    const sessionResult = await dynamoDB.send(new GetCommand({
      TableName: process.env.SESSIONS_TABLE,
      Key: { sessionId },
    }));
    const session = sessionResult.Item;
    if (!session) return res.status(404).json({ message: 'Session not found' });

    // Get all attendance records for this session
    const courseResult = await dynamoDB.send(new GetCommand({
      TableName: process.env.COURSES_TABLE,
      Key: { courseId: session.courseId },
    }));
    const enrolledStudents = courseResult.Item?.enrolledStudents || [];

    const studentResults = await Promise.all(
      enrolledStudents.map(async (studentId) => {
        // Get user info
        const userResult = await dynamoDB.send(new GetCommand({
          TableName: process.env.USERS_TABLE,
          Key: { userId: studentId },
        }));

        // Get attendance
        const attResult = await dynamoDB.send(new GetCommand({
          TableName: process.env.ATTENDANCE_TABLE,
          Key: {
            studentId,
            'courseId#date': `${session.courseId}#${today}`,
          },
        }));

        // Get location checks
        const checksResult = await dynamoDB.send(new QueryCommand({
          TableName: process.env.LOCATION_CHECKS_TABLE,
          KeyConditionExpression:
            'studentId = :studentId AND begins_with(#sk, :prefix)',
          ExpressionAttributeNames: { '#sk': 'sessionId#checkNum' },
          ExpressionAttributeValues: {
            ':studentId': studentId,
            ':prefix': `${sessionId}#`,
          },
        }));

        return {
          studentId,
          username: userResult.Item?.username || 'Unknown',
          email: userResult.Item?.email || '',
          status: attResult.Item?.status || 'absent',
          checksSubmitted: checksResult.Items?.length || 0,
          checks: checksResult.Items || [],
          overridden: !!attResult.Item?.overriddenBy,
          canOverride: true,
        };
      })
    );

    res.json({ session, results: studentResults });

  } catch (error) {
    console.error('Get results error:', error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  startSession,
  getActiveSession,
  submitLocationCheck,
  closeSession,
  overrideAttendance,
  getSessionResults,
};