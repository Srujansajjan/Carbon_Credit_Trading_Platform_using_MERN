import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';
import toast from 'react-hot-toast';
import { HiCurrencyDollar, HiGlobe, HiTrendingUp, HiShoppingCart, HiClipboardList, HiChartBar } from 'react-icons/hi';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, subRes, txRes] = await Promise.all([
        API.get('/analytics/user'),
        user.role === 'farmer' ? API.get('/land/my-submissions') : Promise.resolve({ data: [] }),
        API.get('/transactions/my-transactions'),
      ]);
      setStats(statsRes.data);
      setSubmissions(subRes.data.slice(0, 5));
      setTransactions(txRes.data.slice(0, 5));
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

  const statCards = user.role === 'farmer'
    ? [
        { label: 'Wallet Credits', value: stats?.walletCredits || 0, icon: HiCurrencyDollar, color: 'teal' },
        { label: 'Total Submissions', value: stats?.totalSubmissions || 0, icon: HiClipboardList, color: 'blue' },
        { label: 'Approved', value: stats?.approvedSubmissions || 0, icon: HiGlobe, color: 'green' },
        { label: 'Trees Planted', value: stats?.totalTrees || 0, icon: HiTrendingUp, color: 'emerald' },
        { label: 'Credits Earned', value: stats?.totalCreditsEarned || 0, icon: HiChartBar, color: 'purple' },
        { label: 'Credits Sold', value: stats?.creditsSold || 0, icon: HiShoppingCart, color: 'orange' },
      ]
    : [
        { label: 'Wallet Credits', value: stats?.walletCredits || 0, icon: HiCurrencyDollar, color: 'teal' },
        { label: 'Credits Bought', value: stats?.creditsBought || 0, icon: HiShoppingCart, color: 'blue' },
        { label: 'CO2 Offset (kg)', value: stats?.totalCO2Offset || 0, icon: HiGlobe, color: 'green' },
        { label: 'Transactions', value: transactions.length, icon: HiChartBar, color: 'purple' },
      ];

  const colorMap = {
    teal: 'bg-teal-50 text-teal-700',
    blue: 'bg-blue-50 text-blue-700',
    green: 'bg-green-50 text-green-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    purple: 'bg-purple-50 text-purple-700',
    orange: 'bg-orange-50 text-orange-700',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user.name}</h1>
          <p className="text-gray-600 mt-1">
            {user.role === 'farmer' ? 'Manage your plantations and carbon credits' : 'Track your carbon offset and credit purchases'}
          </p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          {statCards.map((card, idx) => (
            <div key={idx} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className={`inline-flex p-2 rounded-lg mb-2 ${colorMap[card.color]}`}>
                <card.icon className="h-5 w-5" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{card.value.toLocaleString()}</p>
              <p className="text-xs text-gray-500 mt-1">{card.label}</p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {user.role === 'farmer' && (
            <Link to="/land-registration" className="bg-teal-600 text-white rounded-xl p-5 hover:bg-teal-700 transition">
              <HiGlobe className="h-8 w-8 mb-2 opacity-80" />
              <h3 className="font-semibold">Register Land</h3>
              <p className="text-sm text-teal-100 mt-1">Submit new plantation for verification</p>
            </Link>
          )}
          <Link to="/marketplace" className="bg-emerald-600 text-white rounded-xl p-5 hover:bg-emerald-700 transition">
            <HiShoppingCart className="h-8 w-8 mb-2 opacity-80" />
            <h3 className="font-semibold">Marketplace</h3>
            <p className="text-sm text-emerald-100 mt-1">{user.role === 'farmer' ? 'Sell your carbon credits' : 'Browse and buy carbon credits'}</p>
          </Link>
          <Link to="/wallet" className="bg-blue-600 text-white rounded-xl p-5 hover:bg-blue-700 transition">
            <HiCurrencyDollar className="h-8 w-8 mb-2 opacity-80" />
            <h3 className="font-semibold">My Wallet</h3>
            <p className="text-sm text-blue-100 mt-1">View credits and transaction history</p>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Submissions (Farmer Only) */}
          {user.role === 'farmer' && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Recent Submissions</h2>
                <Link to="/land-registration" className="text-sm text-teal-600 hover:underline">View All</Link>
              </div>
              {submissions.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-6">No submissions yet</p>
              ) : (
                <div className="space-y-3">
                  {submissions.map((sub) => (
                    <div key={sub._id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{sub.landTitle}</p>
                        <p className="text-xs text-gray-500">{sub.numberOfTrees} trees - {sub.treeType}</p>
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
          )}

          {/* Recent Transactions */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Recent Transactions</h2>
              <Link to="/wallet" className="text-sm text-teal-600 hover:underline">View All</Link>
            </div>
            {transactions.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-6">No transactions yet</p>
            ) : (
              <div className="space-y-3">
                {transactions.map((tx) => (
                  <div key={tx._id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {tx.buyerId?._id === user._id ? 'Bought' : 'Sold'} {tx.creditsTransferred} credits
                      </p>
                      <p className="text-xs text-gray-500">
                        {tx.buyerId?._id === user._id ? `From ${tx.sellerId?.name}` : `To ${tx.buyerId?.name}`}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-gray-900">${tx.totalPrice}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
