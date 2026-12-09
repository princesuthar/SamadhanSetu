import React, { useEffect, useState } from 'react';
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
  FileText
} from 'lucide-react';
import api from '../../services/api';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const AdminDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [verifyingId, setVerifyingId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [analyticsRes, pendingRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/users', { params: { accountStatus: 'pending' } })
      ]);

      if (analyticsRes.data?.success) {
        setAnalytics(analyticsRes.data.data);
      }
      if (pendingRes.data?.success) {
        setPendingUsers(pendingRes.data.data || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleQuickVerify = async (userId) => {
    setVerifyingId(userId);
    try {
      const res = await api.put(`/admin/users/${userId}/verify`);
      if (res.data?.success) {
        await loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed.');
    } finally {
      setVerifyingId(null);
    }
  };

  const roleCounts = analytics?.users?.byRole || {};
  const collabByType = analytics?.collaborations?.bySupportType || {};
  const challengeByStatus = analytics?.challenges?.byStatus || {};
  const challengeByCategory = analytics?.challenges?.byCategory || {};
  const challengeByDistrict = analytics?.challenges?.byDistrict || {};

  const usersChartData = {
    labels: ['Citizens', 'Universities', 'Industries', 'Admins'],
    datasets: [
      {
        data: [
          roleCounts.citizen || 0,
          roleCounts.university || 0,
          roleCounts.industry || 0,
          roleCounts.admin || 0
        ],
        backgroundColor: ['#10B981', '#6366F1', '#8B5CF6', '#F43F5E'],
        borderWidth: 0
      }
    ]
  };

  const collabChartData = {
    labels: ['Mentorship', 'Funding', 'Equipment', 'Technical'],
    datasets: [
      {
        label: 'Collaborations',
        data: [
          collabByType.mentorship || 0,
          collabByType.funding || 0,
          collabByType.equipment || 0,
          collabByType.technical || 0
        ],
        backgroundColor: '#6366F1',
        borderRadius: 6
      }
    ]
  };

  const challengeChartData = {
    labels: Object.keys(challengeByStatus),
    datasets: [
      {
        label: 'Challenges',
        data: Object.values(challengeByStatus),
        backgroundColor: '#10B981',
        borderRadius: 6
      }
    ]
  };

  const categoryChartData = {
    labels: Object.keys(challengeByCategory),
    datasets: [
      {
        label: 'Challenges by Category',
        data: Object.values(challengeByCategory),
        backgroundColor: '#8B5CF6',
        borderRadius: 6
      }
    ]
  };

  const districtChartData = {
    labels: Object.keys(challengeByDistrict),
    datasets: [
      {
        label: 'Challenges by District',
        data: Object.values(challengeByDistrict),
        backgroundColor: '#F59E0B',
        borderRadius: 6
      }
    ]
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="genesis-text-headline text-gray-900">Admin Overview &amp; Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">
            Monitor platform registrations, account verifications, collaborations, and solution impact.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/admin/users" className="genesis-btn-primary text-sm gap-1.5">
            <span>Manage Users</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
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
            {loading ? '...' : analytics?.users?.total ?? 0}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {analytics?.users?.byStatus?.verified || 0} verified accounts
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
            {loading ? '...' : analytics?.users?.byStatus?.pending ?? 0}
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
            {loading ? '...' : analytics?.organizations?.industries ?? 0}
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
            {loading ? '...' : analytics?.collaborations?.total ?? 0}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {analytics?.collaborations?.byStatus?.accepted || 0} accepted offers
          </p>
        </div>
      </div>

      {/* Stage 3 & 5: Challenge Pipeline & Social Impact Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="genesis-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-gray-500">
            <span>Submitted</span>
            <FileText className="w-4 h-4 text-gray-400" />
          </div>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {loading ? '...' : challengeByStatus.submitted || 0}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Awaiting review</p>
        </div>

        <div className="genesis-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-gray-500">
            <span>Approved</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {loading ? '...' : challengeByStatus.approved || 0}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Ready for matching</p>
        </div>

        <div className="genesis-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-gray-500">
            <span>Assigned</span>
            <Building2 className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {loading ? '...' : challengeByStatus.assigned || 0}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">Assigned to university</p>
        </div>

        <div className="genesis-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-gray-500">
            <span>Completed</span>
            <CheckCircle className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-xl font-bold text-gray-900">
            {loading ? '...' : challengeByStatus.completed || 0}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {analytics?.challenges?.total || 0} total challenges
          </p>
        </div>

        <Link to="/admin/impact" className="genesis-card p-4 block hover:border-emerald-300 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-gray-500">
            <span>Beneficiaries</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-xl font-bold text-emerald-700">
            {loading ? '...' : (analytics?.impacts?.totalBeneficiaries || 0).toLocaleString()}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {analytics?.impacts?.totalRecorded || 0} impact records
          </p>
        </Link>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="genesis-card p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">Users by Role</h2>
          <div className="h-64 flex items-center justify-center">
            {loading ? (
              <span className="text-sm text-gray-500">Loading chart...</span>
            ) : (
              <Doughnut
                data={usersChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'bottom' } }
                }}
              />
            )}
          </div>
        </div>

        <div className="genesis-card p-6">
          <h2 className="text-base font-semibold text-gray-900 mb-4">
            Collaborations by Support Type
          </h2>
          <div className="h-64">
            {loading ? (
              <span className="text-sm text-gray-500">Loading chart...</span>
            ) : (
              <Bar
                data={collabChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Cross-Module Challenge Charts (Status, Category, District) */}
      {analytics?.challenges?.available && Object.keys(challengeByStatus).length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="genesis-card p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Challenges by Status</h2>
            <div className="h-60">
              <Bar
                data={challengeChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
                }}
              />
            </div>
          </div>

          <div className="genesis-card p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Challenges by Category</h2>
            <div className="h-60">
              <Bar
                data={categoryChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
                }}
              />
            </div>
          </div>

          <div className="genesis-card p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-4">Challenges by District</h2>
            <div className="h-60">
              <Bar
                data={districtChartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
                }}
              />
            </div>
          </div>
        </div>
      )}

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

        {loading ? (
          <p className="text-sm text-gray-500">Loading pending queue...</p>
        ) : pendingUsers.length === 0 ? (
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
