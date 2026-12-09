import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

const emptyForm = {
  universityName: '',
  description: '',
  website: '',
  contactPerson: '',
  phone: '',
  address: { city: '', district: '', state: '' },
  departments: [],
};

const UniversityProfile = () => {
  const [form, setForm] = useState(emptyForm);
  const [isNew, setIsNew] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load the existing profile (404 means this is a new university)
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await api.get('/universities/profile');
        const p = res.data.data;
        setForm({
          universityName: p.universityName || '',
          description: p.description || '',
          website: p.website || '',
          contactPerson: p.contactPerson || '',
          phone: p.phone || '',
          address: {
            city: p.address?.city || '',
            district: p.address?.district || '',
            state: p.address?.state || '',
          },
          departments: (p.departments || []).map((d) => ({
            name: d.name || '',
            headOfDepartment: d.headOfDepartment || '',
          })),
        });
        setIsNew(false);
      } catch (err) {
        if (err.response?.status !== 404) {
          setError(err.response?.data?.message || 'Could not load profile');
        }
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleAddressChange = (e) => {
    setForm({ ...form, address: { ...form.address, [e.target.name]: e.target.value } });
  };

  const handleDepartmentChange = (index, field, value) => {
    const departments = form.departments.map((d, i) =>
      i === index ? { ...d, [field]: value } : d
    );
    setForm({ ...form, departments });
  };

  const addDepartment = () => {
    setForm({
      ...form,
      departments: [...form.departments, { name: '', headOfDepartment: '' }],
    });
  };

  const removeDepartment = (index) => {
    setForm({ ...form, departments: form.departments.filter((_, i) => i !== index) });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!form.universityName.trim()) {
      setError('University name is required');
      return;
    }

    // Skip blank department rows (the schema requires a name)
    const payload = {
      ...form,
      departments: form.departments.filter((d) => d.name.trim()),
    };

    setSaving(true);
    try {
      if (isNew) {
        await api.post('/universities/profile', payload);
        setIsNew(false);
        setSuccess('Profile created. Next, select your expertise areas.');
      } else {
        await api.put('/universities/profile', payload);
        setSuccess('Profile updated.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="ds-container ds-muted">Loading profile...</div>;
  }

  return (
    <div className="ds-container ds-container--narrow">
      <div className="ds-row ds-mb-24">
        <h1 className="ds-title">{isNew ? 'University Registration' : 'University Profile'}</h1>
        <Link to="/dashboard/university" className="ds-link">
          Back to dashboard
        </Link>
      </div>

      {error && (
        <div className="ds-alert ds-alert--error ds-mb-16" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="ds-alert ds-alert--success ds-mb-16">
          {success}{' '}
          {!isNew && (
            <Link to="/university/expertise" className="ds-link">
              Manage expertise
            </Link>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="ds-card ds-card__body ds-form">
        <div>
          <label htmlFor="universityName" className="ds-label">
            University name *
          </label>
          <input
            id="universityName"
            name="universityName"
            type="text"
            required
            maxLength={150}
            value={form.universityName}
            onChange={handleChange}
            className="ds-input"
          />
        </div>

        <div>
          <label htmlFor="description" className="ds-label">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            maxLength={1000}
            value={form.description}
            onChange={handleChange}
            className="ds-textarea"
          />
        </div>

        <div className="ds-grid ds-grid--2">
          <div>
            <label htmlFor="website" className="ds-label">
              Website
            </label>
            <input
              id="website"
              name="website"
              type="url"
              placeholder="https://example.edu"
              value={form.website}
              onChange={handleChange}
              className="ds-input"
            />
          </div>
          <div>
            <label htmlFor="contactPerson" className="ds-label">
              Contact person
            </label>
            <input
              id="contactPerson"
              name="contactPerson"
              type="text"
              maxLength={100}
              value={form.contactPerson}
              onChange={handleChange}
              className="ds-input"
            />
          </div>
          <div>
            <label htmlFor="phone" className="ds-label">
              Phone
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
              className="ds-input"
            />
          </div>
        </div>

        <div>
          <p className="ds-overline ds-mb-8">Address</p>
          <div className="ds-grid ds-grid--3">
            {['city', 'district', 'state'].map((field) => (
              <div key={field}>
                <label htmlFor={field} className="ds-label ds-capitalize">
                  {field}
                </label>
                <input
                  id={field}
                  name={field}
                  type="text"
                  value={form.address[field]}
                  onChange={handleAddressChange}
                  className="ds-input"
                />
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="ds-row ds-mb-8">
            <p className="ds-overline">Departments</p>
            <button
              type="button"
              onClick={addDepartment}
              className="ds-btn ds-btn--ghost ds-btn--sm"
            >
              + Add department
            </button>
          </div>

          {form.departments.length === 0 && (
            <p className="ds-small ds-muted">No departments added yet.</p>
          )}

          <div className="ds-form">
            {form.departments.map((dept, index) => (
              <div key={index} className="ds-dept-row">
                <div>
                  <label className="ds-label">Department name</label>
                  <input
                    type="text"
                    placeholder="Civil Engineering Department"
                    value={dept.name}
                    onChange={(e) => handleDepartmentChange(index, 'name', e.target.value)}
                    className="ds-input"
                  />
                </div>
                <div>
                  <label className="ds-label">Head of department</label>
                  <input
                    type="text"
                    value={dept.headOfDepartment}
                    onChange={(e) =>
                      handleDepartmentChange(index, 'headOfDepartment', e.target.value)
                    }
                    className="ds-input"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeDepartment(index)}
                  className="ds-btn ds-btn--destructive ds-btn--sm"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <button type="submit" disabled={saving} className="ds-btn ds-btn--primary">
            {saving ? 'Saving...' : isNew ? 'Create Profile' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default UniversityProfile;