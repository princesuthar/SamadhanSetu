import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';

const projectChip = {
  in_progress: 'ds-chip--warning',
  completed: 'ds-chip--success',
};

const milestoneChip = {
  pending: '',
  in_progress: 'ds-chip--warning',
  completed: 'ds-chip--success',
};

const label = (status) => String(status || '').replace(/_/g, ' ');

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB, same as the server
const MAX_FILES_PER_UPLOAD = 5;

const emptyMilestone = { title: '', description: '', dueDate: '', status: 'pending' };

const ProjectDashboard = () => {
  const { challengeId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showProgress, setShowProgress] = useState(false);
  const [progressData, setProgressData] = useState({ progress: 0, status: 'in_progress' });

  const [showMilestone, setShowMilestone] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyMilestone);

  // Milestones belong to the PROJECT id, not the challenge id
  const loadMilestones = useCallback(async (projectId) => {
    const res = await api.get(`/projects/${projectId}/milestones`);
    setMilestones(res.data.data || []);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');

      // The challenge title is only used for the heading, so a failure here is ignored
      api
        .get(`/universities/challenges/${challengeId}`)
        .then((res) => {
          if (!cancelled) setChallenge(res.data.data);
        })
        .catch(() => {});

      try {
        const projectRes = await api.get(`/projects/challenge/${challengeId}`);
        if (cancelled) return;

        const p = projectRes.data.data;
        setProject(p);
        setProgressData({ progress: p.progress || 0, status: p.status || 'in_progress' });

        try {
          await loadMilestones(p._id);
        } catch (err) {
          if (!cancelled) setError('Could not load milestones');
        }
      } catch (err) {
        // 404 just means no project exists yet (the proposal is not approved)
        if (!cancelled && err.response?.status !== 404) {
          setError(err.response?.data?.message || 'Could not load the project');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [challengeId, loadMilestones]);

  // ---------- Progress ----------
  const submitProgress = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await api.put(`/projects/${project._id}/progress`, {
        progress: Number(progressData.progress),
        status: progressData.status,
      });
      const updated = res.data.data;
      setProject((prev) => ({ ...prev, progress: updated.progress, status: updated.status }));
      setProgressData({ progress: updated.progress, status: updated.status });
      setSuccess('Progress updated.');
      setShowProgress(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update progress');
    } finally {
      setSaving(false);
    }
  };

  // ---------- Milestones ----------
  const openMilestone = (milestone = null) => {
    if (milestone) {
      setEditing(milestone);
      setForm({
        title: milestone.title || '',
        description: milestone.description || '',
        dueDate: milestone.dueDate ? String(milestone.dueDate).split('T')[0] : '',
        status: milestone.status || 'pending',
      });
    } else {
      setEditing(null);
      setForm(emptyMilestone);
    }
    setShowMilestone(true);
  };

  const submitMilestone = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/projects/milestones/${editing._id}`, form);
      } else {
        await api.post(`/projects/${project._id}/milestones`, form);
      }
      setSuccess(editing ? 'Milestone updated.' : 'Milestone added.');
      setShowMilestone(false);
      await loadMilestones(project._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save the milestone');
    } finally {
      setSaving(false);
    }
  };

  const deleteMilestone = async (milestoneId) => {
    if (!window.confirm('Delete this milestone and its evidence files?')) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/projects/milestones/${milestoneId}`);
      setSuccess('Milestone deleted.');
      await loadMilestones(project._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete the milestone');
    }
  };

  // ---------- Evidence ----------
  const uploadEvidence = async (milestoneId, fileList) => {
    // Copy the files right away, because the input is reset after this call starts
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    setError('');
    setSuccess('');

    if (files.length > MAX_FILES_PER_UPLOAD) {
      setError(`You can upload up to ${MAX_FILES_PER_UPLOAD} files at a time.`);
      return;
    }
    const wrongType = files.find((f) => !ALLOWED_TYPES.includes(f.type));
    if (wrongType) {
      setError(`"${wrongType.name}" is not allowed. Use JPG, PNG, WEBP or PDF files.`);
      return;
    }
    const tooBig = files.find((f) => f.size > MAX_FILE_SIZE);
    if (tooBig) {
      setError(`"${tooBig.name}" is larger than 5 MB.`);
      return;
    }

    const body = new FormData();
    files.forEach((file) => body.append('images', file));

    setUploadingId(milestoneId);
    try {
      const res = await api.post(`/projects/milestones/${milestoneId}/evidence`, body);
      const evidence = res.data.data.evidence;
      setMilestones((prev) => prev.map((m) => (m._id === milestoneId ? { ...m, evidence } : m)));
      setSuccess(files.length === 1 ? 'File uploaded.' : `${files.length} files uploaded.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not upload the files');
    } finally {
      setUploadingId(null);
    }
  };

  const removeEvidence = async (milestoneId, evidenceId) => {
    if (!window.confirm('Remove this file?')) return;
    setError('');
    setSuccess('');
    try {
      const res = await api.delete(`/projects/milestones/${milestoneId}/evidence/${evidenceId}`);
      const evidence = res.data.data.evidence;
      setMilestones((prev) => prev.map((m) => (m._id === milestoneId ? { ...m, evidence } : m)));
      setSuccess('File removed.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not remove the file');
    }
  };

  // ---------- Render ----------
  if (loading) {
    return <div className="ds-container ds-muted">Loading project...</div>;
  }

  if (!project) {
    return (
      <div className="ds-container ds-container--narrow">
        <h1 className="ds-title ds-mb-16">Project Dashboard</h1>
        {error && (
          <div className="ds-alert ds-alert--error ds-mb-16" role="alert">
            {error}
          </div>
        )}
        <div className="ds-card ds-card__body">
          <p className="ds-mb-8">There is no project for this challenge yet.</p>
          <p className="ds-small ds-muted ds-mb-16">
            A project is created automatically when the admin approves your proposal.
          </p>
          <div className="ds-chips">
            <Link to={`/university/proposal/${challengeId}`} className="ds-btn ds-btn--primary">
              Go to proposal
            </Link>
            <Link to="/university/challenges" className="ds-btn ds-btn--secondary">
              Back to challenges
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const completedCount = milestones.filter((m) => m.status === 'completed').length;
  const canSubmitReport = project.progress === 100 || project.status === 'completed';

  return (
    <div className="ds-container">
      <div className="ds-row ds-mb-24">
        <div>
          <h1 className="ds-title">{project.title}</h1>
          {challenge?.title && <p className="ds-muted" style={{ margin: '4px 0 0' }}>{challenge.title}</p>}
        </div>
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

      {/* Progress */}
      <div className="ds-card ds-card__body ds-mb-24">
        <div className="ds-row ds-mb-16">
          <h2 className="ds-subtitle">Project Progress</h2>
          <button
            type="button"
            onClick={() => setShowProgress(true)}
            className="ds-btn ds-btn--secondary ds-btn--sm"
          >
            Update progress
          </button>
        </div>

        <div className="ds-row ds-mb-8">
          <span className="ds-small">Overall progress</span>
          <span className="ds-small">{project.progress}%</span>
        </div>
        <div className="ds-progress ds-mb-24">
          <div className="ds-progress__bar" style={{ width: `${project.progress}%` }} />
        </div>

        <div className="ds-grid ds-grid--3">
          <div>
            <p className="ds-overline ds-mb-8">Milestones</p>
            <p className="ds-subtitle">
              {completedCount} / {milestones.length}
            </p>
          </div>
          <div>
            <p className="ds-overline ds-mb-8">Status</p>
            <span className={`ds-chip ds-capitalize ${projectChip[project.status] || ''}`}>
              {label(project.status)}
            </span>
          </div>
          <div>
            <p className="ds-overline ds-mb-8">Final report</p>
            <span
              className={`ds-chip ${project.finalReport?.submittedAt ? 'ds-chip--success' : ''}`}
            >
              {project.finalReport?.submittedAt ? 'Submitted' : 'Not submitted'}
            </span>
          </div>
        </div>

        {project.finalReport?.submittedAt ? (
          <div className="ds-alert ds-alert--success ds-mt-16">
            Final report submitted on{' '}
            {new Date(project.finalReport.submittedAt).toLocaleDateString()}.{' '}
            {project.finalReport.fileUrl && (
              <a
                href={project.finalReport.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ds-link"
              >
                View report
              </a>
            )}
          </div>
        ) : (
          canSubmitReport && (
            <div className="ds-mt-16">
              <button
                type="button"
                onClick={() => navigate(`/university/final-report/${challengeId}`)}
                className="ds-btn ds-btn--primary"
              >
                Submit final report
              </button>
            </div>
          )
        )}
      </div>

      {/* Milestones */}
      <div className="ds-card">
        <div className="ds-card__body">
          <div className="ds-row">
            <h2 className="ds-subtitle">Milestones</h2>
            <button type="button" onClick={() => openMilestone()} className="ds-btn ds-btn--primary ds-btn--sm">
              Add milestone
            </button>
          </div>
        </div>

        {milestones.length === 0 ? (
          <div className="ds-card__footer">
            <p className="ds-small ds-muted" style={{ margin: 0 }}>
              No milestones yet. Add your first milestone to track the work.
            </p>
          </div>
        ) : (
          <div className="ds-list" style={{ borderTop: '1px solid var(--ds-border)' }}>
            {milestones.map((m) => {
              const uploading = uploadingId === m._id;

              return (
                <div key={m._id} className="ds-list__row" style={{ alignItems: 'flex-start' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div>{m.title}</div>
                    {m.description && (
                      <div className="ds-caption ds-muted" style={{ marginTop: 2 }}>
                        {m.description}
                      </div>
                    )}
                    {m.dueDate && (
                      <div className="ds-caption ds-muted" style={{ marginTop: 2 }}>
                        Due {new Date(m.dueDate).toLocaleDateString()}
                      </div>
                    )}

                    {m.evidence?.length > 0 && (
                      <div className="ds-chips ds-mt-2">
                        {m.evidence.map((ev, index) => (
                          <span key={ev._id || index} className="ds-chip">
                            <a
                              href={ev.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ color: 'inherit', textDecoration: 'none' }}
                            >
                              {ev.name || `File ${index + 1}`}
                            </a>
                            {ev._id && (
                              <button
                                type="button"
                                onClick={() => removeEvidence(m._id, ev._id)}
                                title="Remove file"
                                aria-label={`Remove ${ev.name || 'file'}`}
                                style={{
                                  background: 'none',
                                  border: 0,
                                  cursor: 'pointer',
                                  padding: '0 0 0 8px',
                                  color: 'inherit',
                                  fontSize: 14,
                                  lineHeight: 1,
                                }}
                              >
                                ×
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="ds-chips" style={{ alignItems: 'center', justifyContent: 'flex-end' }}>
                    <span className={`ds-chip ds-capitalize ${milestoneChip[m.status] || ''}`}>
                      {label(m.status)}
                    </span>

                    <label
                      className="ds-btn ds-btn--secondary ds-btn--sm"
                      style={{
                        opacity: uploading ? 0.5 : 1,
                        cursor: uploading ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {uploading ? 'Uploading...' : 'Add evidence'}
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        disabled={uploading}
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          uploadEvidence(m._id, e.target.files);
                          e.target.value = ''; // lets the same file be chosen again
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => openMilestone(m)}
                      className="ds-btn ds-btn--ghost ds-btn--sm"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMilestone(m._id)}
                      className="ds-btn ds-btn--destructive ds-btn--sm"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Progress dialog */}
      {showProgress && (
        <div className="ds-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ds-modal">
            <h2 className="ds-subtitle ds-mb-16">Update progress</h2>
            <form onSubmit={submitProgress} className="ds-form">
              <div>
                <label htmlFor="progress" className="ds-label">
                  Progress: {progressData.progress}%
                </label>
                <input
                  id="progress"
                  type="range"
                  min="0"
                  max="100"
                  value={progressData.progress}
                  onChange={(e) =>
                    setProgressData({ ...progressData, progress: Number(e.target.value) })
                  }
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label htmlFor="project-status" className="ds-label">
                  Status
                </label>
                <select
                  id="project-status"
                  value={progressData.status}
                  onChange={(e) => setProgressData({ ...progressData, status: e.target.value })}
                  className="ds-input"
                >
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="ds-modal__actions">
                <button
                  type="button"
                  onClick={() => setShowProgress(false)}
                  className="ds-btn ds-btn--secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="ds-btn ds-btn--primary">
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Milestone dialog */}
      {showMilestone && (
        <div className="ds-modal-backdrop" role="dialog" aria-modal="true">
          <div className="ds-modal">
            <h2 className="ds-subtitle ds-mb-16">
              {editing ? 'Edit milestone' : 'Add milestone'}
            </h2>
            <form onSubmit={submitMilestone} className="ds-form">
              <div>
                <label htmlFor="milestone-title" className="ds-label">
                  Title *
                </label>
                <input
                  id="milestone-title"
                  type="text"
                  required
                  className="ds-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="milestone-description" className="ds-label">
                  Description
                </label>
                <textarea
                  id="milestone-description"
                  rows={3}
                  className="ds-textarea"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="milestone-due" className="ds-label">
                  Due date
                </label>
                <input
                  id="milestone-due"
                  type="date"
                  className="ds-input"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="milestone-status" className="ds-label">
                  Status
                </label>
                <select
                  id="milestone-status"
                  className="ds-input"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="ds-modal__actions">
                <button
                  type="button"
                  onClick={() => setShowMilestone(false)}
                  className="ds-btn ds-btn--secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="ds-btn ds-btn--primary">
                  {saving ? 'Saving...' : editing ? 'Update' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDashboard;