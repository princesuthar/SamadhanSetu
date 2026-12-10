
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

const CHALLENGE_STATUSES = [
  { value: 'submitted', label: 'Submitted' },
  { value: 'needs_info', label: 'Needs Info' },
  { value: 'approved', label: 'Approved' },
  { value: 'assigned', label: 'Assigned' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' }
];

const STATUS_STYLES = {
  submitted: 'bg-gray-100 text-gray-700',
  needs_info: 'bg-yellow-50 text-yellow-700',
  approved: 'bg-green-50 text-green-700',
  assigned: 'bg-blue-50 text-blue-700',
  accepted: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
  in_progress: 'bg-indigo-50 text-indigo-700',
  completed: 'bg-teal-50 text-teal-700'
};

const wasRejectedByUniversity = (challenge) => {
  if (challenge?.status !== 'rejected') return false;

  const latestEntry = challenge.statusHistory?.[challenge.statusHistory.length - 1];
  return latestEntry?.status === 'rejected' && latestEntry.changedBy?.role === 'university';
};

const AdminChallengeReview = () => {
  const [challenges, setChallenges] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedChallenge, setSelectedChallenge] = useState(null);
  const [matches, setMatches] = useState([]);

  const [priority, setPriority] = useState('medium');
  const [remarks, setRemarks] = useState('');
  const [requiredExpertise, setRequiredExpertise] = useState([]);

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [matchLoading, setMatchLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const [error, setError] = useState('');
  const [matchError, setMatchError] = useState('');
  const [message, setMessage] = useState('');

  // Load challenges in every workflow status
  const fetchChallenges = async () => {
    try {
      setError('');

      const response = await api.get('/challenges');
      setChallenges(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load challenges.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenges();
  }, []);

  // Load university recommendations
  const fetchMatches = async (challengeId) => {
    try {
      setMatchLoading(true);
      setMatchError('');
      setMatches([]);

      const response = await api.get(
        `/universities/matches/${challengeId}`
      );

      setMatches(response.data.data || []);
    } catch (err) {
      setMatchError(
        err.response?.data?.message ||
        'Unable to load university recommendations.'
      );
    } finally {
      setMatchLoading(false);
    }
  };

  // Open challenge details
  const openChallenge = async (id) => {
    try {
      setDetailsLoading(true);
      setError('');
      setMessage('');
      setMatches([]);
      setMatchError('');

      const response = await api.get(`/challenges/${id}`);
      const challenge = response.data.data;

      setSelectedChallenge(challenge);
      setPriority(challenge.priority || 'medium');
      setRemarks('');
      setRequiredExpertise(challenge.requiredExpertise || []);

      if (challenge.status === 'approved' || wasRejectedByUniversity(challenge)) {
        await fetchMatches(challenge._id);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load challenge details.'
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // Select or unselect expertise
  const toggleExpertise = (value) => {
    setRequiredExpertise((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  };

  // Admin reviews a submitted challenge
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
        approve: 'Challenge approved successfully. It is now available for university assignment.',
        reject: 'Challenge rejected successfully.',
        needs_info: 'More information requested successfully.'
      };

      setMessage(successMessages[action]);

      setSelectedChallenge(null);
      setMatches([]);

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

  // Admin assigns a challenge to a recommended university
  const assignUniversity = async (university) => {
    if (!selectedChallenge) return;

    const confirmed = window.confirm(
      `Assign "${selectedChallenge.title}" to ${university.universityName}?`
    );

    if (!confirmed) return;

    try {
      setAssigning(true);
      setError('');
      setMatchError('');
      setMessage('');

      const response = await api.put(
        `/admin/assign/${selectedChallenge._id}`,
        {
          universityId: university.universityId
        }
      );

      setMessage(
        response.data.message ||
        'Challenge assigned successfully.'
      );

      setSelectedChallenge(null);
      setMatches([]);

      await fetchChallenges();
    } catch (err) {
      setMatchError(
        err.response?.data?.message ||
        'Unable to assign this challenge.'
      );
    } finally {
      setAssigning(false);
    }
  };

  const formatStatus = (status) =>
    status?.replace(/_/g, ' ').replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );

  const visibleStatusSections = CHALLENGE_STATUSES
    .filter(({ value }) => statusFilter === 'all' || value === statusFilter)
    .map((status) => ({
      ...status,
      challenges: challenges.filter(
        (challenge) => challenge.status === status.value
      )
    }))
    .filter((section) => statusFilter !== 'all' || section.challenges.length > 0);

  if (loading) {
    return <div className="p-6">Loading challenges...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">
        Challenge Review
      </h1>

      <p className="text-gray-600 mb-6">
        Review citizen challenges, find suitable universities and assign approved challenges.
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

        {/* LEFT SIDE: CHALLENGE LISTS */}
        <section className="space-y-8">
          <label className="block text-sm font-medium text-gray-700">
            Filter by status
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="mt-1 w-full rounded-lg border p-2"
            >
              <option value="all">All statuses</option>
              {CHALLENGE_STATUSES.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>

          {visibleStatusSections.length === 0 ? (
            <div className="bg-white rounded-lg shadow p-6">
              {statusFilter === 'all'
                ? 'No challenges were found.'
                : `No ${formatStatus(statusFilter).toLowerCase()} challenges were found.`}
            </div>
          ) : (
            visibleStatusSections.map(({ value, label, challenges: sectionChallenges }) => (
              <div key={value}>
                <h2 className="text-lg font-semibold mb-4">
                  {label} Challenges ({sectionChallenges.length})
                </h2>

                <div className="space-y-4">
                  {sectionChallenges.map((challenge) => (
                    <div
                      key={challenge._id}
                      className={`bg-white rounded-lg shadow border p-5 ${
                        selectedChallenge?._id === challenge._id
                          ? 'border-indigo-500'
                          : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-semibold text-gray-900">
                          {challenge.title}
                        </h3>
                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                            STATUS_STYLES[challenge.status] || 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {formatStatus(challenge.status)}
                        </span>
                      </div>

                      <p className="text-sm text-gray-500 mt-1">
                        {challenge.category} • {challenge.district},{' '}
                        {challenge.state}
                      </p>

                      <p className="text-sm text-gray-600 mt-2">
                        Submitted by: {challenge.submittedBy?.name || 'Unknown'}
                      </p>

                      {['assigned', 'accepted'].includes(challenge.status) &&
                        challenge.assignedUniversity?.universityName && (
                          <p className="text-sm text-indigo-700 mt-2">
                            Assigned university: {challenge.assignedUniversity.universityName}
                          </p>
                        )}

                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(challenge.createdAt).toLocaleDateString()}
                      </p>

                      <button
                        onClick={() => openChallenge(challenge._id)}
                        className="mt-3 text-indigo-600 font-medium text-sm hover:underline"
                      >
                        {challenge.status === 'submitted'
                          ? 'Review Challenge →'
                          : challenge.status === 'approved'
                            ? 'Find Matching Universities →'
                            : 'View Details →'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>

        {/* RIGHT SIDE: DETAILS, REVIEW AND ASSIGNMENT */}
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
              Select a challenge from either list to view its details.
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow p-6 space-y-4">

              {/* Challenge Information */}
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
                <span className={`inline-block mt-1 px-3 py-1 rounded-full text-sm ${
                  STATUS_STYLES[selectedChallenge.status] || 'bg-gray-100 text-gray-700'
                }`}>
                  {formatStatus(selectedChallenge.status)}
                </span>
              </div>

              {selectedChallenge.assignedUniversity?.universityName && (
                <div>
                  <h4 className="font-semibold">Assigned University</h4>
                  <p className="text-gray-700">
                    {selectedChallenge.assignedUniversity.universityName}
                  </p>
                </div>
              )}

              {/* Uploaded files */}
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

              {/* Status history */}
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

              {/* REVIEW SECTION: Only submitted challenges */}
              {selectedChallenge.status === 'submitted' && (
                <>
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
                </>
              )}

              {/* Assignment and reassignment for eligible challenges */}
              {(selectedChallenge.status === 'approved' ||
                wasRejectedByUniversity(selectedChallenge)) && (
                <div className="space-y-4">

                  <h3 className="text-lg font-semibold">
                    {selectedChallenge.status === 'approved'
                      ? 'University Recommendations'
                      : 'University Reassignment'}
                  </h3>

                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">
                      Required Expertise
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {selectedChallenge.requiredExpertise?.map((item) => (
                        <span
                          key={item}
                          className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>

                  {matchLoading ? (
                    <p className="text-gray-500">
                      Finding matching universities...
                    </p>
                  ) : matchError ? (
                    <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm">
                      {matchError}
                    </div>
                  ) : matches.length === 0 ? (
                    <div className="bg-yellow-50 text-yellow-800 p-4 rounded-lg text-sm">
                      No matching verified universities were found for this challenge.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {matches.map((university) => (
                        <div
                          key={university.universityId}
                          className="border rounded-lg p-4 space-y-3"
                        >
                          <div className="flex justify-between items-start gap-3">
                            <div>
                              <h4 className="font-semibold text-gray-900">
                                {university.universityName}
                              </h4>

                              <p className="text-sm text-gray-500">
                                University Match
                              </p>
                            </div>

                            <span className="bg-green-50 text-green-700 px-3 py-1 rounded-full text-sm font-semibold">
                              {university.score}% Match
                            </span>
                          </div>

                          <div>
                            <p className="text-sm font-medium text-green-700">
                              Matched Expertise
                            </p>

                            <div className="flex flex-wrap gap-2 mt-1">
                              {university.matched?.length > 0 ? (
                                university.matched.map((item) => (
                                  <span
                                    key={item}
                                    className="bg-green-50 text-green-700 px-2 py-1 rounded text-xs"
                                  >
                                    {item}
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs text-gray-500">
                                  No expertise matched
                                </span>
                              )}
                            </div>
                          </div>

                          <div>
                            <p className="text-sm font-medium text-red-700">
                              Missing Expertise
                            </p>

                            <div className="flex flex-wrap gap-2 mt-1">
                              {university.missing?.length > 0 ? (
                                university.missing.map((item) => (
                                  <span
                                    key={item}
                                    className="bg-red-50 text-red-700 px-2 py-1 rounded text-xs"
                                  >
                                    {item}
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs text-green-700">
                                  All required expertise matched
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            onClick={() => assignUniversity(university)}
                            disabled={assigning}
                            className="w-full bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                          >
                            {assigning
                              ? 'Assigning...'
                              : `Assign to ${university.universityName}`}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {selectedChallenge.status !== 'submitted' &&
                selectedChallenge.status !== 'approved' &&
                !wasRejectedByUniversity(selectedChallenge) && (
                  <p className="text-sm text-gray-500">
                    No review or assignment action is available for this status.
                  </p>
                )}

              <button
                onClick={() => {
                  setSelectedChallenge(null);
                  setMatches([]);
                  setMatchError('');
                }}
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
