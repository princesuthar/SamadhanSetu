import React, { useEffect, useState } from 'react';
import { Handshake, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const MyCollaborations = () => {
  const [collaborations, setCollaborations] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCollaborations = async () => {
      setLoading(true);
      try {
        const res = await api.get('/industry/collaborations');
        if (res.data?.success) {
          setCollaborations(res.data.data || []);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load collaboration requests.');
      } finally {
        setLoading(false);
      }
    };
    fetchCollaborations();
  }, []);

  const filtered =
    statusFilter === 'all'
      ? collaborations
      : collaborations.filter((c) => c.status === statusFilter);

  const badgeStyle = {
    pending: 'bg-amber-100 text-amber-800',
    accepted: 'bg-emerald-100 text-emerald-800',
    rejected: 'bg-red-100 text-red-800'
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="genesis-text-headline text-gray-900">My Collaborations</h1>
          <p className="text-sm text-gray-500 mt-1">
            Track the review status of your mentorship, funding, and resource offers.
          </p>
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

      {loading ? (
        <div className="genesis-card p-8 text-center text-gray-500">
          Loading collaborations...
        </div>
      ) : filtered.length === 0 ? (
        <div className="genesis-card p-10 text-center">
          <Handshake className="w-10 h-10 text-gray-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-gray-900">No Collaborations Yet</h3>
          <p className="text-sm text-gray-500 mt-1">
            {statusFilter === 'all'
              ? 'Browse approved projects and send your first collaboration offer.'
              : `No ${statusFilter} collaboration requests found.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <div key={item._id} className="genesis-card p-5">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-semibold text-gray-900">
                      {item.projectTitle || item.projectId?.title || `Project #${String(item.projectId).slice(-6)}`}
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
                  <p className="text-sm text-gray-600">{item.description}</p>
                  {item.reviewRemarks && (
                    <p className="text-xs text-gray-500 pt-1">
                      <span className="font-semibold">Reviewer remarks:</span> {item.reviewRemarks}
                    </p>
                  )}
                </div>

                <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${badgeStyle[item.status]}`}>
                    {item.status}
                  </span>
                  <span className="text-xs text-gray-400">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyCollaborations;
