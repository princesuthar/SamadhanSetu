import React from 'react';
import ChallengeDetails from './pages/citizen/ChallengeDetails';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicRoute from './routes/PublicRoute';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Dashboards
import CitizenDashboard from './pages/dashboard/CitizenDashboard';
import SubmitChallenge from './pages/citizen/SubmitChallenge';
import MyChallenges from './pages/citizen/MyChallenges';
import UniversityDashboard from './pages/dashboard/UniversityDashboard';
import IndustryDashboard from './pages/dashboard/IndustryDashboard';
import AdminDashboard from './pages/dashboard/AdminDashboard';
import AdminChallengeReview from './pages/admin/AdminChallengeReview';

// Member 3 Pages (Industry, Admin, Shared Collaborations)
import IndustryProfile from './pages/industry/IndustryProfile';
import BrowseProjects from './pages/industry/BrowseProjects';
import MyCollaborations from './pages/industry/MyCollaborations';
import ManageUsers from './pages/admin/ManageUsers';
import SocialImpact from './pages/admin/SocialImpact';
import ManageCollaborations from './pages/shared/ManageCollaborations';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public routes (login/register pages) */}
          <Route path="/" element={<PublicLayout />}>
            <Route index element={<Navigate to="/login" replace />} />
            <Route path="login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="register" element={<PublicRoute><Register /></PublicRoute>} />
          </Route>

          {/* Citizen routes */}
          <Route element={<ProtectedRoute allowedRoles={['citizen']} />}>
            <Route element={<DashboardLayout role="citizen" />}>
              <Route path="/dashboard/citizen" element={<CitizenDashboard />} />
              <Route path="/citizen/submit-challenge" element={<SubmitChallenge />} />
              <Route path="/citizen/challenges" element={<MyChallenges />} />
              <Route path="/citizen/challenges/:id" element={<ChallengeDetails />} />
            </Route>
          </Route>

          {/* University routes */}
          <Route element={<ProtectedRoute allowedRoles={['university']} />}>
            <Route element={<DashboardLayout role="university" />}>
              <Route path="/dashboard/university" element={<UniversityDashboard />} />
              <Route path="/university/collaborations" element={<ManageCollaborations />} />
            </Route>
          </Route>

          {/* Industry routes */}
          <Route element={<ProtectedRoute allowedRoles={['industry']} />}>
            <Route element={<DashboardLayout role="industry" />}>
              <Route path="/dashboard/industry" element={<IndustryDashboard />} />
              <Route path="/industry/profile" element={<IndustryProfile />} />
              <Route path="/industry/projects" element={<BrowseProjects />} />
              <Route path="/industry/collaborations" element={<MyCollaborations />} />
            </Route>
          </Route>

          {/* Admin routes */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route element={<DashboardLayout role="admin" />}>
              <Route path="/dashboard/admin" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<ManageUsers />} />
              <Route path="/admin/collaborations" element={<ManageCollaborations />} />
              <Route path="/admin/challenges" element={<AdminChallengeReview />} />
              <Route path="/admin/impact" element={<SocialImpact />} />
            </Route>
          </Route>

          {/* Catch-all - redirect to login (PublicRoute forwards logged-in users to their role dashboard) */}
          <Route path="*" element={<PublicRoute><Login /></PublicRoute>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
