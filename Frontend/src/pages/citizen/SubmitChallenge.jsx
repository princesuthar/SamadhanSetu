
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, X, ArrowLeft } from 'lucide-react';
import api from '../../services/api';

const CATEGORIES = [
  'Water',
  'Waste Management',
  'Agriculture',
  'Education',
  'Healthcare',
  'Environment',
  'Electricity',
  'Roads and Transport',
  'Rural Development'
];

const SubmitChallenge = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    state: '',
    district: '',
    villageOrCity: '',
    location: ''
  });

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFiles = (e) => {
    const selectedFiles = Array.from(e.target.files);

    if (files.length + selectedFiles.length > 5) {
      setError('You can upload a maximum of 5 files.');
      e.target.value = '';
      return;
    }

    setFiles((prev) => [...prev, ...selectedFiles]);
    setError('');
    e.target.value = '';
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const data = new FormData();

    Object.entries(formData).forEach(([key, value]) => {
      data.append(key, value);
    });

    files.forEach((file) => {
      data.append('images', file);
    });

    try {
      setLoading(true);

      const response = await api.post('/challenges', data);

      if (response.data.success) {
        setSuccess('Your challenge has been submitted successfully!');

        setTimeout(() => {
          navigate('/citizen/challenges');
        }, 1200);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to submit challenge. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full border border-[#E8E8EC] rounded-md px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500';

  return (
    <div className="max-w-3xl mx-auto">
      <button
        type="button"
        onClick={() => navigate('/dashboard/citizen')}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-indigo-600 mb-5"
      >
        <ArrowLeft size={16} />
        Back to Dashboard
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Submit a Challenge
        </h1>
        <p className="text-sm text-gray-500 mt-2">
          Describe a problem in your community that needs attention.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E8E8EC] rounded-xl p-6 space-y-5"
      >
        {error && (
          <div className="bg-red-50 text-red-700 border border-red-200 rounded-md p-3 text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 text-green-700 border border-green-200 rounded-md p-3 text-sm">
            {success}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-2">
            Challenge Title *
          </label>
          <input
            name="title"
            value={formData.title}
            onChange={handleChange}
            minLength={5}
            maxLength={150}
            required
            placeholder="Example: Water shortage in my area"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Description *
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            minLength={20}
            maxLength={2000}
            rows={5}
            required
            placeholder="Explain the problem and how it affects your community..."
            className={inputClass}
          />
          <p className="text-xs text-gray-400 mt-1">
            {formData.description.length}/2000 characters
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Category *
          </label>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
            className={inputClass}
          >
            <option value="">Select a category</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              State *
            </label>
            <input
              name="state"
              value={formData.state}
              onChange={handleChange}
              required
              placeholder="Enter state"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              District *
            </label>
            <input
              name="district"
              value={formData.district}
              onChange={handleChange}
              required
              placeholder="Enter district"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Village / City *
          </label>
          <input
            name="villageOrCity"
            value={formData.villageOrCity}
            onChange={handleChange}
            required
            placeholder="Enter village or city"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Additional Location Details
          </label>
          <input
            name="location"
            value={formData.location}
            onChange={handleChange}
            maxLength={300}
            placeholder="Landmark, area or street (optional)"
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Attach Images / PDFs (Optional)
          </label>

          <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-lg p-6 cursor-pointer hover:border-indigo-400">
            <Upload className="text-indigo-500 mb-2" size={24} />
            <span className="text-sm text-gray-600">
              Click to upload files
            </span>
            <span className="text-xs text-gray-400 mt-1">
              JPG, PNG, WEBP or PDF — Maximum 5 files
            </span>

            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              multiple
              onChange={handleFiles}
              className="hidden"
            />
          </label>

          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="flex items-center justify-between bg-gray-50 rounded-md p-2 mt-2"
            >
              <span className="text-sm text-gray-600 truncate">
                {file.name}
              </span>
              <button
                type="button"
                onClick={() => removeFile(index)}
                className="text-red-500 p-1"
                aria-label={`Remove ${file.name}`}
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-md py-3 transition-colors"
        >
          {loading ? 'Submitting...' : 'Submit Challenge'}
        </button>
      </form>
    </div>
  );
};

export default SubmitChallenge;
