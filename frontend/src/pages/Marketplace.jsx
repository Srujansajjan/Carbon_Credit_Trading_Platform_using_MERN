import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';
import toast from 'react-hot-toast';
import { HiShoppingCart, HiPlus, HiFilter, HiCurrencyDollar, HiLocationMarker, HiUser } from 'react-icons/hi';

const Marketplace = () => {
  const { user, refreshUser } = useAuth();
  const [listings, setListings] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showMyListings, setShowMyListings] = useState(false);
  const [buyModal, setBuyModal] = useState(null);
  const [creditsToBuy, setCreditsToBuy] = useState(1);
  const [filters, setFilters] = useState({ location: '', sortBy: '' });
  const [formData, setFormData] = useState({ creditsAvailable: '', pricePerCredit: '', location: '', description: '' });

  useEffect(() => {
    fetchListings();
    if (user.role === 'farmer') fetchMyListings();
  }, []);

  const fetchListings = async () => {
    try {
      const params = new URLSearchParams();
      if (filters.location) params.append('location', filters.location);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      const { data } = await API.get(`/marketplace?${params.toString()}`);
      setListings(data);
    } catch (error) {
      toast.error('Failed to load listings');
    }
    setLoading(false);
  };

  const fetchMyListings = async () => {
    try {
      const { data } = await API.get('/marketplace/my-listings');
      setMyListings(data);
    } catch (error) {
      // ignore
    }
  };

  const handleCreateListing = async (e) => {
    e.preventDefault();
    try {
      await API.post('/marketplace/create', {
        creditsAvailable: parseInt(formData.creditsAvailable),
        pricePerCredit: parseFloat(formData.pricePerCredit),
        location: formData.location,
        description: formData.description,
      });
      toast.success('Listing created!');
      setShowCreateForm(false);
      setFormData({ creditsAvailable: '', pricePerCredit: '', location: '', description: '' });
      fetchListings();
      fetchMyListings();
      refreshUser();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create listing');
    }
  };

  const handleBuy = async () => {
    try {
      await API.post(`/marketplace/${buyModal._id}/buy`, { creditsToBuy: parseInt(creditsToBuy) });
      toast.success(`Successfully purchased ${creditsToBuy} credits!`);
      setBuyModal(null);
      setCreditsToBuy(1);
      fetchListings();
      refreshUser();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Purchase failed');
    }
  };

  const handleCancel = async (id) => {
    try {
      await API.put(`/marketplace/${id}/cancel`);
      toast.success('Listing cancelled');
      fetchListings();
      fetchMyListings();
      refreshUser();
    } catch (error) {
      toast.error('Failed to cancel listing');
    }
  };

  const handleFilter = () => {
    setLoading(true);
    fetchListings();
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Carbon Credit Marketplace</h1>
            <p className="text-gray-600 mt-1">Buy and sell carbon credits</p>
          </div>
          <div className="flex gap-2">
            {user.role === 'farmer' && (
              <>
                <button onClick={() => { setShowMyListings(!showMyListings); setShowCreateForm(false); }}
                  className="px-4 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition">
                  {showMyListings ? 'All Listings' : 'My Listings'}
                </button>
                <button onClick={() => { setShowCreateForm(!showCreateForm); setShowMyListings(false); }}
                  className="px-4 py-2 text-sm font-medium bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition flex items-center gap-1">
                  <HiPlus className="h-4 w-4" /> Sell Credits
                </button>
              </>
            )}
          </div>
        </div>

        {/* Create Listing Form */}
        {showCreateForm && (
          <form onSubmit={handleCreateListing} className="bg-white rounded-xl border border-gray-200 p-6 mb-6 max-w-2xl">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Create New Listing</h2>
            <p className="text-sm text-gray-500 mb-4">Available wallet credits: <span className="font-semibold text-teal-700">{user.walletCredits}</span></p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Credits to Sell</label>
                <input type="number" min="1" max={user.walletCredits} value={formData.creditsAvailable}
                  onChange={(e) => setFormData({ ...formData, creditsAvailable: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Price per Credit ($)</label>
                <input type="number" step="0.01" min="0.01" value={formData.pricePerCredit}
                  onChange={(e) => setFormData({ ...formData, pricePerCredit: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" required />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                <input type="text" value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" placeholder="e.g., Maharashtra, India" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <input type="text" value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" placeholder="Brief description" />
              </div>
            </div>
            {formData.creditsAvailable && formData.pricePerCredit && (
              <p className="text-sm text-gray-600 mb-4">Total listing value: <span className="font-semibold text-teal-700">${(formData.creditsAvailable * formData.pricePerCredit).toFixed(2)}</span></p>
            )}
            <div className="flex gap-2">
              <button type="submit" className="px-6 py-2 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition">Create Listing</button>
              <button type="button" onClick={() => setShowCreateForm(false)} className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition">Cancel</button>
            </div>
          </form>
        )}

        {/* Filters */}
        {!showCreateForm && !showMyListings && (
          <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 flex flex-wrap items-center gap-3">
            <HiFilter className="h-5 w-5 text-gray-400" />
            <input type="text" placeholder="Filter by location" value={filters.location}
              onChange={(e) => setFilters({ ...filters, location: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" />
            <select value={filters.sortBy} onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none">
              <option value="">Sort by</option>
              <option value="price_low">Price: Low to High</option>
              <option value="price_high">Price: High to Low</option>
              <option value="credits">Most Credits</option>
            </select>
            <button onClick={handleFilter} className="px-4 py-2 bg-teal-600 text-white text-sm rounded-lg hover:bg-teal-700 transition">Apply</button>
          </div>
        )}

        {/* My Listings */}
        {showMyListings ? (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">My Listings</h2>
            {myListings.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No listings yet</p>
            ) : (
              myListings.map((listing) => (
                <div key={listing._id} className="bg-white rounded-xl border border-gray-200 p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-gray-900">{listing.creditsAvailable} Credits @ ${listing.pricePerCredit}/credit</p>
                      <p className="text-sm text-gray-500">Total: ${listing.totalPrice} | {listing.location || 'No location'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                        listing.status === 'active' ? 'bg-green-100 text-green-800' :
                        listing.status === 'sold' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                      }`}>{listing.status}</span>
                      {listing.status === 'active' && (
                        <button onClick={() => handleCancel(listing._id)} className="text-sm text-red-600 hover:underline">Cancel</button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {listings.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <HiShoppingCart className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900">No listings available</h3>
                <p className="text-gray-500">Check back later for carbon credit listings</p>
              </div>
            ) : (
              listings.map((listing) => (
                <div key={listing._id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition">
                  <div className="flex items-center justify-between mb-3">
                    <span className="bg-teal-50 text-teal-700 px-3 py-1 rounded-full text-sm font-semibold">
                      {listing.creditsAvailable} Credits
                    </span>
                    <span className="text-lg font-bold text-gray-900">${listing.pricePerCredit}<span className="text-xs text-gray-500 font-normal">/credit</span></span>
                  </div>
                  <div className="space-y-2 mb-4">
                    {listing.location && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <HiLocationMarker className="h-4 w-4" />
                        <span>{listing.location}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <HiUser className="h-4 w-4" />
                      <span>{listing.sellerId?.name || 'Anonymous'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <HiCurrencyDollar className="h-4 w-4" />
                      <span>Total: ${listing.totalPrice}</span>
                    </div>
                  </div>
                  {listing.description && <p className="text-sm text-gray-500 mb-4">{listing.description}</p>}
                  {listing.sellerId?._id !== user._id && (
                    <button onClick={() => { setBuyModal(listing); setCreditsToBuy(1); }}
                      className="w-full py-2 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition flex items-center justify-center gap-2">
                      <HiShoppingCart className="h-4 w-4" /> Buy Credits
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Buy Modal */}
        {buyModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Purchase Carbon Credits</h2>
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <p className="text-sm text-gray-600">Available: <span className="font-semibold">{buyModal.creditsAvailable} credits</span></p>
                <p className="text-sm text-gray-600">Price: <span className="font-semibold">${buyModal.pricePerCredit}/credit</span></p>
                <p className="text-sm text-gray-600">Seller: <span className="font-semibold">{buyModal.sellerId?.name}</span></p>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Credits to Buy</label>
                <input type="number" min="1" max={buyModal.creditsAvailable} value={creditsToBuy}
                  onChange={(e) => setCreditsToBuy(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" />
              </div>
              <p className="text-lg font-semibold text-gray-900 mb-4">
                Total: <span className="text-teal-700">${(creditsToBuy * buyModal.pricePerCredit).toFixed(2)}</span>
              </p>
              <div className="flex gap-2">
                <button onClick={handleBuy} className="flex-1 py-2.5 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition">Confirm Purchase</button>
                <button onClick={() => setBuyModal(null)} className="flex-1 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition">Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Marketplace;
