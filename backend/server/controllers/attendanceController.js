const { PutCommand, QueryCommand, GetCommand } = require('@aws-sdk/lib-dynamodb');
const dynamoDB = require('../config/dynamodb');

// ─── MARK ATTENDANCE ──────────────────────────────────────
const markAttendance = async (req, res) => {
  const { courseId, date, attendanceList } = req.body;

  // Print exactly what we received
  console.log('Received:', { courseId, date, attendanceList });
  console.log('Table name:', process.env.ATTENDANCE_TABLE);
  console.log('Region:', process.env.AWS_REGION);

  try {
    const promises = attendanceList.map((record) =>
      dynamoDB.send(new PutCommand({
        TableName: process.env.ATTENDANCE_TABLE,
        Item: {
          studentId: record.studentId,
          'courseId#date': `${courseId}#${date}`,
          courseId,
          date,
          status: record.status,
          markedBy: req.user.userId,
          markedAt: new Date().toISOString(),
        },
      }))
    );

    await Promise.all(promises);
    res.json({ message: 'Attendance marked successfully' });

  } catch (error) {
    console.error('FULL ERROR NAME:', error.name);
    console.error('FULL ERROR MESSAGE:', error.message);
    console.error('FULL ERROR:', JSON.stringify(error, null, 2));
    res.status(500).json({ message: error.message });
  }
};

// ─── GET STUDENTS FOR A COURSE ────────────────────────────
const getCourseStudents = async (req, res) => {
  const { courseId } = req.params;
  const today = new Date().toISOString().split('T')[0];

  try {
    const courseResult = await dynamoDB.send(new GetCommand({
      TableName: process.env.COURSES_TABLE,
      Key: { courseId },
    }));

    const course = courseResult.Item;
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const enrolledStudents = course.enrolledStudents || [];

    // Get each student's details
    const studentDetails = await Promise.all(
      enrolledStudents.map(async (studentId) => {
        const userResult = await dynamoDB.send(new GetCommand({
          TableName: process.env.USERS_TABLE,
          Key: { userId: studentId },
        }));
        return userResult.Item ? {
          userId:   userResult.Item.userId,
          username: userResult.Item.username,
          email:    userResult.Item.email,
        } : null;
      })
    );

    // Check if attendance already marked today
    const todayAttendance = await Promise.all(
      enrolledStudents.map(async (studentId) => {
        try {
          const result = await dynamoDB.send(new GetCommand({
            TableName: process.env.ATTENDANCE_TABLE,
            Key: {
              studentId,
              'courseId#date': `${courseId}#${today}`,
            },
          }));
          return result.Item || null;
        } catch {
          return null;
        }
      })
    );

    const students = studentDetails
      .filter(Boolean)
      .map((student, index) => ({
        ...student,
        todayStatus: todayAttendance[index]?.status || 'not-marked',
      }));

    res.json({
      course: {
        courseId: course.courseId,
        name:     course.name,
        code:     course.code,
      },
      date: today,
      students,
    });

  } catch (error) {
    console.error('GET COURSE STUDENTS ERROR:', error);
    res.status(500).json({ message: error.message });
  }
};

// ─── GET STUDENT ATTENDANCE FOR CALENDAR ─────────────────
const getStudentAttendanceForCourse = async (req, res) => {
  const { courseId } = req.params;
  const studentId = req.user.userId;

  try {
    const result = await dynamoDB.send(new QueryCommand({
      TableName: process.env.ATTENDANCE_TABLE,
      KeyConditionExpression:
        'studentId = :studentId AND begins_with(#cid, :prefix)',
      ExpressionAttributeNames: {
        '#cid': 'courseId#date',  // # is reserved in DynamoDB so we alias it
      },
      ExpressionAttributeValues: {
        ':studentId': studentId,
        ':prefix':    `${courseId}#`,
      },
    }));

    const records = result.Items || [];

    // Build calendar object { "2024-04-20": "present", ... }
    const calendarData = {};
    records.forEach((record) => {
      calendarData[record.date] = record.status;
    });

    const total      = records.length;
    const present    = records.filter(r => r.status === 'present').length;
    const percentage = total === 0 ? 0 : Math.round((present / total) * 100);

    res.json({
      courseId,
      calendarData,
      total,
      present,
      absent: total - present,
      percentage,
    });

  } catch (error) {
    console.error('GET STUDENT ATTENDANCE ERROR:', error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  markAttendance,
  getCourseStudents,
  getStudentAttendanceForCourse,
};