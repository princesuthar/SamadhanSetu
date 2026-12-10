import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicRoute from './routes/PublicRoute';
import './styles/genesis.css';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Dashboards
import CitizenDashboard from './pages/dashboard/CitizenDashboard';
import UniversityDashboard from './pages/dashboard/UniversityDashboard';
import IndustryDashboard from './pages/dashboard/IndustryDashboard';
import AdminDashboard from './pages/dashboard/AdminDashboard';

// Member 1 Pages (Citizen & Admin Challenge Review)
import SubmitChallenge from './pages/citizen/SubmitChallenge';
import MyChallenges from './pages/citizen/MyChallenges';
import ChallengeDetails from './pages/citizen/ChallengeDetails';
import AdminChallengeReview from './pages/admin/AdminChallengeReview';

// Member 2 Pages (University and Proposal Review)
import UniversityProfile from './pages/university/UniversityProfile';
import ExpertiseManagement from './pages/university/ExpertiseManagement';
import AssignedChallenges from './pages/university/AssignedChallenges';
import TeamManagement from './pages/university/TeamManagement';
import ProposalSubmission from './pages/university/ProposalSubmission';
import ProjectDashboard from './pages/university/ProjectDashboard';
import FinalReport from './pages/university/FinalReport';
import AdminProposalReview from './pages/admin/AdminProposalReview';
import UniversityProjects from './pages/university/UniversityProjects';

// Member 3 Pages (Industry, Admin, Shared Collaborations)
import IndustryProfile from './pages/industry/IndustryProfile';
import BrowseProjects from './pages/industry/BrowseProjects';
import MyCollaborations from './pages/industry/MyCollaborations';

// Admin pages
import ManageUsers from './pages/admin/ManageUsers';
import SocialImpact from './pages/admin/SocialImpact';
import ManageCollaborations from './pages/shared/ManageCollaborations';
import AdminProjects from './pages/admin/AdminProjects';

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
              <Route path="/university/profile" element={<UniversityProfile />} />
              <Route path="/university/expertise" element={<ExpertiseManagement />} />
              <Route path="/university/assigned-challenges" element={<AssignedChallenges />} />
              <Route path="/university/projects" element={<UniversityProjects />} />
              <Route path="/university/collaborations" element={<ManageCollaborations />} />
              <Route path="/university/challenges" element={<AssignedChallenges />} />
              <Route path="/university/team/:challengeId" element={<TeamManagement />} />
              <Route path="/university/proposal/:challengeId" element={<ProposalSubmission />} />
              <Route path="/university/project/:challengeId" element={<ProjectDashboard />} />
              {/* The value in this URL is the CHALLENGE id, even though the page calls it projectId */}
              <Route path="/university/final-report/:projectId" element={<FinalReport />} />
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
              <Route path="/admin/proposals" element={<AdminProposalReview />} />
              <Route path="/admin/projects" element={<AdminProjects />} />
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