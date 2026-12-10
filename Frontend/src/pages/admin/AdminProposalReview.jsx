import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FileCheck2, XCircle } from 'lucide-react';
import api from '../../services/api';

const STATUSES = ['all', 'submitted', 'approved', 'rejected'];

const statusStyles = {
  submitted: 'bg-amber-100 text-amber-800',
  approved: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800'
};

const AdminProposalReview = () => {
  const [proposals, setProposals] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [remarks, setRemarks] = useState({});
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState('');
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const fetchProposals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/proposals/admin', {
        params: { status: statusFilter }
      });
      setProposals(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load proposals.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchProposals();
  }, [fetchProposals]);

  const reviewProposal = async (proposal, action) => {
    setActingId(proposal._id);
    setError('');
    setFeedback('');

    try {
      await api.put(`/proposals/admin/${proposal._id}/review`, {
        action,
        adminRemarks: remarks[proposal._id] || ''
      });
      setFeedback(`Proposal ${action === 'approve' ? 'approved' : 'rejected'} successfully.`);
      await fetchProposals();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to review proposal.');
    } finally {
      setActingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
            <FileCheck2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="genesis-text-headline text-gray-900">Proposal Review</h1>
            <p className="text-sm text-gray-500">Review university solutions submitted for accepted challenges.</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-md border px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                statusFilter === status
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button type="button" onClick={fetchProposals} className="ml-auto font-medium underline">
            Retry
          </button>
        </div>
      )}

      {feedback && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700" role="status">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {loading ? (
        <div className="genesis-card p-8 text-center text-gray-500">Loading proposals...</div>
      ) : proposals.length === 0 ? (
        <div className="genesis-card p-10 text-center">
          <FileCheck2 className="mx-auto mb-3 h-10 w-10 text-gray-400" />
          <h2 className="text-base font-semibold text-gray-900">No proposals found</h2>
          <p className="mt-1 text-sm text-gray-500">
            {statusFilter === 'all' ? 'Submitted university proposals will appear here.' : `No ${statusFilter} proposals found.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {proposals.map((proposal) => {
            const isActing = actingId === proposal._id;
            const challenge = proposal.challenge;
            const university = proposal.university;
            const team = proposal.team;

            return (
              <article key={proposal._id} className="genesis-card space-y-4 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold text-gray-900">
                      {challenge?.title || 'Challenge'}
                    </h2>
                    <p className="text-sm text-gray-600">
                      {university?.universityName || 'University'} · Team: {team?.teamName || 'Not specified'}
                    </p>
                    <p className="text-xs text-gray-500">
                      Submitted {proposal.createdAt ? new Date(proposal.createdAt).toLocaleString() : 'date unavailable'}
                    </p>
                  </div>
                  <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyles[proposal.status] || 'bg-gray-100 text-gray-700'}`}>
                    {proposal.status}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-gray-800">Solution</h3>
                  <p className="mt-1 whitespace-pre-line text-sm text-gray-700">{proposal.solutionDescription}</p>
                </div>

                <div className="grid gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <p className="font-medium text-gray-700">Technologies</p>
                    <p className="mt-1 text-gray-600">
                      {proposal.technologies?.length ? proposal.technologies.join(', ') : 'Not specified'}
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-gray-700">Estimated budget</p>
                    <p className="mt-1 text-gray-600">
                      {proposal.budget ? Number(proposal.budget).toLocaleString() : 'Not specified'}
                    </p>
                  </div>
                  <div>
                    <p className="font-medium text-gray-700">Estimated timeline</p>
                    <p className="mt-1 text-gray-600">{proposal.timeline || 'Not specified'}</p>
                  </div>
                </div>

                {proposal.adminRemarks && proposal.status !== 'submitted' && (
                  <p className="text-sm text-gray-600">
                    <span className="font-semibold text-gray-700">Review remarks:</span> {proposal.adminRemarks}
                  </p>
                )}

                {proposal.status === 'submitted' && (
                  <div className="space-y-3 border-t border-gray-100 pt-4">
                    <label htmlFor={`proposal-remarks-${proposal._id}`} className="block text-sm font-medium text-gray-700">
                      Review remarks (optional)
                    </label>
                    <textarea
                      id={`proposal-remarks-${proposal._id}`}
                      rows={2}
                      maxLength={1000}
                      value={remarks[proposal._id] || ''}
                      onChange={(event) => setRemarks((current) => ({
                        ...current,
                        [proposal._id]: event.target.value
                      }))}
                      className="genesis-input text-sm"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={Boolean(actingId)}
                        onClick={() => reviewProposal(proposal, 'approve')}
                        className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        {isActing ? 'Processing...' : 'Approve'}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(actingId)}
                        onClick={() => reviewProposal(proposal, 'reject')}
                        className="inline-flex items-center gap-1.5 rounded-md border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                        {isActing ? 'Processing...' : 'Reject'}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminProposalReview;
