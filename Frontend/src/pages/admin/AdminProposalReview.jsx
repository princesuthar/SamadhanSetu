import React, { useCallback, useEffect, useState } from 'react';
import api from '../../services/api';

const FILTERS = [
  ['submitted', 'Pending review'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
  ['all', 'All'],
];

const statusChip = {
  submitted: 'ds-chip--warning',
  approved: 'ds-chip--success',
  rejected: 'ds-chip--error',
};

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

const AdminProposalReview = () => {
  const [filter, setFilter] = useState('submitted');
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [openId, setOpenId] = useState(null);
  const [remarks, setRemarks] = useState({});
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/proposals/admin', { params: { status: filter } });
      setProposals(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load proposals');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const review = async (proposal, action) => {
    const text = (remarks[proposal._id] || '').trim();
    if (action === 'reject' && !text) {
      setError('Please add remarks explaining why the proposal is rejected.');
      return;
    }

    setError('');
    setMessage('');
    setBusyId(proposal._id);
    try {
      const res = await api.put(`/proposals/admin/${proposal._id}/review`, {
        action,
        adminRemarks: text,
      });
      const updated = res.data.data;

      setProposals((prev) =>
        prev
          .map((p) =>
            p._id === proposal._id
              ? {
                  ...p,
                  status: updated.status,
                  adminRemarks: updated.adminRemarks,
                  reviewedAt: updated.reviewedAt,
                }
              : p
          )
          .filter((p) => filter === 'all' || p.status === filter)
      );
      setMessage(
        action === 'approve'
          ? 'Proposal approved. The project has been created and the university was notified.'
          : 'Proposal rejected. The university was notified.'
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save your review');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="ds-container ds-container--narrow">
      <h1 className="ds-title ds-mb-16">Proposal Review</h1>

      <div className="ds-chips ds-mb-24">
        {FILTERS.map(([value, text]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`ds-chip ds-chip-btn ${filter === value ? 'ds-chip--active' : ''}`}
          >
            {text}
          </button>
        ))}
      </div>

      {error && (
        <div className="ds-alert ds-alert--error ds-mb-16" role="alert">
          {error}
        </div>
      )}
      {message && <div className="ds-alert ds-alert--success ds-mb-16">{message}</div>}

      {loading ? (
        <p className="ds-muted">Loading proposals...</p>
      ) : proposals.length === 0 ? (
        <div className="ds-card ds-card__body">
          <p className="ds-muted" style={{ margin: 0 }}>
            No proposals in this view.
          </p>
        </div>
      ) : (
        <div className="ds-form">
          {proposals.map((p) => {
            const busy = busyId === p._id;
            const open = openId === p._id;

            return (
              <div key={p._id} className="ds-card">
                <div className="ds-card__body">
                  <div className="ds-row ds-mb-8">
                    <h2 className="ds-subtitle" style={{ fontSize: 18 }}>
                      {p.challenge?.title || 'Untitled challenge'}
                    </h2>
                    <span className={`ds-chip ds-capitalize ${statusChip[p.status] || ''}`}>
                      {p.status}
                    </span>
                  </div>

                  <p className="ds-small ds-muted" style={{ margin: 0 }}>
                    {p.university?.universityName || 'Unknown university'}
                    {p.team?.teamName ? ` · Team ${p.team.teamName}` : ''}
                    {' · '}
                    Submitted {new Date(p.createdAt).toLocaleDateString()}
                  </p>

                  <div className="ds-grid ds-grid--2 ds-mt-16">
                    <div>
                      <p className="ds-overline ds-mb-8">Budget</p>
                      <p className="ds-small" style={{ margin: 0 }}>{money(p.budget)}</p>
                    </div>
                    <div>
                      <p className="ds-overline ds-mb-8">Timeline</p>
                      <p className="ds-small" style={{ margin: 0 }}>{p.timeline || 'Not given'}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : p._id)}
                    className="ds-btn ds-btn--ghost ds-btn--sm ds-mt-16"
                  >
                    {open ? 'Hide proposal' : 'Read proposal'}
                  </button>

                  {open && (
                    <div className="ds-mt-8">
                      <p className="ds-overline ds-mb-8">Solution</p>
                      <p style={{ margin: '0 0 16px', whiteSpace: 'pre-wrap' }}>
                        {p.solutionDescription}
                      </p>
                      {p.technologies?.length > 0 && (
                        <>
                          <p className="ds-overline ds-mb-8">Technologies</p>
                          <div className="ds-chips">
                            {p.technologies.map((tech) => (
                              <span key={tech} className="ds-chip">
                                {tech}
                              </span>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {p.status !== 'submitted' && p.adminRemarks && (
                    <div className="ds-alert ds-alert--warning ds-mt-16">
                      Admin remarks: {p.adminRemarks}
                    </div>
                  )}
                </div>

                {p.status === 'submitted' && (
                  <div className="ds-card__footer">
                    <div className="ds-form">
                      <div>
                        <label htmlFor={`remarks-${p._id}`} className="ds-label">
                          Remarks (required when rejecting)
                        </label>
                        <textarea
                          id={`remarks-${p._id}`}
                          rows={2}
                          className="ds-textarea"
                          value={remarks[p._id] || ''}
                          onChange={(e) => setRemarks({ ...remarks, [p._id]: e.target.value })}
                          placeholder="Feedback for the university"
                        />
                      </div>
                      <div className="ds-chips">
                        <button
                          type="button"
                          onClick={() => review(p, 'approve')}
                          disabled={busy}
                          className="ds-btn ds-btn--primary"
                        >
                          {busy ? 'Saving...' : 'Approve'}
                        </button>
                        <button
                          type="button"
                          onClick={() => review(p, 'reject')}
                          disabled={busy}
                          className="ds-btn ds-btn--destructive"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminProposalReview;