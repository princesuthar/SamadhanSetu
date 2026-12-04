import React, { useEffect, useState } from 'react';
import { Search, FolderKanban, Handshake, X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const BrowseProjects = () => {
  const { user } = useAuth();
  const isVerified = user?.accountStatus === 'verified';

  const [projects, setProjects] = useState([]);
  const [modelAvailable, setModelAvailable] = useState(true);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modal state for collaboration request
  const [selectedProject, setSelectedProject] = useState(null);
  const [supportType, setSupportType] = useState('mentorship');
  const [estimatedValue, setEstimatedValue] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchProjects = async (searchTerm = '') => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/industry/projects', {
        params: searchTerm ? { search: searchTerm } : {}
      });
      if (res.data?.success) {
        setProjects(res.data.data || []);
        setModelAvailable(res.data.modelAvailable !== false);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchProjects(search);
  };

  const handleCollaborateSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProject) return;
    setSubmitting(true);
    setError('');
    setSuccessMsg('');

    try {
      const title = selectedProject.title || selectedProject.challengeId?.title || 'University Project';
      const res = await api.post('/industry/collaborations', {
        projectId: selectedProject._id,
        projectTitle: title,
        supportType,
        estimatedValue,
        description
      });
      if (res.data?.success) {
        setSuccessMsg(`Collaboration request sent for "${title}".`);
        setSelectedProject(null);
        setDescription('');
        setEstimatedValue('');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send collaboration request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="genesis-text-headline text-gray-900">Browse Approved Projects</h1>
          <p className="text-sm text-gray-500 mt-1">
            Discover ongoing university projects and offer mentorship, funding, equipment, or technical expertise.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects, categories..."
              className="genesis-input pl-9 py-2 text-sm"
            />
          </div>
          <button type="submit" className="genesis-btn-secondary text-sm">
            Search
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-2 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {!modelAvailable && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 flex items-start gap-3 text-sm text-indigo-900">
          <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Awaiting University Project Module (Stage 4 Integration)</p>
            <p className="text-xs text-indigo-800 mt-0.5">
              Once Member 2 merges the University &amp; Project models into <code>main</code>, approved university projects will automatically appear here for browsing and collaboration.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="genesis-card p-8 text-center text-gray-500">
          Loading approved projects...
        </div>
      ) : projects.length === 0 ? (
        <div className="genesis-card p-10 text-center">
          <FolderKanban className="w-10 h-10 text-gray-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-gray-900">No Approved Projects Found</h3>
          <p className="text-sm text-gray-500 mt-1">
            {search
              ? 'Try clearing your search filter.'
              : 'Approved university projects will be listed here as soon as proposals are approved.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => {
            const title = project.title || project.challengeId?.title || 'Community Solution Project';
            const desc = project.description || project.challengeId?.description || 'No description provided.';
            const category = project.challengeId?.category || 'General';
            const uniName = project.universityId?.universityName || 'Assigned University';
            const progress = typeof project.progress === 'number' ? project.progress : 0;

            return (
              <div key={project._id} className="genesis-card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                      {category}
                    </span>
                    <span className="text-xs font-medium text-gray-500 capitalize">
                      {project.projectStatus || 'approved'}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-gray-900">{title}</h3>
                  <p className="text-xs text-indigo-600 font-medium mt-0.5">{uniName}</p>
                  <p className="text-sm text-gray-600 mt-2 line-clamp-3">{desc}</p>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Progress</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!isVerified}
                    onClick={() => setSelectedProject(project)}
                    className="genesis-btn-primary w-full text-sm gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Handshake className="w-4 h-4" />
                    <span>{isVerified ? 'Offer Collaboration' : 'Verification Required'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Collaboration Offer Modal */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Send Collaboration Offer</h2>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="p-1 rounded text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-gray-600">
              Project:{' '}
              <span className="font-semibold text-gray-900">
                {selectedProject.title || selectedProject.challengeId?.title}
              </span>
            </p>

            <form onSubmit={handleCollaborateSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Support Type *
                </label>
                <select
                  value={supportType}
                  onChange={(e) => setSupportType(e.target.value)}
                  className="genesis-input"
                >
                  <option value="mentorship">Mentorship</option>
                  <option value="funding">Funding / Grant</option>
                  <option value="equipment">Equipment / Hardware</option>
                  <option value="technical">Technical Resources</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Estimated Contribution (Optional)
                </label>
                <input
                  type="text"
                  value={estimatedValue}
                  onChange={(e) => setEstimatedValue(e.target.value)}
                  className="genesis-input"
                  placeholder="e.g., ₹50,000 or 2 Senior Engineers (5 hrs/week)"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Proposal / Support Details *
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="genesis-input"
                  placeholder="Describe how your organization would like to support this project..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="genesis-btn-secondary text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="genesis-btn-primary text-sm"
                >
                  {submitting ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BrowseProjects;
