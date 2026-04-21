import { useState, useEffect } from 'react';
import { getActiveSession, submitLocationCheck } from '../services/api';

// This component is shown on StudentDashboard for each enrolled course
// It polls every 30 seconds to check if teacher started a session
const AttendancePopup = ({ courseId, courseName }) => {
  const [sessionInfo, setSessionInfo] = useState(null);
  const [checking, setChecking]       = useState(false);
  const [result, setResult]           = useState(null); // { withinRange, distance }
  const [error, setError]             = useState('');
  const [dismissed, setDismissed]     = useState(false);

  // Poll for active session every 30 seconds
  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await getActiveSession(courseId);
        if (res.data.active) {
          setSessionInfo(res.data.session);
          setDismissed(false);
        } else {
          setSessionInfo(null);
        }
      } catch (err) {
        // Silently fail — don't show error for background polling
      }
    };

    checkSession(); // check immediately
    const interval = setInterval(checkSession, 30000); // then every 30s
    return () => clearInterval(interval);
  }, [courseId]);

  const handleVerifyLocation = () => {
    setChecking(true);
    setError('');
    setResult(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await submitLocationCheck({
            sessionId: sessionInfo.sessionId,
            studentLat: latitude,
            studentLng: longitude,
            checkNum: sessionInfo.nextCheckNum,
          });

          setResult({
            withinRange: res.data.withinRange,
            distance: res.data.distance,
          });
        } catch (err) {
          setError('Failed to submit location. Try again.');
        } finally {
          setChecking(false);
        }
      },
      (err) => {
        setError('Location access denied. Please allow location.');
        setChecking(false);
      },
      { enableHighAccuracy: true }
    );
  };

  // Don't show if no active session or dismissed
  if (!sessionInfo || dismissed) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">

        {/* Header */}
        <div className="text-center mb-6">
          <div className="text-5xl mb-3">📍</div>
          <h2 className="text-2xl font-bold text-gray-800">
            Attendance in Progress!
          </h2>
          <p className="text-gray-500 mt-1">{courseName}</p>
        </div>

        {/* Session info */}
        <div className="bg-blue-50 rounded-xl p-4 mb-6">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="text-xl font-bold text-blue-600">
                {sessionInfo.completedChecks}/{sessionInfo.totalChecks}
              </p>
              <p className="text-xs text-gray-500">Checks Done</p>
            </div>
            <div>
              <p className="text-xl font-bold text-purple-600">50m</p>
              <p className="text-xs text-gray-500">Required Range</p>
            </div>
            <div>
              <p className="text-xl font-bold text-green-600">
                {sessionInfo.checksDue ? 'NOW' : `${sessionInfo.minutesUntilNextCheck}m`}
              </p>
              <p className="text-xs text-gray-500">
                {sessionInfo.checksDue ? 'Check Due!' : 'Next Check'}
              </p>
            </div>
          </div>
        </div>

        {/* Result after verification */}
        {result && (
          <div className={`rounded-xl p-4 mb-4 text-center ${
            result.withinRange
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700'
          }`}>
            <p className="text-2xl mb-1">
              {result.withinRange ? '✅' : '❌'}
            </p>
            <p className="font-bold">
              {result.withinRange
                ? 'Location Verified!'
                : 'Outside Range!'}
            </p>
            <p className="text-sm mt-1">
              You are {result.distance}m from class
              {result.withinRange ? ' (within 50m ✅)' : ' (need to be within 50m)'}
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-100 text-red-700 rounded-xl p-3 mb-4 text-sm text-center">
            {error}
          </div>
        )}

        {/* Buttons */}
        <div className="flex flex-col gap-3">
          {/* Show verify button only if check is due and not yet done */}
          {sessionInfo.checksDue && !result && (
            <button
              onClick={handleVerifyLocation}
              disabled={checking}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold disabled:opacity-50"
            >
              {checking ? '📍 Getting Location...' : '📍 Verify My Location'}
            </button>
          )}

          {/* If not due yet */}
          {!sessionInfo.checksDue && !result && (
            <div className="text-center text-gray-500 text-sm py-2">
              ⏰ Next location check in {sessionInfo.minutesUntilNextCheck} minutes.
              Keep this page open!
            </div>
          )}

          <button
            onClick={() => setDismissed(true)}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-600 py-3 rounded-xl font-medium"
          >
            Dismiss (check will still run)
          </button>
        </div>
      </div>
    </div>
  );
};

export default AttendancePopup;