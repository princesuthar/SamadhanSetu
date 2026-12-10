import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Plus, Save, Users, X } from 'lucide-react';
import api from '../../services/api';
import ProposalManagement from './ProposalManagement';

const emptyForm = () => ({
  teamName: '',
  members: [{ name: '', email: '', department: '' }],
  facultyMentor: { name: '', email: '', department: '' }
});

const TeamManagement = ({ challenge }) => {
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchTeam = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get(`/teams/challenge/${challenge._id}`);
      const savedTeam = response.data.data;
      setTeam(savedTeam);
      return savedTeam;
    } catch (err) {
      if (err.response?.status === 404) {
        setTeam(null);
      } else {
        setError(err.response?.data?.message || 'Unable to load this challenge team.');
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [challenge._id]);

  useEffect(() => {
    if (challenge.status === 'accepted') {
      fetchTeam();
    }
  }, [challenge.status, fetchTeam]);

  const openForm = () => {
    setError('');
    setSuccess('');
    setForm(
      team
        ? {
            teamName: team.teamName || '',
            members: team.members?.length
              ? team.members.map((member) => ({
                  name: member.name || '',
                  email: member.email || '',
                  department: member.department || ''
                }))
              : emptyForm().members,
            facultyMentor: {
              name: team.facultyMentor?.name || '',
              email: team.facultyMentor?.email || '',
              department: team.facultyMentor?.department || ''
            }
          }
        : emptyForm()
    );
    setFormOpen(true);
  };

  const updateMember = (index, field, value) => {
    setForm((current) => ({
      ...current,
      members: current.members.map((member, memberIndex) =>
        memberIndex === index ? { ...member, [field]: value } : member
      )
    }));
  };

  const updateMentor = (field, value) => {
    setForm((current) => ({
      ...current,
      facultyMentor: { ...current.facultyMentor, [field]: value }
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (challenge.status !== 'accepted') {
      setError('A team can only be created for an accepted challenge.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    const payload = {
      teamName: form.teamName.trim(),
      members: form.members.map((member) => ({
        name: member.name.trim(),
        email: member.email.trim(),
        department: member.department.trim()
      })),
      facultyMentor: {
        name: form.facultyMentor.name.trim(),
        email: form.facultyMentor.email.trim(),
        department: form.facultyMentor.department.trim()
      }
    };

    try {
      const response = team
        ? await api.put(`/teams/${team._id}`, payload)
        : await api.post('/teams', { challengeId: challenge._id, ...payload });
      setTeam(response.data.data);
      setFormOpen(false);
      setSuccess(team ? 'Team details updated successfully.' : 'Team created successfully.');
    } catch (err) {
      const message = err.response?.data?.message || 'Unable to save team details.';
      if (!team && err.response?.status === 400) {
        const existingTeam = await fetchTeam();
        if (existingTeam) {
          setFormOpen(false);
          setSuccess('A team already exists for this challenge. Existing details have been loaded.');
          return;
        }
      }
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  if (challenge.status !== 'accepted') return null;

  return (
    <section className="mt-5 border-t border-gray-100 pt-4" aria-label="Team management">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 font-semibold text-gray-900">
            <Users className="h-4 w-4 text-indigo-600" />
            Challenge Team
          </h3>
          <p className="mt-1 text-sm text-gray-600">
            Create or update the team working on this accepted challenge.
          </p>
        </div>

        {!loading && !error && !formOpen && (
          <button
            type="button"
            onClick={openForm}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            {team ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {team ? 'Edit Team' : 'Create Team'}
          </button>
        )}
      </div>

      {loading && (
        <p className="mt-3 text-sm text-gray-500" role="status">Loading team details...</p>
      )}

      {error && (
        <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          {!formOpen && (
            <button
              type="button"
              onClick={fetchTeam}
              className="mt-2 font-medium underline"
            >
              Retry loading team
            </button>
          )}
        </div>
      )}

      {success && (
        <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-700" role="status">
          {success}
        </p>
      )}

      {team && !formOpen && !loading && (
        <div className="mt-4 grid gap-4 rounded-lg bg-gray-50 p-4 text-sm sm:grid-cols-2">
          <div>
            <p className="font-medium text-gray-800">Team name</p>
            <p className="mt-1 text-gray-600">{team.teamName}</p>
          </div>
          <div>
            <p className="font-medium text-gray-800">Faculty mentor</p>
            <p className="mt-1 text-gray-600">
              {team.facultyMentor?.name} · {team.facultyMentor?.email}
            </p>
            {team.facultyMentor?.department && (
              <p className="text-gray-500">{team.facultyMentor.department}</p>
            )}
          </div>
          <div className="sm:col-span-2">
            <p className="font-medium text-gray-800">Team members</p>
            <ul className="mt-2 space-y-2">
              {team.members?.map((member, index) => (
                <li key={`${member.email}-${index}`} className="text-gray-600">
                  {member.name} · {member.email}
                  {member.department && <span className="text-gray-500"> · {member.department}</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {formOpen && (
        <form onSubmit={handleSubmit} className="mt-4 space-y-5 rounded-lg bg-gray-50 p-4">
          <div>
            <label htmlFor={`team-name-${challenge._id}`} className="mb-1 block text-sm font-medium text-gray-700">
              Team name
            </label>
            <input
              id={`team-name-${challenge._id}`}
              type="text"
              required
              maxLength={100}
              value={form.teamName}
              onChange={(event) => setForm((current) => ({ ...current, teamName: event.target.value }))}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-gray-800">Team members</legend>
            {form.members.map((member, index) => (
              <div key={index} className="grid gap-3 rounded-lg border border-gray-200 bg-white p-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={`member-name-${challenge._id}-${index}`} className="mb-1 block text-xs font-medium text-gray-600">
                    Name
                  </label>
                  <input
                    id={`member-name-${challenge._id}-${index}`}
                    type="text"
                    required
                    value={member.name}
                    onChange={(event) => updateMember(index, 'name', event.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor={`member-email-${challenge._id}-${index}`} className="mb-1 block text-xs font-medium text-gray-600">
                    Email
                  </label>
                  <input
                    id={`member-email-${challenge._id}-${index}`}
                    type="email"
                    required
                    value={member.email}
                    onChange={(event) => updateMember(index, 'email', event.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor={`member-department-${challenge._id}-${index}`} className="mb-1 block text-xs font-medium text-gray-600">
                    Department (optional)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id={`member-department-${challenge._id}-${index}`}
                      type="text"
                      value={member.department}
                      onChange={(event) => updateMember(index, 'department', event.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                    {form.members.length > 1 && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setForm((current) => ({
                          ...current,
                          members: current.members.filter((_, memberIndex) => memberIndex !== index)
                        }))}
                        aria-label={`Remove member ${index + 1}`}
                        className="rounded-lg border border-gray-300 px-3 text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <button
              type="button"
              disabled={saving}
              onClick={() => setForm((current) => ({
                ...current,
                members: [...current.members, { name: '', email: '', department: '' }]
              }))}
              className="text-sm font-medium text-indigo-700 hover:underline disabled:opacity-50"
            >
              + Add team member
            </button>
          </fieldset>

          <fieldset className="grid gap-3 rounded-lg border border-gray-200 bg-white p-3 sm:grid-cols-2">
            <legend className="px-1 text-sm font-semibold text-gray-800">Faculty mentor</legend>
            <div>
              <label htmlFor={`mentor-name-${challenge._id}`} className="mb-1 block text-xs font-medium text-gray-600">
                Name
              </label>
              <input
                id={`mentor-name-${challenge._id}`}
                type="text"
                required
                value={form.facultyMentor.name}
                onChange={(event) => updateMentor('name', event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor={`mentor-email-${challenge._id}`} className="mb-1 block text-xs font-medium text-gray-600">
                Email
              </label>
              <input
                id={`mentor-email-${challenge._id}`}
                type="email"
                required
                value={form.facultyMentor.email}
                onChange={(event) => updateMentor('email', event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`mentor-department-${challenge._id}`} className="mb-1 block text-xs font-medium text-gray-600">
                Department (optional)
              </label>
              <input
                id={`mentor-department-${challenge._id}`}
                type="text"
                value={form.facultyMentor.department}
                onChange={(event) => updateMentor('department', event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </fieldset>

          {error && (
            <p className="text-sm text-red-700" role="alert">{error}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : team ? 'Save Changes' : 'Create Team'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                setFormOpen(false);
                setError('');
              }}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-white disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {team && !formOpen && !loading && (
        <ProposalManagement challenge={challenge} team={team} />
      )}
    </section>
  );
};

export default TeamManagement;
