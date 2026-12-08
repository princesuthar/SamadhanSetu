import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  // If user is already logged in, redirect to their dashboard
  if (user) {
    return <Navigate to={`/dashboard/${user.role}`} replace />;
  }

  // Show the wrapped page (e.g. <PublicRoute><Login /></PublicRoute>), or a nested route
  return children || <Outlet />;
};

export default PublicRoute;