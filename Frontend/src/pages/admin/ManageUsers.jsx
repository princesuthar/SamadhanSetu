import React, { useEffect, useState, useCallback } from 'react';
import { Users, Search, CheckCircle, Ban, RotateCcw, AlertCircle, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/users', {
        params: {
          role: roleFilter,
          accountStatus: statusFilter,
          search: search.trim() || undefined
        }
      });
      if (res.data?.success) {
        setUsers(res.data.data || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, statusFilter, search]);

  useEffect(() => {
    fetchUsers();
  }, [roleFilter, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsers();
  };

  const handleAction = async (userId, action) => {
    setActingId(userId);
    setError('');
    setFeedback('');
    try {
      const res = await api.put(`/admin/users/${userId}/${action}`);
      if (res.data?.success) {
        const updated = res.data.data;
        setUsers((prev) =>
          prev.map((u) =>
            u._id === userId ? { ...u, accountStatus: updated.accountStatus } : u
          )
        );
        setFeedback(`User "${updated.name}" is now ${updated.accountStatus}.`);
      }
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${action} user.`);
    } finally {
      setActingId(null);
    }
  };

  const statusPill = {
    verified: 'bg-emerald-100 text-emerald-800',
    pending: 'bg-amber-100 text-amber-800',
    suspended: 'bg-red-100 text-red-800'
  };

  const rolePill = {
    citizen: 'bg-emerald-50 text-emerald-700',
    university: 'bg-indigo-50 text-indigo-700',
    industry: 'bg-purple-50 text-purple-700',
    admin: 'bg-rose-50 text-rose-700'
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="genesis-text-headline text-gray-900">Manage Users</h1>
            <p className="text-sm text-gray-500">
              Verify university and industry accounts, or manage user access across the platform.
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="genesis-card p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="genesis-input pl-9 py-2 text-sm"
            />
          </div>
          <button type="submit" className="genesis-btn-secondary text-sm">
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-3">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="genesis-input w-auto py-2 text-sm"
          >
            <option value="all">All Roles</option>
            <option value="university">University</option>
            <option value="industry">Industry</option>
            <option value="citizen">Citizen</option>
            <option value="admin">Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="genesis-input w-auto py-2 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-center gap-2 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-2 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="genesis-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  User
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Role
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Contact
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Status
                </th>
                <th className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-gray-500">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-gray-500">
                    No users match the selected filters.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u._id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">{u.name}</p>
                      <p className="text-xs text-gray-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                          rolePill[u.role] || 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-600">
                      <p>{u.contact?.phone || '—'}</p>
                      <p className="text-gray-400 truncate max-w-[180px]">
                        {u.contact?.address || ''}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          statusPill[u.accountStatus] || 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {u.accountStatus}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {u.role === 'admin' ? (
                        <span className="text-xs text-gray-400 italic">Protected</span>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          {u.accountStatus === 'pending' && (
                            <button
                              type="button"
                              disabled={actingId === u._id}
                              onClick={() => handleAction(u._id, 'verify')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              Verify
                            </button>
                          )}
                          {u.accountStatus === 'suspended' && (
                            <button
                              type="button"
                              disabled={actingId === u._id}
                              onClick={() => handleAction(u._id, 'reactivate')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Reactivate
                            </button>
                          )}
                          {u.accountStatus !== 'suspended' && (
                            <button
                              type="button"
                              disabled={actingId === u._id}
                              onClick={() => handleAction(u._id, 'suspend')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              Suspend
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ManageUsers;
