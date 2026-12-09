
import React, { useEffect, useState } from 'react';
import api from '../../services/api';

const EXPERTISE_OPTIONS = [
  'Civil Engineering',
  'Environmental Science',
  'Computer Science',
  'Information Technology',
  'Agriculture',
  'Biotechnology',
  'Electrical Engineering'
];

const PRIORITIES = ['low', 'medium', 'high'];

const AdminChallengeReview = () => {
  const [challenges, setChallenges] = useState([]);
  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [priority, setPriority] = useState('medium');
  const [remarks, setRemarks] = useState('');
  const [requiredExpertise, setRequiredExpertise] = useState([]);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const fetchChallenges = async () => {
    try {
      setError('');
      const response = await api.get('/challenges', {
        params: { status: 'submitted' }
      });
      setChallenges(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load submitted challenges.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenges();
  }, []);

  const openChallenge = async (id) => {
    try {
      setDetailsLoading(true);
      setError('');
      setMessage('');

      const response = await api.get(`/challenges/${id}`);
      const challenge = response.data.data;

      setSelectedChallenge(challenge);
      setPriority(challenge.priority || 'medium');
      setRemarks('');
      setRequiredExpertise(challenge.requiredExpertise || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load challenge details.'
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const toggleExpertise = (value) => {
    setRequiredExpertise((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  };

  const reviewChallenge = async (action) => {
    if (!selectedChallenge) return;

    if (
      (action === 'reject' || action === 'needs_info') &&
      !remarks.trim()
    ) {
      setError('Please enter remarks for this action.');
      return;
    }

    if (action === 'approve' && requiredExpertise.length === 0) {
      setError('Please select at least one required expertise.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');

      await api.put(
        `/admin/challenges/${selectedChallenge._id}/review`,
        {
          action,
          remarks: remarks.trim(),
          priority,
          ...(action === 'approve' && { requiredExpertise })
        }
      );

      const successMessages = {
        approve: 'Challenge approved successfully.',
        reject: 'Challenge rejected successfully.',
        needs_info: 'More information requested successfully.'
      };

      setMessage(successMessages[action]);
      setSelectedChallenge(null);
      await fetchChallenges();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to review this challenge.'
      );
    } finally {
      setSaving(false);
    }
  };

  const formatStatus = (status) =>
    status?.replace(/_/g, ' ').replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );

  if (loading) {
    return <div className="p-6">Loading submitted challenges...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">
        Challenge Review
      </h1>

      <p className="text-gray-600 mb-6">
        Review challenges submitted by citizens and take appropriate action.
      </p>

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-4">
          {error}
        </div>
      )}

      {message && (
        <div className="bg-green-50 text-green-700 p-4 rounded-lg mb-4">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Submitted challenge list */}
        <section>
          <h2 className="text-lg font-semibold mb-4">
            Submitted Challenges ({challenges.length})
          </h2>

          {challenges.length === 0 ? (
            <div className="bg-white rounded-lg shadow p-6">
              No submitted challenges are waiting for review.
            </div>
          ) : (
            <div className="space-y-4">
              {challenges.map((challenge) => (
                <div
                  key={challenge._id}
                  className={`bg-white rounded-lg shadow border p-5 ${
                    selectedChallenge?._id === challenge._id
                      ? 'border-indigo-500'
                      : ''
                  }`}
                >
                  <h3 className="font-semibold text-gray-900">
                    {challenge.title}
                  </h3>

                  <p className="text-sm text-gray-500 mt-1">
                    {challenge.category} • {challenge.district},{' '}
                    {challenge.state}
                  </p>

                  <p className="text-sm text-gray-600 mt-2">
                    Submitted by:{' '}
                    {challenge.submittedBy?.name || 'Unknown'}
                  </p>

                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(challenge.createdAt).toLocaleDateString()}
                  </p>

                  <button
                    onClick={() => openChallenge(challenge._id)}
                    className="mt-3 text-indigo-600 font-medium text-sm hover:underline"
                  >
                    Review Challenge →
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Selected challenge details and review */}
        <section>
          <h2 className="text-lg font-semibold mb-4">
            Challenge Details
          </h2>

          {detailsLoading ? (
            <div className="bg-white rounded-lg shadow p-6">
              Loading challenge details...
            </div>
          ) : !selectedChallenge ? (
            <div className="bg-white rounded-lg shadow p-6 text-gray-500">
              Select a challenge from the list to review its details.
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow p-6 space-y-4">
              <div>
                <h3 className="text-xl font-bold">
                  {selectedChallenge.title}
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  {selectedChallenge.category}
                </p>
              </div>

              <div>
                <h4 className="font-semibold">Description</h4>
                <p className="text-gray-700 whitespace-pre-wrap">
                  {selectedChallenge.description}
                </p>
              </div>

              <div>
                <h4 className="font-semibold">Location</h4>
                <p className="text-gray-700">
                  {selectedChallenge.villageOrCity},{' '}
                  {selectedChallenge.district},{' '}
                  {selectedChallenge.state}
                </p>
                {selectedChallenge.location && (
                  <p className="text-sm text-gray-500">
                    Landmark: {selectedChallenge.location}
                  </p>
                )}
              </div>

              <div>
                <h4 className="font-semibold">Submitted By</h4>
                <p className="text-gray-700">
                  {selectedChallenge.submittedBy?.name || 'Unknown'}
                </p>
                <p className="text-sm text-gray-500">
                  {selectedChallenge.submittedBy?.email || ''}
                </p>
              </div>

              <div>
                <h4 className="font-semibold">Current Status</h4>
                <span className="inline-block mt-1 px-3 py-1 rounded-full bg-yellow-50 text-yellow-700 text-sm">
                  {formatStatus(selectedChallenge.status)}
                </span>
              </div>

              {selectedChallenge.images?.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Uploaded Files</h4>
                  <div className="space-y-2">
                    {selectedChallenge.images.map((file, index) => (
                      <div key={file.publicId || index}>
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 text-sm hover:underline"
                        >
                          {file.originalName || `Attachment ${index + 1}`}
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedChallenge.statusHistory?.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Status History</h4>
                  <div className="space-y-2">
                    {selectedChallenge.statusHistory.map((item, index) => (
                      <div
                        key={index}
                        className="border-l-2 border-indigo-200 pl-3"
                      >
                        <p className="text-sm font-medium">
                          {formatStatus(item.status)}
                        </p>
                        {item.remarks && (
                          <p className="text-sm text-gray-600">
                            {item.remarks}
                          </p>
                        )}
                        <p className="text-xs text-gray-400">
                          {item.changedAt
                            ? new Date(item.changedAt).toLocaleString()
                            : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <hr />

              <h3 className="text-lg font-semibold">
                Review This Challenge
              </h3>

              <div>
                <label className="block font-medium mb-2">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full border rounded-lg p-2"
                >
                  {PRIORITIES.map((item) => (
                    <option key={item} value={item}>
                      {item.charAt(0).toUpperCase() + item.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium mb-2">
                  Required Expertise (for approval)
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {EXPERTISE_OPTIONS.map((item) => (
                    <label
                      key={item}
                      className="flex items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={requiredExpertise.includes(item)}
                        onChange={() => toggleExpertise(item)}
                      />
                      {item}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-medium mb-2">
                  Admin Remarks
                </label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder="Enter remarks. Required for rejection or requesting more information."
                  className="w-full border rounded-lg p-3"
                />
                <p className="text-xs text-gray-400 text-right">
                  {remarks.length}/1000
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => reviewChallenge('approve')}
                  disabled={saving}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Approve'}
                </button>

                <button
                  onClick={() => reviewChallenge('needs_info')}
                  disabled={saving}
                  className="bg-yellow-500 text-white px-4 py-2 rounded-lg hover:bg-yellow-600 disabled:opacity-50"
                >
                  Request More Info
                </button>

                <button
                  onClick={() => reviewChallenge('reject')}
                  disabled={saving}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  Reject
                </button>
              </div>

              <button
                onClick={() => setSelectedChallenge(null)}
                className="text-sm text-gray-500 hover:underline"
              >
                Close Details
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminChallengeReview;
