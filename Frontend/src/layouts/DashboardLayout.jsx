import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  FolderKanban,
  Handshake,
  Users,
  BarChart3,
  Award,
  AlertTriangle,
  GraduationCap,
  Sparkles,
  ClipboardList,
  FileCheck2,
  X
} from 'lucide-react';
import Navbar from '../components/navbar/Navbar';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = {
  citizen: [
    { to: '/dashboard/citizen', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/citizen/submit-challenge', label: 'Submit Challenge', icon: FolderKanban },
    { to: '/citizen/challenges', label: 'My Challenges', icon: FolderKanban }
  ],
  university: [
    { to: '/dashboard/university', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/university/profile', label: 'University Profile', icon: GraduationCap },
    { to: '/university/expertise', label: 'Expertise', icon: Sparkles },
    { to: '/university/assigned-challenges', label: 'Assigned Challenges', icon: ClipboardList },
    { to: '/university/projects', label: 'My Projects', icon: FolderKanban },
    { to: '/university/collaborations', label: 'Collaborations', icon: Handshake }
  ],
  industry: [
    { to: '/dashboard/industry', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/industry/profile', label: 'Company Profile', icon: Building2 },
    { to: '/industry/projects', label: 'Browse Projects', icon: FolderKanban },
    { to: '/industry/collaborations', label: 'My Collaborations', icon: Handshake }
  ],
  admin: [
    { to: '/dashboard/admin', label: 'Overview & Analytics', icon: BarChart3 },
    { to: '/admin/users', label: 'Manage Users', icon: Users },
    { to: '/admin/challenges', label: 'Review Challenges', icon: AlertTriangle },
    { to: '/admin/proposals', label: 'Review Proposals', icon: FileCheck2 },
    { to: '/admin/projects', label: 'Projects', icon: FolderKanban },
    { to: '/admin/collaborations', label: 'Collaborations', icon: Handshake },
    { to: '/admin/impact', label: 'Social Impact', icon: Award }
  ]
};

const DashboardLayout = ({ role, children }) => {
  const { user, refreshUser } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const effectiveRole = role || user?.role;
  const links = NAV_ITEMS[effectiveRole] || [];

  const isPendingOrg =
    (effectiveRole === 'industry' || effectiveRole === 'university') &&
    user?.accountStatus === 'pending';

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0A0A0A]">
      <Navbar
        key={user?.id || 'anonymous'}
        role={effectiveRole}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />

      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-16 left-0 bottom-0 z-20 w-64 bg-white border-r border-[#E8E8EC] transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 lg:hidden">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
            Navigation
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="p-1 rounded text-gray-500 hover:bg-gray-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-1">
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
            {effectiveRole} Workspace
          </p>
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </aside>

      {/* Main Content */}
      <main className="pt-16 lg:pl-64 min-h-screen">
        <div className="max-w-7xl mx-auto p-6">
          {isPendingOrg && (
            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-amber-900">
                    Account Pending Admin Verification
                  </h3>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Your {effectiveRole} account is awaiting approval from a Government Admin. Once verified, you can save your profile and collaborate on projects.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={refreshUser}
                className="text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-md shrink-0 transition-colors"
              >
                Check Status
              </button>
            </div>
          )}

          {children || <Outlet />}
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;