import React, { useCallback, useEffect, useState } from 'react';
import { Award, PlusCircle, Trash2, Users, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import api from '../../services/api';

const CATEGORIES = [
  'Water',
  'Waste Management',
  'Agriculture',
  'Education',
  'Healthcare',
  'Environment',
  'Electricity',
  'Roads and Transport',
  'Rural Development'
];

export const parseBeneficiariesCount = (value) => {
  if (typeof value !== 'string') return null;

  const rawValue = value.trim();
  if (!/^\d+$/.test(rawValue)) return null;

  const count = Number(rawValue);
  return Number.isSafeInteger(count) && count > 0 ? count : null;
};

export const ImpactRecordsList = ({ impacts, loading, error, onRefresh, onDelete }) => (
  <div className="space-y-4">
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-base font-semibold text-gray-900">Recorded Impact</h2>
      <button
        type="button"
        onClick={onRefresh}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
      >
        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        Refresh records
      </button>
    </div>

    {error && (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-center justify-between gap-3 text-sm text-red-700" role="alert">
        <span>{error}</span>
        <button type="button" onClick={onRefresh} disabled={loading} className="font-semibold underline">
          Retry
        </button>
      </div>
    )}

    {loading ? (
      <div className="genesis-card p-8 text-center text-gray-500">Loading impact records...</div>
    ) : impacts.length === 0 ? (
      error ? null : (
        <div className="genesis-card p-10 text-center">
          <Award className="w-10 h-10 text-gray-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-gray-900">No Impact Recorded Yet</h3>
          <p className="text-sm text-gray-500 mt-1">
            Use the form to document beneficiaries and outcomes for completed projects.
          </p>
        </div>
      )
    ) : (
      impacts.map((item) => {
        const beneficiaryCount = Number(item.beneficiariesCount);
        const completedAt = item.completedAt && !Number.isNaN(new Date(item.completedAt).getTime())
          ? new Date(item.completedAt).toLocaleDateString()
          : '';

        return (
          <div key={item._id} className="genesis-card p-5 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-semibold text-gray-900">{item.projectTitle}</h3>
                  {item.category && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                      {item.category}
                    </span>
                  )}
                  {item.district && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                      {item.district}
                    </span>
                  )}
                </div>
                <p className="text-xs text-emerald-700 font-semibold mt-1">
                  {Number.isFinite(beneficiaryCount) ? beneficiaryCount.toLocaleString() : '—'} beneficiaries
                  {item.targetGroup ? ` • ${item.targetGroup}` : ''}
                </p>
                {(completedAt || item.projectId) && (
                  <p className="text-xs text-gray-500 mt-1">
                    {item.projectId ? 'Linked project' : ''}
                    {item.projectId && completedAt ? ' • ' : ''}
                    {completedAt ? `Completed ${completedAt}` : ''}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onDelete(item._id)}
                title="Delete record"
                className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-gray-700">{item.outcomeSummary}</p>
            {item.impactMetrics && (
              <p className="text-xs text-gray-500">
                <span className="font-semibold">Key Metrics:</span> {item.impactMetrics}
              </p>
            )}
          </div>
        );
      })
    )}
  </div>
);

