import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import {
  Users,
  Clock,
  Building2,
  Handshake,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Award,
  FileText,
  RefreshCw
} from 'lucide-react';
import api from '../../services/api';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

export const AnalyticsChartPanel = ({ title, loading, hasData, children, height = 'h-64' }) => (
  <div className="genesis-card p-6">
    <h2 className="text-base font-semibold text-gray-900 mb-4">{title}</h2>
    <div className={`${height} flex items-center justify-center`}>
      {loading ? (
        <span className="text-sm text-gray-500">Loading chart...</span>
      ) : hasData ? (
        children
      ) : (
        <p className="text-sm text-gray-500" role="status">No data available yet</p>
      )}
    </div>
  </div>
);

export const ProjectProposalAnalytics = ({ analytics, loading }) => {
  const projectUnavailable = !loading &&
    (!analytics || analytics.projects?.available === false);
  const proposalUnavailable = !loading &&
    (!analytics || analytics.proposals?.available === false);
  const proposalStatuses = Object.entries(analytics?.proposals?.byStatus || {});
  const proposalTotal = analytics?.proposals?.total ?? 0;
  const proposalEmpty = !loading && !proposalUnavailable &&
    proposalTotal === 0 && proposalStatuses.length === 0;

  return (
    <div className="space-y-6">
      <section aria-labelledby="project-statistics-heading">
        <h2 id="project-statistics-heading" className="text-base font-semibold text-gray-900 mb-3">
          Project Statistics
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="genesis-card p-5">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Active Projects
            </span>
            <p className="mt-3 text-2xl font-bold text-gray-900">
              {loading ? '...' : projectUnavailable ? '—' : analytics?.projects?.active ?? 0}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {projectUnavailable ? 'Project analytics unavailable' : 'Projects currently in progress'}
            </p>
          </div>
          <div className="genesis-card p-5">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Completed Projects
            </span>
            <p className="mt-3 text-2xl font-bold text-gray-900">
              {loading ? '...' : projectUnavailable ? '—' : analytics?.projects?.completed ?? 0}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {projectUnavailable ? 'Project analytics unavailable' : 'Projects with completed milestones'}
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="proposal-statistics-heading">
        <h2 id="proposal-statistics-heading" className="text-base font-semibold text-gray-900 mb-3">
          Proposal Statistics
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="genesis-card p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Total Proposals
            </span>
            <p className="mt-2 text-xl font-bold text-gray-900">
              {loading ? '...' : proposalUnavailable ? '—' : proposalTotal}
            </p>
          </div>
          {proposalStatuses.map(([status, count]) => (
            <div className="genesis-card p-4" key={status}>
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 capitalize">
                {formatStatus(status)}
              </span>
              <p className="mt-2 text-xl font-bold text-gray-900">{count}</p>
            </div>
          ))}
        </div>
        {!loading && proposalUnavailable && (
          <p className="mt-3 text-sm text-gray-500" role="status">
            Proposal analytics are unavailable.
          </p>
        )}
        {proposalEmpty && (
          <p className="mt-3 text-sm text-gray-500" role="status">
            No proposal data available yet.
          </p>
        )}
        {!loading && !proposalUnavailable && proposalTotal > 0 && proposalStatuses.length === 0 && (
          <p className="mt-3 text-sm text-gray-500" role="status">
            No proposal status breakdown available.
          </p>
        )}
      </section>
    </div>
  );
};

const hasRecords = (values) =>
  Object.values(values || {}).some((value) => Number(value) > 0);

const formatStatus = (status) =>
  status.replace(/_/g, ' ').replace(/\b\w/g, (character) => character.toUpperCase());

