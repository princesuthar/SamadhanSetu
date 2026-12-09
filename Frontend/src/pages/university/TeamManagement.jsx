import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, UserPlus, UserMinus, Save, X, Edit, Trash2, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const TeamManagement = () => {
  const { challengeId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editMode, setEditMode] = useState(false);

  const [formData, setFormData] = useState({
    teamName: '',
    members: [{ name: '', email: '', department: '' }],
    facultyMentor: { name: '', email: '', department: '' }
  });

  useEffect(() => {
    loadTeam();
  }, [challengeId]);

  const loadTeam = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/teams/challenge/${challengeId}`);
      if (res.data.success) {
        setTeam(res.data.data);
        setFormData({
          teamName: res.data.data.teamName || '',
          members: res.data.data.members?.length ? res.data.data.members : [{ name: '', email: '', department: '' }],
          facultyMentor: res.data.data.facultyMentor || { name: '', email: '', department: '' }
        });
        setEditMode(true);
      } else {
        setEditMode(false);
      }
    } catch (err) {
      if (err.response?.status === 404) {
        setEditMode(false);
        setTeam(null);
      } else {
        setError(err.response?.data?.message || 'Failed to load team');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleMemberChange = (index, field, value) => {
    const newMembers = [...formData.members];
    newMembers[index] = { ...newMembers[index], [field]: value };
    setFormData(prev => ({ ...prev, members: newMembers }));
  };

  const addMember = () => {
    setFormData(prev => ({ ...prev, members: [...prev.members, { name: '', email: '', department: '' }] }));
  };

  const removeMember = (index) => {
    if (formData.members.length <= 1) return;
    const newMembers = formData.members.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, members: newMembers }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    // Validation
    if (!formData.teamName.trim()) {
      setError('Team name is required');
      setSaving(false);
      return;
    }
    if (formData.members.some(m => !m.name.trim() || !m.email.trim())) {
      setError('All members must have name and email');
      setSaving(false);
      return;
    }
    if (!formData.facultyMentor.name.trim() || !formData.facultyMentor.email.trim()) {
      setError('Faculty mentor name and email are required');
      setSaving(false);
      return;
    }

    try {
      const payload = {
        challengeId,
        teamName: formData.teamName.trim(),
        members: formData.members.map(m => ({
          name: m.name.trim(),
          email: m.email.trim(),
          department: m.department.trim()
        })),
        facultyMentor: {
          name: formData.facultyMentor.name.trim(),
          email: formData.facultyMentor.email.trim(),
          department: formData.facultyMentor.department.trim()
        }
      };

      let res;
      if (editMode && team) {
        res = await api.put(`/teams/${team._id}`, payload);
      } else {
        res = await api.post('/teams', payload);
      }

      if (res.data.success) {
        setSuccess(editMode ? 'Team updated successfully' : 'Team created successfully');
        setTeam(res.data.data);
        setEditMode(true);
        setFormData({
          teamName: res.data.data.teamName,
          members: res.data.data.members,
          facultyMentor: res.data.data.facultyMentor
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save team');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="ds-container ds-muted">
        <Loader2 className="w-8 h-8 animate-spin mx-auto" />
        <p className="text-center mt-4">Loading team...</p>
      </div>
    );
  }

  return (
    <div className="ds-container">
      <div className="ds-row ds-mb-24">
        <h1 className="ds-title">Team Management</h1>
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

      {!team && !editMode ? (
        <div className="ds-card ds-card__body">
          <h2 className="ds-subtitle ds-mb-8">Create Your Team</h2>
          <p className="ds-muted ds-mb-16">
            Form a student team and assign a faculty mentor to work on this challenge.
          </p>
          <form onSubmit={handleSubmit} className="ds-form">
            <div>
              <label htmlFor="teamName" className="ds-label">Team Name</label>
              <input
                id="teamName"
                type="text"
                className="ds-input"
                value={formData.teamName}
                onChange={(e) => handleChange('teamName', e.target.value)}
                placeholder="e.g., Water Solutions Team"
                required
              />
            </div>

            <h3 className="ds-overline ds-mb-8 ds-mt-16">Student Members</h3>
            {formData.members.map((member, index) => (
              <div key={index} className="ds-card ds-mb-12 ds-card__body">
                <div className="ds-row ds-mb-12">
                  <h4 className="ds-small">Member {index + 1}</h4>
                  {formData.members.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMember(index)}
                      className="ds-btn ds-btn--ghost ds-btn--sm"
                    >
                      <Trash2 className="w-4 h-4" />
                      Remove
                    </button>
                  )}
                </div>
                <div className="ds-grid ds-grid--2 ds-mb-8">
                  <div>
                    <label className="ds-label">Name</label>
                    <input
                      type="text"
                      className="ds-input"
                      value={member.name}
                      onChange={(e) => handleMemberChange(index, 'name', e.target.value)}
                      placeholder="Student name"
                      required
                    />
                  </div>
                  <div>
                    <label className="ds-label">Email</label>
                    <input
                      type="email"
                      className="ds-input"
                      value={member.email}
                      onChange={(e) => handleMemberChange(index, 'email', e.target.value)}
                      placeholder="student@university.edu"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="ds-label">Department</label>
                  <input
                    type="text"
                    className="ds-input"
                    value={member.department}
                    onChange={(e) => handleMemberChange(index, 'department', e.target.value)}
                    placeholder="e.g., Civil Engineering"
                  />
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addMember}
              className="ds-btn ds-btn--secondary ds-btn--sm ds-mb-16"
            >
              <UserPlus className="w-4 h-4" />
              Add Member
            </button>

            <h3 className="ds-overline ds-mb-8 ds-mt-16">Faculty Mentor</h3>
            <div className="ds-grid ds-grid--2 ds-mb-8">
              <div>
                <label className="ds-label">Name</label>
                <input
                  type="text"
                  className="ds-input"
                  value={formData.facultyMentor.name}
                  onChange={(e) => handleChange('facultyMentor', { ...formData.facultyMentor, name: e.target.value })}
                  placeholder="Dr. Jane Smith"
                  required
                />
              </div>
              <div>
                <label className="ds-label">Email</label>
                <input
                  type="email"
                  className="ds-input"
                  value={formData.facultyMentor.email}
                  onChange={(e) => handleChange('facultyMentor', { ...formData.facultyMentor, email: e.target.value })}
                  placeholder="jane.smith@university.edu"
                  required
                />
              </div>
            </div>
            <div>
              <label className="ds-label">Department</label>
              <input
                type="text"
                className="ds-input"
                value={formData.facultyMentor.department}
                onChange={(e) => handleChange('facultyMentor', { ...formData.facultyMentor, department: e.target.value })}
                placeholder="e.g., Civil Engineering"
              />
            </div>

            <div className="ds-mt-24">
              <button
                type="submit"
                disabled={saving}
                className="ds-btn ds-btn--primary"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    {editMode ? 'Update Team' : 'Create Team'}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="ds-card ds-card__body">
          <div className="ds-row ds-mb-16">
            <h2 className="ds-subtitle">{formData.teamName}</h2>
            <div className="flex gap-3">
              {!editMode && (
                <button
                  onClick={() => setEditMode(true)}
                  className="ds-btn ds-btn--secondary ds-btn--sm"
                >
                  <Edit className="w-4 h-4" />
                  Edit
                </button>
              )}
              {editMode && (
                <>
                  <button
                    onSubmit={handleSubmit}
                    disabled={saving}
                    className="ds-btn ds-btn--primary ds-btn--sm"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditMode(false);
                      setFormData({
                        teamName: team.teamName,
                        members: team.members,
                        facultyMentor: team.facultyMentor
                      });
                    }}
                    className="ds-btn ds-btn--ghost ds-btn--sm"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>

          {editMode ? (
            <form onSubmit={handleSubmit} className="ds-form">
              <div>
                <label htmlFor="teamName" className="ds-label">Team Name</label>
                <input
                  id="teamName"
                  type="text"
                  className="ds-input"
                  value={formData.teamName}
                  onChange={(e) => handleChange('teamName', e.target.value)}
                  required
                />
              </div>

              <h3 className="ds-overline ds-mb-8 ds-mt-16">Student Members</h3>
              {formData.members.map((member, index) => (
                <div key={index} className="ds-card ds-mb-12 ds-card__body">
                  <div className="ds-row ds-mb-12">
                    <h4 className="ds-small">Member {index + 1}</h4>
                    {formData.members.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMember(index)}
                        className="ds-btn ds-btn--ghost ds-btn--sm"
                      >
                        <Trash2 className="w-4 h-4" />
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="ds-grid ds-grid--2 ds-mb-8">
                    <div>
                      <label className="ds-label">Name</label>
                      <input
                        type="text"
                        className="ds-input"
                        value={member.name}
                        onChange={(e) => handleMemberChange(index, 'name', e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <label className="ds-label">Email</label>
                      <input
                        type="email"
                        className="ds-input"
                        value={member.email}
                        onChange={(e) => handleMemberChange(index, 'email', e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="ds-label">Department</label>
                    <input
                      type="text"
                      className="ds-input"
                      value={member.department}
                      onChange={(e) => handleMemberChange(index, 'department', e.target.value)}
                    />
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addMember}
                className="ds-btn ds-btn--secondary ds-btn--sm ds-mb-16"
              >
                <UserPlus className="w-4 h-4" />
                Add Member
              </button>

              <h3 className="ds-overline ds-mb-8 ds-mt-16">Faculty Mentor</h3>
              <div className="ds-grid ds-grid--2 ds-mb-8">
                <div>
                  <label className="ds-label">Name</label>
                  <input
                    type="text"
                    className="ds-input"
                    value={formData.facultyMentor.name}
                    onChange={(e) => handleChange('facultyMentor', { ...formData.facultyMentor, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="ds-label">Email</label>
                  <input
                    type="email"
                    className="ds-input"
                    value={formData.facultyMentor.email}
                    onChange={(e) => handleChange('facultyMentor', { ...formData.facultyMentor, email: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="ds-label">Department</label>
                <input
                  type="text"
                  className="ds-input"
                  value={formData.facultyMentor.department}
                  onChange={(e) => handleChange('facultyMentor', { ...formData.facultyMentor, department: e.target.value })}
                />
              </div>

              <div className="ds-mt-24">
                <button
                  type="submit"
                  disabled={saving}
                  className="ds-btn ds-btn--primary"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div>
              <div className="ds-mb-16">
                <h3 className="ds-overline ds-mb-8">Student Members</h3>
                <div className="ds-grid ds-grid--2 ds-gap-4">
                  {team.members?.map((member, index) => (
                    <div key={index} className="ds-card ds-card__body">
                      <p className="ds-small font-medium">{member.name}</p>
                      <p className="ds-small ds-muted">{member.email}</p>
                      {member.department && <p className="ds-caption ds-muted">{member.department}</p>}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="ds-overline ds-mb-8">Faculty Mentor</h3>
                <div className="ds-card ds-card__body">
                  <p className="ds-small font-medium">{team.facultyMentor?.name}</p>
                  <p className="ds-small ds-muted">{team.facultyMentor?.email}</p>
                  {team.facultyMentor?.department && <p className="ds-caption ds-muted">{team.facultyMentor.department}</p>}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TeamManagement;