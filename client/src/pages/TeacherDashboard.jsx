import { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Profile from './Profile';
import Courses from './Courses';
import ClassesToday from './ClassesToday';
import { fetchTeacherDashboard } from '../services/api';
import { useAuth } from '../context/AuthContext';

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetchTeacherDashboard();
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="flex bg-gray-50 min-h-screen">
      <Sidebar />

      <div className="ml-64 flex-1 p-8">

        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back, <span className="text-blue-600">{user?.username}</span>! 👋
          </h1>
          <p className="text-gray-500 mt-1">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
            })}
          </p>
        </div>

        {/* Nested routes */}
        <Routes>

          {/* Default — overview stats */}
          <Route index element={
            loading ? (
              <p className="text-gray-500">Loading dashboard...</p>
            ) : (
              <div>
                <h2 className="text-xl font-semibold text-gray-700 mb-4">Overview</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                  <div className="bg-white rounded-2xl shadow p-6 text-center">
                    <p className="text-5xl font-bold text-blue-600">
                      {data?.courses?.length || 0}
                    </p>
                    <p className="text-gray-500 mt-2 font-medium">Total Courses</p>
                  </div>

                  <div className="bg-white rounded-2xl shadow p-6 text-center">
                    <p className="text-5xl font-bold text-green-600">
                      {data?.courses?.reduce((acc, c) => acc + (c.enrolledStudents?.length || 0), 0) || 0}
                    </p>
                    <p className="text-gray-500 mt-2 font-medium">Total Students</p>
                  </div>

                  <div className="bg-white rounded-2xl shadow p-6 text-center">
                    <p className="text-3xl font-bold text-purple-600">
                      {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                    <p className="text-gray-500 mt-2 font-medium">Today</p>
                  </div>

                </div>
              </div>
            )
          } />

          <Route path="profile"       element={<Profile />} />
          <Route path="courses"       element={<Courses courses={data?.courses} />} />
          <Route path="classes-today" element={<ClassesToday />} />
          <Route path="*"             element={<Navigate to="/teacher/dashboard" replace />} />

        </Routes>
      </div>
    </div>
  );
};

export default TeacherDashboard;