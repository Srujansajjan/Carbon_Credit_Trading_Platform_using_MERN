import { useState, useEffect } from 'react';
import API from '../utils/api';
import toast from 'react-hot-toast';
import { HiUsers, HiUser, HiOfficeBuilding, HiShieldCheck } from 'react-icons/hi';

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const { data } = await API.get('/admin/users');
      setUsers(data);
    } catch (error) {
      toast.error('Failed to load users');
    }
    setLoading(false);
  };

  const filtered = users.filter((u) => filter === 'all' || u.role === filter);

  const roleIcon = (role) => {
    switch (role) {
      case 'farmer': return <HiUser className="h-5 w-5 text-green-600" />;
      case 'company': return <HiOfficeBuilding className="h-5 w-5 text-blue-600" />;
      case 'admin': return <HiShieldCheck className="h-5 w-5 text-purple-600" />;
      default: return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">User Management</h1>
        <p className="text-gray-600 mb-6">Manage all registered users</p>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            <p className="text-sm text-gray-500">Total Users</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <p className="text-2xl font-bold text-green-700">{users.filter((u) => u.role === 'farmer').length}</p>
            <p className="text-sm text-gray-500">Farmers</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <p className="text-2xl font-bold text-blue-700">{users.filter((u) => u.role === 'company').length}</p>
            <p className="text-sm text-gray-500">Companies</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4 text-center">
            <p className="text-2xl font-bold text-purple-700">{users.filter((u) => u.role === 'admin').length}</p>
            <p className="text-sm text-gray-500">Admins</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6">
          {['all', 'farmer', 'company', 'admin'].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition ${
                filter === f ? 'bg-teal-600 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}>
              {f === 'farmer' ? 'Farmers' : f === 'company' ? 'Companies' : f === 'admin' ? 'Admins' : 'All'}
            </button>
          ))}
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">User</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Role</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Email</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Credits</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Sold</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Bought</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Joined</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {roleIcon(u.role)}
                        <div>
                          <p className="font-medium text-gray-900">{u.name}</p>
                          {u.companyName && <p className="text-xs text-gray-500">{u.companyName}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                        u.role === 'farmer' ? 'bg-green-100 text-green-800' :
                        u.role === 'company' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                      }`}>{u.role}</span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{u.email}</td>
                    <td className="py-3 px-4 font-semibold text-gray-900">{u.walletCredits}</td>
                    <td className="py-3 px-4 text-gray-600">{u.creditsSold}</td>
                    <td className="py-3 px-4 text-gray-600">{u.creditsBought}</td>
                    <td className="py-3 px-4 text-gray-600">{new Date(u.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminUsers;
