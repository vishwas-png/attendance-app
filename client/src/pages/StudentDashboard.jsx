import { useEffect, useState } from 'react';
import { fetchStudentDashboard } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import AttendancePopup from '../components/AttendancePopup';

const StudentDashboard = () => {
  const { user, logout }      = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate              = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetchStudentDashboard();
        setCourses(res.data.courses || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="min-h-screen bg-gray-100">

      {/* Geo Attendance Popups — one per course */}
      {courses.map(course => (
        <AttendancePopup
          key={course.courseId}
          courseId={course.courseId}
          courseName={course.courseName}
        />
      ))}

      {/* Navbar */}
      <nav className="bg-white shadow px-8 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-gray-800">📋 AttendApp</h1>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
              {user?.username?.charAt(0).toUpperCase()}
            </div>
            <span className="font-medium text-gray-700">{user?.username}</span>
          </div>
          <button onClick={handleLogout}
            className="bg-red-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-600">
            Logout
          </button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto p-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-800">
            Hello, {user?.username}! 🎓
          </h2>
          <p className="text-gray-500 mt-1">Here's your attendance overview</p>
        </div>

        <h3 className="text-xl font-semibold text-gray-700 mb-4">
          Course-wise Attendance
        </h3>

        {loading ? (
          <p className="text-gray-500">Loading your courses...</p>
        ) : courses.length === 0 ? (
          <div className="bg-white rounded-2xl shadow p-12 text-center">
            <p className="text-5xl mb-4">📭</p>
            <p className="text-gray-600 font-medium">
              You're not enrolled in any courses yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {courses.map((course) => {
              const isLow = course.percentage < 75;
              return (
                <div key={course.courseId}
                  onClick={() => navigate(`/student/attendance/${course.courseId}`)}
                  className={`rounded-2xl shadow-md p-6 text-white cursor-pointer hover:opacity-90 transition-opacity ${
                    isLow ? 'bg-red-500' : 'bg-green-500'
                  }`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-xl font-bold">{course.courseName}</h4>
                      <p className="text-sm opacity-75 mt-0.5">
                        {course.courseCode} • {course.teacher}
                      </p>
                    </div>
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                      isLow ? 'bg-red-700' : 'bg-green-700'
                    }`}>
                      {isLow ? 'LOW' : 'GOOD'}
                    </span>
                  </div>

                  <p className="text-5xl font-bold mt-4">{course.percentage}%</p>
                  <p className="text-sm mt-2 opacity-80">
                    {course.presentClasses} of {course.totalClasses} classes
                  </p>

                  <div className="mt-4 bg-white bg-opacity-30 rounded-full h-2">
                    <div className="bg-white rounded-full h-2"
                      style={{ width: `${course.percentage}%` }} />
                  </div>

                  {isLow && (
                    <p className="mt-3 text-sm bg-red-700 rounded-lg p-2 text-center font-semibold">
                      ⚠️ Below 75% — attendance shortage!
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;