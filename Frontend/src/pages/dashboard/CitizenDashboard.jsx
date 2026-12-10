import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FilePlus2, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const STATUS_GROUPS = [
  { key: 'submitted', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'needs_info', label: 'Needs Information' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'completed', label: 'Completed' }
];

const STATUS_LABELS = Object.fromEntries(
  STATUS_GROUPS.map(({ key, label }) => [key, label])
);

const STATUS_STYLES = {
  submitted: 'bg-amber-50 text-amber-800',
  approved: 'bg-blue-50 text-blue-800',
  needs_info: 'bg-orange-50 text-orange-800',
  assigned: 'bg-indigo-50 text-indigo-800',
  accepted: 'bg-emerald-50 text-emerald-800',
  rejected: 'bg-red-50 text-red-800',
  in_progress: 'bg-purple-50 text-purple-800',
  completed: 'bg-green-50 text-green-800'
};

export const getChallengeStatusCounts = (challenges) =>
  STATUS_GROUPS.map(({ key, label }) => ({
    key,
    label,
    count: challenges.filter((challenge) => challenge.status === key).length
  }));

export const getRecentChallenges = (challenges) =>
  [...challenges]
    .sort((left, right) => {
      const leftDate = new Date(left.createdAt).getTime();
      const rightDate = new Date(right.createdAt).getTime();
      return (Number.isNaN(rightDate) ? 0 : rightDate) -
        (Number.isNaN(leftDate) ? 0 : leftDate);
    })
    .slice(0, 5);

const formatStatus = (status) =>
  STATUS_LABELS[status] ||
  String(status || 'Unknown').replace(/_/g, ' ').replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );

const formatDate = (value) => {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString()
    : 'Date unavailable';
};

const CitizenDashboard = () => {
  const { user } = useAuth();
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const fetchChallenges = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/challenges');
        if (!response.data?.success || !Array.isArray(response.data.data)) {
          throw new Error(response.data?.message || 'Unable to load your challenges.');
        }
        if (active) setChallenges(response.data.data);
      } catch (requestError) {
        if (active) {
          setError(
            requestError.response?.data?.message ||
            requestError.message ||
            'Unable to load your challenges.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchChallenges();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const statusCounts = useMemo(
    () => getChallengeStatusCounts(challenges),
    [challenges]
  );
  const recentChallenges = useMemo(
    () => getRecentChallenges(challenges),
    [challenges]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="genesis-text-headline text-gray-900">Citizen Dashboard</h1>
          <p className="mt-1 text-sm text-gray-500">
            Welcome back{user?.name ? `, ${user.name}` : ''}. Track the challenges you have submitted.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={loading}
            className="genesis-btn-secondary gap-2 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link to="/citizen/submit-challenge" className="genesis-btn-primary gap-2 text-sm">
            <FilePlus2 className="h-4 w-4" />
            Submit Challenge
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={loading}
            className="shrink-0 font-semibold underline disabled:opacity-60"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="genesis-card p-8 text-center text-sm text-gray-500" role="status">
          Loading your challenge dashboard...
        </div>
      ) : !error ? (
        <>
          <section aria-label="Challenge summary">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-gray-900">Challenge Summary</h2>
              <Link
                to="/citizen/challenges"
                className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:underline"
              >
                My Challenges <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="genesis-card p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Total Challenges
                </p>
                <p className="mt-3 text-3xl font-bold text-gray-900">{challenges.length}</p>
                <p className="mt-1 text-xs text-gray-500">Submitted by your account</p>
              </div>
              {statusCounts.map(({ key, label, count }) => (
                <div key={key} className="genesis-card p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {label}
                  </p>
                  <p className="mt-3 text-3xl font-bold text-gray-900">{count}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="genesis-card p-5 sm:p-6">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-gray-900">Recent Submitted Challenges</h2>
                <p className="mt-1 text-xs text-gray-500">Showing your latest submissions.</p>
              </div>
              <Link
                to="/citizen/challenges"
                className="text-sm font-medium text-indigo-600 hover:underline"
              >
                View all challenges
              </Link>
            </div>

            {recentChallenges.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-5 py-8 text-center">
                <p className="text-sm font-medium text-gray-800">No challenges submitted yet.</p>
                <p className="mt-1 text-sm text-gray-500">
                  Submit a challenge to start tracking its review and progress.
                </p>
                <Link
                  to="/citizen/submit-challenge"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:underline"
                >
                  Submit your first challenge <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {recentChallenges.map((challenge) => (
                  <article
                    key={challenge._id}
                    className="flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/citizen/challenges/${challenge._id}`}
                        className="font-semibold text-gray-900 hover:text-indigo-700 hover:underline"
                      >
                        {challenge.title}
                      </Link>
                      <p className="mt-1 text-xs text-gray-500">
                        {challenge.category} · {[challenge.district, challenge.state].filter(Boolean).join(', ')}
                        {' · '}Submitted {formatDate(challenge.createdAt)}
                      </p>
                      {challenge.adminRemarks && (
                        <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                          <span className="font-semibold">Admin remarks:</span>{' '}
                          {challenge.adminRemarks}
                        </p>
                      )}
                    </div>
                    <span
                      className={`w-fit shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                        STATUS_STYLES[challenge.status] || 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      Latest status: {formatStatus(challenge.status)}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
};

export default CitizenDashboard;