export const AnalyticsCharts = ({ analytics, loading }) => {
  if (!loading && !analytics) return null;

  const roleCounts = analytics?.users?.byRole || {};
  const collabByType = analytics?.collaborations?.bySupportType || {};
  const challengeByStatus = analytics?.challenges?.byStatus || {};
  const challengeByCategory = analytics?.challenges?.byCategory || {};
  const challengeByDistrict = analytics?.challenges?.byDistrict || {};

  const usersChartData = {
    labels: ['Citizens', 'Universities', 'Industries', 'Admins'],
    datasets: [{
      data: [
        roleCounts.citizen ?? 0,
        roleCounts.university ?? 0,
        roleCounts.industry ?? 0,
        roleCounts.admin ?? 0
      ],
      backgroundColor: ['#10B981', '#6366F1', '#8B5CF6', '#F43F5E'],
      borderWidth: 0
    }]
  };
  const collabChartData = {
    labels: ['Mentorship', 'Funding', 'Equipment', 'Technical'],
    datasets: [{
      label: 'Collaborations',
      data: [
        collabByType.mentorship ?? 0,
        collabByType.funding ?? 0,
        collabByType.equipment ?? 0,
        collabByType.technical ?? 0
      ],
      backgroundColor: '#6366F1',
      borderRadius: 6
    }]
  };
  const challengeChartData = {
    labels: Object.keys(challengeByStatus),
    datasets: [{
      label: 'Challenges',
      data: Object.values(challengeByStatus),
      backgroundColor: '#10B981',
      borderRadius: 6
    }]
  };
  const categoryChartData = {
    labels: Object.keys(challengeByCategory),
    datasets: [{
      label: 'Challenges by Category',
      data: Object.values(challengeByCategory),
      backgroundColor: '#8B5CF6',
      borderRadius: 6
    }]
  };
  const districtChartData = {
    labels: Object.keys(challengeByDistrict),
    datasets: [{
      label: 'Challenges by District',
      data: Object.values(challengeByDistrict),
      backgroundColor: '#F59E0B',
      borderRadius: 6
    }]
  };
  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AnalyticsChartPanel title="Users by Role" loading={loading} hasData={hasRecords(roleCounts)}>
          <Doughnut
            data={usersChartData}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: 'bottom' } }
            }}
          />
        </AnalyticsChartPanel>
        <AnalyticsChartPanel
          title="Collaborations by Support Type"
          loading={loading}
          hasData={hasRecords(collabByType)}
        >
          <Bar data={collabChartData} options={barOptions} />
        </AnalyticsChartPanel>
      </div>

      {!loading && analytics?.challenges?.available === false ? (
        <div className="genesis-card p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-2">Challenge Analytics</h2>
          <p className="text-sm text-gray-500" role="status">Challenge analytics are unavailable.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <AnalyticsChartPanel
            title="Challenges by Status"
            loading={loading}
            hasData={hasRecords(challengeByStatus)}
            height="h-60"
          >
            <Bar data={challengeChartData} options={barOptions} />
          </AnalyticsChartPanel>
          <AnalyticsChartPanel
            title="Challenges by Category"
            loading={loading}
            hasData={hasRecords(challengeByCategory)}
            height="h-60"
          >
            <Bar data={categoryChartData} options={barOptions} />
          </AnalyticsChartPanel>
          <AnalyticsChartPanel
            title="Challenges by District"
            loading={loading}
            hasData={hasRecords(challengeByDistrict)}
            height="h-60"
          >
            <Bar data={districtChartData} options={barOptions} />
          </AnalyticsChartPanel>
        </div>
      )}
    </div>
  );
};

const AdminDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState('');
  const [pendingError, setPendingError] = useState('');
  const [verifyingId, setVerifyingId] = useState(null);
  const analyticsRequest = useRef(false);
  const pendingRequest = useRef(false);

  const loadAnalytics = useCallback(async () => {
    if (analyticsRequest.current) return;
    analyticsRequest.current = true;
    setAnalyticsLoading(true);
    setAnalyticsError('');
    try {
      const response = await api.get('/admin/analytics');
      if (!response.data?.success || !response.data?.data) {
        throw new Error(response.data?.message || 'Analytics response was invalid.');
      }
      setAnalytics(response.data.data);
    } catch (err) {
      setAnalyticsError(
        err.response?.data?.message || err.message || 'Failed to load admin analytics.'
      );
    } finally {
      analyticsRequest.current = false;
      setAnalyticsLoading(false);
    }
  }, []);

  const loadPendingUsers = useCallback(async () => {
    if (pendingRequest.current) return;
    pendingRequest.current = true;
    setPendingLoading(true);
    setPendingError('');
    try {
      const response = await api.get('/admin/users', { params: { accountStatus: 'pending' } });
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Pending user response was invalid.');
      }
      setPendingUsers(response.data.data || []);
    } catch (err) {
      setPendingError(
        err.response?.data?.message || err.message || 'Failed to load pending users.'
      );
    } finally {
      pendingRequest.current = false;
      setPendingLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
    void loadPendingUsers();
  }, [loadAnalytics, loadPendingUsers]);

  const handleQuickVerify = async (userId) => {
    setVerifyingId(userId);
    try {
      const res = await api.put(`/admin/users/${userId}/verify`);
      if (!res.data?.success) throw new Error(res.data?.message || 'Verification failed.');
      await Promise.all([loadAnalytics(), loadPendingUsers()]);
    } catch (err) {
      setPendingError(err.response?.data?.message || err.message || 'Verification failed.');
    } finally {
      setVerifyingId(null);
    }
  };

  const challengeByStatus = analytics?.challenges?.byStatus || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="genesis-text-headline text-gray-900">Admin Overview &amp; Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">
            Monitor registrations, challenges, projects, proposals, collaborations, and solution impact.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            disabled={analyticsLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${analyticsLoading ? 'animate-spin' : ''}`} />
            {analyticsLoading ? 'Refreshing...' : 'Refresh analytics'}
          </button>
          <Link to="/admin/users" className="genesis-btn-primary text-sm gap-1.5">
            <span>Manage Users</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {analyticsError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-red-700">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{analyticsError}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            disabled={analyticsLoading}
            className="font-semibold underline disabled:opacity-50"
          >
            Retry analytics
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="genesis-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Total Users
            </span>
            <Users className="w-5 h-5 text-indigo-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {analyticsLoading ? '...' : analytics ? analytics.users?.total ?? 0 : '—'}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {analytics ? analytics.users?.byStatus?.verified ?? 0 : '—'} verified accounts
          </p>
        </div>

        <div className="genesis-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Pending Approvals
            </span>
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {analyticsLoading ? '...' : analytics ? analytics.users?.byStatus?.pending ?? 0 : '—'}
          </p>
          <p className="text-xs text-gray-500 mt-1">Universities &amp; Industries awaiting review</p>
        </div>

        <div className="genesis-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Industry Profiles
            </span>
            <Building2 className="w-5 h-5 text-purple-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {analyticsLoading ? '...' : analytics ? analytics.organizations?.industries ?? 0 : '—'}
          </p>
          <p className="text-xs text-gray-500 mt-1">Registered partner organizations</p>
        </div>

        <div className="genesis-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Collaborations
            </span>
            <Handshake className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-900">
            {analyticsLoading ? '...' : analytics ? analytics.collaborations?.total ?? 0 : '—'}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {analytics ? analytics.collaborations?.byStatus?.accepted ?? 0 : '—'} accepted offers
          </p>
        </div>
      </div>

      <ProjectProposalAnalytics analytics={analytics} loading={analyticsLoading} />

      {/* Stage 3 & 5: Challenge Pipeline & Social Impact Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="genesis-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-gray-500">
            <span>Submitted</span>
            <FileText className="w-4 h-4 text-gray-400" />
          </div>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {analyticsLoading ? '...' : analytics ? challengeByStatus.submitted ?? 0 : '—'}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Awaiting review</p>
        </div>

        <div className="genesis-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-gray-500">
            <span>Approved</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {analyticsLoading ? '...' : analytics ? challengeByStatus.approved ?? 0 : '—'}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Ready for matching</p>
        </div>

        <div className="genesis-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-gray-500">
            <span>Assigned</span>
            <Building2 className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {analyticsLoading ? '...' : analytics ? challengeByStatus.assigned ?? 0 : '—'}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Assigned to university</p>
        </div>

        <div className="genesis-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-gray-500">
            <span>Completed</span>
            <CheckCircle className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {analyticsLoading ? '...' : analytics ? challengeByStatus.completed ?? 0 : '—'}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {analytics ? analytics.challenges?.total ?? 0 : '—'} total challenges
          </p>
        </div>

        <Link to="/admin/impact" className="genesis-card p-4 block hover:border-emerald-300 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-gray-500">
            <span>Beneficiaries</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-xl font-bold text-emerald-700">
            {analyticsLoading
              ? '...'
              : analytics
                ? (analytics.impacts?.totalBeneficiaries ?? 0).toLocaleString()
                : '—'}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {analytics ? analytics.impacts?.totalRecorded ?? 0 : '—'} impact records
          </p>
        </Link>
      </div>

      <AnalyticsCharts analytics={analytics} loading={analyticsLoading} />

      {/* Pending Verification Queue */}
      <div className="genesis-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Pending Verifications</h2>
            <p className="text-xs text-gray-500">
              Approve newly registered university and industry accounts so they can participate.
            </p>
          </div>
          <Link to="/admin/users" className="text-sm text-indigo-600 hover:underline">
            View all users
          </Link>
        </div>

        {pendingError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm text-red-700">
            <span>{pendingError}</span>
            <button
              type="button"
              onClick={() => void loadPendingUsers()}
              disabled={pendingLoading}
              className="font-semibold underline disabled:opacity-50"
            >
              Retry pending users
            </button>
          </div>
        )}

        {pendingLoading ? (
          <p className="text-sm text-gray-500">Loading pending queue...</p>
        ) : pendingError ? null : pendingUsers.length === 0 ? (
          <div className="text-center py-6 bg-gray-50 rounded-lg border border-dashed border-gray-200 text-sm text-gray-500">
            All accounts are currently reviewed. No pending verifications.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {pendingUsers.slice(0, 6).map((u) => (
              <div key={u._id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-gray-900">{u.name}</p>
                  <p className="text-xs text-gray-500 capitalize">
                    {u.role} • {u.email}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={verifyingId === u._id}
                  onClick={() => handleQuickVerify(u._id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  {verifyingId === u._id ? 'Verifying...' : 'Verify'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
