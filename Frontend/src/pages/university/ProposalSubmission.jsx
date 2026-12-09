import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, Loader2, ArrowLeft, FileText, Clock, DollarSign, Layers } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const ProposalSubmission = () => {
  const { challengeId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [proposal, setProposal] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editMode, setEditMode] = useState(false);

  const [formData, setFormData] = useState({
    solutionDescription: '',
    technologies: '',
    budget: '',
    timeline: ''
  });

  useEffect(() => {
    loadData();
  }, [challengeId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [challengeRes, teamRes, proposalRes] = await Promise.allSettled([
        api.get(`/universities/challenges/${challengeId}`),
        api.get(`/teams/challenge/${challengeId}`),
        api.get(`/proposals/challenge/${challengeId}`)
      ]);

      if (challengeRes.status === 'fulfilled' && challengeRes.value.data.success) {
        setChallenge(challengeRes.value.data.data);
      }
      if (teamRes.status === 'fulfilled' && teamRes.value.data.success) {
        setTeam(teamRes.value.data.data);
      }
      if (proposalRes.status === 'fulfilled' && proposalRes.value.data.success) {
        setProposal(proposalRes.value.data.data);
        setFormData({
          solutionDescription: proposalRes.value.data.data.solutionDescription || '',
          technologies: proposalRes.value.data.data.technologies?.join(', ') || '',
          budget: proposalRes.value.data.data.budget || '',
          timeline: proposalRes.value.data.data.timeline || ''
        });
        setEditMode(true);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    if (!formData.solutionDescription.trim()) {
      setError('Solution description is required');
      setSaving(false);
      return;
    }

    try {
      const payload = {
        challengeId,
        solutionDescription: formData.solutionDescription.trim(),
        technologies: formData.technologies
          ? formData.technologies.split(',').map(t => t.trim()).filter(Boolean)
          : [],
        budget: formData.budget ? Number(formData.budget) : 0,
        timeline: formData.timeline.trim()
      };

      let res;
      if (editMode && proposal) {
        // Note: Proposal update not implemented in backend yet, but we'll call create
        // In practice, you might want to add a PUT endpoint
        res = await api.post('/proposals', payload);
      } else {
        res = await api.post('/proposals', payload);
      }

      if (res.data.success) {
        setSuccess('Proposal submitted successfully');
        setProposal(res.data.data);
        setEditMode(true);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit proposal');
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    navigate(`/dashboard/university`);
  };

  if (loading) {
    return (
      <div className="ds-container ds-muted">
        <Loader2 className="w-8 h-8 animate-spin mx-auto" />
        <p className="text-center mt-4">Loading...</p>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="ds-container">
        <div className="ds-alert ds-alert--error">
          Challenge not found
        </div>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="ds-container">
        <div className="ds-card ds-card__body ds-mb-16">
          <h1 className="ds-title ds-mb-8">Submit Proposal</h1>
          <div className="ds-alert ds-alert--warning">
            <p className="ds-mb-4">You need to create a team before submitting a proposal.</p>
            <button
              onClick={() => navigate(`/university/team/${challengeId}`)}
              className="ds-btn ds-btn--primary"
            >
              <ArrowLeft className="w-4 h-4" />
              Create Team First
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (challenge.status !== 'accepted') {
    return (
      <div className="ds-container">
        <div className="ds-card ds-card__body ds-mb-16">
          <h1 className="ds-title ds-mb-8">Submit Proposal</h1>
          <div className="ds-alert ds-alert--warning">
            <p>This challenge must be accepted by your university before you can submit a proposal.</p>
            <p className="ds-mt-4">Current status: <strong className="ds-capitalize">{challenge.status.replace('_', ' ')}</strong></p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ds-container">
      <div className="ds-row ds-mb-24">
        <button
          onClick={handleBack}
          className="ds-btn ds-btn--ghost ds-btn--sm ds-mr-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <div>
          <h1 className="ds-title">Submit Proposal</h1>
          <p className="ds-muted">{challenge.title}</p>
        </div>
      </div>

      {error && (
        <div className="ds-alert ds-alert--error ds-mb-16" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="ds-alert ds-alert--success ds-mb-16" role="alert">
          {success}
        </div>
      )}

      <div className="ds-card ds-card__body">
        {proposal && proposal.status !== 'submitted' && (
          <div className="ds-alert ds-alert--warning ds-mb-16">
            <p>This proposal has been <strong>{proposal.status}</strong> by admin.</p>
            {proposal.adminRemarks && (
              <p className="ds-mt-4">Admin remarks: {proposal.adminRemarks}</p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="ds-form">
          <div>
            <label htmlFor="solutionDescription" className="ds-label">
              Solution Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="solutionDescription"
              className="ds-textarea"
              rows={8}
              value={formData.solutionDescription}
              onChange={(e) => handleChange('solutionDescription', e.target.value)}
              placeholder="Describe your proposed solution in detail. Include methodology, approach, expected outcomes, and how it addresses the challenge requirements."
              required
            />
            <p className="ds-caption ds-muted ds-mt-2">
              Minimum 100 characters. Explain your technical approach, implementation plan, and expected impact.
            </p>
          </div>

          <div>
            <label htmlFor="technologies" className="ds-label">
              Technologies & Tools
            </label>
            <textarea
              id="technologies"
              className="ds-textarea"
              rows={3}
              value={formData.technologies}
              onChange={(e) => handleChange('technologies', e.target.value)}
              placeholder="React, Node.js, MongoDB, Python, Arduino, MATLAB, etc. (comma-separated)"
            />
            <p className="ds-caption ds-muted ds-mt-2">List technologies, frameworks, tools, and platforms you'll use.</p>
          </div>

          <div className="ds-grid ds-grid--2">
            <div>
              <label htmlFor="budget" className="ds-label">
                Estimated Budget (INR)
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  id="budget"
                  type="number"
                  className="ds-input pl-10"
                  value={formData.budget}
                  onChange={(e) => handleChange('budget', e.target.value)}
                  placeholder="0"
                  min="0"
                  step="1000"
                />
              </div>
            </div>

            <div>
              <label htmlFor="timeline" className="ds-label">
                Timeline
              </label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  id="timeline"
                  type="text"
                  className="ds-input pl-10"
                  value={formData.timeline}
                  onChange={(e) => handleChange('timeline', e.target.value)}
                  placeholder="e.g., 12 weeks, 6 months"
                />
              </div>
            </div>
          </div>

          {proposal && proposal.status === 'submitted' && (
            <div className="ds-alert ds-alert--warning ds-mb-8">
              <p>This proposal is currently <strong>pending admin review</strong>.</p>
            </div>
          )}

          <div className="ds-mt-24 flex gap-4">
            <button
              type="submit"
              disabled={saving || (proposal && proposal.status !== 'submitted')}
              className="ds-btn ds-btn--primary flex-1"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting...
                </>
              ) : proposal && proposal.status !== 'submitted' ? (
                <>
                  <FileText className="w-4 h-4" />
                  Proposal {proposal.status}
                </>
              ) : editMode ? (
                <>
                  <Save className="w-4 h-4" />
                  Update Proposal
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  Submit Proposal
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProposalSubmission;