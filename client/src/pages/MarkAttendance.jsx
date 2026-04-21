import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getCourseStudents,
  markAttendance,
  startSession,
  closeSession,
  getSessionResults,
  overrideAttendance,
} from '../services/api';

const MarkAttendance = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const [courseInfo, setCourseInfo]     = useState(null);
  const [students, setStudents]         = useState([]);
  const [attendance, setAttendance]     = useState({});
  const [loading, setLoading]           = useState(true);
  const [submitting, setSubmitting]     = useState(false);
  const [submitted, setSubmitted]       = useState(false);
  const [error, setError]               = useState('');

  // Session state
  const [sessionData, setSessionData]   = useState(null);
  const [sessionResults, setSessionResults] = useState(null);
  const [sessionStarting, setSessionStarting] = useState(false);
  const [sessionClosing, setSessionClosing]   = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [mode, setMode] = useState('manual'); // 'manual' or 'geo'

  const today = new Date().toISOString().split('T')[0];
  const todayDisplay = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getCourseStudents(courseId);
        setCourseInfo(res.data.course);
        setStudents(res.data.students);

        const initialAttendance = {};
        res.data.students.forEach(s => {
          initialAttendance[s.userId] =
            s.todayStatus !== 'not-marked' ? s.todayStatus : 'present';
        });
        setAttendance(initialAttendance);

        const alreadyMarked = res.data.students.every(
          s => s.todayStatus !== 'not-marked'
        );
        if (alreadyMarked && res.data.students.length > 0) setSubmitted(true);

      } catch (err) {
        setError('Failed to load students.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [courseId]);

  const toggleStatus = (studentId) => {
    if (submitted) return;
    setAttendance(prev => ({
      ...prev,
      [studentId]: prev[studentId] === 'present' ? 'absent' : 'present',
    }));
  };

  const markAllPresent = () => {
    const all = {};
    students.forEach(s => all[s.userId] = 'present');
    setAttendance(all);
  };

  const markAllAbsent = () => {
    const all = {};
    students.forEach(s => all[s.userId] = 'absent');
    setAttendance(all);
  };

  // Manual submit
  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const attendanceList = students.map(s => ({
        studentId: s.userId,
        status: attendance[s.userId] || 'absent',
      }));
      await markAttendance({ courseId, date: today, attendanceList });
      setSubmitted(true);
    } catch (err) {
      setError('Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Start geo session
  const handleStartSession = async () => {
    setGettingLocation(true);
    setError('');

    try {
      // Get teacher's location
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setSessionStarting(true);

          try {
            const res = await startSession({
              courseId,
              teacherLat: latitude,
              teacherLng: longitude,
            });
            setSessionData(res.data.session);
            setMode('geo');
          } catch (err) {
            setError('Failed to start session.');
          } finally {
            setSessionStarting(false);
            setGettingLocation(false);
          }
        },
        (err) => {
          setError('Location access denied. Please allow location access.');
          setGettingLocation(false);
        },
        { enableHighAccuracy: true }
      );
    } catch (err) {
      setError('Failed to get location.');
      setGettingLocation(false);
    }
  };

  // Close geo session + finalize attendance
  const handleCloseSession = async () => {
    setSessionClosing(true);
    setError('');
    try {
      await closeSession({
        sessionId: sessionData.sessionId,
        courseId,
      });

      const resultsRes = await getSessionResults(sessionData.sessionId);
      setSessionResults(resultsRes.data.results);
      setMode('results');
    } catch (err) {
      setError('Failed to close session.');
    } finally {
      setSessionClosing(false);
    }
  };

  // Override a student's attendance
  const handleOverride = async (studentId, currentStatus) => {
    const newStatus = currentStatus === 'present' ? 'absent' : 'present';
    try {
      await overrideAttendance({ studentId, courseId, date: today, newStatus });
      setSessionResults(prev =>
        prev.map(r => r.studentId === studentId ? { ...r, status: newStatus, overridden: true } : r)
      );
    } catch (err) {
      setError('Failed to override.');
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <p className="text-gray-500 text-lg">Loading students...</p>
    </div>
  );

  const presentCount = Object.values(attendance).filter(s => s === 'present').length;
  const absentCount  = Object.values(attendance).filter(s => s === 'absent').length;

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => navigate(-1)}
            className="bg-white border border-gray-200 text-gray-600 px-4 py-2 rounded-xl hover:bg-gray-50">
            ← Back
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Mark Attendance</h1>
            <p className="text-gray-500 text-sm">📅 {todayDisplay}</p>
          </div>
        </div>

        {/* Course Info */}
        {courseInfo && (
          <div className="bg-blue-600 text-white rounded-2xl p-5 mb-6">
            <h2 className="text-xl font-bold">{courseInfo.name}</h2>
            <p className="text-blue-200 font-mono text-sm mt-1">{courseInfo.code}</p>
            <div className="flex gap-6 mt-3">
              <div className="text-center">
                <p className="text-2xl font-bold">{students.length}</p>
                <p className="text-blue-200 text-xs">Total</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-300">{presentCount}</p>
                <p className="text-blue-200 text-xs">Present</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-red-300">{absentCount}</p>
                <p className="text-blue-200 text-xs">Absent</p>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-100 text-red-700 rounded-xl p-4 mb-4">{error}</div>
        )}

        {/* ── GEO SESSION ACTIVE ── */}
        {mode === 'geo' && sessionData && (
          <div className="bg-green-50 border-2 border-green-400 rounded-2xl p-5 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-bold text-green-700 text-lg">
                  🟢 Geo Session Active
                </p>
                <p className="text-green-600 text-sm mt-1">
                  Students within 50m will be tracked every 15 minutes.
                  4 checks total over 1 hour.
                </p>
                <p className="text-green-600 text-sm mt-1">
                  Session ID: <span className="font-mono text-xs">{sessionData.sessionId}</span>
                </p>
              </div>
              <button
                onClick={handleCloseSession}
                disabled={sessionClosing}
                className="bg-red-500 hover:bg-red-600 text-white px-5 py-3 rounded-xl font-bold disabled:opacity-50"
              >
                {sessionClosing ? 'Closing...' : 'Close Session'}
              </button>
            </div>

            {/* Info cards */}
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="bg-white rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-blue-600">4</p>
                <p className="text-xs text-gray-500">Total Checks</p>
              </div>
              <div className="bg-white rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-green-600">15</p>
                <p className="text-xs text-gray-500">Minutes Apart</p>
              </div>
              <div className="bg-white rounded-xl p-3 text-center">
                <p className="text-2xl font-bold text-purple-600">50m</p>
                <p className="text-xs text-gray-500">Range</p>
              </div>
            </div>
          </div>
        )}

        {/* ── SESSION RESULTS ── */}
        {mode === 'results' && sessionResults && (
          <div className="mb-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">
              Session Results — Teacher can override below
            </h3>
            <div className="flex flex-col gap-3">
              {sessionResults.map((result) => (
                <div key={result.studentId}
                  className={`bg-white rounded-xl shadow p-4 flex items-center justify-between border-2 ${
                    result.status === 'present' ? 'border-green-300' : 'border-red-300'
                  }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                      result.status === 'present' ? 'bg-green-500' : 'bg-red-500'
                    }`}>
                      {result.username?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{result.username}</p>
                      <p className="text-xs text-gray-400">
                        {result.checksSubmitted}/4 checks submitted
                        {result.overridden && ' • ✏️ Overridden'}
                      </p>
                      {/* Show each check distance */}
                      <div className="flex gap-1 mt-1">
                        {result.checks.map((check, i) => (
                          <span key={i} className={`text-xs px-2 py-0.5 rounded-full ${
                            check.withinRange
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            C{check.checkNum}: {check.distance}m
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                      result.status === 'present'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {result.status === 'present' ? '✅ Present' : '❌ Absent'}
                    </span>
                    {/* Override button */}
                    <button
                      onClick={() => handleOverride(result.studentId, result.status)}
                      className="bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-1 rounded-lg text-sm"
                    >
                      Override
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── MANUAL MODE ── */}
        {mode === 'manual' && (
          <>
            {submitted && (
              <div className="bg-green-100 border border-green-300 text-green-700 rounded-xl p-4 mb-4 text-center font-medium">
                ✅ Attendance already marked for today!
              </div>
            )}

            {/* Mode toggle buttons */}
            {!submitted && (
              <div className="flex gap-3 mb-4 flex-wrap">
                <button onClick={markAllPresent}
                  className="bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-600">
                  ✅ All Present
                </button>
                <button onClick={markAllAbsent}
                  className="bg-red-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-600">
                  ❌ All Absent
                </button>

                {/* Start Geo Session button */}
                <button
                  onClick={handleStartSession}
                  disabled={gettingLocation || sessionStarting}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 ml-auto"
                >
                  {gettingLocation ? '📍 Getting Location...' :
                   sessionStarting  ? '⏳ Starting...' :
                   '📍 Start Geo Session'}
                </button>
              </div>
            )}

            {/* Student list */}
            <div className="flex flex-col gap-3 mb-6">
              {students.map((student) => {
                const status = attendance[student.userId] || 'present';
                const isPresent = status === 'present';
                return (
                  <div key={student.userId}
                    onClick={() => toggleStatus(student.userId)}
                    className={`bg-white rounded-xl shadow p-4 flex items-center justify-between border-2 transition-all ${
                      isPresent ? 'border-green-400' : 'border-red-400'
                    } ${submitted ? 'cursor-default' : 'cursor-pointer'}`}>
                    <div className="flex items-center gap-4">
                      <div className={`w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-lg ${
                        isPresent ? 'bg-green-500' : 'bg-red-500'
                      }`}>
                        {student.username?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">{student.username}</p>
                        <p className="text-gray-400 text-sm">{student.email}</p>
                      </div>
                    </div>
                    <span className={`px-4 py-1.5 rounded-full text-sm font-bold ${
                      isPresent ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {isPresent ? '✅ Present' : '❌ Absent'}
                    </span>
                  </div>
                );
              })}
            </div>

            {!submitted && students.length > 0 && (
              <button onClick={handleSubmit} disabled={submitting}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-bold text-lg disabled:opacity-50">
                {submitting ? 'Submitting...' : 'Submit Attendance'}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default MarkAttendance;