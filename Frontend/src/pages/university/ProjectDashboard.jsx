import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Save, TrendingUp, Flag, CheckCircle2, Clock, Plus, Edit, Trash2, FileText, ExternalLink } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const statusColors = {
  in_progress: 'bg-blue-100 text-blue-800',
  completed: 'bg-emerald-100 text-emerald-800',
  pending: 'bg-amber-100 text-amber-800'
};

const milestoneStatusColors = {
  pending: 'bg-gray-100 text-gray-800',
  in_progress: 'bg-blue-100 text-blue-800',
  completed: 'bg-emerald-100 text-emerald-800'
};

const ProjectDashboard = () => {
  const { challengeId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showProgressModal, setShowProgressModal] = useState(false);
  const [progressData, setProgressData] = useState({ progress: 0, status: 'in_progress' });

  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState(null);
  const [milestoneForm, setMilestoneForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    status: 'pending'
  });

  useEffect(() => {
    loadData();
  }, [challengeId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [projectRes, milestonesRes, challengeRes] = await Promise.allSettled([
        api.get(`/projects/challenge/${challengeId}`),
        api.get(`/projects/${challengeId}/milestones`),
        api.get(`/universities/challenges/${challengeId}`)
      ]);

      if (projectRes.status === 'fulfilled' && projectRes.value.data.success) {
        setProject(projectRes.value.data.data);
        setProgressData({
          progress: projectRes.value.data.data.progress || 0,
          status: projectRes.value.data.data.status || 'in_progress'
        });
      }
      if (milestonesRes.status === 'fulfilled' && milestonesRes.value.data.success) {
        setMilestones(milestonesRes.value.data.data || []);
      }
      if (challengeRes.status === 'fulfilled' && challengeRes.value.data.success) {
        setChallenge(challengeRes.value.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load project data');
    } finally {
      setLoading(false);
    }
  };

  const handleProgressChange = (field, value) => {
    setProgressData(prev => ({ ...prev, [field]: value }));
  };

  const handleProgressSubmit = async (e) => {
    e.preventDefault();
    if (!project) return;

    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const res = await api.put(`/projects/${project._id}/progress`, progressData);
      if (res.data.success) {
        setProject(res.data.data);
        setProgressData({ progress: res.data.data.progress, status: res.data.data.status });
        setSuccess('Progress updated successfully');
        setShowProgressModal(false);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update progress');
    } finally {
      setSaving(false);
    }
  };

  const handleMilestoneChange = (field, value) => {
    setMilestoneForm(prev => ({ ...prev, [field]: value }));
  };

  const openMilestoneModal = (milestone = null) => {
    if (milestone) {
      setEditingMilestone(milestone);
      setMilestoneForm({
        title: milestone.title,
        description: milestone.description || '',
        dueDate: milestone.dueDate ? milestone.dueDate.split('T')[0] : '',
        status: milestone.status
      });
    } else {
      setEditingMilestone(null);
      setMilestoneForm({ title: '', description: '', dueDate: '', status: 'pending' });
    }
    setShowMilestoneModal(true);
  };

  const handleMilestoneSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      let res;
      if (editingMilestone) {
        res = await api.put(`/projects/milestones/${editingMilestone._id}`, milestoneForm);
      } else {
        res = await api.post(`/projects/${project._id}/milestones`, milestoneForm);
      }

      if (res.data.success) {
        setSuccess(editingMilestone ? 'Milestone updated' : 'Milestone created');
        setShowMilestoneModal(false);
        loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save milestone');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMilestone = async (milestoneId) => {
    if (!window.confirm('Delete this milestone?')) return;

    try {
      setError('');
      setSuccess('');
      const res = await api.delete(`/projects/milestones/${milestoneId}`);
      if (res.data.success) {
        setSuccess('Milestone deleted');
        loadData();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete milestone');
    }
  };

  const handleFinalReport = () => {
    navigate(`/university/final-report/${challengeId}`);
  };

  const handleBack = () => {
    navigate(`/dashboard/university`);
  };

  if (loading) {
    return (
      <div className="ds-container ds-muted">
        <Loader2 className="w-8 h-8 animate-spin mx-auto" />
        <p className="text-center mt-4">Loading project...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="ds-container">
        <div className="ds-card ds-card__body">
          <h1 className="ds-title ds-mb-8">Project Dashboard</h1>
          <div className="ds-alert ds-alert--warning">
            <p className="ds-mb-4">No project found for this challenge.</p>
            <p className="ds-mb-4">A project is created when your proposal is approved by admin.</p>
            {challenge && challenge.status === 'accepted' && (
              <p className="ds-mb-4">Your challenge is accepted. Submit a proposal to continue.</p>
            )}
            <button onClick={handleBack} className="ds-btn ds-btn--primary">
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const completedMilestones = milestones.filter(m => m.status === 'completed').length;
  const totalMilestones = milestones.length;

  return (
    <div className="ds-container">
      <div className="ds-row ds-mb-24">
        <button onClick={handleBack} className="ds-btn ds-btn--ghost ds-btn--sm ds-mr-4">
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <div>
          <h1 className="ds-title">{project.title}</h1>
          <p className="ds-muted">{challenge?.title}</p>
        </div>
      </div>

      {error && <div className="ds-alert ds-alert--error ds-mb-16">{error}</div>}
      {success && <div className="ds-alert ds-alert--success ds-mb-16">{success}</div>}

      {/* Progress Card */}
      <div className="ds-card ds-card__body ds-mb-24">
        <div className="ds-row ds-mb-16">
          <h2 className="ds-subtitle">Project Progress</h2>
          <button
            onClick={() => setShowProgressModal(true)}
            className="ds-btn ds-btn--secondary ds-btn--sm"
          >
            <TrendingUp className="w-4 h-4" />
            Update Progress
          </button>
        </div>

        <div className="ds-mb-8">
          <div className="flex justify-between ds-mb-4">
            <span className="ds-small font-medium">Overall Progress</span>
            <span className="ds-small font-bold text-indigo-600">{project.progress}%</span>
          </div>
          <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${project.progress}%` }}
            />
          </div>
        </div>

        <div className="ds-grid ds-grid--3 ds-gap-4">
          <div className="ds-card ds-card__body text-center">
            <Flag className="w-8 h-8 mx-auto text-indigo-600 ds-mb-4" />
            <p className="ds-small ds-muted ds-mb-2">Milestones</p>
            <p className="ds-title">{completedMilestones} / {totalMilestones}</p>
          </div>
          <div className="ds-card ds-card__body text-center">
            <div className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center ds-mb-4 ${statusColors[project.status] || 'bg-gray-100 text-gray-800'}`}>
              {project.status === 'completed' ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <TrendingUp className="w-5 h-5" />
              )}
            </div>
            <p className="ds-small ds-muted ds-mb-2">Status</p>
            <p className="ds-capitalize ds-title ds-text-small">{project.status.replace('_', ' ')}</p>
          </div>
          <div className="ds-card ds-card__body text-center">
            <FileText className="w-8 h-8 mx-auto text-indigo-600 ds-mb-4" />
            <p className="ds-small ds-muted ds-mb-2">Final Report</p>
            <p className="ds-title">
              {project.finalReport?.submittedAt ? 'Submitted' : 'Pending'}
            </p>
          </div>
        </div>

        {project.finalReport?.submittedAt && (
          <div className="ds-mt-16 p-4 bg-emerald-50 rounded-lg border border-emerald-200">
            <h3 className="ds-small font-semibold text-emerald-900 ds-mb-2">Final Report Submitted</h3>
            <p className="ds-small text-emerald-800">
              Submitted on {new Date(project.finalReport.submittedAt).toLocaleDateString()}
            </p>
            {project.finalReport.fileUrl && (
              <a
                href={project.finalReport.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ds-btn ds-btn--secondary ds-btn--sm ds-mt-4"
              >
                <ExternalLink className="w-4 h-4" />
                View Report
              </a>
            )}
          </div>
        )}

        {!project.finalReport?.submittedAt && project.progress === 100 && (
          <div className="ds-mt-16">
            <button
              onClick={handleFinalReport}
              className="ds-btn ds-btn--primary w-full"
            >
              <FileText className="w-4 h-4" />
              Submit Final Report
            </button>
          </div>
        )}
      </div>

      {/* Milestones */}
      <div className="ds-card ds-card__body">
        <div className="ds-row ds-mb-16">
          <h2 className="ds-subtitle">Milestones</h2>
          <button onClick={() => openMilestoneModal()} className="ds-btn ds-btn--primary ds-btn--sm">
            <Plus className="w-4 h-4" />
            Add Milestone
          </button>
        </div>

        {milestones.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg border border-dashed border-gray-200">
            <Flag className="w-12 h-12 mx-auto text-gray-300 ds-mb-4" />
            <p className="ds-muted ds-mb-4">No milestones yet. Add your first milestone to track progress.</p>
            <button onClick={() => openMilestoneModal()} className="ds-btn ds-btn--primary">
              <Plus className="w-4 h-4" />
              Add Milestone
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {milestones.map((milestone) => (
              <div key={milestone._id} className="ds-card ds-card__body">
                <div className="ds-row ds-mb-4">
                  <div className="flex-1">
                    <h3 className="ds-small font-semibold">{milestone.title}</h3>
                    {milestone.description && (
                      <p className="ds-caption ds-muted ds-mt-1">{milestone.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${milestoneStatusColors[milestone.status]}`}
                    >
                      {milestone.status.replace('_', ' ')}
                    </span>
                    {milestone.dueDate && (
                      <span className="ds-caption ds-muted">
                        <Clock className="w-3 h-3 inline" />
                        {new Date(milestone.dueDate).toLocaleDateString()}
                      </span>
                    )}
                    <div className="flex gap-2">
                      <button
                        onClick={() => openMilestoneModal(milestone)}
                        className="ds-btn ds-btn--ghost ds-btn--sm"
                        title="Edit"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteMilestone(milestone._id)}
                        className="ds-btn ds-btn--ghost ds-btn--sm text-red-600 hover:bg-red-50"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {milestone.evidence && milestone.evidence.length > 0 && (
                  <div className="ds-mt-4 pt-4 border-t border-gray-100">
                    <p className="ds-caption ds-muted ds-mb-2">Evidence ({milestone.evidence.length})</p>
                    <div className="flex flex-wrap gap-2">
                      {milestone.evidence.map((ev, idx) => (
                        <a
                          key={idx}
                          href={ev.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ds-btn ds-btn--ghost ds-btn--sm"
                        >
                          <ExternalLink className="w-3 h-3" />
                          {ev.name || `File ${idx + 1}`}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Progress Modal */}
      {showProgressModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4">
            <h2 className="ds-subtitle ds-mb-6">Update Progress</h2>
            <form onSubmit={handleProgressSubmit} className="ds-form">
              <div>
                <label className="ds-label">Progress (%)</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={progressData.progress}
                  onChange={(e) => handleProgressChange('progress', Number(e.target.value))}
                  className="w-full"
                />
                <p className="ds-small font-semibold text-center ds-mt-2">{progressData.progress}%</p>
              </div>
              <div>
                <label className="ds-label">Status</label>
                <select
                  value={progressData.status}
                  onChange={(e) => handleProgressChange('status', e.target.value)}
                  className="ds-input"
                >
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="flex gap-4 ds-mt-8">
                <button
                  type="button"
                  onClick={() => setShowProgressModal(false)}
                  className="ds-btn ds-btn--secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="ds-btn ds-btn--primary flex-1"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Milestone Modal */}
      {showMilestoneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md mx-4 max-h-[80vh] overflow-y-auto">
            <h2 className="ds-subtitle ds-mb-6">{editingMilestone ? 'Edit Milestone' : 'Add Milestone'}</h2>
            <form onSubmit={handleMilestoneSubmit} className="ds-form">
              <div>
                <label htmlFor="title" className="ds-label">Title *</label>
                <input
                  id="title"
                  type="text"
                  className="ds-input"
                  value={milestoneForm.title}
                  onChange={(e) => handleMilestoneChange('title', e.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="description" className="ds-label">Description</label>
                <textarea
                  id="description"
                  className="ds-textarea"
                  rows={3}
                  value={milestoneForm.description}
                  onChange={(e) => handleMilestoneChange('description', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="dueDate" className="ds-label">Due Date</label>
                <input
                  id="dueDate"
                  type="date"
                  className="ds-input"
                  value={milestoneForm.dueDate}
                  onChange={(e) => handleMilestoneChange('dueDate', e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="status" className="ds-label">Status</label>
                <select
                  id="status"
                  value={milestoneForm.status}
                  onChange={(e) => handleMilestoneChange('status', e.target.value)}
                  className="ds-input"
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="flex gap-4 ds-mt-8">
                <button
                  type="button"
                  onClick={() => setShowMilestoneModal(false)}
                  className="ds-btn ds-btn--secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="ds-btn ds-btn--primary flex-1"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {editingMilestone ? 'Update' : 'Create'}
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