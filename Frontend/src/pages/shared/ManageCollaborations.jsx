import React, { useEffect, useState, useCallback } from 'react';
import { Handshake, CheckCircle, XCircle, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';

const ManageCollaborations = () => {
  const [collaborations, setCollaborations] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [remarksMap, setRemarksMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const fetchCollaborations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/collaborations', {
        params: { status: statusFilter }
      });
      if (res.data?.success) {
        setCollaborations(res.data.data || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load collaborations.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchCollaborations();
  }, [fetchCollaborations]);

  const handleRespond = async (id, status) => {
    setActingId(id);
    setError('');
    setFeedback('');
    try {
      const res = await api.put(`/collaborations/${id}/respond`, {
        status,
        remarks: remarksMap[id] || ''
      });
      if (res.data?.success) {
        const updated = res.data.data;
        setCollaborations((prev) =>
          prev.map((c) =>
            c._id === id
              ? { ...c, status: updated.status, reviewRemarks: updated.reviewRemarks }
              : c
          )
        );
        setFeedback(`Collaboration request ${status}.`);
        await fetchCollaborations();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update collaboration.');
    } finally {
      setActingId(null);
    }
  };

  const badgeStyle = {
    pending: 'bg-amber-100 text-amber-800',
    accepted: 'bg-emerald-100 text-emerald-800',
    rejected: 'bg-red-100 text-red-800'
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
            <Handshake className="w-6 h-6" />
          </div>
          <div>
            <h1 className="genesis-text-headline text-gray-900">Industry Collaborations</h1>
            <p className="text-sm text-gray-500">
              Review and respond to mentorship, funding, and resource offers from industries.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          {['all', 'pending', 'accepted', 'rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize border transition-colors ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-2 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {loading ? (
        <div className="genesis-card p-8 text-center text-gray-500">
          Loading collaboration requests...
        </div>
      ) : collaborations.length === 0 ? (
        <div className="genesis-card p-10 text-center">
          <Handshake className="w-10 h-10 text-gray-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-gray-900">No Collaboration Requests</h3>
          <p className="text-sm text-gray-500 mt-1">
            Incoming collaboration requests from verified industries will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {collaborations.map((item) => (
            <div key={item._id} className="genesis-card p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-semibold text-gray-900">
                      {item.industryId?.companyName || item.industryUserId?.name || 'Industry Partner'}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 capitalize">
                      {item.supportType}
                    </span>
                    {item.estimatedValue && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                        {item.estimatedValue}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    Project: <span className="font-medium text-gray-700">{item.projectTitle || item.projectId?.title || `Project #${String(item.projectId).slice(-6)}`}</span>
                  </p>
                  <p className="text-sm text-gray-700 pt-1">{item.description}</p>
                </div>

                <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize self-start ${badgeStyle[item.status]}`}>
                  {item.status}
                </span>
              </div>

              {item.status === 'pending' ? (
                <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                  <input
                    type="text"
                    placeholder="Optional remarks for the industry partner..."
                    value={remarksMap[item._id] || ''}
                    onChange={(e) =>
                      setRemarksMap((prev) => ({ ...prev, [item._id]: e.target.value }))
                    }
                    className="genesis-input py-2 text-sm flex-1"
                  />
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={actingId === item._id}
                      onClick={() => handleRespond(item._id, 'accepted')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Accept
                    </button>
                    <button
                      type="button"
                      disabled={actingId === item._id}
                      onClick={() => handleRespond(item._id, 'rejected')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                  </div>
                </div>
              ) : (
                item.reviewRemarks && (
                  <p className="text-xs text-gray-500 pt-2 border-t border-gray-100">
                    <span className="font-semibold">Remarks:</span> {item.reviewRemarks}
                  </p>
                )
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ManageCollaborations;
