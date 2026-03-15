import { useState, useEffect } from 'react';
import API from '../utils/api';
import toast from 'react-hot-toast';
import { HiCheck, HiX, HiEye, HiLocationMarker } from 'react-icons/hi';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';

const AdminSubmissions = () => {
  const [submissions, setSubmissions] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState(null);
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const { data } = await API.get('/admin/submissions');
      setSubmissions(data);
    } catch (error) {
      toast.error('Failed to load submissions');
    }
    setLoading(false);
  };

  const handleReview = async (id, status) => {
    try {
      await API.put(`/admin/submissions/${id}/review`, { status, adminRemarks: remarks });
      toast.success(`Submission ${status}!`);
      setReviewModal(null);
      setRemarks('');
      fetchSubmissions();
    } catch (error) {
      toast.error('Failed to review submission');
    }
  };

  const filtered = submissions.filter((s) => filter === 'all' || s.verificationStatus === filter);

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
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Land Submissions</h1>
        <p className="text-gray-600 mb-6">Review and verify plantation submissions</p>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6">
          {['pending', 'approved', 'rejected', 'all'].map((f) => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition ${
                filter === f ? 'bg-teal-600 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}>
              {f} {f !== 'all' && `(${submissions.filter((s) => s.verificationStatus === f).length})`}
            </button>
          ))}
        </div>

        {/* Submissions List */}
        <div className="space-y-4">
          {filtered.length === 0 ? (
            <p className="text-center text-gray-500 py-12">No {filter} submissions</p>
          ) : (
            filtered.map((sub) => (
              <div key={sub._id} className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-lg font-semibold text-gray-900">{sub.landTitle}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                        sub.verificationStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        sub.verificationStatus === 'approved' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>{sub.verificationStatus}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm text-gray-600 mb-3">
                      <p><span className="font-medium text-gray-900">Farmer:</span> {sub.userId?.name}</p>
                      <p><span className="font-medium text-gray-900">Trees:</span> {sub.numberOfTrees}</p>
                      <p><span className="font-medium text-gray-900">Type:</span> {sub.treeType}</p>
                      <p><span className="font-medium text-gray-900">Area:</span> {sub.landArea} acres</p>
                      <p><span className="font-medium text-gray-900">Date:</span> {new Date(sub.plantationDate).toLocaleDateString()}</p>
                      <p><span className="font-medium text-gray-900">Location:</span> {sub.landCoordinates?.lat?.toFixed(4)}, {sub.landCoordinates?.lng?.toFixed(4)}</p>
                    </div>
                    {sub.description && <p className="text-sm text-gray-500 mb-3">{sub.description}</p>}
                    {sub.creditsGenerated > 0 && (
                      <p className="text-sm font-medium text-green-700">Credits Generated: {sub.creditsGenerated}</p>
                    )}
                    {sub.adminRemarks && (
                      <p className="text-sm text-gray-500 mt-1">Remarks: {sub.adminRemarks}</p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 flex-shrink-0">
                    {/* Satellite View */}
                    {sub.landCoordinates && (
                      <a href={`https://earth.google.com/web/@${sub.landCoordinates.lat},${sub.landCoordinates.lng},1000a,5000d,35y,0h,0t,0r`}
                        target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-sm hover:bg-blue-100 transition">
                        <HiEye className="h-4 w-4" /> Google Earth View
                      </a>
                    )}
                    {sub.landCoordinates && (
                      <a href={`https://maps.google.com/maps?q=${sub.landCoordinates.lat},${sub.landCoordinates.lng}&t=k&z=15`}
                        target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-2 bg-green-50 text-green-700 border border-green-200 rounded-lg text-sm hover:bg-green-100 transition">
                        <HiLocationMarker className="h-4 w-4" /> Satellite Map
                      </a>
                    )}
                    {sub.verificationStatus === 'pending' && (
                      <button onClick={() => setReviewModal(sub)}
                        className="px-4 py-2 bg-teal-600 text-white text-sm rounded-lg hover:bg-teal-700 transition">
                        Review
                      </button>
                    )}
                  </div>
                </div>

                {/* Embedded Map */}
                {sub.landCoordinates && (
                  <div className="mt-4 rounded-lg overflow-hidden border border-gray-200">
                    <MapContainer
                      center={[sub.landCoordinates.lat, sub.landCoordinates.lng]}
                      zoom={15}
                      style={{ width: '100%', height: '200px' }}
                      scrollWheelZoom={false}
                    >
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      <Marker position={[sub.landCoordinates.lat, sub.landCoordinates.lng]} />
                    </MapContainer>
                  </div>
                )}

                {/* Images */}
                {sub.uploadedImages?.length > 0 && (
                  <div className="flex gap-2 mt-4">
                    {sub.uploadedImages.map((img, i) => (
                      <img key={i} src={img} alt="" className="w-20 h-20 object-cover rounded-lg border" />
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Review Modal */}
        {reviewModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000] p-4">
            <div className="bg-white rounded-2xl p-6 max-w-lg w-full">
              <h2 className="text-lg font-semibold text-gray-900 mb-2">Review Submission</h2>
              <p className="text-sm text-gray-600 mb-4">{reviewModal.landTitle} - {reviewModal.numberOfTrees} trees by {reviewModal.userId?.name}</p>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-blue-800">
                  <span className="font-medium">Credit Calculation:</span> {reviewModal.numberOfTrees} trees × 22 kg CO2 = {(reviewModal.numberOfTrees * 22).toLocaleString()} kg CO2 = {Math.max(1, Math.floor((reviewModal.numberOfTrees * 22) / 1000))} credits
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Admin Remarks</label>
                <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows="3"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                  placeholder="Enter review remarks..."></textarea>
              </div>

              <div className="flex gap-2">
                <button onClick={() => handleReview(reviewModal._id, 'approved')}
                  className="flex-1 py-2.5 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition flex items-center justify-center gap-2">
                  <HiCheck className="h-5 w-5" /> Approve
                </button>
                <button onClick={() => handleReview(reviewModal._id, 'rejected')}
                  className="flex-1 py-2.5 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition flex items-center justify-center gap-2">
                  <HiX className="h-5 w-5" /> Reject
                </button>
                <button onClick={() => { setReviewModal(null); setRemarks(''); }}
                  className="px-4 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 transition">Cancel</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminSubmissions;
