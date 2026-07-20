import { useState, useEffect, useCallback } from 'react';
import API from '../utils/api';
import toast from 'react-hot-toast';
import { HiPlus, HiLocationMarker, HiPhotograph, HiClipboardList } from 'react-icons/hi';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';

// Component to handle map click events
const MapClickHandler = ({ onClick }) => {
  useMapEvents({ click: onClick });
  return null;
};

// Component to recenter map when coordinates change
const RecenterMap = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) {
      map.setView([lat, lng], 15);
    }
  }, [lat, lng, map]);
  return null;
};

const LandRegistration = () => {
  const [submissions, setSubmissions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    landTitle: '', lat: '', lng: '', landArea: '', numberOfTrees: '',
    treeType: 'Neem', plantationDate: '', description: '', images: [],
  });

  const treeTypes = ['Neem', 'Banyan', 'Peepal', 'Teak', 'Mango', 'Bamboo', 'Eucalyptus', 'Pine', 'Oak', 'Sandalwood', 'Other'];

  const onMapClick = useCallback((e) => {
    setFormData((prev) => ({
      ...prev,
      lat: e.latlng.lat.toFixed(6),
      lng: e.latlng.lng.toFixed(6),
    }));
    toast.success('Location selected from map!');
  }, []);

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const { data } = await API.get('/land/my-submissions');
      setSubmissions(data);
    } catch (error) {
      toast.error('Failed to load submissions');
    }
    setLoading(false);
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, images: [...prev.images, reader.result] }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData((prev) => ({
            ...prev,
            lat: position.coords.latitude.toFixed(6),
            lng: position.coords.longitude.toFixed(6),
          }));
          toast.success('Location captured!');
        },
        () => toast.error('Failed to get location. Please enter manually.')
      );
    } else {
      toast.error('Geolocation is not supported');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.lat || !formData.lng) {
      return toast.error('Please enter land coordinates');
    }
    setSubmitting(true);
    try {
      await API.post('/land/submit', {
        landTitle: formData.landTitle,
        landCoordinates: { lat: parseFloat(formData.lat), lng: parseFloat(formData.lng) },
        landArea: parseFloat(formData.landArea),
        numberOfTrees: parseInt(formData.numberOfTrees),
        treeType: formData.treeType,
        plantationDate: formData.plantationDate,
        description: formData.description,
        uploadedImages: formData.images,
      });
      toast.success('Land submission created successfully!');
      setShowForm(false);
      setFormData({ landTitle: '', lat: '', lng: '', landArea: '', numberOfTrees: '', treeType: 'Neem', plantationDate: '', description: '', images: [] });
      fetchSubmissions();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Submission failed');
    }
    setSubmitting(false);
  };

  const co2Estimate = formData.numberOfTrees ? (parseInt(formData.numberOfTrees) * 22) : 0;
  const creditsEstimate = Math.max(0, Math.floor(co2Estimate / 1000));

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
            <h1 className="text-2xl font-bold text-gray-900">Land Registration</h1>
            <p className="text-gray-600 mt-1">Register your plantation land for carbon credit verification</p>
          </div>
          <button onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 transition flex items-center gap-2 self-start">
            <HiPlus className="h-5 w-5" /> {showForm ? 'Cancel' : 'New Submission'}
          </button>
        </div>

        {/* Submission Form */}
        {showForm && (
          <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 mb-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">New Land Submission</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Land Title</label>
                <input type="text" value={formData.landTitle}
                  onChange={(e) => setFormData({ ...formData, landTitle: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                  placeholder="e.g., Green Valley Plantation" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tree Type</label>
                <select value={formData.treeType}
                  onChange={(e) => setFormData({ ...formData, treeType: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none">
                  {treeTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            {/* Location */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Land Coordinates</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input type="number" step="any" value={formData.lat}
                  onChange={(e) => setFormData({ ...formData, lat: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                  placeholder="Latitude" required />
                <input type="number" step="any" value={formData.lng}
                  onChange={(e) => setFormData({ ...formData, lng: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                  placeholder="Longitude" required />
                <button type="button" onClick={getCurrentLocation}
                  className="px-4 py-2.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100 transition flex items-center justify-center gap-2 text-sm font-medium">
                  <HiLocationMarker className="h-4 w-4" /> Use My Location
                </button>
              </div>
            </div>

            {/* Map Preview - click to select location */}
            <div className="mb-4 rounded-lg overflow-hidden border border-gray-200">
              <MapContainer
                center={
                  formData.lat && formData.lng
                    ? [parseFloat(formData.lat), parseFloat(formData.lng)]
                    : [20.5937, 78.9629]
                }
                zoom={formData.lat && formData.lng ? 15 : 5}
                style={{ width: '100%', height: '300px' }}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <MapClickHandler onClick={onMapClick} />
                {formData.lat && formData.lng && (
                  <>
                    <Marker position={[parseFloat(formData.lat), parseFloat(formData.lng)]} />
                    <RecenterMap lat={parseFloat(formData.lat)} lng={parseFloat(formData.lng)} />
                  </>
                )}
              </MapContainer>
              <p className="text-xs text-gray-500 text-center py-1 bg-gray-50">Click on the map to select land location</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Land Area (acres)</label>
                <input type="number" step="0.01" min="0.01" value={formData.landArea}
                  onChange={(e) => setFormData({ ...formData, landArea: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Number of Trees</label>
                <input type="number" min="1" value={formData.numberOfTrees}
                  onChange={(e) => setFormData({ ...formData, numberOfTrees: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Plantation Date</label>
                <input type="date" value={formData.plantationDate}
                  onChange={(e) => setFormData({ ...formData, plantationDate: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none" required />
              </div>
            </div>

            {/* Credit Estimate */}
            {formData.numberOfTrees && parseInt(formData.numberOfTrees) > 0 && (
              <div className="bg-teal-50 border border-teal-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-teal-800">
                  <span className="font-medium">Estimated Output:</span> {parseInt(formData.numberOfTrees)} trees × 22 kg = {co2Estimate.toLocaleString()} kg CO2/year
                  {creditsEstimate > 0 && <> = <span className="font-bold">{creditsEstimate} carbon credits</span></>}
                  {creditsEstimate === 0 && parseInt(formData.numberOfTrees) >= 1 && <> = <span className="font-bold">1 carbon credit (minimum)</span></>}
                </p>
              </div>
            )}

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
              <textarea value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows="2" className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                placeholder="Describe the plantation area..."></textarea>
            </div>

            {/* Image Upload */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Plantation Photos</label>
              <div className="flex flex-wrap gap-3">
                {formData.images.map((img, i) => (
                  <div key={i} className="relative w-24 h-24">
                    <img src={img} alt="" className="w-full h-full object-cover rounded-lg border" />
                    <button type="button" onClick={() => removeImage(i)}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center hover:bg-red-600">×</button>
                  </div>
                ))}
                <label className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-teal-500 transition">
                  <HiPhotograph className="h-6 w-6 text-gray-400" />
                  <span className="text-xs text-gray-400 mt-1">Upload</span>
                  <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                </label>
              </div>
            </div>

            <button type="submit" disabled={submitting}
              className="px-6 py-2.5 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700 disabled:opacity-50 transition">
              {submitting ? 'Submitting...' : 'Submit for Verification'}
            </button>
          </form>
        )}

        {/* Submissions List */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">My Submissions ({submissions.length})</h2>
          {submissions.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
              <HiClipboardList className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900">No submissions yet</h3>
              <p className="text-gray-500 mt-1">Start by registering your first plantation</p>
            </div>
          ) : (
            submissions.map((sub) => (
              <div key={sub._id} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900">{sub.landTitle}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${
                        sub.verificationStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        sub.verificationStatus === 'approved' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>{sub.verificationStatus}</span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-600">
                      <span>{sub.numberOfTrees} {sub.treeType} trees</span>
                      <span>{sub.landArea} acres</span>
                      <span>{new Date(sub.plantationDate).toLocaleDateString()}</span>
                    </div>
                    {sub.creditsGenerated > 0 && (
                      <p className="text-sm font-medium text-green-700 mt-1">Credits Earned: {sub.creditsGenerated}</p>
                    )}
                    {sub.adminRemarks && (
                      <p className="text-sm text-gray-500 mt-1">Admin: {sub.adminRemarks}</p>
                    )}
                  </div>
                  {sub.landCoordinates && (
                    <a href={`https://www.openstreetmap.org/?mlat=${sub.landCoordinates.lat}&mlon=${sub.landCoordinates.lng}#map=15/${sub.landCoordinates.lat}/${sub.landCoordinates.lng}`}
                      target="_blank" rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:underline flex items-center gap-1 flex-shrink-0">
                      <HiLocationMarker className="h-4 w-4" /> View on Map
                    </a>
                  )}
                </div>
                {/* Inline Map for submission */}
                {sub.landCoordinates && (
                  <div className="mt-3 rounded-lg overflow-hidden border border-gray-200">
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
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default LandRegistration;
