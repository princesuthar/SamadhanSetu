import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, FileText } from 'lucide-react';
import api from '../../services/api';

const ProposalManagement = ({ challenge, team }) => {
  const [proposal, setProposal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    solutionDescription: '',
    technologies: '',
    budget: '',
    timeline: ''
  });

  const fetchProposal = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(`/proposals/challenge/${challenge._id}`);
      const savedProposal = response.data.data;
      setProposal(savedProposal);
      return savedProposal;
    } catch (err) {
      if (err.response?.status === 404) {
        setProposal(null);
      } else {
        setError(err.response?.data?.message || 'Unable to load this challenge proposal.');
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [challenge._id]);

  useEffect(() => {
    if (challenge.status === 'accepted' && team?._id) {
      fetchProposal();
    }
  }, [challenge.status, team?._id, fetchProposal]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (challenge.status !== 'accepted' || !team?._id || proposal) return;

    setSaving(true);
    setError('');
    setSuccess('');

    const technologies = form.technologies
      .split(/[\n,]/)
      .map((technology) => technology.trim())
      .filter(Boolean);

    try {
      const response = await api.post('/proposals', {
        challengeId: challenge._id,
        solutionDescription: form.solutionDescription.trim(),
        technologies,
        budget: form.budget === '' ? 0 : Number(form.budget),
        timeline: form.timeline.trim()
      });
      setProposal(response.data.data);
      setSuccess('Proposal submitted successfully.');
    } catch (err) {
      const message = err.response?.data?.message || 'Unable to submit the proposal.';
      if (err.response?.status === 400) {
        const existingProposal = await fetchProposal();
        if (existingProposal) {
          setSuccess('A proposal already exists for this challenge. Its current status is shown below.');
          return;
        }
      }
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  if (challenge.status !== 'accepted' || !team?._id) return null;

  return (
    <section className="mt-5 border-t border-gray-100 pt-4" aria-label="Proposal management">
      <div className="flex items-start gap-2">
        <FileText className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
        <div>
          <h3 className="font-semibold text-gray-900">Challenge Proposal</h3>
          <p className="mt-1 text-sm text-gray-600">
            Challenge: {challenge.title} · Team: {team.teamName}
          </p>
        </div>
      </div>

      {loading && (
        <p className="mt-3 text-sm text-gray-500" role="status">Loading proposal...</p>
      )}

      {error && (
        <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          {!proposal && (
            <button type="button" onClick={fetchProposal} className="mt-2 font-medium underline">
              Retry loading proposal
            </button>
          )}
        </div>
      )}

      {success && (
        <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-700" role="status">
          {success}
        </p>
      )}

      {proposal && !loading && (
        <div className="mt-4 space-y-3 rounded-lg bg-gray-50 p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-gray-900">Proposal status</p>
            <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold capitalize text-indigo-800">
              {proposal.status}
            </span>
          </div>
          <p className="whitespace-pre-line text-gray-700">{proposal.solutionDescription}</p>
          {proposal.technologies?.length > 0 && (
            <p className="text-gray-600">
              <span className="font-medium text-gray-800">Technologies:</span>{' '}
              {proposal.technologies.join(', ')}
            </p>
          )}
          {proposal.budget !== undefined && (
            <p className="text-gray-600">
              <span className="font-medium text-gray-800">Estimated budget:</span>{' '}
              {Number(proposal.budget).toLocaleString()}
            </p>
          )}
          {proposal.timeline && (
            <p className="text-gray-600">
              <span className="font-medium text-gray-800">Estimated timeline:</span> {proposal.timeline}
            </p>
          )}
          {proposal.adminRemarks && (
            <p className="text-gray-600">
              <span className="font-medium text-gray-800">Admin remarks:</span> {proposal.adminRemarks}
            </p>
          )}
          {proposal.createdAt && (
            <p className="text-xs text-gray-500">
              Submitted {new Date(proposal.createdAt).toLocaleString()}
            </p>
          )}
        </div>
      )}

      {!loading && !error && !proposal && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-4 rounded-lg bg-gray-50 p-4">
          <div>
            <label htmlFor={`proposal-description-${challenge._id}`} className="mb-1 block text-sm font-medium text-gray-700">
              Solution description
            </label>
            <textarea
              id={`proposal-description-${challenge._id}`}
              required
              maxLength={3000}
              rows={5}
              value={form.solutionDescription}
              onChange={(event) => setForm((current) => ({ ...current, solutionDescription: event.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor={`proposal-technologies-${challenge._id}`} className="mb-1 block text-sm font-medium text-gray-700">
              Technologies (comma or newline separated)
            </label>
            <textarea
              id={`proposal-technologies-${challenge._id}`}
              rows={2}
              value={form.technologies}
              onChange={(event) => setForm((current) => ({ ...current, technologies: event.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              placeholder="e.g., Solar filtration, IoT monitoring"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`proposal-budget-${challenge._id}`} className="mb-1 block text-sm font-medium text-gray-700">
                Estimated budget
              </label>
              <input
                id={`proposal-budget-${challenge._id}`}
                type="number"
                min="0"
                step="0.01"
                value={form.budget}
                onChange={(event) => setForm((current) => ({ ...current, budget: event.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor={`proposal-timeline-${challenge._id}`} className="mb-1 block text-sm font-medium text-gray-700">
                Estimated timeline
              </label>
              <input
                id={`proposal-timeline-${challenge._id}`}
                type="text"
                maxLength={100}
                value={form.timeline}
                onChange={(event) => setForm((current) => ({ ...current, timeline: event.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                placeholder="e.g., 12 weeks"
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Submitting...' : 'Submit Proposal'}
          </button>
        </form>
      )}
    </section>
  );
};

export default ProposalManagement;
