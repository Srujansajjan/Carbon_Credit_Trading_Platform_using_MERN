import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';
import toast from 'react-hot-toast';
import { HiCurrencyDollar, HiArrowUp, HiArrowDown, HiDownload, HiRefresh } from 'react-icons/hi';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const Wallet = () => {
  const { user, refreshUser } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransactions();
    refreshUser();
  }, []);

  const fetchTransactions = async () => {
    try {
      const { data } = await API.get('/transactions/my-transactions');
      setTransactions(data);
    } catch (error) {
      toast.error('Failed to load transactions');
    }
    setLoading(false);
  };

  const downloadCertificate = async (transactionId) => {
    try {
      const response = await API.get(`/certificate/${transactionId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `certificate-${transactionId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Certificate downloaded!');
    } catch (error) {
      toast.error('Failed to download certificate');
    }
  };

  const totalSpent = transactions
    .filter((t) => t.buyerId?._id === user._id)
    .reduce((sum, t) => sum + t.totalPrice, 0);

  const totalEarned = transactions
    .filter((t) => t.sellerId?._id === user._id)
    .reduce((sum, t) => sum + t.totalPrice, 0);

  const chartData = {
    labels: ['Available', 'Sold', 'Bought'],
    datasets: [{
      data: [user.walletCredits || 0, user.creditsSold || 0, user.creditsBought || 0],
      backgroundColor: ['#0d9488', '#f59e0b', '#3b82f6'],
      borderWidth: 0,
    }],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { position: 'bottom', labels: { padding: 20, usePointStyle: true } },
    },
    cutout: '65%',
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
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Wallet</h1>
            <p className="text-gray-600 mt-1">Track your carbon credits and transactions</p>
          </div>
          <button onClick={() => { refreshUser(); fetchTransactions(); }}
            className="p-2 rounded-lg hover:bg-gray-100 transition" title="Refresh">
            <HiRefresh className="h-5 w-5 text-gray-600" />
          </button>
        </div>

        {/* Wallet Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-gradient-to-br from-teal-600 to-emerald-600 rounded-xl p-5 text-white">
            <HiCurrencyDollar className="h-8 w-8 opacity-80 mb-2" />
            <p className="text-3xl font-bold">{user.walletCredits || 0}</p>
            <p className="text-sm text-teal-100">Available Credits</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <HiArrowDown className="h-8 w-8 text-green-500 mb-2" />
            <p className="text-3xl font-bold text-gray-900">{user.creditsBought || 0}</p>
            <p className="text-sm text-gray-500">Credits Bought</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <HiArrowUp className="h-8 w-8 text-amber-500 mb-2" />
            <p className="text-3xl font-bold text-gray-900">{user.creditsSold || 0}</p>
            <p className="text-sm text-gray-500">Credits Sold</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <HiCurrencyDollar className="h-8 w-8 text-blue-500 mb-2" />
            <p className="text-3xl font-bold text-gray-900">${totalEarned - totalSpent}</p>
            <p className="text-sm text-gray-500">Net Balance</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Credit Distribution</h2>
            <div className="max-w-[250px] mx-auto">
              <Doughnut data={chartData} options={chartOptions} />
            </div>
            <div className="mt-4 space-y-2 text-sm text-gray-600">
              <div className="flex justify-between"><span>Total Earned</span><span className="font-semibold text-green-700">${totalEarned}</span></div>
              <div className="flex justify-between"><span>Total Spent</span><span className="font-semibold text-red-600">${totalSpent}</span></div>
            </div>
          </div>

          {/* Transaction History */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Transaction History</h2>
            {transactions.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No transactions yet</p>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {transactions.map((tx) => {
                  const isBuyer = tx.buyerId?._id === user._id;
                  return (
                    <div key={tx._id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${isBuyer ? 'bg-blue-50' : 'bg-green-50'}`}>
                          {isBuyer ? <HiArrowDown className="h-5 w-5 text-blue-600" /> : <HiArrowUp className="h-5 w-5 text-green-600" />}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {isBuyer ? 'Purchased' : 'Sold'} {tx.creditsTransferred} credits
                          </p>
                          <p className="text-xs text-gray-500">
                            {isBuyer ? `From ${tx.sellerId?.name}` : `To ${tx.buyerId?.name || tx.buyerId?.companyName}`} - {new Date(tx.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right flex items-center gap-3">
                        <div>
                          <p className={`text-sm font-semibold ${isBuyer ? 'text-red-600' : 'text-green-600'}`}>
                            {isBuyer ? '-' : '+'}${tx.totalPrice}
                          </p>
                          <p className="text-xs text-gray-500">${tx.pricePerCredit}/credit</p>
                        </div>
                        {isBuyer && (
                          <button onClick={() => downloadCertificate(tx._id)} title="Download Certificate"
                            className="p-2 rounded-lg hover:bg-gray-100 transition">
                            <HiDownload className="h-4 w-4 text-teal-600" />
                          </button>
                        )}
                      </div>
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

export default Wallet;
