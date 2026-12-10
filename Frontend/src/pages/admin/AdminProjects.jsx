import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, FolderKanban } from 'lucide-react';
import api from '../../services/api';
import ProjectMilestones from '../university/ProjectMilestones';

const AdminProjects = () => {
  const [projects, setProjects] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/projects/admin');
      setProjects(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="genesis-text-headline text-gray-900">Projects</h1>
        <p className="mt-1 text-sm text-gray-500">
          Review project progress, milestones, and submitted final reports.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button type="button" onClick={fetchProjects} className="ml-auto font-medium underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="genesis-card p-8 text-center text-gray-500" role="status">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="genesis-card p-10 text-center">
          <FolderKanban className="mx-auto mb-3 h-10 w-10 text-gray-400" />
          <h2 className="text-base font-semibold text-gray-900">No projects found</h2>
        </div>
      ) : (
        <div className="space-y-4">
          {projects.map((project) => {
            const challenge = project.challenge || {};
            const progress = Math.max(0, Math.min(100, Number(project.progress) || 0));
            const isSelected = selectedId === project._id;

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
                      {project.university?.universityName || 'University'}
                      {project.team?.teamName ? ` · Team: ${project.team.teamName}` : ''}
                    </p>
                    {(project.proposal?.solutionDescription || challenge.description) && (
                      <p className="mt-2 whitespace-pre-line text-sm text-gray-600">
                        {project.proposal?.solutionDescription || challenge.description}
                      </p>
                    )}
                  </div>
                  <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    project.status === 'completed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-indigo-100 text-indigo-800'
                  }`}>
                    {project.status?.replace('_', ' ') || 'in progress'}
                  </span>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs text-gray-600">
                    <span className="font-medium">Progress</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-indigo-600" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                {project.finalReport?.submittedAt && (
                  <section className="rounded-lg bg-emerald-50 p-4">
                    <h3 className="font-semibold text-gray-900">Final report</h3>
                    <p className="mt-2 whitespace-pre-line text-sm text-gray-700">{project.finalReport.summary}</p>
                    {project.finalReport.fileUrl && (
                      <a
                        href={project.finalReport.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block text-sm font-medium text-indigo-700 hover:underline"
                      >
                        View evidence
                      </a>
                    )}
                    <p className="mt-1 text-xs text-gray-500">
                      Submitted {new Date(project.finalReport.submittedAt).toLocaleString()}
                    </p>
                  </section>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedId(isSelected ? '' : project._id)}
                  className="text-sm font-medium text-indigo-700 hover:underline"
                >
                  {isSelected ? 'Hide milestones' : 'View milestones'}
                </button>
                {isSelected && <ProjectMilestones project={project} canManage={false} />}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminProjects;
