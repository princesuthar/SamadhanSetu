
import React, { useEffect, useState } from 'react';
import api from '../../services/api';


const MyChallenges = () => {
  const [challenges, setChallenges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchChallenges = async () => {
      try {
        const response = await api.get('/challenges');
        setChallenges(response.data.data || []);
      } catch (err) {
        setError(
          err.response?.data?.message || 'Unable to load your challenges.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchChallenges();
  }, []);

  const formatStatus = (status) =>
    status.replace(/_/g, ' ').replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">
        My Challenges
      </h1>

      <p className="text-gray-600 mb-6">
        View and track the challenges you have submitted.
      </p>

      {loading && <p>Loading your challenges...</p>}

      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg">
          {error}
        </div>
      )}

      {!loading && !error && challenges.length === 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          You have not submitted any challenges yet.
        </div>
      )}

      {!loading && !error && challenges.length > 0 && (
        <div className="space-y-4">
          {challenges.map((challenge) => (
            <div
              key={challenge._id}
              className="bg-white rounded-lg shadow p-5 border"
            >
              <div className="flex flex-col sm:flex-row sm:justify-between gap-3">
                <div>
                 <h2 className="text-lg font-semibold">
  {challenge.title}
</h2>

<button
  onClick={() =>
    window.location.assign(`/citizen/challenges/${challenge._id}`)
  }
  className="mt-2 text-sm text-indigo-600 font-medium hover:underline"
>
  View Details →
</button>
                  <p className="text-sm text-gray-500 mt-1">
                    {challenge.category} • {challenge.district},{' '}
                    {challenge.state}
                  </p>
                </div>

                <span className="text-sm font-medium bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full h-fit">
                  {formatStatus(challenge.status)}
                </span>
              </div>

              <p className="text-gray-600 mt-3">
                {challenge.description}
              </p>

              <p className="text-xs text-gray-400 mt-4">
                Submitted:{' '}
                {new Date(challenge.createdAt).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyChallenges;
