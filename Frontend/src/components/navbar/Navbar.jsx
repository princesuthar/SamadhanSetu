import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar = ({ role }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleColors = {
    citizen: 'bg-green-500',
    university: 'bg-blue-500',
    industry: 'bg-purple-500',
    admin: 'bg-red-500'
  };

  return (
    <nav className="bg-white border-b border-gray-200 px-4 py-3 fixed top-0 left-0 right-0 z-50">
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <Link to={`/dashboard/${role}`} className="text-xl font-bold text-indigo-600">
            SamadhanSetu
          </Link>
          <span className={`px-2 py-1 text-xs font-medium text-white rounded ${roleColors[role] || 'bg-gray-500'}`}>
            {role?.toUpperCase()}
          </span>
        </div>

        <div className="flex items-center space-x-4">
          <span className="text-sm text-gray-600">
            {user?.name}
          </span>
          <button
            onClick={handleLogout}
            className="px-3 py-1 text-sm text-gray-700 bg-gray-100 rounded hover:bg-gray-200"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;