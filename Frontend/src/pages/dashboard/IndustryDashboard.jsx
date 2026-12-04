import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, FolderKanban, Handshake, ShieldCheck, ArrowRight, Clock, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const IndustryDashboard = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [collaborations, setCollaborations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const [profileRes, collabRes] = await Promise.allSettled([
          api.get('/industry/profile'),
          api.get('/industry/collaborations')
        ]);

        if (profileRes.status === 'fulfilled' && profileRes.value.data?.success) {
          setProfile(profileRes.value.data.data);
        }
        if (collabRes.status === 'fulfilled' && collabRes.value.data?.success) {
          setCollaborations(collabRes.value.data.data || []);
        }
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const pendingCollabs = collaborations.filter((c) => c.status === 'pending').length;
  const acceptedCollabs = collaborations.filter((c) => c.status === 'accepted').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="genesis-text-headline text-gray-900">Industry Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Welcome back, {user?.name}. Support university innovation through mentorship, funding, and resources.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/industry/profile" className="genesis-btn-secondary text-sm">
            {profile ? 'Edit Profile' : 'Complete Profile'}
          </Link>
          <Link to="/industry/projects" className="genesis-btn-primary text-sm gap-1.5">
            <span>Browse Projects</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="genesis-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Account Status
            </span>
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="mt-3 text-2xl font-bold capitalize text-gray-900">
            {user?.accountStatus || 'pending'}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {user?.accountStatus === 'verified'
              ? 'Authorized to partner on projects'
              : 'Requires admin verification'}
          </p>
        </div>

        <div className="genesis-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Company Profile
            </span>
            <Building2 className="w-5 h-5 text-purple-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {loading ? '...' : profile ? 'Complete' : 'Incomplete'}
          </p>
          <p className="text-xs text-gray-500 mt-1 truncate">
            {profile ? profile.companyName : 'Set up your organization details'}
          </p>
        </div>

        <div className="genesis-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Pending Offers
            </span>
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {loading ? '...' : pendingCollabs}
          </p>
          <p className="text-xs text-gray-500 mt-1">Awaiting university/admin review</p>
        </div>

        <div className="genesis-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Active Partnerships
            </span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {loading ? '...' : acceptedCollabs}
          </p>
          <p className="text-xs text-gray-500 mt-1">Accepted collaborations</p>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Link to="/industry/profile" className="genesis-card p-6 block hover:border-indigo-300">
          <Building2 className="w-8 h-8 text-indigo-600 mb-3" />
          <h3 className="text-base font-semibold text-gray-900">Organization Profile</h3>
          <p className="text-sm text-gray-500 mt-1">
            Add company details, technical expertise, and resources you can contribute.
          </p>
        </Link>

        <Link to="/industry/projects" className="genesis-card p-6 block hover:border-indigo-300">
          <FolderKanban className="w-8 h-8 text-purple-600 mb-3" />
          <h3 className="text-base font-semibold text-gray-900">Browse Approved Projects</h3>
          <p className="text-sm text-gray-500 mt-1">
            Discover active university-led solutions and offer mentorship, funding, or gear.
          </p>
        </Link>

        <Link to="/industry/collaborations" className="genesis-card p-6 block hover:border-indigo-300">
          <Handshake className="w-8 h-8 text-emerald-600 mb-3" />
          <h3 className="text-base font-semibold text-gray-900">Track Collaborations</h3>
          <p className="text-sm text-gray-500 mt-1">
            Monitor the status and remarks on your submitted collaboration proposals.
          </p>
        </Link>
      </div>

      {/* Recent Collaborations */}
      <div className="genesis-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-900">Recent Collaboration Requests</h2>
          <Link to="/industry/collaborations" className="text-sm text-indigo-600 hover:underline">
            View all
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-gray-500">Loading recent activity...</p>
        ) : collaborations.length === 0 ? (
          <div className="text-center py-8 bg-gray-50 rounded-lg border border-dashed border-gray-200">
            <p className="text-sm text-gray-600">You have not sent any collaboration requests yet.</p>
            <Link to="/industry/projects" className="inline-block mt-2 text-sm font-medium text-indigo-600 hover:underline">
              Explore projects to support
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {collaborations.slice(0, 5).map((collab) => (
              <div key={collab._id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {collab.projectTitle || collab.projectId?.title || `Project #${String(collab.projectId).slice(-6)}`}
                  </p>
                  <p className="text-xs text-gray-500 capitalize">
                    {collab.supportType} • {new Date(collab.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                    collab.status === 'accepted'
                      ? 'bg-emerald-100 text-emerald-800'
                      : collab.status === 'rejected'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {collab.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default IndustryDashboard;
