import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Save, FileText, CheckCircle2, Upload, ExternalLink, X, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const FinalReport = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const [formData, setFormData] = useState({
    summary: '',
    fileUrl: ''
  });

  const [reportFile, setReportFile] = useState(null);

  useEffect(() => {
    loadData();
  }, [projectId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [projectRes, challengeRes] = await Promise.allSettled([
        api.get(`/projects/challenge/${projectId}`),
        api.get(`/universities/challenges/${projectId}`)
      ]);

      if (projectRes.status === 'fulfilled' && projectRes.value.data.success) {
        setProject(projectRes.value.data.data);
        if (projectRes.value.data.data.finalReport?.summary) {
          setFormData({
            summary: projectRes.value.data.data.finalReport.summary,
            fileUrl: projectRes.value.data.data.finalReport.fileUrl || ''
          });
        }
      }
      if (challengeRes.status === 'fulfilled' && challengeRes.value.data.success) {
        setChallenge(challengeRes.value.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load project');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setError('File size must be less than 10MB');
        return;
      }
      const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowedTypes.includes(file.type)) {
        setError('Only PDF, DOC, and DOCX files are allowed');
        return;
      }
      setReportFile(file);
      setFormData(prev => ({ ...prev, fileUrl: file.name }));
      setError('');
    }
  };

  const handleFileUpload = async (file) => {
    // In production, upload to Cloudinary or your file storage
    // For now, return a placeholder URL
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(`/uploads/final-report-${Date.now()}.${file.name.split('.').pop()}`);
      }, 1000);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    if (!formData.summary.trim()) {
      setError('Summary is required');
      setSubmitting(false);
      return;
    }

    if (formData.summary.trim().length < 100) {
      setError('Summary must be at least 100 characters');
      setSubmitting(false);
      return;
    }

    try {
      let fileUrl = formData.fileUrl;

      // Upload file if new file selected
      if (reportFile) {
        fileUrl = await handleFileUpload(reportFile);
      }

      const res = await api.put(`/projects/${project._id}/final-report`, {
        summary: formData.summary.trim(),
        fileUrl
      });

      if (res.data.success) {
        setProject(res.data.data);
        setFormData({
          summary: res.data.data.finalReport?.summary || formData.summary,
          fileUrl: res.data.data.finalReport?.fileUrl || fileUrl
        });
        setReportFile(null);
        setSuccess('Final report submitted successfully. Project marked as completed.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit final report');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePreview = () => {
    setShowPreview(true);
  };

  const handleBack = () => {
    navigate(`/university/project/${projectId}`);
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
        <div className="ds-alert ds-alert--error">Project not found</div>
      </div>
    );
  }

  if (project.finalReport?.submittedAt) {
    return (
      <div className="ds-container">
        <div className="ds-row ds-mb-24">
          <button onClick={handleBack} className="ds-btn ds-btn--ghost ds-btn--sm ds-mr-4">
            <ArrowLeft className="w-4 h-4" />
            Back to Project
          </button>
          <div>
            <h1 className="ds-title">Final Report</h1>
            <p className="ds-muted">{project.title}</p>
          </div>
        </div>

        <div className="ds-alert ds-alert--success ds-mb-16">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            <div>
              <p className="font-semibold">Final Report Already Submitted</p>
              <p className="ds-small ds-muted">
                Submitted on {new Date(project.finalReport.submittedAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>

        <div className="ds-card ds-card__body ds-mb-16">
          <h2 className="ds-subtitle ds-mb-8">Report Summary</h2>
          <div className="prose max-w-none ds-muted">
            {project.finalReport.summary.split('\n').map((para, i) => (
              <p key={i} className="ds-mb-4">{para}</p>
            ))}
          </div>
        </div>

        {project.finalReport.fileUrl && (
          <div className="ds-card ds-card__body">
            <h2 className="ds-subtitle ds-mb-8">Report File</h2>
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-4">
                <FileText className="w-10 h-10 text-indigo-600" />
                <div>
                  <p className="font-medium">Final Report Document</p>
                  <p className="ds-small ds-muted">
                    {project.finalReport.fileUrl.startsWith('http') ? 'External Link' : 'Uploaded File'}
                  </p>
                </div>
              </div>
              <a
                href={project.finalReport.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ds-btn ds-btn--primary"
              >
                <ExternalLink className="w-4 h-4" />
                View / Download
              </a>
            </div>
          </div>
        )}

        <div className="ds-mt-16">
          <button onClick={handleBack} className="ds-btn ds-btn--secondary">
            <ArrowLeft className="w-4 h-4" />
            Back to Project Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (project.progress < 100 && project.status !== 'completed') {
    return (
      <div className="ds-container">
        <div className="ds-row ds-mb-24">
          <button onClick={handleBack} className="ds-btn ds-btn--ghost ds-btn--sm ds-mr-4">
            <ArrowLeft className="w-4 h-4" />
            Back to Project
          </button>
          <div>
            <h1 className="ds-title">Submit Final Report</h1>
            <p className="ds-muted">{project.title}</p>
          </div>
        </div>

        <div className="ds-card ds-card__body">
          <div className="flex items-center gap-4 p-4 bg-amber-50 rounded-lg border border-amber-200 ds-mb-8">
            <AlertCircle className="w-8 h-8 text-amber-600" />
            <div>
              <h3 className="font-semibold text-amber-900">Project Not Ready for Final Report</h3>
              <p className="ds-small text-amber-800 mt-1">
                Your project must reach 100% progress or be marked as completed before submitting the final report.
              </p>
              <p className="ds-small text-amber-800 mt-1">
                Current progress: <strong>{project.progress}%</strong> | Status: <strong className="ds-capitalize">{project.status.replace('_', ' ')}</strong>
              </p>
            </div>
          </div>

          <div className="ds-mt-8">
            <button onClick={handleBack} className="ds-btn ds-btn--primary">
              <ArrowLeft className="w-4 h-4" />
              Back to Project Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ds-container">
      <div className="ds-row ds-mb-24">
        <button onClick={handleBack} className="ds-btn ds-btn--ghost ds-btn--sm ds-mr-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Project
        </button>
        <div>
          <h1 className="ds-title">Submit Final Report</h1>
          <p className="ds-muted">{project.title}</p>
        </div>
      </div>

      {error && <div className="ds-alert ds-alert--error ds-mb-16">{error}</div>}
      {success && <div className="ds-alert ds-alert--success ds-mb-16">{success}</div>}

      <div className="ds-grid ds-grid--2 ds-gap-8">
        {/* Form Section */}
        <div className="ds-card ds-card__body">
          <form onSubmit={handleSubmit} className="ds-form">
            <h2 className="ds-subtitle ds-mb-8">Report Details</h2>

            <div>
              <label htmlFor="summary" className="ds-label">
                Executive Summary <span className="text-red-500">*</span>
              </label>
              <textarea
                id="summary"
                className="ds-textarea"
                rows={12}
                value={formData.summary}
                onChange={(e) => handleChange('summary', e.target.value)}
                placeholder="Provide a comprehensive summary of the project including:
• Problem statement and objectives
• Methodology and approach used
• Key findings and results
• Technologies and tools employed
• Challenges faced and solutions
• Impact and outcomes achieved
• Recommendations for future work
• Acknowledgments and team contributions"
                required
              />
              <p className="ds-caption ds-muted ds-mt-2">
                Minimum 100 characters. This summary will be visible to all stakeholders.
              </p>
            </div>

            <div>
              <label className="ds-label">Report Document (PDF/DOC/DOCX)</label>
              <div className="ds-mb-4">
                <label className="ds-btn ds-btn--secondary ds-btn--sm cursor-pointer">
                  <Upload className="w-4 h-4" />
                  Choose File
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
                {formData.fileUrl && !reportFile && (
                  <span className="ds-small ds-muted ds-ml-4">Current: {formData.fileUrl}</span>
                )}
                {reportFile && (
                  <span className="ds-small ds-muted ds-ml-4">New file selected: {reportFile.name}</span>
                )}
              </div>
              <p className="ds-caption ds-muted">
                Maximum 10MB. Supported formats: PDF, DOC, DOCX
              </p>
            </div>

            <div className="ds-mt-16 flex gap-4">
              <button
                type="button"
                onClick={handlePreview}
                className="ds-btn ds-btn--secondary flex-1"
              >
                <FileText className="w-4 h-4" />
                Preview
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="ds-btn ds-btn--primary flex-1"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Submit Final Report
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Guidelines Section */}
        <div className="ds-card ds-card__body">
          <h2 className="ds-subtitle ds-mb-8">Report Guidelines</h2>

          <div className="space-y-6">
            <div>
              <h3 className="ds-small font-semibold ds-mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                Structure
              </h3>
              <ul className="space-y-2 ds-small ds-muted list-disc list-inside">
                <li>Executive Summary (1-2 paragraphs)</li>
                <li>Problem Statement & Objectives</li>
                <li>Methodology & Technical Approach</li>
                <li>Implementation Details</li>
                <li>Results & Key Findings</li>
                <li>Challenges & Mitigation</li>
                <li>Impact Assessment & Metrics</li>
                <li>Conclusions & Recommendations</li>
                <li>Team & Acknowledgments</li>
              </ul>
            </div>

            <div className="pt-6 border-t border-gray-100">
              <h3 className="ds-small font-semibold ds-mb-4 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Requirements
              </h3>
              <ul className="space-y-2 ds-small ds-muted list-disc list-inside">
                <li>Minimum 100 characters in summary</li>
                <li>Project must be at 100% progress</li>
                <li>File upload: PDF, DOC, or DOCX (max 10MB)</li>
                <li>Clear, professional language</li>
                <li>Include measurable outcomes where possible</li>
              </ul>
            </div>

            <div className="pt-6 border-t border-gray-100">
              <h3 className="ds-small font-semibold ds-mb-4 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-600" />
                Important Notes
              </h3>
              <ul className="space-y-2 ds-small ds-muted list-disc list-inside">
                <li>Submission marks project as COMPLETED</li>
                <li>Cannot be edited after submission (contact admin for changes)</li>
                <li>Report visible to citizen, admin, and industry partners</li>
                <li>File will be stored securely in cloud storage</li>
                <li>Ensure no confidential information in public summary</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl p-6 w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="ds-row ds-mb-6">
              <h2 className="ds-subtitle">Preview Final Report</h2>
              <button onClick={() => setShowPreview(false)} className="ds-btn ds-btn--ghost ds-btn--sm">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="ds-card ds-card__body">
              <h3 className="ds-small font-semibold ds-mb-4 text-indigo-600">{project.title}</h3>
              <p className="ds-caption ds-muted ds-mb-6">{challenge?.title}</p>
              <div className="prose max-w-none ds-muted">
                {formData.summary.split('\n').map((para, i) => (
                  <p key={i} className="ds-mb-4">{para}</p>
                ))}
              </div>
              {formData.fileUrl && (
                <div className="ds-mt-8 pt-4 border-t border-gray-100">
                  <p className="ds-small font-semibold ds-mb-2">Attached File:</p>
                  <p className="ds-small ds-muted">{formData.fileUrl}</p>
                </div>
              )}
            </div>
            <div className="flex gap-4 ds-mt-8">
              <button onClick={() => setShowPreview(false)} className="ds-btn ds-btn--secondary flex-1">
                <X className="w-4 h-4" />
                Close Preview
              </button>
              <button
                onClick={() => { setShowPreview(false); }}
                className="ds-btn ds-btn--primary flex-1"
              >
                <Save className="w-4 h-4" />
                Submit Final Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinalReport;