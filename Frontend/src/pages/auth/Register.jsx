import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: '',
    contact: {}
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const { name, email, password, role, contact } = formData;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleContactChange = (e) => {
    setFormData({
      ...formData,
      contact: {
        ...formData.contact,
        [e.target.name]: e.target.value
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!role) {
      setError('Please select a role');
      return;
    }

    setLoading(true);

    const result = await register(name, email, password, role, contact);

    if (result.success) {
      navigate(`/dashboard/${result.data.role}`);
    } else {
      setError(result.message || 'Registration failed');
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="w-full max-w-md genesis-card">
        <div className="p-8">
          <h1 className="genesis-text-display mb-2 text-genesis-text-primary">
            Create Account
          </h1>
          <p className="genesis-text-body genesis-text-secondary mb-6">
            Already have an account?{' '}
            <Link to="/login" className="text-indigo-600 hover:underline">
              Sign in
            </Link>
          </p>

          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-3">
              <p className="genesis-text-body text-red-600">{error}</p>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="name" className="block genesis-text-subhead genesis-text-secondary mb-2">
                Full Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                value={name}
                onChange={handleChange}
                className="genesis-input w-full"
                placeholder="John Doe"
              />
            </div>

            <div>
              <label htmlFor="email" className="block genesis-text-subhead genesis-text-secondary mb-2">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={handleChange}
                className="genesis-input w-full"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block genesis-text-subhead genesis-text-secondary mb-2">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={handleChange}
                className="genesis-input w-full"
                placeholder="••••••••"
              />
            </div>

            <div>
              <label className="block genesis-text-subhead genesis-text-secondary mb-2">
                I am a...
              </label>
              <div className="flex space-x-4">
                {['citizen', 'university', 'industry'].map((roleOption) => (
                  <label key={roleOption} className="flex items-center space-x-2">
                    <input
                      type="radio"
                      name="role"
                      value={roleOption}
                      checked={role === roleOption}
                      onChange={handleChange}
                      className="h-4 w-4 rounded-full border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="genesis-text-body text-gray-700 capitalize">
                      {roleOption}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {role && (
              <div className="space-y-4">
                <div>
                  <label htmlFor="phone" className="block genesis-text-subhead genesis-text-secondary mb-2">
                    Phone
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={contact.phone || ''}
                    onChange={handleContactChange}
                    className="genesis-input w-full"
                    placeholder="9876543210"
                  />
                </div>
                <div>
                  <label htmlFor="address" className="block genesis-text-subhead genesis-text-secondary mb-2">
                    Address
                  </label>
                  <input
                    id="address"
                    name="address"
                    type="text"
                    value={contact.address || ''}
                    onChange={handleContactChange}
                    className="genesis-input w-full"
                    placeholder="Your address"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !role}
              className="genesis-btn-primary w-full justify-center"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Register;