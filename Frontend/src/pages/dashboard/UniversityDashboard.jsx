import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const statusChip = {
  pending: 'ds-chip--warning',
  verified: 'ds-chip--success',
  suspended: 'ds-chip--error',
};

const UniversityDashboard = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [hasProfile, setHasProfile] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await api.get('/universities/profile');
        setProfile(res.data.data);
      } catch (err) {
        if (err.response?.status === 404) setHasProfile(false);
        else setError(err.response?.data?.message || 'Could not load profile');
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  // Saved at login, so log out and in again to see a status change made by the admin
  const accountStatus = user?.accountStatus || 'pending';

  if (loading) {
    return <div className="ds-container ds-muted">Loading...</div>;
  }

  return (
    <div className="ds-container">
      <div className="ds-row ds-mb-24">
        <h1 className="ds-title">University Dashboard</h1>
        <span className={`ds-chip ds-capitalize ${statusChip[accountStatus] || statusChip.pending}`}>
          {accountStatus}
        </span>
      </div>

      {error && (
        <div className="ds-alert ds-alert--error ds-mb-16" role="alert">
          {error}
        </div>
      )}

      {accountStatus === 'pending' && (
        <div className="ds-alert ds-alert--warning ds-mb-16">
          Your account is waiting for admin verification. You will appear in challenge
          recommendations only after it is verified.
        </div>
      )}

      {!hasProfile ? (
        <div className="ds-card ds-card__body ds-mb-24">
          <h2 className="ds-subtitle ds-mb-8">Complete your profile</h2>
          <p className="ds-muted ds-mb-16">
            Add your university details and expertise so the admin can match you with
            challenges.
          </p>
          <Link to="/university/profile" className="ds-btn ds-btn--primary">
            Create profile
          </Link>
        </div>
      ) : (
        profile && (
          <div className="ds-card ds-card__body ds-mb-24">
            <h2 className="ds-subtitle">{profile.universityName}</h2>
            {profile.address?.city && (
              <p className="ds-small ds-muted" style={{ margin: '4px 0 0' }}>
                {[profile.address.city, profile.address.district, profile.address.state]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            )}
            <p className="ds-small ds-muted" style={{ margin: '12px 0 0' }}>
              {profile.departments?.length || 0} department(s)
            </p>

            <div style={{ marginTop: 20 }}>
              <p className="ds-overline ds-mb-8">Expertise</p>
              {profile.expertise?.length ? (
                <div className="ds-chips">
                  {profile.expertise.map((item) => (
                    <span key={item} className="ds-chip">
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="ds-small ds-muted">
                  No expertise selected yet. You cannot be matched until you add some.
                </p>
              )}
            </div>
          </div>
        )
      )}

      <div className="ds-grid ds-grid--2">
        <Link to="/university/challenges" className="ds-card ds-card--link ds-card__body">
          <h3 className="ds-subtitle" style={{ fontSize: 18 }}>Assigned Challenges</h3>
          <p className="ds-small ds-muted" style={{ margin: '4px 0 0' }}>
            Accept or reject challenges, then manage your team, proposal and project.
          </p>
        </Link>
        <Link to="/university/profile" className="ds-card ds-card--link ds-card__body">
          <h3 className="ds-subtitle" style={{ fontSize: 18 }}>University Profile</h3>
          <p className="ds-small ds-muted" style={{ margin: '4px 0 0' }}>
            View and update your details and departments.
          </p>
        </Link>
        <Link to="/university/expertise" className="ds-card ds-card--link ds-card__body">
          <h3 className="ds-subtitle" style={{ fontSize: 18 }}>Expertise Management</h3>
          <p className="ds-small ds-muted" style={{ margin: '4px 0 0' }}>
            Choose the areas your university can help with.
          </p>
        </Link>
        <Link to="/university/collaborations" className="ds-card ds-card--link ds-card__body">
          <h3 className="ds-subtitle" style={{ fontSize: 18 }}>Collaborations</h3>
          <p className="ds-small ds-muted" style={{ margin: '4px 0 0' }}>
            Review collaboration requests from industry partners.
          </p>
        </Link>
      </div>
    </div>
  );
};

export default UniversityDashboard;