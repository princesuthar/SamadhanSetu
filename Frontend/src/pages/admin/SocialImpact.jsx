import React, { useEffect, useState } from 'react';
import { Award, PlusCircle, Trash2, Users, AlertCircle, CheckCircle2 } from 'lucide-react';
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

const SocialImpact = () => {
  const [impacts, setImpacts] = useState([]);
  const [totalBeneficiaries, setTotalBeneficiaries] = useState(0);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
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

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [impactsRes, projectsRes] = await Promise.allSettled([
        api.get('/admin/impacts'),
        api.get('/industry/projects', { params: { status: 'all' } })
      ]);

      if (impactsRes.status === 'fulfilled' && impactsRes.value.data?.success) {
        setImpacts(impactsRes.value.data.data || []);
        setTotalBeneficiaries(impactsRes.value.data.totalBeneficiaries || 0);
      }
      if (projectsRes.status === 'fulfilled' && projectsRes.value.data?.success) {
        setProjects(projectsRes.value.data.data || []);
      }
    } catch (err) {
      setError('Failed to load social impact records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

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
    setSaving(true);
    setError('');
    setFeedback('');

    try {
      const res = await api.post('/admin/impacts', {
        ...formData,
        beneficiariesCount: Number(formData.beneficiariesCount)
      });
      if (res.data?.success) {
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
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record social impact.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setFeedback('');
    try {
      await api.delete(`/admin/impacts/${id}`);
      setFeedback('Social impact record removed.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete record.');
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
            <p className="text-xl font-bold text-gray-900">{totalBeneficiaries.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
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
        <form onSubmit={handleSubmit} className="genesis-card p-6 space-y-4 lg:col-span-2 h-fit">
          <div className="flex items-center gap-2 text-base font-semibold text-gray-900">
            <PlusCircle className="w-5 h-5 text-indigo-600" />
            <span>Record New Impact</span>
          </div>

          {projects.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Link Existing Project (Optional)
              </label>
              <select
                value={formData.projectId}
                onChange={handleProjectSelect}
                className="genesis-input text-sm"
              >
                <option value="">-- Enter manually or choose project --</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title || (p.challenge || p.challengeId)?.title || `Project #${p._id.slice(-6)}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Project / Solution Title *
            </label>
            <input
              type="text"
              required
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
                type="number"
                min={1}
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
        <div className="lg:col-span-3 space-y-4">
          {loading ? (
            <div className="genesis-card p-8 text-center text-gray-500">
              Loading impact records...
            </div>
          ) : impacts.length === 0 ? (
            <div className="genesis-card p-10 text-center">
              <Award className="w-10 h-10 text-gray-400 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-gray-900">No Impact Recorded Yet</h3>
              <p className="text-sm text-gray-500 mt-1">
                Use the form to document beneficiaries and outcomes for completed projects.
              </p>
            </div>
          ) : (
            impacts.map((item) => (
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
                      {item.beneficiariesCount.toLocaleString()} beneficiaries
                      {item.targetGroup ? ` • ${item.targetGroup}` : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(item._id)}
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
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SocialImpact;
