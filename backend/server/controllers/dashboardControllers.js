const { QueryCommand, ScanCommand } = require('@aws-sdk/lib-dynamodb');
const dynamoDB = require('../config/dynamodb');

const getTeacherDashboard = async (req, res) => {
  try {
    const result = await dynamoDB.send(new ScanCommand({
      TableName: process.env.COURSES_TABLE,
      FilterExpression: 'teacherId = :teacherId',
      ExpressionAttributeValues: { ':teacherId': req.user.userId },
    }));
    res.json({ teacher: req.user, courses: result.Items || [] });
  } catch (error) {
    console.error('Teacher dashboard error:', error);
    res.status(500).json({ message: error.message });
  }
};

const getStudentDashboard = async (req, res) => {
  try {
    const studentId = req.user.userId;
    console.log('Looking for studentId:', studentId);

    // Step 1: Find enrolled courses
    const coursesResult = await dynamoDB.send(new ScanCommand({
      TableName: process.env.COURSES_TABLE,
      FilterExpression: 'contains(enrolledStudents, :studentId)',
      ExpressionAttributeValues: { ':studentId': studentId },
    }));

    const courses = coursesResult.Items || [];
    console.log('Courses found:', courses.length);

    // Step 2: For each course calculate attendance
    const courseAttendance = await Promise.all(
      courses.map(async (course) => {
        try {
          const attendanceResult = await dynamoDB.send(new QueryCommand({
            TableName: process.env.ATTENDANCE_TABLE,
            KeyConditionExpression:
              'studentId = :studentId AND begins_with(#cid, :prefix)',
            ExpressionAttributeNames: {
              '#cid': 'courseId#date',  // ← FIXED: was courseIdDate before
            },
            ExpressionAttributeValues: {
              ':studentId': studentId,
              ':prefix': `${course.courseId}#`,
            },
          }));

          const records = attendanceResult.Items || [];
          const total = records.length;
          const present = records.filter(r => r.status === 'present').length;
          const percentage = total === 0 ? 0 : Math.round((present / total) * 100);

          return {
            courseId:      course.courseId,
            courseName:    course.name,
            courseCode:    course.code,
            teacher:       course.teacherName,
            totalClasses:  total,
            presentClasses: present,
            percentage,
          };
        } catch (err) {
          // If attendance query fails for one course, still return course with 0%
          console.error('Attendance query error for course:', course.courseId, err.message);
          return {
            courseId:      course.courseId,
            courseName:    course.name,
            courseCode:    course.code,
            teacher:       course.teacherName,
            totalClasses:  0,
            presentClasses: 0,
            percentage:    0,
          };
        }
      })
    );

    res.json({ student: req.user, courses: courseAttendance });

  } catch (error) {
    console.error('Student dashboard error:', error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getTeacherDashboard, getStudentDashboard };