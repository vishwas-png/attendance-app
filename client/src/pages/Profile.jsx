import { useAuth } from '../context/AuthContext';

const Profile = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">My Profile</h2>

      <div className="bg-white rounded-2xl shadow p-8">

        {/* Avatar with first letter of username */}
        <div className="flex items-center gap-6 mb-8">
          <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white text-3xl font-bold">
            {user?.username?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-800">{user?.username}</h3>
            <span className="inline-block mt-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium capitalize">
              {user?.role}
            </span>
          </div>
        </div>

        {/* Details */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500 font-medium">Username</label>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-800">
              {user?.username}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500 font-medium">Email</label>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-800">
              {user?.email}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500 font-medium">Role</label>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-800 capitalize">
              {user?.role}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm text-gray-500 font-medium">User ID</label>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-gray-400 text-xs font-mono">
              {user?.userId}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;