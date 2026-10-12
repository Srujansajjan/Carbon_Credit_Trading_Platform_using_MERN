import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';
import toast from 'react-hot-toast';
import {
  HiCurrencyDollar,
  HiGlobe,
  HiTrendingUp,
  HiShoppingCart,
  HiClipboardList,
  HiChartBar,
  HiShieldCheck,
  HiClock,
  HiInformationCircle,
  HiRefresh
} from 'react-icons/hi';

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
      setSubmissions(subRes.data.slice(0, 6));
      setTransactions(txRes.data.slice(0, 6));
    } catch (error) {
      toast.error('Failed to load dashboard data');
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
          <p className="text-gray-500 font-medium">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  const isFarmer = user.role === 'farmer';

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Welcome back, {user.name}
            </h1>
            <p className="text-gray-600 text-sm mt-1">
              {isFarmer
                ? 'Landowner Carbon Registry & Plantation Sequestration Management'
                : 'Corporate Carbon Offset & Credit Portfolio Management'}
            </p>
          </div>
          <button
            onClick={fetchData}
            className="p-2.5 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition self-start"
            title="Refresh"
          >
            <HiRefresh className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Regulatory Distinction Callout for Landowners */}
        {isFarmer && (
          <div className="bg-teal-900 text-white rounded-2xl p-5 mb-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <HiInformationCircle className="w-6 h-6 text-teal-300 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-sm text-teal-100 uppercase tracking-wider">
                  Accreditation & Tradable Credit Separation Protocol
                </h3>
                <p className="text-xs text-teal-200 mt-1 max-w-3xl leading-relaxed">
                  <strong>Estimated biological carbon</strong> represents standing biomass models and is strictly kept
                  separate from <strong>verified tradable credits</strong>. Credits are only minted into your tradable balance
                  after the mandatory 2-year holding period and independent periodic ground verification.
                </p>
              </div>
            </div>
            <Link
              to="/land-registration"
              className="px-4 py-2 bg-emerald-400 text-gray-900 font-bold rounded-xl text-xs hover:bg-emerald-300 transition flex-shrink-0"
            >
              Manage Plots
            </Link>
          </div>
        )}

        {/* Primary Stat Cards */}
        {isFarmer ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
            {/* Card 1: Available Tradable Credits */}
            <div className="bg-gradient-to-br from-teal-700 to-emerald-800 text-white rounded-2xl p-4 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-teal-200 uppercase tracking-wider">Available Tradable</span>
                <HiCurrencyDollar className="w-5 h-5 text-emerald-300" />
              </div>
              <p className="text-2xl font-bold">{user.walletCredits || 0}</p>
              <p className="text-[11px] text-teal-200 mt-1 font-medium">Issued Carbon Credits</p>
            </div>

            {/* Card 2: Reported vs Verified Trees */}
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Reported / Verified</span>
                <HiGlobe className="w-5 h-5 text-teal-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.reportedTrees || 0}{' '}
                <span className="text-xs font-normal text-emerald-700">/ {stats?.verifiedTrees || 0} ver.</span>
              </p>
              <p className="text-[11px] text-gray-500 mt-1">Living Trees Count</p>
            </div>

            {/* Card 3: Baseline Carbon Stock */}
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Baseline Stock</span>
                <HiShieldCheck className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.baselineCO2eTonnes || 0} <span className="text-xs font-normal">t</span>
              </p>
              <p className="text-[11px] text-gray-500 mt-1">CO₂e Locked Baseline</p>
            </div>

            {/* Card 4: Estimated Net CO2e Increase */}
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Estimated Increase</span>
                <HiTrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-2xl font-bold text-green-700">
                +{stats?.netCO2eIncreaseTonnes || 0} <span className="text-xs font-normal">t</span>
              </p>
              <p className="text-[11px] text-gray-500 mt-1">Net Sequestration</p>
            </div>

            {/* Card 5: Listed on Marketplace */}
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Listed on Market</span>
                <HiShoppingCart className="w-5 h-5 text-orange-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{stats?.creditsListed || 0}</p>
              <p className="text-[11px] text-gray-500 mt-1">Active Sell Orders</p>
            </div>

            {/* Card 6: Sold & Retired */}
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Sold Credits</span>
                <HiChartBar className="w-5 h-5 text-purple-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{stats?.creditsSold || 0}</p>
              <p className="text-[11px] text-gray-500 mt-1">Monetized Sequestration</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <p className="text-xs text-gray-500 uppercase font-semibold">Available Wallet Credits</p>
              <p className="text-2xl font-bold text-teal-800 mt-1">{user.walletCredits || 0}</p>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <p className="text-xs text-gray-500 uppercase font-semibold">Credits Purchased</p>
              <p className="text-2xl font-bold text-blue-700 mt-1">{stats?.creditsBought || 0}</p>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <p className="text-xs text-gray-500 uppercase font-semibold">CO₂ Offset Retired</p>
              <p className="text-2xl font-bold text-green-700 mt-1">{((stats?.creditsBought || 0) * 1000).toLocaleString()} kg</p>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <p className="text-xs text-gray-500 uppercase font-semibold">Completed Purchases</p>
              <p className="text-2xl font-bold text-purple-700 mt-1">{transactions.length}</p>
            </div>
          </div>
        )}

        {/* Quick Actions Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {isFarmer && (
            <Link
              to="/land-registration"
              className="bg-teal-700 hover:bg-teal-800 text-white rounded-2xl p-5 transition shadow-xs flex items-center justify-between"
            >
              <div>
                <h3 className="font-bold text-base">Register Land Parcel</h3>
                <p className="text-xs text-teal-200 mt-1">Submit multi-species forest measurements</p>
              </div>
              <HiGlobe className="w-8 h-8 text-teal-300 opacity-80" />
            </Link>
          )}

          <Link
            to="/marketplace"
            className="bg-emerald-700 hover:bg-emerald-800 text-white rounded-2xl p-5 transition shadow-xs flex items-center justify-between"
          >
            <div>
              <h3 className="font-bold text-base">Carbon Marketplace</h3>
              <p className="text-xs text-emerald-200 mt-1">
                {isFarmer ? 'Sell verified tradable carbon credits' : 'Browse & retire certified credits'}
              </p>
            </div>
            <HiShoppingCart className="w-8 h-8 text-emerald-300 opacity-80" />
          </Link>

          <Link
            to="/wallet"
            className="bg-blue-700 hover:bg-blue-800 text-white rounded-2xl p-5 transition shadow-xs flex items-center justify-between"
          >
            <div>
              <h3 className="font-bold text-base">Wallet & Certificates</h3>
              <p className="text-xs text-blue-200 mt-1">Download certificates and review trades</p>
            </div>
            <HiCurrencyDollar className="w-8 h-8 text-blue-300 opacity-80" />
          </Link>
        </div>

        {/* Recent Plots & Transactions Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Registered Plots Table (Farmer) */}
          {isFarmer && (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-bold text-gray-900">Registered Land Plots</h2>
                  <p className="text-xs text-gray-500">Active biometric inventories and verification status</p>
                </div>
                <Link to="/land-registration" className="text-xs font-semibold text-teal-700 hover:underline">
                  View All Plots
                </Link>
              </div>

              {submissions.length === 0 ? (
                <div className="text-center py-10 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500">No plots registered yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {submissions.map((sub) => {
                    const countdown = sub.holdingPeriodCountdown || {};
                    return (
                      <div
                        key={sub._id}
                        className="p-3.5 bg-gray-50/70 border border-gray-200 rounded-xl hover:border-teal-300 transition"
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <div>
                            <span className="font-semibold text-sm text-gray-900">{sub.landTitle}</span>
                            <span className="text-[11px] font-mono text-gray-500 ml-2">({sub.plotId})</span>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                              sub.verificationStatus === 'approved'
                                ? 'bg-green-100 text-green-800'
                                : sub.verificationStatus === 'pending'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {sub.verificationStatus}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                          <span>
                            <strong>Trees:</strong> {sub.totalReportedTrees || sub.numberOfTrees} reported (
                            {sub.verifiedTreeCount || 0} verified)
                          </span>
                          <span>
                            <strong>Baseline:</strong> {sub.baselineCO2eTonnes || 0} t CO₂e
                          </span>
                        </div>

                        {sub.verificationStatus === 'approved' && (
                          <div className="mt-2 text-[11px] text-teal-800 flex items-center gap-1.5">
                            <HiClock className="w-3.5 h-3.5 text-teal-600" />
                            {countdown.canRequestVerification ? (
                              <span className="font-semibold text-emerald-700">
                                2-Year Holding Period Complete • Eligible for Verification
                              </span>
                            ) : (
                              <span>
                                Minimum Holding Period: {countdown.daysRemaining} days remaining
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Recent Trades Table */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-gray-900">Recent Marketplace Trades</h2>
                <p className="text-xs text-gray-500">Completed credit transfers and certifications</p>
              </div>
              <Link to="/wallet" className="text-xs font-semibold text-teal-700 hover:underline">
                View Wallet
              </Link>
            </div>

            {transactions.length === 0 ? (
              <div className="text-center py-10 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-500">No transactions recorded yet.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {transactions.map((tx) => {
                  const isBuyer = tx.buyerId?._id === user._id;
                  return (
                    <div
                      key={tx._id}
                      className="p-3.5 bg-gray-50/70 border border-gray-200 rounded-xl flex items-center justify-between"
                    >
                      <div>
                        <span className="text-xs font-bold text-gray-900">
                          {isBuyer ? 'Purchased' : 'Sold'} {tx.creditsTransferred} Carbon Credits
                        </span>
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {isBuyer
                            ? `From: ${tx.sellerId?.name || 'Seller'}`
                            : `To: ${tx.buyerId?.name || tx.buyerId?.companyName || 'Buyer'}`}{' '}
                          • {new Date(tx.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-gray-900">${tx.totalPrice}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
