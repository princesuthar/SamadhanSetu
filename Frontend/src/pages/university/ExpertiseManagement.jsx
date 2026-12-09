import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

const ExpertiseManagement = () => {
  const [options, setOptions] = useState([]);
  const [selected, setSelected] = useState([]);
  const [noProfile, setNoProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const optionsRes = await api.get('/universities/expertise/options');
        setOptions(optionsRes.data.data);

        try {
          const mineRes = await api.get('/universities/expertise');
          setSelected(mineRes.data.data);
        } catch (err) {
          if (err.response?.status === 404) setNoProfile(true);
          else throw err;
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load expertise');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const toggle = (item) => {
    setSuccess('');
    setSelected((prev) =>
      prev.includes(item) ? prev.filter((e) => e !== item) : [...prev, item]
    );
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await api.put('/universities/expertise', { expertise: selected });
      setSelected(res.data.data);
      setSuccess('Expertise saved.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save expertise');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="ds-container ds-muted">Loading expertise...</div>;
  }

  return (
    <div className="ds-container ds-container--narrow">
      <div className="ds-row ds-mb-24">
        <h1 className="ds-title">Expertise Management</h1>
        <Link to="/dashboard/university" className="ds-link">
          Back to dashboard
        </Link>
      </div>

      {error && (
        <div className="ds-alert ds-alert--error ds-mb-16" role="alert">
          {error}
        </div>
      )}
      {success && <div className="ds-alert ds-alert--success ds-mb-16">{success}</div>}

      {noProfile ? (
        <div className="ds-card ds-card__body">
          <p className="ds-muted ds-mb-16">
            Create your university profile before choosing expertise.
          </p>
          <Link to="/university/profile" className="ds-btn ds-btn--primary">
            Create profile
          </Link>
        </div>
      ) : (
        <div className="ds-card">
          <div className="ds-card__body">
            <p className="ds-small ds-muted">
              Select the areas your university can help with. Challenges are matched to your
              university using these.
            </p>
          </div>

          <div className="ds-list" style={{ borderTop: '1px solid var(--ds-border)' }}>
            {options.map((item) => (
              <label key={item} className="ds-list__row ds-list__row--clickable">
                <span>{item}</span>
                <input
                  type="checkbox"
                  checked={selected.includes(item)}
                  onChange={() => toggle(item)}
                  className="ds-checkbox"
                />
              </label>
            ))}
          </div>

          <div className="ds-card__footer ds-row">
            <span className="ds-small ds-muted">{selected.length} selected</span>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="ds-btn ds-btn--primary"
            >
              {saving ? 'Saving...' : 'Save Expertise'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpertiseManagement;