
import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../services/api';

const ChallengeDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchChallenge = async () => {
      try {
        const response = await api.get(`/challenges/${id}`);
        setChallenge(response.data.data);
      } catch (err) {
        setError(
          err.response?.data?.message || 'Unable to load challenge details.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchChallenge();
  }, [id]);

  const formatStatus = (status) =>
    status.replace(/_/g, ' ').replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );

  if (loading) {
    return <div className="p-6">Loading challenge details...</div>;
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => navigate('/citizen/challenges')}
          className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg"
        >
          Back to My Challenges
        </button>
      </div>
    );
  }

  if (!challenge) return null;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <button
        onClick={() => navigate('/citizen/challenges')}
        className="text-indigo-600 font-medium mb-5"
      >
        ← Back to My Challenges
      </button>

      <div className="bg-white rounded-xl shadow p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {challenge.title}
          </h1>

          <div className="flex flex-wrap gap-3 mt-3">
            <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-sm">
              {challenge.category}
            </span>

            <span className="bg-green-50 text-green-700 px-3 py-1 rounded-full text-sm">
              {formatStatus(challenge.status)}
            </span>

            <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm">
              Priority: {challenge.priority}
            </span>
          </div>
        </div>

        <section>
          <h2 className="font-semibold text-lg mb-2">Description</h2>
          <p className="text-gray-600 whitespace-pre-wrap">
            {challenge.description}
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-lg mb-2">Location</h2>
          <p className="text-gray-600">
            {challenge.villageOrCity}, {challenge.district},{' '}
            {challenge.state}
          </p>
          {challenge.location && (
            <p className="text-gray-500 mt-1">
              Landmark: {challenge.location}
            </p>
          )}
        </section>

        <section>
          <h2 className="font-semibold text-lg mb-2">Submission Details</h2>
          <p className="text-gray-600">
            Submitted: {new Date(challenge.createdAt).toLocaleString()}
          </p>
          <p className="text-gray-600">
            Last Updated: {new Date(challenge.updatedAt).toLocaleString()}
          </p>
        </section>

        {challenge.images?.length > 0 && (
          <section>
            <h2 className="font-semibold text-lg mb-3">
              Uploaded Files
            </h2>

            
<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
  {challenge.images.map((file, index) => {
    const isPdf =
      file.resourceType === 'raw' ||
      file.originalName?.toLowerCase().endsWith('.pdf');

    return (
      <div
        key={file.publicId || index}
        className="border rounded-lg p-3 space-y-3"
      >
        <p className="font-medium text-gray-800">
          {file.originalName || `Uploaded file ${index + 1}`}
        </p>

        {isPdf ? (
          <iframe
            src={file.url}
            title={file.originalName || 'PDF preview'}
            className="w-full h-96 rounded-lg border"
          />
        ) : (
          <img
            src={file.url}
            alt={file.originalName || 'Uploaded image'}
            className="w-full h-64 object-contain rounded-lg bg-gray-50"
          />
        )}

        <a
          href={file.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block text-sm text-indigo-600 font-medium hover:underline"
        >
          Open / Download attachment
        </a>
      </div>
    );
  })}
</div>

          </section>
        )}

        {challenge.requiredExpertise?.length > 0 && (
          <section>
            <h2 className="font-semibold text-lg mb-2">
              Required Expertise
            </h2>
            <div className="flex flex-wrap gap-2">
              {challenge.requiredExpertise.map((item) => (
                <span
                  key={item}
                  className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-sm"
                >
                  {item}
                </span>
              ))}
            </div>
          </section>
        )}

        {challenge.adminRemarks && (
          <section className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h2 className="font-semibold mb-2">Admin Remarks</h2>
            <p className="text-gray-700 whitespace-pre-wrap">
              {challenge.adminRemarks}
            </p>
          </section>
        )}

        <section>
          <h2 className="font-semibold text-lg mb-4">
            Challenge Status History
          </h2>

          {challenge.statusHistory?.length > 0 ? (
            <div className="space-y-4">
              {challenge.statusHistory.map((item, index) => (
                <div
                  key={`${item.status}-${item.changedAt}-${index}`}
                  className="border-l-4 border-indigo-500 pl-4 pb-2"
                >
                  <h3 className="font-semibold text-gray-900">
                    {formatStatus(item.status)}
                  </h3>

                  <p className="text-sm text-gray-500 mt-1">
                    {new Date(item.changedAt).toLocaleString()}
                  </p>

                  {item.remarks && (
                    <p className="text-gray-600 mt-1">
                      {item.remarks}
                    </p>
                  )}

                  {item.changedBy && (
                    <p className="text-xs text-gray-400 mt-1">
                      Updated by: {item.changedBy.name}
                      {item.changedBy.role
                        ? ` (${item.changedBy.role})`
                        : ''}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">
              No status history available.
            </p>
          )}
        </section>
      </div>
    </div>
  );
};

export default ChallengeDetails;
