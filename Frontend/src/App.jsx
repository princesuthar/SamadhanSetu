import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicRoute from './routes/PublicRoute';
import './styles/genesis.css';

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

// University pages (Member 2)
import UniversityProfile from './pages/university/UniversityProfile';
import ExpertiseManagement from './pages/university/ExpertiseManagement';

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <Routes>
          {/* Public routes (login/register pages) */}
          <Route path="/" element={<PublicLayout />}>
            <Route index element={<Navigate to="/login" replace />} />
            <Route path="login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="register" element={<PublicRoute><Register /></PublicRoute>} />
          </Route>

          {/* University routes (Member 2) */}
          <Route element={<ProtectedRoute allowedRoles={['university']} />}>
            <Route element={<DashboardLayout role="university" />}>
              <Route path="/dashboard/university" element={<UniversityDashboard />} />
              <Route path="/university/profile" element={<UniversityProfile />} />
              <Route path="/university/expertise" element={<ExpertiseManagement />} />
            </Route>
          </Route>

          {/* Protected dashboard routes (other roles) */}
          <Route path="/*" element={<ProtectedRoute />}>
            <Route path="dashboard/citizen" element={
              <DashboardLayout role="citizen">
                <CitizenDashboard />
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