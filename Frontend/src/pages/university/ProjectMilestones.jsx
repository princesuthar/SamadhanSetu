import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CalendarDays, CheckCircle2, Pencil, Plus, Trash2 } from 'lucide-react';
import api from '../../services/api';

const blankForm = () => ({
  title: '',
  description: '',
  dueDate: '',
  status: 'pending',
  evidenceText: ''
});

const dateInputValue = (date) => (date ? new Date(date).toISOString().slice(0, 10) : '');

const ProjectMilestones = ({ project, canManage = true, onProjectUpdated }) => {
  const [milestones, setMilestones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState(blankForm);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchMilestones = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/projects/${project._id}/milestones`);
      setMilestones(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load project milestones.');
    } finally {
      setLoading(false);
    }
  }, [project._id]);

  useEffect(() => {
    fetchMilestones();
  }, [fetchMilestones]);

  const startCreate = () => {
    setEditingId('');
    setForm(blankForm());
    setError('');
    setSuccess('');
    setFormOpen(true);
  };

  const startEdit = (milestone) => {
    setEditingId(milestone._id);
    setForm({
      title: milestone.title || '',
      description: milestone.description || '',
      dueDate: dateInputValue(milestone.dueDate),
      status: milestone.status || 'pending',
      evidenceText: (milestone.evidence || []).map((item) => item.url).join('\n')
    });
    setError('');
    setSuccess('');
    setFormOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    const evidence = form.evidenceText
      .split(/\r?\n/)
      .map((url) => url.trim())
      .filter(Boolean)
      .map((url) => ({ name: 'Milestone evidence', url }));
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      dueDate: form.dueDate || null,
      evidence
    };
    if (editingId) payload.status = form.status;

    try {
      if (editingId) {
        await api.put(`/projects/milestones/${editingId}`, payload);
      } else {
        await api.post(`/projects/${project._id}/milestones`, payload);
      }
      setFormOpen(false);
      setEditingId('');
      setSuccess(editingId ? 'Milestone updated.' : 'Milestone created.');
      await fetchMilestones();
      if (onProjectUpdated) await onProjectUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save milestone.');
    } finally {
      setSaving(false);
    }
  };

  const deleteMilestone = async (milestone) => {
    if (!window.confirm(`Delete milestone "${milestone.title}"? This will recalculate project progress.`)) {
      return;
    }

    setDeletingId(milestone._id);
    setError('');
    setSuccess('');
    try {
      await api.delete(`/projects/milestones/${milestone._id}`);
      setSuccess('Milestone deleted and project progress recalculated.');
      await fetchMilestones();
      if (onProjectUpdated) await onProjectUpdated();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete milestone.');
    } finally {
      setDeletingId('');
    }
  };

  const latestDueDate = milestones
    .map((milestone) => milestone.dueDate)
    .filter(Boolean)
    .sort((first, second) => new Date(second) - new Date(first))[0];

  const statusStyles = {
    pending: 'bg-gray-100 text-gray-700',
    in_progress: 'bg-amber-100 text-amber-800',
    completed: 'bg-emerald-100 text-emerald-800'
  };

  return (
    <section className="space-y-4" aria-label="Project milestones">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-gray-900">Milestones</h3>
          <p className="mt-1 text-xs text-gray-500">
            Project progress is calculated from completed milestones.
            {latestDueDate && ` Latest milestone due ${new Date(latestDueDate).toLocaleDateString()}.`}
          </p>
        </div>
        {canManage && !formOpen && (
          <button
            type="button"
            onClick={startCreate}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add milestone
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
          {!formOpen && (
            <button type="button" onClick={fetchMilestones} className="ml-auto font-medium underline">
              Retry
            </button>
          )}
        </div>
      )}
      {success && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700" role="status">{success}</p>
      )}

      {formOpen && canManage && (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor={`milestone-title-${project._id}`} className="mb-1 block text-sm font-medium text-gray-700">
                Milestone title
              </label>
              <input
                id={`milestone-title-${project._id}`}
                required
                maxLength={150}
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                className="genesis-input text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`milestone-description-${project._id}`} className="mb-1 block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                id={`milestone-description-${project._id}`}
                rows={3}
                maxLength={1000}
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                className="genesis-input text-sm"
              />
            </div>
            <div>
              <label htmlFor={`milestone-due-${project._id}`} className="mb-1 block text-sm font-medium text-gray-700">
                Due date (optional)
              </label>
              <input
                id={`milestone-due-${project._id}`}
                type="date"
                value={form.dueDate}
                onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))}
                className="genesis-input text-sm"
              />
            </div>
            {editingId && (
              <div>
                <label htmlFor={`milestone-status-${project._id}`} className="mb-1 block text-sm font-medium text-gray-700">
                  Status
                </label>
                <select
                  id={`milestone-status-${project._id}`}
                  value={form.status}
                  onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}
                  className="genesis-input text-sm"
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            )}
            <div className="sm:col-span-2">
              <label htmlFor={`milestone-evidence-${project._id}`} className="mb-1 block text-sm font-medium text-gray-700">
                Evidence URLs (one HTTP/HTTPS URL per line)
              </label>
              <textarea
                id={`milestone-evidence-${project._id}`}
                rows={2}
                value={form.evidenceText}
                onChange={(event) => setForm((current) => ({ ...current, evidenceText: event.target.value }))}
                className="genesis-input text-sm"
                placeholder="https://example.org/evidence"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Save milestone' : 'Create milestone'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setFormOpen(false);
                setError('');
              }}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-60"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="py-4 text-center text-sm text-gray-500" role="status">Loading milestones...</p>
      ) : milestones.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500">
          No milestones yet. Add milestones to track project progress.
        </div>
      ) : (
        <ol className="space-y-3">
          {milestones.map((milestone) => (
            <li key={milestone._id} className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-medium text-gray-900">{milestone.title}</h4>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyles[milestone.status] || statusStyles.pending}`}>
                      {milestone.status.replace('_', ' ')}
                    </span>
                  </div>
                  {milestone.description && (
                    <p className="mt-2 whitespace-pre-line text-sm text-gray-600">{milestone.description}</p>
                  )}
                  {milestone.dueDate && (
                    <p className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                      <CalendarDays className="h-3.5 w-3.5" />
                      Due {new Date(milestone.dueDate).toLocaleDateString()}
                    </p>
                  )}
                  {milestone.evidence?.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {milestone.evidence.map((item, index) => (
                        <li key={`${item.url}-${index}`}>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium text-indigo-700 hover:underline"
                          >
                            {item.name || `Evidence ${index + 1}`}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {canManage && (
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      disabled={Boolean(deletingId) || saving}
                      onClick={() => startEdit(milestone)}
                      className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(deletingId) || saving}
                      onClick={() => deleteMilestone(milestone)}
                      className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      {deletingId === milestone._id ? (
                        'Deleting...'
                      ) : (
                        <>
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
              {milestone.status === 'completed' && (
                <p className="mt-3 flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Completed
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

export default ProjectMilestones;
