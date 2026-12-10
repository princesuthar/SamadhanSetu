import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, MapPin, XCircle } from 'lucide-react';
import api from '../../services/api';
import TeamManagement from './TeamManagement';

const statusStyles = {
  assigned: 'bg-amber-50 text-amber-800',
  accepted: 'bg-emerald-50 text-emerald-800',
  rejected: 'bg-rose-50 text-rose-800'
};

const formatStatus = (status = 'unknown') =>
  status.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

const challengeLocation = (challenge) =>
  [
    challenge.location,
    challenge.villageOrCity,
    challenge.district,
    challenge.state
  ]
    .filter(Boolean)
    .join(', ');

const AssignedChallenges = () => {
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState('');
  const [expandedId, setExpandedId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchChallenges = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError('');

    try {
      const response = await api.get('/universities/assigned');
      setChallenges(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load assigned challenges.');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChallenges();
  }, [fetchChallenges]);

  const respondToChallenge = async (challenge, action) => {
    if (action === 'reject') {
      const confirmed = window.confirm(
        `Reject "${challenge.title}"? The challenge will be returned to the admin for reassignment.`
      );
      if (!confirmed) return;
    }

    setProcessingId(challenge._id);
    setError('');
    setSuccess('');

    try {
      const response = await api.put(`/universities/accept/${challenge._id}`, { action });
      const updatedChallenge = response.data.data;

      setChallenges((current) =>
        current.map((item) =>
          item._id === challenge._id
            ? { ...item, status: updatedChallenge.status }
            : item
        )
      );
      setSuccess(`Challenge ${action === 'accept' ? 'accepted' : 'rejected'} successfully.`);
      await fetchChallenges(false);
    } catch (err) {
      setError(err.response?.data?.message || `Unable to ${action} this challenge.`);
    } finally {
      setProcessingId('');
    }
  };

  if (loading) {
    return <div className="p-6 text-gray-600">Loading assigned challenges...</div>;
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Assigned Challenges</h1>
        <p className="mt-1 text-gray-600">
          Review challenges assigned to your university and respond to them.
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-700" role="alert">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => fetchChallenges()}
            className="mt-2 font-medium underline"
          >
            Try again
          </button>
        </div>
      )}

      {success && (
        <div className="mb-4 rounded-lg bg-green-50 p-4 text-green-700" role="status">
          {success}
        </div>
      )}

      {challenges.length === 0 && !error ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
          <ClipboardList className="mx-auto mb-3 h-8 w-8 text-gray-400" />
          <h2 className="text-lg font-semibold text-gray-900">No assigned challenges</h2>
          <p className="mt-1 text-gray-600">
            Challenges assigned to your university will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {challenges.map((challenge) => {
            const isProcessing = processingId === challenge._id;
            const canRespond = challenge.status === 'assigned';
            const isExpanded = expandedId === challenge._id;

            return (
              <article
                key={challenge._id}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">{challenge.title}</h2>
                    <p className="mt-1 text-sm text-gray-600">
                      {challenge.category} · {challenge.priority} priority
                    </p>
                    <p className="mt-2 flex items-center gap-1 text-sm text-gray-500">
                      <MapPin className="h-4 w-4 shrink-0" />
                      {challengeLocation(challenge) || 'Location not provided'}
                    </p>
                  </div>
                  <span
                    className={`w-fit rounded-full px-3 py-1 text-sm font-medium ${
                      statusStyles[challenge.status] || 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {formatStatus(challenge.status)}
                  </span>
                </div>

                <p className="mt-4 whitespace-pre-line text-gray-700">
                  {challenge.description}
                </p>

                <div className="mt-4">
                  <p className="text-sm font-medium text-gray-800">Required expertise</p>
                  {challenge.requiredExpertise?.length ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {challenge.requiredExpertise.map((expertise) => (
                        <span
                          key={expertise}
                          className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700"
                        >
                          {expertise}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-gray-500">None specified</p>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? '' : challenge._id)}
                    className="text-sm font-medium text-indigo-700 hover:underline"
                  >
                    {isExpanded ? 'Hide full details' : 'View full details'}
                  </button>

                  {canRespond && (
                    <>
                      <button
                        type="button"
                        onClick={() => respondToChallenge(challenge, 'accept')}
                        disabled={Boolean(processingId)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {isProcessing ? 'Submitting...' : 'Accept Challenge'}
                      </button>
                      <button
                        type="button"
                        onClick={() => respondToChallenge(challenge, 'reject')}
                        disabled={Boolean(processingId)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-rose-300 px-4 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                      >
                        <XCircle className="h-4 w-4" />
                        {isProcessing ? 'Submitting...' : 'Reject Challenge'}
                      </button>
                    </>
                  )}
                </div>

                {isExpanded && (
                  <dl className="mt-4 grid gap-3 rounded-lg bg-gray-50 p-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="font-medium text-gray-700">Challenge status</dt>
                      <dd className="mt-1 text-gray-600">{formatStatus(challenge.status)}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-gray-700">Category</dt>
                      <dd className="mt-1 text-gray-600">{challenge.category}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-gray-700">Priority</dt>
                      <dd className="mt-1 capitalize text-gray-600">{challenge.priority}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-gray-700">Location</dt>
                      <dd className="mt-1 text-gray-600">
                        {challengeLocation(challenge) || 'Not provided'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="font-medium text-gray-700">Description</dt>
                      <dd className="mt-1 whitespace-pre-line text-gray-600">
                        {challenge.description}
                      </dd>
                    </div>
                  </dl>
                )}

                {challenge.status === 'accepted' && (
                  <TeamManagement challenge={challenge} />
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AssignedChallenges;
