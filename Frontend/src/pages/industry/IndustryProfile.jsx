import React, { useEffect, useState } from 'react';
import { Building2, Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

const RESOURCE_OPTIONS = ['Mentorship', 'Funding', 'Equipment', 'Technical Support', 'Lab Access', 'Internship'];

const IndustryProfile = () => {
  const { user } = useAuth();
  const isVerified = user?.accountStatus === 'verified';

  const [formData, setFormData] = useState({
    companyName: '',
    category: '',
    description: '',
    expertiseText: '',
    availableResources: [],
    website: '',
    size: '11-50',
    location: {
      address: '',
      city: '',
      district: '',
      state: '',
      country: 'India'
    }
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true);
      try {
        const res = await api.get('/industry/profile');
        if (res.data?.success && res.data?.data) {
          const d = res.data.data;
          setFormData({
            companyName: d.companyName || '',
            category: d.category || '',
            description: d.description || '',
            expertiseText: Array.isArray(d.expertise) ? d.expertise.join(', ') : '',
            availableResources: Array.isArray(d.availableResources) ? d.availableResources : [],
            website: d.website || '',
            size: d.size || '11-50',
            location: {
              address: d.location?.address || '',
              city: d.location?.city || '',
              district: d.location?.district || '',
              state: d.location?.state || '',
              country: d.location?.country || 'India'
            }
          });
        }
      } catch (err) {
        // 404 is expected when industry hasn't created a profile yet
        if (err.response?.status !== 404) {
          setError(err.response?.data?.message || 'Failed to load profile');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleLocationChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      location: { ...prev.location, [e.target.name]: e.target.value }
    }));
  };

  const toggleResource = (resource) => {
    setFormData((prev) => {
      const exists = prev.availableResources.includes(resource);
      return {
        ...prev,
        availableResources: exists
          ? prev.availableResources.filter((r) => r !== resource)
          : [...prev.availableResources, resource]
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSaving(true);

    try {
      const expertise = formData.expertiseText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        companyName: formData.companyName,
        category: formData.category,
        description: formData.description,
        expertise,
        availableResources: formData.availableResources,
        website: formData.website,
        size: formData.size,
        location: formData.location
      };

      const res = await api.post('/industry/profile', payload);
      if (res.data?.success) {
        setSuccessMsg('Industry profile saved successfully.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save industry profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="genesis-card p-8 text-center text-gray-500">
        Loading industry profile...
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
          <Building2 className="w-6 h-6" />
        </div>
        <div>
          <h1 className="genesis-text-headline text-gray-900">Company Profile</h1>
          <p className="text-sm text-gray-500">
            Manage your organization details, expertise areas, and available support resources.
          </p>
        </div>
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

      <form onSubmit={handleSubmit} className="genesis-card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Company / Organization Name *
            </label>
            <input
              type="text"
              name="companyName"
              required
              value={formData.companyName}
              onChange={handleChange}
              className="genesis-input"
              placeholder="e.g., GreenTech Solutions Pvt Ltd"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Industry Sector / Category *
            </label>
            <input
              type="text"
              name="category"
              required
              value={formData.category}
              onChange={handleChange}
              className="genesis-input"
              placeholder="e.g., Clean Water & Environment"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Company Size
            </label>
            <select
              name="size"
              value={formData.size}
              onChange={handleChange}
              className="genesis-input"
            >
              {['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'].map((sz) => (
                <option key={sz} value={sz}>
                  {sz} employees
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Website URL
            </label>
            <input
              type="url"
              name="website"
              value={formData.website}
              onChange={handleChange}
              className="genesis-input"
              placeholder="https://example.com"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            About the Organization
          </label>
          <textarea
            name="description"
            rows={3}
            maxLength={500}
            value={formData.description}
            onChange={handleChange}
            className="genesis-input"
            placeholder="Briefly describe your organization's mission and CSR/R&D focus..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Areas of Expertise (comma-separated)
          </label>
          <input
            type="text"
            name="expertiseText"
            value={formData.expertiseText}
            onChange={handleChange}
            className="genesis-input"
            placeholder="e.g., Water Filtration, IoT Sensors, Solar Microgrids"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Available Resources to Offer
          </label>
          <div className="flex flex-wrap gap-2">
            {RESOURCE_OPTIONS.map((resOpt) => {
              const selected = formData.availableResources.includes(resOpt);
              return (
                <button
                  key={resOpt}
                  type="button"
                  onClick={() => toggleResource(resOpt)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    selected
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {resOpt}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-gray-100">
          <h3 className="text-sm font-semibold text-gray-800 mb-3">Location</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              name="address"
              value={formData.location.address}
              onChange={handleLocationChange}
              className="genesis-input sm:col-span-2"
              placeholder="Street / Industrial Area Address"
            />
            <input
              type="text"
              name="city"
              value={formData.location.city}
              onChange={handleLocationChange}
              className="genesis-input"
              placeholder="City"
            />
            <input
              type="text"
              name="district"
              value={formData.location.district}
              onChange={handleLocationChange}
              className="genesis-input"
              placeholder="District"
            />
            <input
              type="text"
              name="state"
              value={formData.location.state}
              onChange={handleLocationChange}
              className="genesis-input"
              placeholder="State"
            />
            <input
              type="text"
              name="country"
              value={formData.location.country}
              onChange={handleLocationChange}
              className="genesis-input"
              placeholder="Country"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          {!isVerified && (
            <span className="text-xs text-amber-700">
              Saving is enabled once your account is verified by Admin.
            </span>
          )}
          <button
            type="submit"
            disabled={saving || !isVerified}
            className="genesis-btn-primary gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default IndustryProfile;
