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
    <nav className="genesis-nav genesis-container flex items-center justify-between">
      <div className="flex items-center space-x-4">
        <Link to={`/dashboard/${role}`} className="genesis-text-subhead genesis-text-primary font-bold">
          SamadhanSetu
        </Link>
        <span className={`genesis-chip ${roleColors[role] || 'bg-gray-500'}`}>
          {role?.toUpperCase()}
        </span>
      </div>

      <div className="flex items-center space-x-6">
        <span className="genesis-text-body genesis-text-secondary">
          {user?.name}
        </span>
        <button
          onClick={handleLogout}
          className="genesis-btn-secondary"
        >
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;