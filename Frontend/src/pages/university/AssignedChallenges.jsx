import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

const statusChip = {
  assigned: 'ds-chip--warning',
  accepted: 'ds-chip--success',
  in_progress: 'ds-chip--success',
  completed: 'ds-chip--success',
};

const label = (status) => String(status || '').replace(/_/g, ' ');

// Some fields (like location) may be objects, so turn anything into readable text
const toText = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return Object.values(value).filter(Boolean).join(', ');
  return String(value);
};

const AssignedChallenges = () => {
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [openId, setOpenId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/universities/challenges');
        setChallenges(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load assigned challenges');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const respond = async (challenge, action) => {
    if (
      action === 'reject' &&
      !window.confirm('Reject this challenge? It will go back to the admin for reassignment.')
    ) {
      return;
    }

    setError('');
    setMessage('');
    setBusyId(challenge._id);
    try {
      await api.put(`/universities/accept/${challenge._id}`, { action });
      if (action === 'reject') {
        // A rejected challenge is no longer assigned to this university
        setChallenges((prev) => prev.filter((c) => c._id !== challenge._id));
        setMessage('Challenge rejected and returned to the admin.');
      } else {
        setChallenges((prev) =>
          prev.map((c) => (c._id === challenge._id ? { ...c, status: 'accepted' } : c))
        );
        setMessage('Challenge accepted. Next, form your team and submit a proposal.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not send your response');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return <div className="ds-container ds-muted">Loading assigned challenges...</div>;
  }

  return (
    <div className="ds-container ds-container--narrow">
      <div className="ds-row ds-mb-24">
        <h1 className="ds-title">Assigned Challenges</h1>
        <Link to="/dashboard/university" className="ds-link">
          Back to dashboard
        </Link>
      </div>

      {error && (
        <div className="ds-alert ds-alert--error ds-mb-16" role="alert">
          {error}
        </div>
      )}
      {message && <div className="ds-alert ds-alert--success ds-mb-16">{message}</div>}

      {!error && challenges.length === 0 ? (
        <div className="ds-card ds-card__body">
          <p className="ds-muted">
            No challenges are assigned to your university right now. You will be notified when
            the admin assigns one.
          </p>
        </div>
      ) : (
        <div className="ds-form">
          {challenges.map((c) => {
            const details = [
              ['Category', toText(c.category)],
              ['Location', toText(c.location)],
              ['Priority', toText(c.priority)],
            ].filter(([, value]) => value);
            const busy = busyId === c._id;

            return (
              <div key={c._id} className="ds-card">
                <div className="ds-card__body">
                  <div className="ds-row ds-mb-8">
                    <h2 className="ds-subtitle" style={{ fontSize: 18 }}>
                      {c.title || 'Untitled challenge'}
                    </h2>
                    <span className={`ds-chip ds-capitalize ${statusChip[c.status] || ''}`}>
                      {label(c.status)}
                    </span>
                  </div>

                  {c.requiredExpertise?.length > 0 && (
                    <div className="ds-chips ds-mb-8">
                      {c.requiredExpertise.map((item) => (
                        <span key={item} className="ds-chip">
                          {item}
                        </span>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setOpenId(openId === c._id ? null : c._id)}
                    className="ds-btn ds-btn--ghost ds-btn--sm"
                  >
                    {openId === c._id ? 'Hide details' : 'Show details'}
                  </button>

                  {openId === c._id && (
                    <div style={{ marginTop: 12 }}>
                      {c.description && (
                        <p style={{ margin: '0 0 16px', whiteSpace: 'pre-wrap' }}>
                          {c.description}
                        </p>
                      )}
                      <div className="ds-grid ds-grid--3">
                        {details.map(([name, value]) => (
                          <div key={name}>
                            <p className="ds-overline ds-mb-8">{name}</p>
                            <p className="ds-small" style={{ margin: 0 }}>{value}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="ds-card__footer">
                  {c.status === 'assigned' ? (
                    <div className="ds-row" style={{ justifyContent: 'flex-start' }}>
                      <button
                        type="button"
                        onClick={() => respond(c, 'accept')}
                        disabled={busy}
                        className="ds-btn ds-btn--primary"
                      >
                        {busy ? 'Sending...' : 'Accept'}
                      </button>
                      <button
                        type="button"
                        onClick={() => respond(c, 'reject')}
                        disabled={busy}
                        className="ds-btn ds-btn--secondary"
                      >
                        Reject
                      </button>
                    </div>
                  ) : (
                    <div className="ds-row" style={{ justifyContent: 'flex-start' }}>
                      <Link
                        to={`/university/team/${c._id}`}
                        className="ds-btn ds-btn--secondary ds-btn--sm"
                      >
                        Team
                      </Link>
                      <Link
                        to={`/university/proposal/${c._id}`}
                        className="ds-btn ds-btn--secondary ds-btn--sm"
                      >
                        Proposal
                      </Link>
                      <Link
                        to={`/university/project/${c._id}`}
                        className="ds-btn ds-btn--secondary ds-btn--sm"
                      >
                        Project
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AssignedChallenges;