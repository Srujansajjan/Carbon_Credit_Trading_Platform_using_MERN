import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';
import toast from 'react-hot-toast';
import { HiGlobe, HiUsers, HiCurrencyDollar, HiTrendingUp, HiChartBar, HiShoppingCart } from 'react-icons/hi';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement,
  ArcElement, Tooltip, Legend, Filler,
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Tooltip, Legend, Filler);

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const Analytics = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [userStats, setUserStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const promises = [API.get('/analytics/user')];
      if (user.role === 'admin') promises.push(API.get('/analytics'));
      const results = await Promise.all(promises);
      setUserStats(results[0].data);
      if (results[1]) setData(results[1].data);
    } catch (error) {
      toast.error('Failed to load analytics');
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

  // Admin view
  if (user.role === 'admin' && data) {
    const monthlyTreeData = {
      labels: data.monthlySubmissions?.map((m) => months[m._id - 1]) || [],
      datasets: [{
        label: 'Trees Planted',
        data: data.monthlySubmissions?.map((m) => m.trees) || [],
        backgroundColor: 'rgba(13, 148, 136, 0.8)',
        borderRadius: 6,
      }],
    };

    const monthlyTxData = {
      labels: data.monthlyTransactions?.map((m) => months[m._id - 1]) || [],
      datasets: [
        {
          label: 'Credits Traded',
          data: data.monthlyTransactions?.map((m) => m.credits) || [],
          borderColor: '#0d9488',
          backgroundColor: 'rgba(13, 148, 136, 0.1)',
          fill: true,
          tension: 0.4,
        },
        {
          label: 'Transaction Value ($)',
          data: data.monthlyTransactions?.map((m) => m.value) || [],
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          fill: true,
          tension: 0.4,
        },
      ],
    };

    const statusData = {
      labels: ['Approved', 'Pending', 'Rejected'],
      datasets: [{
        data: [data.approvedSubmissions, data.pendingSubmissions, data.rejectedSubmissions],
        backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
        borderWidth: 0,
      }],
    };

    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Platform Analytics</h1>
          <p className="text-gray-600 mb-8">Comprehensive platform statistics and insights</p>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
            {[
              { label: 'Total Users', value: data.totalUsers, icon: HiUsers, color: 'bg-blue-50 text-blue-700' },
              { label: 'Farmers', value: data.totalFarmers, icon: HiUsers, color: 'bg-green-50 text-green-700' },
              { label: 'Companies', value: data.totalCompanies, icon: HiUsers, color: 'bg-purple-50 text-purple-700' },
              { label: 'Trees Planted', value: data.totalTreesPlanted, icon: HiGlobe, color: 'bg-emerald-50 text-emerald-700' },
              { label: 'Credits Issued', value: data.totalCreditsIssued, icon: HiCurrencyDollar, color: 'bg-teal-50 text-teal-700' },
              { label: 'CO2 Absorbed', value: `${(data.totalCO2Absorbed / 1000).toFixed(1)}t`, icon: HiTrendingUp, color: 'bg-cyan-50 text-cyan-700' },
              { label: 'Transactions', value: data.totalTransactions, icon: HiChartBar, color: 'bg-amber-50 text-amber-700' },
              { label: 'Market Value', value: `$${data.totalMarketValue}`, icon: HiShoppingCart, color: 'bg-orange-50 text-orange-700' },
              { label: 'Active Listings', value: data.activeListings, icon: HiShoppingCart, color: 'bg-indigo-50 text-indigo-700' },
              { label: 'Land Area', value: `${data.totalLandArea}ac`, icon: HiGlobe, color: 'bg-lime-50 text-lime-700' },
              { label: 'Submissions', value: data.totalSubmissions, icon: HiChartBar, color: 'bg-rose-50 text-rose-700' },
              { label: 'Pending', value: data.pendingSubmissions, icon: HiChartBar, color: 'bg-yellow-50 text-yellow-700' },
            ].map((s, i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-200 p-4">
                <div className={`inline-flex p-2 rounded-lg mb-2 ${s.color}`}>
                  <s.icon className="h-5 w-5" />
                </div>
                <p className="text-xl font-bold text-gray-900">{typeof s.value === 'number' ? s.value.toLocaleString() : s.value}</p>
                <p className="text-xs text-gray-500 mt-1">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Trees Planted</h3>
              <Bar data={monthlyTreeData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Trading Activity</h3>
              <Line data={monthlyTxData} options={{ responsive: true, plugins: { legend: { position: 'bottom' } } }} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Submission Status</h3>
              <div className="max-w-[220px] mx-auto">
                <Doughnut data={statusData} options={{ responsive: true, cutout: '60%', plugins: { legend: { position: 'bottom', labels: { usePointStyle: true } } } }} />
              </div>
            </div>
            <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Key Metrics</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500">Avg Credits per Submission</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {data.approvedSubmissions > 0 ? Math.round(data.totalCreditsIssued / data.approvedSubmissions) : 0}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500">Avg Transaction Value</p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${data.totalTransactions > 0 ? Math.round(data.totalMarketValue / data.totalTransactions) : 0}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500">Approval Rate</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {data.totalSubmissions > 0 ? Math.round((data.approvedSubmissions / data.totalSubmissions) * 100) : 0}%
                  </p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-500">Avg Trees per Submission</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {data.approvedSubmissions > 0 ? Math.round(data.totalTreesPlanted / data.approvedSubmissions) : 0}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // User view
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">My Analytics</h1>
        <p className="text-gray-600 mb-8">Your personal carbon credit statistics</p>

        {userStats && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                { label: 'Wallet Credits', value: userStats.walletCredits, color: 'bg-teal-50 text-teal-700' },
                { label: 'Credits Earned', value: userStats.totalCreditsEarned, color: 'bg-green-50 text-green-700' },
                { label: 'Credits Sold', value: userStats.creditsSold, color: 'bg-amber-50 text-amber-700' },
                { label: 'Credits Bought', value: userStats.creditsBought, color: 'bg-blue-50 text-blue-700' },
                { label: 'Trees Planted', value: userStats.totalTrees, color: 'bg-emerald-50 text-emerald-700' },
                { label: 'Submissions', value: userStats.totalSubmissions, color: 'bg-purple-50 text-purple-700' },
                { label: 'Approved', value: userStats.approvedSubmissions, color: 'bg-lime-50 text-lime-700' },
                { label: 'CO2 Offset (kg)', value: userStats.totalCO2Offset, color: 'bg-cyan-50 text-cyan-700' },
              ].map((s, i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-200 p-4">
                  <div className={`inline-flex p-2 rounded-lg mb-2 ${s.color}`}>
                    <HiChartBar className="h-5 w-5" />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{(s.value || 0).toLocaleString()}</p>
                  <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Environmental Impact</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                <div className="bg-green-50 rounded-xl p-6">
                  <HiGlobe className="h-12 w-12 text-green-600 mx-auto mb-2" />
                  <p className="text-3xl font-bold text-green-700">{(userStats.totalTrees || 0).toLocaleString()}</p>
                  <p className="text-sm text-green-600">Trees Planted</p>
                </div>
                <div className="bg-teal-50 rounded-xl p-6">
                  <HiTrendingUp className="h-12 w-12 text-teal-600 mx-auto mb-2" />
                  <p className="text-3xl font-bold text-teal-700">{((userStats.totalCO2Offset || 0) / 1000).toFixed(1)}</p>
                  <p className="text-sm text-teal-600">Tons of CO2 Offset</p>
                </div>
                <div className="bg-emerald-50 rounded-xl p-6">
                  <HiCurrencyDollar className="h-12 w-12 text-emerald-600 mx-auto mb-2" />
                  <p className="text-3xl font-bold text-emerald-700">{(userStats.totalCreditsEarned || 0).toLocaleString()}</p>
                  <p className="text-sm text-emerald-600">Credits Generated</p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Analytics;
