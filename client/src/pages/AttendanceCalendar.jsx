import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getStudentAttendanceForCourse, fetchStudentDashboard } from '../services/api';

const AttendanceCalendar = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const [calendarData, setCalendarData] = useState({});
  const [courseInfo, setCourseInfo]     = useState(null);
  const [stats, setStats]               = useState({ total: 0, present: 0, absent: 0, percentage: 0 });
  const [loading, setLoading]           = useState(true);

  // Current month being viewed
  const [viewDate, setViewDate] = useState(new Date());

  useEffect(() => {
    const load = async () => {
      try {
        // Get attendance records
        const attendanceRes = await getStudentAttendanceForCourse(courseId);
        setCalendarData(attendanceRes.data.calendarData || {});
        setStats({
          total:      attendanceRes.data.total,
          present:    attendanceRes.data.present,
          absent:     attendanceRes.data.absent,
          percentage: attendanceRes.data.percentage,
        });

        // Get course name from student dashboard
        const dashRes = await fetchStudentDashboard();
        const course = dashRes.data.courses.find(c => c.courseId === courseId);
        if (course) setCourseInfo(course);

      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [courseId]);

  // ── Calendar helpers ──────────────────────────────────
  const year  = viewDate.getFullYear();
  const month = viewDate.getMonth(); // 0-11

  const monthName = viewDate.toLocaleDateString('en-US', {
    month: 'long', year: 'numeric',
  });

  // First day of month (0=Sun, 1=Mon...)
  const firstDayOfMonth = new Date(year, month, 1).getDay();

  // Total days in month
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Format a date as "YYYY-MM-DD"
  const formatDate = (d) => {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  };

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1));

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <p className="text-gray-500 text-lg">Loading attendance...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => navigate(-1)}
            className="bg-white border border-gray-200 text-gray-600 px-4 py-2 rounded-xl hover:bg-gray-50"
          >
            ← Back
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Attendance Calendar
            </h1>
            <p className="text-gray-500 text-sm">
              {courseInfo?.courseName} • {courseInfo?.courseCode}
            </p>
          </div>
        </div>

        {/* Stats Bar */}
        <div className={`rounded-2xl p-5 mb-6 text-white ${
          stats.percentage < 75 ? 'bg-red-500' : 'bg-green-500'
        }`}>
          <div className="flex justify-between items-center">
            <div>
              <p className="text-4xl font-bold">{stats.percentage}%</p>
              <p className="text-sm opacity-80 mt-1">Overall Attendance</p>
            </div>
            <div className="flex gap-6 text-center">
              <div>
                <p className="text-2xl font-bold">{stats.present}</p>
                <p className="text-xs opacity-80">Present</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.absent}</p>
                <p className="text-xs opacity-80">Absent</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs opacity-80">Total</p>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4 bg-white bg-opacity-30 rounded-full h-2">
            <div
              className="bg-white rounded-full h-2"
              style={{ width: `${stats.percentage}%` }}
            />
          </div>
        </div>

        {/* Calendar */}
        <div className="bg-white rounded-2xl shadow p-6">

          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={prevMonth}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600 font-bold"
            >
              ‹
            </button>
            <h3 className="text-lg font-bold text-gray-800">{monthName}</h3>
            <button
              onClick={nextMonth}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-600 font-bold"
            >
              ›
            </button>
          </div>

          {/* Day Headers */}
          <div className="grid grid-cols-7 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center text-xs font-semibold text-gray-400 py-2">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">

            {/* Empty cells before first day */}
            {Array.from({ length: firstDayOfMonth }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}

            {/* Day cells */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day    = i + 1;
              const dateStr = formatDate(day);
              const status  = calendarData[dateStr];
              const isToday = dateStr === new Date().toISOString().split('T')[0];

              return (
                <div
                  key={day}
                  className={`
                    aspect-square flex items-center justify-center rounded-xl text-sm font-medium
                    ${status === 'present' ? 'bg-green-100 text-green-700 font-bold' : ''}
                    ${status === 'absent'  ? 'bg-red-100 text-red-700 font-bold'    : ''}
                    ${!status             ? 'text-gray-400'                         : ''}
                    ${isToday             ? 'ring-2 ring-blue-500'                  : ''}
                  `}
                >
                  {day}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex gap-4 mt-6 justify-center">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-100 rounded" />
              <span className="text-sm text-gray-600">Present</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-100 rounded" />
              <span className="text-sm text-gray-600">Absent</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-blue-500 rounded" />
              <span className="text-sm text-gray-600">Today</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AttendanceCalendar;