const SocialImpact = () => {
  const [impacts, setImpacts] = useState([]);
  const [totalBeneficiaries, setTotalBeneficiaries] = useState(0);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [recordsError, setRecordsError] = useState('');
  const [projectsError, setProjectsError] = useState('');
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [formData, setFormData] = useState({
    projectId: '',
    projectTitle: '',
    category: 'Water',
    district: '',
    beneficiariesCount: '',
    targetGroup: '',
    outcomeSummary: '',
    impactMetrics: ''
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setProjectsLoading(true);
    setRecordsError('');
    setProjectsError('');
    const [impactsResult, projectsResult] = await Promise.allSettled([
      api.get('/admin/impacts'),
      api.get('/projects/admin', { params: { status: 'completed' } })
    ]);

    if (impactsResult.status === 'fulfilled' && impactsResult.value.data?.success &&
        Array.isArray(impactsResult.value.data.data)) {
      setImpacts(impactsResult.value.data.data);
      const beneficiaryTotal = Number(impactsResult.value.data.totalBeneficiaries);
      setTotalBeneficiaries(
        Number.isSafeInteger(beneficiaryTotal) && beneficiaryTotal >= 0 ? beneficiaryTotal : 0
      );
    } else {
      const failure = impactsResult.status === 'rejected' ? impactsResult.reason : null;
      setRecordsError(
        failure?.response?.data?.message ||
        failure?.message ||
        impactsResult.value?.data?.message ||
        'Failed to load social impact records.'
      );
    }

    if (projectsResult.status === 'fulfilled' && projectsResult.value.data?.success &&
        Array.isArray(projectsResult.value.data.data)) {
      setProjects(projectsResult.value.data.data.filter(
        (project) => project &&
          project.status === 'completed' &&
          project.progress === 100
      ));
    } else {
      const failure = projectsResult.status === 'rejected' ? projectsResult.reason : null;
      setProjects([]);
      setProjectsError(
        failure?.response?.data?.message ||
        failure?.message ||
        projectsResult.value?.data?.message ||
        'Failed to load completed projects.'
      );
    }
    setLoading(false);
    setProjectsLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleProjectSelect = (e) => {
    const selectedId = e.target.value;
    if (!selectedId) {
      setFormData((prev) => ({ ...prev, projectId: '' }));
      return;
    }
    const found = projects.find((p) => p._id === selectedId);
    const challengeDoc = found?.challenge || found?.challengeId;
    setFormData((prev) => ({
      ...prev,
      projectId: selectedId,
      projectTitle: found?.title || challengeDoc?.title || prev.projectTitle,
      category: challengeDoc?.category || prev.category,
      district: challengeDoc?.district || prev.district
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const beneficiariesCount = parseBeneficiariesCount(formData.beneficiariesCount);
    if (beneficiariesCount === null) {
      setFormError('Beneficiaries count must be a positive whole number.');
      return;
    }
    if (!formData.projectTitle.trim() || !formData.outcomeSummary.trim()) {
      setFormError('Project title and outcome summary are required.');
      return;
    }

    setSaving(true);
    setFormError('');
    setFeedback('');

    try {
      const res = await api.post('/admin/impacts', {
        ...formData,
        projectId: formData.projectId || undefined,
        projectTitle: formData.projectTitle.trim(),
        beneficiariesCount,
        outcomeSummary: formData.outcomeSummary.trim()
      });
      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Failed to record social impact.');
      }
      setFeedback('Social impact recorded successfully.');
      setFormData({
        projectId: '',
        projectTitle: '',
        category: 'Water',
        district: '',
        beneficiariesCount: '',
        targetGroup: '',
        outcomeSummary: '',
        impactMetrics: ''
      });
      await loadData();
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || 'Failed to record social impact.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setRecordsError('');
    setFeedback('');
    try {
      const res = await api.delete(`/admin/impacts/${id}`);
      if (!res.data?.success) {
        throw new Error(res.data?.message || 'Failed to delete record.');
      }
      setFeedback('Social impact record removed.');
      await loadData();
    } catch (err) {
      setRecordsError(err.response?.data?.message || err.message || 'Failed to delete record.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h1 className="genesis-text-headline text-gray-900">Social Impact Records</h1>
            <p className="text-sm text-gray-500">
              Record community outcomes and beneficiary reach for completed solutions.
            </p>
          </div>
        </div>

        <div className="genesis-card px-5 py-3 flex items-center gap-3">
          <Users className="w-5 h-5 text-indigo-600" />
          <div>
            <p className="text-xs text-gray-500 uppercase font-semibold">Total Beneficiaries</p>
            <p className="text-xl font-bold text-gray-900">
              {loading ? '...' : recordsError ? '—' : totalBeneficiaries.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {formError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-2 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Record Impact Form */}
        <form noValidate onSubmit={handleSubmit} className="genesis-card p-6 space-y-4 lg:col-span-2 h-fit">
          <div className="flex items-center gap-2 text-base font-semibold text-gray-900">
            <PlusCircle className="w-5 h-5 text-indigo-600" />
            <span>Record New Impact</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Link Completed Project (Optional)
            </label>
            <select
              value={formData.projectId}
              onChange={handleProjectSelect}
              disabled={projectsLoading}
              className="genesis-input text-sm disabled:opacity-50"
            >
              <option value="">
                {projectsLoading ? 'Loading completed projects...' : 'Record without linking a project'}
              </option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title || (p.challenge || p.challengeId)?.title || `Project #${p._id.slice(-6)}`}
                </option>
              ))}
            </select>
            {!projectsLoading && !projectsError && projects.length === 0 && (
              <p className="mt-1 text-xs text-gray-500">No completed projects available to link.</p>
            )}
            {projectsError && (
              <div className="mt-2 text-xs text-red-700" role="alert">
                <span>{projectsError} </span>
                <button type="button" onClick={() => void loadData()} className="font-semibold underline">
                  Retry
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Project / Solution Title *
            </label>
            <input
              type="text"
              required
              maxLength={200}
              value={formData.projectTitle}
              onChange={(e) => setFormData((prev) => ({ ...prev, projectTitle: e.target.value }))}
              className="genesis-input text-sm"
              placeholder="e.g., Village Solar Water Filtration"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                className="genesis-input text-sm"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">District</label>
              <input
                type="text"
                value={formData.district}
                onChange={(e) => setFormData((prev) => ({ ...prev, district: e.target.value }))}
                className="genesis-input text-sm"
                placeholder="e.g., Ranchi"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Beneficiaries Reached *
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                value={formData.beneficiariesCount}
                onChange={(e) => setFormData((prev) => ({ ...prev, beneficiariesCount: e.target.value }))}
                className="genesis-input text-sm"
                placeholder="e.g., 1200"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Target Group
              </label>
              <input
                type="text"
                maxLength={150}
                value={formData.targetGroup}
                onChange={(e) => setFormData((prev) => ({ ...prev, targetGroup: e.target.value }))}
                className="genesis-input text-sm"
                placeholder="e.g., Rural households"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Outcome Summary *
            </label>
            <textarea
              required
              maxLength={1000}
              rows={3}
              value={formData.outcomeSummary}
              onChange={(e) => setFormData((prev) => ({ ...prev, outcomeSummary: e.target.value }))}
              className="genesis-input text-sm"
              placeholder="Describe the real-world impact achieved..."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Measurable Metrics (Optional)
            </label>
            <input
              type="text"
              maxLength={500}
              value={formData.impactMetrics}
              onChange={(e) => setFormData((prev) => ({ ...prev, impactMetrics: e.target.value }))}
              className="genesis-input text-sm"
              placeholder="e.g., 40% reduction in waterborne illness"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="genesis-btn-primary w-full text-sm"
          >
            {saving ? 'Recording...' : 'Save Impact Record'}
          </button>
        </form>

        {/* Recorded Impacts List */}
        <div className="lg:col-span-3">
          <ImpactRecordsList
            impacts={impacts}
            loading={loading}
            error={recordsError}
            onRefresh={() => void loadData()}
            onDelete={handleDelete}
          />
        </div>
      </div>
    </div>
  );
};

export default SocialImpact;
