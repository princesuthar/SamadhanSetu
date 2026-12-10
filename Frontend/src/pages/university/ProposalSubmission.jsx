import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../services/api';

const statusChip = {
  submitted: 'ds-chip--warning',
  approved: 'ds-chip--success',
  rejected: 'ds-chip--error',
};

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const emptyForm = { solutionDescription: '', technologies: '', budget: '', timeline: '' };

const ProposalSubmission = () => {
  const { challengeId } = useParams();

  const [challenge, setChallenge] = useState(null);
  const [team, setTeam] = useState(null);
  const [proposal, setProposal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fillForm = (p) =>
    setForm({
      solutionDescription: p.solutionDescription || '',
      technologies: (p.technologies || []).join(', '),
      budget: p.budget ? String(p.budget) : '',
      timeline: p.timeline || '',
    });

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');

      const [challengeRes, teamRes, proposalRes] = await Promise.allSettled([
        api.get(`/universities/challenges/${challengeId}`),
        api.get(`/teams/challenge/${challengeId}`),
        api.get(`/proposals/challenge/${challengeId}`),
      ]);
      if (cancelled) return;

      if (challengeRes.status === 'fulfilled') setChallenge(challengeRes.value.data.data);
      if (teamRes.status === 'fulfilled') setTeam(teamRes.value.data.data);
      if (proposalRes.status === 'fulfilled') {
        const p = proposalRes.value.data.data;
        setProposal(p);
        // A rejected proposal can be edited and sent again
        if (p.status === 'rejected') fillForm(p);
      }

      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [challengeId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.solutionDescription.trim()) {
      setError('Please describe your solution.');
      return;
    }

    const wasRejected = proposal?.status === 'rejected';

    setSaving(true);
    try {
      const res = await api.post('/proposals', {
        challengeId,
        solutionDescription: form.solutionDescription.trim(),
        technologies: form.technologies
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        budget: form.budget ? Number(form.budget) : 0,
        timeline: form.timeline.trim(),
      });
      setProposal(res.data.data);
      setSuccess(
        wasRejected
          ? 'Proposal resubmitted. The admin will review it again.'
          : 'Proposal submitted. The admin will review it.'
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit the proposal');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="ds-container ds-muted">Loading...</div>;
  }

  if (!challenge) {
    return (
      <div className="ds-container ds-container--narrow">
        <div className="ds-alert ds-alert--error ds-mb-16" role="alert">
          This challenge was not found for your university.
        </div>
        <Link to="/university/challenges" className="ds-link">
          Back to challenges
        </Link>
      </div>
    );
  }

  const status = proposal?.status;
  const readOnly = status === 'submitted' || status === 'approved';

  const header = (
    <div className="ds-row ds-mb-24">
      <div>
        <h1 className="ds-title">Proposal</h1>
        <p className="ds-muted" style={{ margin: '4px 0 0' }}>
          {challenge.title}
        </p>
      </div>
      <Link to="/university/challenges" className="ds-link">
        Back to challenges
      </Link>
    </div>
  );

  // A new proposal needs an accepted challenge and a team
  if (!proposal && challenge.status !== 'accepted') {
    return (
      <div className="ds-container ds-container--narrow">
        {header}
        <div className="ds-alert ds-alert--warning">
          Accept this challenge first. Its current status is{' '}
          <strong>{String(challenge.status).replace(/_/g, ' ')}</strong>.
        </div>
      </div>
    );
  }

  if (!proposal && !team) {
    return (
      <div className="ds-container ds-container--narrow">
        {header}
        <div className="ds-card ds-card__body">
          <p className="ds-mb-16">Create your team before submitting a proposal.</p>
          <Link to={`/university/team/${challengeId}`} className="ds-btn ds-btn--primary">
            Create team
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="ds-container ds-container--narrow">
      {header}

      {error && (
        <div className="ds-alert ds-alert--error ds-mb-16" role="alert">
          {error}
        </div>
      )}
      {success && <div className="ds-alert ds-alert--success ds-mb-16">{success}</div>}

      {status === 'rejected' && (
        <div className="ds-alert ds-alert--warning ds-mb-16">
          Your proposal was rejected.
          {proposal.adminRemarks ? ` Admin remarks: ${proposal.adminRemarks}` : ''} You can
          improve it below and send it again.
        </div>
      )}

      {readOnly ? (
        <div className="ds-card">
          <div className="ds-card__body">
            <div className="ds-row ds-mb-16">
              <h2 className="ds-subtitle">Your proposal</h2>
              <span className={`ds-chip ds-capitalize ${statusChip[status] || ''}`}>
                {status === 'submitted' ? 'Pending review' : status}
              </span>
            </div>

            <p className="ds-overline ds-mb-8">Solution</p>
            <p style={{ margin: '0 0 20px', whiteSpace: 'pre-wrap' }}>
              {proposal.solutionDescription}
            </p>

            {proposal.technologies?.length > 0 && (
              <div className="ds-mb-16">
                <p className="ds-overline ds-mb-8">Technologies</p>
                <div className="ds-chips">
                  {proposal.technologies.map((tech) => (
                    <span key={tech} className="ds-chip">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="ds-grid ds-grid--2">
              <div>
                <p className="ds-overline ds-mb-8">Budget</p>
                <p className="ds-small" style={{ margin: 0 }}>{money(proposal.budget)}</p>
              </div>
              <div>
                <p className="ds-overline ds-mb-8">Timeline</p>
                <p className="ds-small" style={{ margin: 0 }}>{proposal.timeline || 'Not given'}</p>
              </div>
            </div>
          </div>

          <div className="ds-card__footer">
            {status === 'approved' ? (
              <Link to={`/university/project/${challengeId}`} className="ds-btn ds-btn--primary">
                Go to project
              </Link>
            ) : (
              <p className="ds-small ds-muted" style={{ margin: 0 }}>
                The admin is reviewing this proposal. You will be notified of the decision.
              </p>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="ds-card ds-card__body ds-form">
          <div>
            <label htmlFor="solutionDescription" className="ds-label">
              Solution description *
            </label>
            <textarea
              id="solutionDescription"
              rows={8}
              maxLength={3000}
              className="ds-textarea"
              value={form.solutionDescription}
              onChange={(e) => setForm({ ...form, solutionDescription: e.target.value })}
              placeholder="Describe your approach, how you will carry it out, and the impact you expect."
            />
          </div>

          <div>
            <label htmlFor="technologies" className="ds-label">
              Technologies and tools
            </label>
            <input
              id="technologies"
              type="text"
              className="ds-input"
              value={form.technologies}
              onChange={(e) => setForm({ ...form, technologies: e.target.value })}
              placeholder="React, Node.js, MongoDB, Arduino (comma separated)"
            />
          </div>

          <div className="ds-grid ds-grid--2">
            <div>
              <label htmlFor="budget" className="ds-label">
                Estimated budget (₹)
              </label>
              <input
                id="budget"
                type="number"
                min="0"
                className="ds-input"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                placeholder="0"
              />
            </div>
            <div>
              <label htmlFor="timeline" className="ds-label">
                Timeline
              </label>
              <input
                id="timeline"
                type="text"
                className="ds-input"
                value={form.timeline}
                onChange={(e) => setForm({ ...form, timeline: e.target.value })}
                placeholder="For example: 12 weeks"
              />
            </div>
          </div>

          <div>
            <button type="submit" disabled={saving} className="ds-btn ds-btn--primary">
              {saving ? 'Submitting...' : status === 'rejected' ? 'Resubmit proposal' : 'Submit proposal'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

export default ProposalSubmission;