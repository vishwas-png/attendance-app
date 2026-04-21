import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchTeacherDashboard } from '../services/api';

const ClassesToday = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Get today's day name e.g. "Monday"
  const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const todayDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetchTeacherDashboard();
        const allCourses = res.data.courses || [];

        // Filter only courses scheduled for today
        const todayCourses = allCourses.filter(course =>
          course.days && course.days.includes(todayName)
        );

        setCourses(todayCourses);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <p className="text-gray-500">Loading classes...</p>;

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Classes Today</h2>
        <p className="text-gray-500 mt-1">📅 {todayDate}</p>
        <p className="text-blue-600 text-sm mt-1 font-medium">
          Showing courses scheduled for {todayName}
        </p>
      </div>

      {courses.length === 0 ? (
        <div className="bg-white rounded-2xl shadow p-12 text-center">
          <p className="text-6xl mb-4">🎉</p>
          <h3 className="text-xl font-semibold text-gray-700">
            No Classes Today
          </h3>
          <p className="text-gray-400 mt-2">
            No courses are scheduled for {todayName}.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {courses.map((course, index) => (
            <div
              key={course.courseId}
              className="bg-white rounded-2xl shadow p-6 flex items-center justify-between hover:shadow-md transition-shadow"
            >
              <div className="flex items-center gap-6">
                <div className="bg-blue-600 text-white rounded-xl p-4 text-center min-w-16">
                  <p className="text-xs font-medium">CLASS</p>
                  <p className="text-2xl font-bold">{index + 1}</p>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-800">
                    {course.name}
                  </h3>
                  <p className="text-gray-500 text-sm font-mono">
                    {course.code}
                  </p>
                  <p className="text-gray-400 text-sm mt-1">
                    👥 {course.enrolledStudents?.length || 0} students
                  </p>
                </div>
              </div>

              {/* Clicking this redirects to MarkAttendance page */}
              <button
                onClick={() => navigate(`/teacher/attendance/${course.courseId}`)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-medium transition-colors"
              >
                Mark Attendance →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClassesToday;