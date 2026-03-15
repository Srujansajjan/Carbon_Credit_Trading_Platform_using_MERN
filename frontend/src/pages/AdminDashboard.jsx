import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API from '../utils/api';
import toast from 'react-hot-toast';
import { HiUsers, HiClipboardList, HiShieldCheck, HiCurrencyDollar, HiChartBar, HiGlobe, HiEye, HiExclamation } from 'react-icons/hi';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [recentSubmissions, setRecentSubmissions] = useState([]);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [analyticsRes, subsRes, txRes] = await Promise.all([
        API.get('/analytics'),
        API.get('/admin/submissions'),
        API.get('/admin/transactions'),
      ]);
      setData(analyticsRes.data);
      setRecentSubmissions(subsRes.data.slice(0, 5));
      setRecentTransactions(txRes.data.slice(0, 5));
    } catch (error) {
      toast.error('Failed to load dashboard data');
    }
    setLoading(false);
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
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-1">Government Carbon Credit Regulation Panel</p>
        </div>

        {data && (
          <>
            {/* Alert for pending */}
            {data.pendingSubmissions > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 flex items-center gap-3">
                <HiExclamation className="h-6 w-6 text-yellow-600 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-yellow-800">
                    {data.pendingSubmissions} submission{data.pendingSubmissions > 1 ? 's' : ''} awaiting verification
                  </p>
                </div>
                <Link to="/admin/submissions" className="px-3 py-1.5 bg-yellow-600 text-white text-sm font-medium rounded-lg hover:bg-yellow-700 transition">
                  Review Now
                </Link>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
              {[
                { label: 'Total Users', value: data.totalUsers, icon: HiUsers, color: 'bg-blue-50 text-blue-700' },
                { label: 'Pending Reviews', value: data.pendingSubmissions, icon: HiClipboardList, color: 'bg-yellow-50 text-yellow-700' },
                { label: 'Approved', value: data.approvedSubmissions, icon: HiShieldCheck, color: 'bg-green-50 text-green-700' },
                { label: 'Credits Issued', value: data.totalCreditsIssued, icon: HiCurrencyDollar, color: 'bg-teal-50 text-teal-700' },
                { label: 'Total Trades', value: data.totalTransactions, icon: HiChartBar, color: 'bg-purple-50 text-purple-700' },
                { label: 'Trees Planted', value: data.totalTreesPlanted, icon: HiGlobe, color: 'bg-emerald-50 text-emerald-700' },
              ].map((s, i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-200 p-4">
                  <div className={`inline-flex p-2 rounded-lg mb-2 ${s.color}`}>
                    <s.icon className="h-5 w-5" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{(s.value || 0).toLocaleString()}</p>
                  <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-8">
              <Link to="/admin/submissions" className="bg-teal-600 text-white rounded-xl p-5 hover:bg-teal-700 transition">
                <HiClipboardList className="h-8 w-8 opacity-80 mb-2" />
                <h3 className="font-semibold">Review Submissions</h3>
                <p className="text-sm text-teal-100 mt-1">Verify plantation requests</p>
              </Link>
              <Link to="/admin/users" className="bg-blue-600 text-white rounded-xl p-5 hover:bg-blue-700 transition">
                <HiUsers className="h-8 w-8 opacity-80 mb-2" />
                <h3 className="font-semibold">Manage Users</h3>
                <p className="text-sm text-blue-100 mt-1">View all registered users</p>
              </Link>
              <Link to="/analytics" className="bg-purple-600 text-white rounded-xl p-5 hover:bg-purple-700 transition">
                <HiChartBar className="h-8 w-8 opacity-80 mb-2" />
                <h3 className="font-semibold">Analytics</h3>
                <p className="text-sm text-purple-100 mt-1">Platform statistics</p>
              </Link>
              <Link to="/marketplace" className="bg-emerald-600 text-white rounded-xl p-5 hover:bg-emerald-700 transition">
                <HiCurrencyDollar className="h-8 w-8 opacity-80 mb-2" />
                <h3 className="font-semibold">Marketplace</h3>
                <p className="text-sm text-emerald-100 mt-1">Monitor trading activity</p>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Submissions */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">Recent Submissions</h2>
                  <Link to="/admin/submissions" className="text-sm text-teal-600 hover:underline">View All</Link>
                </div>
                {recentSubmissions.length === 0 ? (
                  <p className="text-gray-500 text-sm text-center py-6">No submissions</p>
                ) : (
                  <div className="space-y-3">
                    {recentSubmissions.map((sub) => (
                      <div key={sub._id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{sub.landTitle}</p>
                          <p className="text-xs text-gray-500">{sub.userId?.name} - {sub.numberOfTrees} trees</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                          sub.verificationStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          sub.verificationStatus === 'approved' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>{sub.verificationStatus}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Transactions */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">Recent Transactions</h2>
                  <Link to="/analytics" className="text-sm text-teal-600 hover:underline">View All</Link>
                </div>
                {recentTransactions.length === 0 ? (
                  <p className="text-gray-500 text-sm text-center py-6">No transactions</p>
                ) : (
                  <div className="space-y-3">
                    {recentTransactions.map((tx) => (
                      <div key={tx._id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{tx.creditsTransferred} credits traded</p>
                          <p className="text-xs text-gray-500">{tx.buyerId?.name || tx.buyerId?.companyName} from {tx.sellerId?.name}</p>
                        </div>
                        <p className="text-sm font-semibold text-gray-900">${tx.totalPrice}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
