import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, FolderKanban } from 'lucide-react';
import api from '../../services/api';
import ProjectMilestones from './ProjectMilestones';

const UniversityProjects = () => {
  const [projects, setProjects] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [reportSavingId, setReportSavingId] = useState('');
  const [reportForm, setReportForm] = useState({
    summary: '',
    completedWork: '',
    outcomes: '',
    fileUrl: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchProjects = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError('');
    try {
      const response = await api.get('/projects/mine');
      setProjects(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your projects.');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const submitFinalReport = async (event, project) => {
    event.preventDefault();
    setReportSavingId(project._id);
    setError('');
    setSuccess('');

    const summary = [
      `Project summary\n${reportForm.summary.trim()}`,
      `Completed work\n${reportForm.completedWork.trim()}`,
      `Outcomes and measurable impact\n${reportForm.outcomes.trim()}`
    ].join('\n\n');

    try {
      await api.put(`/projects/${project._id}/final-report`, {
        summary,
        fileUrl: reportForm.fileUrl.trim()
      });
      setSuccess(`Final report submitted for "${project.title || project.challenge?.title}".`);
      setReportForm({ summary: '', completedWork: '', outcomes: '', fileUrl: '' });
      await fetchProjects();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit the final report.');
    } finally {
      setReportSavingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="genesis-text-headline text-gray-900">My Projects</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage project milestones, track completion, and submit final reports.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button type="button" onClick={fetchProjects} className="ml-auto font-medium underline">Retry</button>
        </div>
      )}
      {success && <p className="rounded-lg bg-green-50 p-4 text-sm text-green-700" role="status">{success}</p>}

      {loading ? (
        <div className="genesis-card p-8 text-center text-gray-500" role="status">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="genesis-card p-10 text-center">
          <FolderKanban className="mx-auto mb-3 h-10 w-10 text-gray-400" />
          <h2 className="text-base font-semibold text-gray-900">No projects yet</h2>
          <p className="mt-1 text-sm text-gray-500">
            Projects created from approved proposals will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {projects.map((project) => {
            const challenge = project.challenge || {};
            const isSelected = selectedId === project._id;
            const progress = Math.max(0, Math.min(100, Number(project.progress) || 0));
            const hasFinalReport = Boolean(project.finalReport?.submittedAt);
            const canSubmitReport = project.status === 'completed' && progress === 100;

            return (
              <article key={project._id} className="genesis-card space-y-4 p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      {project.title || challenge.title || 'University project'}
                    </h2>
                    <p className="mt-1 text-sm text-gray-600">
                      Challenge: {challenge.title || 'Challenge details unavailable'}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      University: {project.university?.universityName || 'Your university'}
                      {project.team?.teamName ? ` · Team: ${project.team.teamName}` : ''}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Started {project.createdAt ? new Date(project.createdAt).toLocaleDateString() : 'date unavailable'}
                    </p>
                  </div>
                  <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    project.status === 'completed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-indigo-100 text-indigo-800'
                  }`}>
                    {project.status?.replace('_', ' ') || 'in progress'}
                  </span>
                </div>

                {(project.proposal?.solutionDescription || challenge.description) && (
                  <p className="whitespace-pre-line text-sm text-gray-700">
                    {project.proposal?.solutionDescription || challenge.description}
                  </p>
                )}

                <div>
                  <div className="mb-1 flex justify-between text-xs text-gray-600">
                    <span className="font-medium">Milestone progress</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedId(isSelected ? '' : project._id)}
                  className="text-sm font-medium text-indigo-700 hover:underline"
                >
                  {isSelected ? 'Hide project details' : 'View project details and milestones'}
                </button>

                {isSelected && (
                  <div className="space-y-5 border-t border-gray-100 pt-4">
                    <ProjectMilestones project={project} onProjectUpdated={() => fetchProjects(false)} />

                    {hasFinalReport ? (
                      <section className="space-y-2 rounded-lg bg-emerald-50 p-4">
                        <h3 className="font-semibold text-gray-900">Final project report</h3>
                        <p className="whitespace-pre-line text-sm text-gray-700">{project.finalReport.summary}</p>
                        {project.finalReport.fileUrl && (
                          <a
                            href={project.finalReport.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-indigo-700 hover:underline"
                          >
                            View submitted evidence
                          </a>
                        )}
                        <p className="text-xs text-gray-500">
                          Submitted {new Date(project.finalReport.submittedAt).toLocaleString()}
                        </p>
                      </section>
                    ) : canSubmitReport ? (
                      <form onSubmit={(event) => submitFinalReport(event, project)} className="space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                        <h3 className="font-semibold text-gray-900">Submit final project report</h3>
                        <p className="text-xs text-gray-500">
                          All milestones are complete. Provide a summary and outcomes before final submission.
                        </p>
                        {[
                          ['summary', 'Project summary'],
                          ['completedWork', 'Completed work'],
                          ['outcomes', 'Outcomes and measurable impact']
                        ].map(([field, label]) => (
                          <div key={field}>
                            <label htmlFor={`${field}-${project._id}`} className="mb-1 block text-sm font-medium text-gray-700">
                              {label}
                            </label>
                            <textarea
                              id={`${field}-${project._id}`}
                              required
                              rows={3}
                              maxLength={3000}
                              value={reportForm[field]}
                              onChange={(event) => setReportForm((current) => ({
                                ...current,
                                [field]: event.target.value
                              }))}
                              className="genesis-input text-sm"
                            />
                          </div>
                        ))}
                        <div>
                          <label htmlFor={`report-evidence-${project._id}`} className="mb-1 block text-sm font-medium text-gray-700">
                            Evidence URL (optional)
                          </label>
                          <input
                            id={`report-evidence-${project._id}`}
                            type="url"
                            value={reportForm.fileUrl}
                            onChange={(event) => setReportForm((current) => ({
                              ...current,
                              fileUrl: event.target.value
                            }))}
                            className="genesis-input text-sm"
                            placeholder="https://..."
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={reportSavingId === project._id}
                          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                        >
                          {reportSavingId === project._id ? 'Submitting...' : 'Submit Final Report'}
                        </button>
                      </form>
                    ) : null}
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

export default UniversityProjects;
