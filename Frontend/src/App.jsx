import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicRoute from './routes/PublicRoute';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';

// Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import CitizenDashboard from './pages/dashboard/CitizenDashboard';
import UniversityDashboard from './pages/dashboard/UniversityDashboard';
import IndustryDashboard from './pages/dashboard/IndustryDashboard';
import AdminDashboard from './pages/dashboard/AdminDashboard';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public routes (login/register pages) */}
          <Route path="/" element={<PublicLayout />}>
            <Route path="login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="register" element={<PublicRoute><Register /></PublicRoute>} />
          </Route>

          {/* Protected dashboard routes */}
          <Route path="/*" element={<ProtectedRoute />}>
            <Route path="dashboard/citizen" element={
              <DashboardLayout role="citizen">
                <CitizenDashboard />
              </DashboardLayout>
            } />
            <Route path="dashboard/university" element={
              <DashboardLayout role="university">
                <UniversityDashboard />
              </DashboardLayout>
            } />
            <Route path="dashboard/industry" element={
              <DashboardLayout role="industry">
                <IndustryDashboard />
              </DashboardLayout>
            } />
            <Route path="dashboard/admin" element={
              <DashboardLayout role="admin">
                <AdminDashboard />
              </DashboardLayout>
            } />
          </Route>

          {/* Catch-all - redirect to login */}
          <Route path="*" element={<PublicRoute><Login /></PublicRoute>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;