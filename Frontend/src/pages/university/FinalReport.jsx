import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../services/api';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB, same as the server
const MIN_SUMMARY_LENGTH = 100;

const FinalReport = () => {
  // The route calls this "projectId", but the value in the URL is the challenge id
  const { projectId: challengeId } = useParams();

  const [project, setProject] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [summary, setSummary] = useState('');
  const [file, setFile] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);

      // The challenge title is only used for the heading, so a failure is ignored
      api
        .get(`/universities/challenges/${challengeId}`)
        .then((res) => {
          if (!cancelled) setChallenge(res.data.data);
        })
        .catch(() => {});

      try {
        const res = await api.get(`/projects/challenge/${challengeId}`);
        if (!cancelled) setProject(res.data.data);
      } catch (err) {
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
  }, [challengeId]);

  const handleFile = (e) => {
    const chosen = e.target.files[0];
    if (!chosen) return;

    if (chosen.type !== 'application/pdf') {
      setError('The report file must be a PDF.');
      e.target.value = '';
      return;
    }
    if (chosen.size > MAX_FILE_SIZE) {
      setError('The report file must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }

    setError('');
    setFile(chosen);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (summary.trim().length < MIN_SUMMARY_LENGTH) {
      setError(`The summary must be at least ${MIN_SUMMARY_LENGTH} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      let res;
      if (file) {
        const body = new FormData();
        body.append('summary', summary.trim());
        body.append('images', file); // the server reads uploads from this field name
        res = await api.put(`/projects/${project._id}/final-report`, body);
      } else {
        res = await api.put(`/projects/${project._id}/final-report`, { summary: summary.trim() });
      }
      setProject(res.data.data);
      setSuccess('Final report submitted. The project is marked as completed.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit the final report');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="ds-container ds-muted">Loading project...</div>;
  }

  const backLink = (
    <Link to={`/university/project/${challengeId}`} className="ds-link">
      Back to project
    </Link>
  );

  if (!project) {
    return (
      <div className="ds-container ds-container--narrow">
        <div className="ds-alert ds-alert--error ds-mb-16" role="alert">
          {error || 'There is no project for this challenge yet.'}
        </div>
        <Link to="/university/challenges" className="ds-link">
          Back to challenges
        </Link>
      </div>
    );
  }

  const header = (
    <div className="ds-row ds-mb-24">
      <div>
        <h1 className="ds-title">Final Report</h1>
        <p className="ds-muted" style={{ margin: '4px 0 0' }}>
          {project.title}
        </p>
      </div>
      {backLink}
    </div>
  );

  // Already submitted: show the report
  if (project.finalReport?.submittedAt) {
    return (
      <div className="ds-container ds-container--narrow">
        {header}
        {success && <div className="ds-alert ds-alert--success ds-mb-16">{success}</div>}

        <div className="ds-card">
          <div className="ds-card__body">
            <div className="ds-row ds-mb-16">
              <h2 className="ds-subtitle">Submitted report</h2>
              <span className="ds-chip ds-chip--success">
                {new Date(project.finalReport.submittedAt).toLocaleDateString()}
              </span>
            </div>
            <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{project.finalReport.summary}</p>
          </div>

          {project.finalReport.fileUrl && (
            <div className="ds-card__footer">
              <a
                href={project.finalReport.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ds-btn ds-btn--secondary"
              >
                Open report file
              </a>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Not finished yet
  if (project.progress < 100 && project.status !== 'completed') {
    return (
      <div className="ds-container ds-container--narrow">
        {header}
        <div className="ds-alert ds-alert--warning">
          The project must reach 100% progress before you can submit the final report. It is at{' '}
          <strong>{project.progress}%</strong> now.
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

      <form onSubmit={handleSubmit} className="ds-card ds-card__body ds-form">
        {challenge?.title && (
          <p className="ds-small ds-muted" style={{ margin: 0 }}>
            Challenge: {challenge.title}
          </p>
        )}

        <div>
          <label htmlFor="summary" className="ds-label">
            Executive summary *
          </label>
          <textarea
            id="summary"
            rows={12}
            className="ds-textarea"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Cover the problem, your approach, the results and the impact, what went wrong and how you solved it, and what should happen next."
          />
          <p className="ds-caption ds-muted ds-mt-2">
            {summary.trim().length} / {MIN_SUMMARY_LENGTH} characters minimum. The citizen, admin
            and industry partners can read this summary, so leave out confidential details.
          </p>
        </div>

        <div>
          <label className="ds-label">Report document (optional PDF, up to 5 MB)</label>
          <div className="ds-chips" style={{ alignItems: 'center' }}>
            <label className="ds-btn ds-btn--secondary ds-btn--sm" style={{ cursor: 'pointer' }}>
              Choose PDF
              <input
                type="file"
                accept="application/pdf"
                onChange={handleFile}
                style={{ display: 'none' }}
              />
            </label>
            {file && <span className="ds-small ds-muted">{file.name}</span>}
            {file && (
              <button
                type="button"
                onClick={() => setFile(null)}
                className="ds-btn ds-btn--ghost ds-btn--sm"
              >
                Remove
              </button>
            )}
          </div>
        </div>

        {showPreview && (
          <div className="ds-card ds-card__body" style={{ background: 'var(--ds-bg)' }}>
            <p className="ds-overline ds-mb-8">Preview</p>
            <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
              {summary.trim() || 'Nothing written yet.'}
            </p>
          </div>
        )}

        <div className="ds-chips">
          <button
            type="button"
            onClick={() => setShowPreview((prev) => !prev)}
            className="ds-btn ds-btn--secondary"
          >
            {showPreview ? 'Hide preview' : 'Preview'}
          </button>
          <button type="submit" disabled={submitting} className="ds-btn ds-btn--primary">
            {submitting ? 'Submitting...' : 'Submit final report'}
          </button>
        </div>

        <p className="ds-caption ds-muted" style={{ margin: 0 }}>
          Submitting marks the project as completed and notifies the admin and the citizen.
        </p>
      </form>
    </div>
  );
};

export default FinalReport;