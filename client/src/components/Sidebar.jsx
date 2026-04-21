import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Active link gets blue background, inactive gets hover effect
  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 p-3 rounded-xl transition-colors font-medium ${
      isActive
        ? 'bg-blue-600 text-white'
        : 'text-gray-400 hover:bg-gray-800 hover:text-white'
    }`;

  return (
    <div className="h-screen w-64 bg-gray-900 text-white flex flex-col p-5 fixed top-0 left-0">

      {/* App Logo */}
      <div className="mb-8 px-2">
        <h2 className="text-2xl font-bold text-white">📋 AttendApp</h2>
        <p className="text-gray-500 text-sm mt-1">Teacher Portal</p>
      </div>

      {/* User Info */}
      <div className="flex items-center gap-3 bg-gray-800 rounded-xl p-3 mb-6">
        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center font-bold text-lg">
          {user?.username?.charAt(0).toUpperCase()}
        </div>
        <div className="overflow-hidden">
          <p className="font-semibold text-sm truncate">{user?.username}</p>
          <p className="text-gray-400 text-xs capitalize">{user?.role}</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex flex-col gap-2 flex-1">
        <p className="text-gray-600 text-xs font-semibold px-3 mb-1 uppercase tracking-wider">
          Menu
        </p>

        <NavLink to="/teacher/dashboard" end className={linkClass}>
          🏠 <span>Dashboard</span>
        </NavLink>

        <NavLink to="/teacher/dashboard/profile" className={linkClass}>
          👤 <span>Profile</span>
        </NavLink>

        <NavLink to="/teacher/dashboard/courses" className={linkClass}>
          📚 <span>Courses</span>
        </NavLink>

        <NavLink to="/teacher/dashboard/classes-today" className={linkClass}>
          🗓️ <span>Classes Today</span>
        </NavLink>
      </nav>

      {/* Logout */}
      <button
        onClick={handleLogout}
        className="flex items-center gap-3 p-3 rounded-xl text-gray-400 hover:bg-red-600 hover:text-white transition-colors font-medium"
      >
        🚪 <span>Logout</span>
      </button>
    </div>
  );
};

export default Sidebar;