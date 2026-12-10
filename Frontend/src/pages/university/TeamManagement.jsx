import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../services/api';

const emptyMember = { name: '', email: '', department: '' };

const toForm = (team) => ({
  teamName: team?.teamName || '',
  members: team?.members?.length
    ? team.members.map((m) => ({
        name: m.name || '',
        email: m.email || '',
        department: m.department || '',
      }))
    : [{ ...emptyMember }],
  facultyMentor: {
    name: team?.facultyMentor?.name || '',
    email: team?.facultyMentor?.email || '',
    department: team?.facultyMentor?.department || '',
  },
});

const TeamManagement = () => {
  const { challengeId } = useParams();

  const [team, setTeam] = useState(null);
  const [form, setForm] = useState(toForm(null));
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/teams/challenge/${challengeId}`);
        if (cancelled) return;
        setTeam(res.data.data);
        setForm(toForm(res.data.data));
        setEditing(false);
      } catch (err) {
        if (cancelled) return;
        if (err.response?.status === 404) {
          // No team yet: show the create form
          setTeam(null);
          setForm(toForm(null));
          setEditing(true);
        } else {
          setError(err.response?.data?.message || 'Could not load the team');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [challengeId]);

  const setMember = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      members: prev.members.map((m, i) => (i === index ? { ...m, [field]: value } : m)),
    }));
  };

  const addMember = () => {
    setForm((prev) => ({ ...prev, members: [...prev.members, { ...emptyMember }] }));
  };

  const removeMember = (index) => {
    setForm((prev) => ({ ...prev, members: prev.members.filter((_, i) => i !== index) }));
  };

  const setMentor = (field, value) => {
    setForm((prev) => ({ ...prev, facultyMentor: { ...prev.facultyMentor, [field]: value } }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.teamName.trim()) {
      setError('Team name is required.');
      return;
    }
    if (form.members.some((m) => !m.name.trim() || !m.email.trim())) {
      setError('Every member needs a name and an email.');
      return;
    }
    if (!form.facultyMentor.name.trim() || !form.facultyMentor.email.trim()) {
      setError('The faculty mentor needs a name and an email.');
      return;
    }

    const payload = {
      challengeId,
      teamName: form.teamName.trim(),
      members: form.members.map((m) => ({
        name: m.name.trim(),
        email: m.email.trim(),
        department: m.department.trim(),
      })),
      facultyMentor: {
        name: form.facultyMentor.name.trim(),
        email: form.facultyMentor.email.trim(),
        department: form.facultyMentor.department.trim(),
      },
    };

    setSaving(true);
    try {
      const res = team
        ? await api.put(`/teams/${team._id}`, payload)
        : await api.post('/teams', payload);

      setSuccess(team ? 'Team updated.' : 'Team created.');
      setTeam(res.data.data);
      setForm(toForm(res.data.data));
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save the team');
    } finally {
      setSaving(false);
    }
  };

  const cancelEdit = () => {
    setForm(toForm(team));
    setError('');
    setEditing(false);
  };

  if (loading) {
    return <div className="ds-container ds-muted">Loading team...</div>;
  }

  // The team could not be loaded and this is not the create form
  if (!team && !editing) {
    return (
      <div className="ds-container ds-container--narrow">
        <div className="ds-alert ds-alert--error ds-mb-16" role="alert">
          {error || 'Could not load the team'}
        </div>
        <Link to="/university/challenges" className="ds-link">
          Back to challenges
        </Link>
      </div>
    );
  }

  return (
    <div className="ds-container ds-container--narrow">
      <div className="ds-row ds-mb-24">
        <h1 className="ds-title">Team Management</h1>
        <Link to="/university/challenges" className="ds-link">
          Back to challenges
        </Link>
      </div>

      {error && (
        <div className="ds-alert ds-alert--error ds-mb-16" role="alert">
          {error}
        </div>
      )}
      {success && <div className="ds-alert ds-alert--success ds-mb-16">{success}</div>}

      {editing ? (
        <form onSubmit={handleSubmit} className="ds-card ds-card__body ds-form">
          <div>
            <h2 className="ds-subtitle ds-mb-8">{team ? 'Edit your team' : 'Create your team'}</h2>
            {!team && (
              <p className="ds-small ds-muted" style={{ margin: 0 }}>
                Form a student team and name a faculty mentor for this challenge.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="teamName" className="ds-label">
              Team name *
            </label>
            <input
              id="teamName"
              type="text"
              maxLength={100}
              className="ds-input"
              value={form.teamName}
              onChange={(e) => setForm({ ...form, teamName: e.target.value })}
              placeholder="For example: Water Solutions Team"
            />
          </div>

          <div>
            <div className="ds-row ds-mb-8">
              <p className="ds-overline">Student members</p>
              <button type="button" onClick={addMember} className="ds-btn ds-btn--ghost ds-btn--sm">
                + Add member
              </button>
            </div>

            <div className="ds-form">
              {form.members.map((member, index) => (
                <div key={index} className="ds-card ds-card__body">
                  <div className="ds-row ds-mb-8">
                    <span className="ds-small">Member {index + 1}</span>
                    {form.members.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMember(index)}
                        className="ds-btn ds-btn--destructive ds-btn--sm"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="ds-grid ds-grid--3">
                    <div>
                      <label className="ds-label">Name *</label>
                      <input
                        type="text"
                        className="ds-input"
                        value={member.name}
                        onChange={(e) => setMember(index, 'name', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="ds-label">Email *</label>
                      <input
                        type="email"
                        className="ds-input"
                        value={member.email}
                        onChange={(e) => setMember(index, 'email', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="ds-label">Department</label>
                      <input
                        type="text"
                        className="ds-input"
                        value={member.department}
                        onChange={(e) => setMember(index, 'department', e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="ds-overline ds-mb-8">Faculty mentor</p>
            <div className="ds-grid ds-grid--3">
              <div>
                <label className="ds-label">Name *</label>
                <input
                  type="text"
                  className="ds-input"
                  value={form.facultyMentor.name}
                  onChange={(e) => setMentor('name', e.target.value)}
                  placeholder="Dr. Jane Smith"
                />
              </div>
              <div>
                <label className="ds-label">Email *</label>
                <input
                  type="email"
                  className="ds-input"
                  value={form.facultyMentor.email}
                  onChange={(e) => setMentor('email', e.target.value)}
                />
              </div>
              <div>
                <label className="ds-label">Department</label>
                <input
                  type="text"
                  className="ds-input"
                  value={form.facultyMentor.department}
                  onChange={(e) => setMentor('department', e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="ds-chips">
            <button type="submit" disabled={saving} className="ds-btn ds-btn--primary">
              {saving ? 'Saving...' : team ? 'Save changes' : 'Create team'}
            </button>
            {team && (
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving}
                className="ds-btn ds-btn--ghost"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      ) : (
        <div className="ds-card">
          <div className="ds-card__body">
            <div className="ds-row ds-mb-8">
              <h2 className="ds-subtitle">{team.teamName}</h2>
              <button
                type="button"
                onClick={() => {
                  setSuccess('');
                  setEditing(true);
                }}
                className="ds-btn ds-btn--secondary ds-btn--sm"
              >
                Edit team
              </button>
            </div>
            <p className="ds-overline ds-mb-8">Student members</p>
          </div>

          <div className="ds-list" style={{ borderTop: '1px solid var(--ds-border)' }}>
            {team.members.map((m, index) => (
              <div key={m._id || index} className="ds-list__row">
                <div>
                  <div>{m.name}</div>
                  <div className="ds-caption ds-muted">{m.email}</div>
                </div>
                {m.department && <span className="ds-chip">{m.department}</span>}
              </div>
            ))}
          </div>

          <div className="ds-card__body" style={{ borderTop: '1px solid var(--ds-border)' }}>
            <p className="ds-overline ds-mb-8">Faculty mentor</p>
            <div>{team.facultyMentor?.name}</div>
            <div className="ds-caption ds-muted">{team.facultyMentor?.email}</div>
            {team.facultyMentor?.department && (
              <div className="ds-caption ds-muted">{team.facultyMentor.department}</div>
            )}
          </div>

          <div className="ds-card__footer">
            <Link to={`/university/proposal/${challengeId}`} className="ds-btn ds-btn--primary">
              Continue to proposal
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamManagement;