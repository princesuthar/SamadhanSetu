import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="genesis-text-subhead text-indigo-600 animate-pulse">Loading SamadhanSetu...</div>
      </div>
    );
  }

  // If user is already logged in, redirect to their dashboard
  if (user) {
    return <Navigate to={`/dashboard/${user.role}`} replace />;
  }

  // Show the wrapped page (e.g. <PublicRoute><Login /></PublicRoute>), or a nested route
  return children || <Outlet />;
};

export default PublicRoute;
