import { useState, useEffect } from 'react';
import API from '../utils/api';
import toast from 'react-hot-toast';
import {
  HiCheck,
  HiX,
  HiEye,
  HiLocationMarker,
  HiShieldCheck,
  HiClock,
  HiDocumentText,
  HiPhotograph,
  HiExclamation,
  HiCog,
  HiRefresh,
  HiCheckCircle,
  HiOutlineLightningBolt
} from 'react-icons/hi';
import { MapContainer, TileLayer, Marker, Polygon } from 'react-leaflet';
import L from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});
L.Marker.prototype.options.icon = DefaultIcon;

const AdminSubmissions = () => {
  const [submissions, setSubmissions] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [holdingPeriodSetting, setHoldingPeriodSetting] = useState(2);
  const [settingUpdating, setSettingUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory', 'photos', 'documents', 'calculation'
  const [verificationRequestModal, setVerificationRequestModal] = useState(null);

  useEffect(() => {
    fetchSubmissions();
    fetchSettings();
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

  const fetchSettings = async () => {
    try {
      const { data } = await API.get('/admin/settings');
      if (data.holdingPeriodYears) {
        setHoldingPeriodSetting(data.holdingPeriodYears);
      }
    } catch (error) {
      // ignore
    }
  };

  const handleUpdateHoldingPeriod = async (years) => {
    setSettingUpdating(true);
    try {
      await API.put('/admin/settings/holding-period', { years });
      setHoldingPeriodSetting(years);
      toast.success(`Platform minimum holding period updated to ${years} years`);
    } catch (error) {
      toast.error('Failed to update holding period');
    }
    setSettingUpdating(false);
  };

  const handleReview = async (id, status) => {
    if (status === 'rejected' && !rejectionReason.trim()) {
      return toast.error('A rejection reason is required when rejecting a submission');
    }

    try {
      await API.put(`/admin/submissions/${id}/review`, {
        status,
        adminRemarks: remarks,
        rejectionReason: status === 'rejected' ? rejectionReason : undefined,
      });

      toast.success(
        status === 'approved'
          ? 'Registration approved! Baseline carbon stock locked.'
          : 'Registration rejected.'
      );
      setReviewModal(null);
      setRemarks('');
      setRejectionReason('');
      fetchSubmissions();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to review submission');
    }
  };

  // Review periodic verification request
  const handleReviewVerificationRequest = async (submissionId, requestId, status) => {
    try {
      await API.put(`/admin/submissions/${submissionId}/verification-requests/${requestId}/review`, {
        status,
        adminRemarks: remarks,
      });

      toast.success(
        status === 'approved'
          ? 'Verification approved! Certified credits issued into landowner wallet.'
          : 'Verification request rejected.'
      );
      setVerificationRequestModal(null);
      setRemarks('');
      fetchSubmissions();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to review verification request');
    }
  };

  // Fast-Forward Simulation (for testing/demo)
  const handleFastForward = async (id) => {
    try {
      const { data } = await API.post(`/admin/submissions/${id}/fast-forward`, {
        simulatedYearsAgo: 2.2,
      });
      toast.success(data.message);
      fetchSubmissions();
      if (reviewModal && reviewModal._id === id) {
        setReviewModal(data.submission);
      }
    } catch (error) {
      toast.error('Failed to fast forward simulation');
    }
  };

  // Filter submissions
  const filtered = submissions.filter((s) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return s.verificationStatus === 'pending';
    if (filter === 'approved') return s.verificationStatus === 'approved';
    if (filter === 'rejected') return s.verificationStatus === 'rejected';
    if (filter === 'verification_requests') {
      return (s.verificationRequests || []).some((v) => v.status === 'pending');
    }
    if (filter === 'flagged') return s.flaggedForReview;
    return true;
  });

  const pendingVerificationRequestsCount = submissions.reduce(
    (acc, s) => acc + (s.verificationRequests || []).filter((v) => v.status === 'pending').length,
    0
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
          <p className="text-gray-500 font-medium">Loading Admin Submissions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 uppercase tracking-wider">
              Accreditation & Registry Authority
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">Landowner Submissions Review</h1>
            <p className="text-gray-600 text-sm mt-1">
              Audit biometric measurements, authenticate satellite/ground evidence, and approve carbon baselines.
            </p>
          </div>

          <button
            onClick={fetchSubmissions}
            className="p-2.5 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition self-start"
            title="Refresh"
          >
            <HiRefresh className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Global Configuration Banner (Holding Period Setting) */}
        <div className="bg-white border border-gray-200 rounded-2xl p-5 mb-8 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
                <HiClock className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  Carbon Credit Holding Period Rule
                  <span className="text-xs px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 font-normal">
                    Configurable: {holdingPeriodSetting} Years
                  </span>
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Establishes the mandatory holding period required before approved landowners can request credit verification.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-700">Set Holding Period:</span>
              <button
                disabled={settingUpdating}
                onClick={() => handleUpdateHoldingPeriod(2)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  holdingPeriodSetting === 2
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                2 Years (Default)
              </button>
              <button
                disabled={settingUpdating}
                onClick={() => handleUpdateHoldingPeriod(3)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  holdingPeriodSetting === 3
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                3 Years (Extended)
              </button>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { id: 'pending', label: 'Pending Registrations', count: submissions.filter((s) => s.verificationStatus === 'pending').length },
            { id: 'verification_requests', label: 'Verification Audits', count: pendingVerificationRequestsCount, highlight: true },
            { id: 'approved', label: 'Approved Baselines', count: submissions.filter((s) => s.verificationStatus === 'approved').length },
            { id: 'flagged', label: 'Flagged for Review', count: submissions.filter((s) => s.flaggedForReview).length, warning: true },
            { id: 'rejected', label: 'Rejected', count: submissions.filter((s) => s.verificationStatus === 'rejected').length },
            { id: 'all', label: 'All Records', count: submissions.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 ${
                filter === tab.id
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-2 py-0.2 rounded-full text-xs font-bold ${
                  filter === tab.id
                    ? 'bg-white/20 text-white'
                    : tab.highlight && tab.count > 0
                    ? 'bg-emerald-100 text-emerald-800'
                    : tab.warning && tab.count > 0
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Submissions List */}
        <div className="space-y-4">
          {filtered.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 shadow-xs">
              <HiDocumentText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">No submissions in this category</p>
            </div>
          ) : (
            filtered.map((sub) => {
              const isApproved = sub.verificationStatus === 'approved';
              const pendingReqs = (sub.verificationRequests || []).filter((v) => v.status === 'pending');

              return (
                <div
                  key={sub._id}
                  className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs hover:border-teal-300 transition"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                    <div className="flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-lg font-bold text-gray-900">{sub.landTitle}</h3>
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                          {sub.plotId || 'NO-PLOT'}
                        </span>
                        <span
                          className={`px-3 py-0.5 rounded-full text-xs font-bold capitalize ${
                            sub.verificationStatus === 'approved'
                              ? 'bg-green-100 text-green-800'
                              : sub.verificationStatus === 'pending'
                              ? 'bg-yellow-100 text-yellow-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {sub.verificationStatus}
                        </span>

                        {sub.flaggedForReview && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 flex items-center gap-1">
                            <HiExclamation className="w-3.5 h-3.5" /> Flagged for Range Review
                          </span>
                        )}

                        {pendingReqs.length > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1 animate-pulse">
                            <HiShieldCheck className="w-3.5 h-3.5" /> Periodic Verification Pending
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-gray-50 p-3 rounded-xl text-gray-700">
                        <p>
                          <span className="text-gray-500 block">Landowner:</span>
                          <span className="font-semibold text-gray-900">{sub.userId?.name || 'Unknown'}</span>
                          <span className="text-[11px] text-gray-500 block truncate">{sub.userId?.email}</span>
                        </p>
                        <p>
                          <span className="text-gray-500 block">Reported Trees:</span>
                          <span className="font-bold text-gray-900 text-sm">
                            {sub.totalReportedTrees || sub.numberOfTrees}
                          </span>
                          <span className="text-[11px] text-gray-500 block">
                            Verified: {sub.verifiedTreeCount || 0}
                          </span>
                        </p>
                        <p>
                          <span className="text-gray-500 block">Baseline Biomass & CO₂e:</span>
                          <span className="font-bold text-teal-800 text-sm">
                            {(sub.baselineCO2eTonnes || 0).toLocaleString()} t CO₂e
                          </span>
                          <span className="text-[11px] text-gray-500 block">
                            Stock: {(sub.baselineCarbonStockKg || 0).toLocaleString()} kg C
                          </span>
                        </p>
                        <p>
                          <span className="text-gray-500 block">Area & Location:</span>
                          <span className="font-semibold text-gray-900">
                            {sub.landArea} {sub.landAreaUnit || 'acres'}
                          </span>
                          <span className="text-[11px] text-gray-500 block truncate">{sub.landLocation || 'N/A'}</span>
                        </p>
                      </div>

                      {/* Flag Warning details */}
                      {sub.flaggedForReview && sub.flagReason && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
                          <span className="font-bold">Biometric Notice: </span>
                          {sub.flagReason}
                        </div>
                      )}

                      {/* Remarks if reviewed */}
                      {sub.adminRemarks && (
                        <p className="text-xs text-gray-600">
                          <strong>Admin Remarks:</strong> {sub.adminRemarks}
                        </p>
                      )}
                      {sub.rejectionReason && (
                        <p className="text-xs text-red-700">
                          <strong>Rejection Reason:</strong> {sub.rejectionReason}
                        </p>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-col gap-2 flex-shrink-0">
                      {/* Review Button */}
                      <button
                        onClick={() => {
                          setReviewModal(sub);
                          setRemarks(sub.adminRemarks || '');
                          setRejectionReason(sub.rejectionReason || '');
                        }}
                        className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-xs"
                      >
                        <HiEye className="w-4 h-4" /> Review Full Plot
                      </button>

                      {/* Verification Audit Button */}
                      {pendingReqs.length > 0 && (
                        <button
                          onClick={() => {
                            setVerificationRequestModal({
                              submission: sub,
                              request: pendingReqs[0],
                            });
                            setRemarks('');
                          }}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-xs"
                        >
                          <HiShieldCheck className="w-4 h-4" /> Audit Verification ({pendingReqs.length})
                        </button>
                      )}

                      {/* Fast Forward Demo Simulation for testing */}
                      {isApproved && (
                        <button
                          onClick={() => handleFastForward(sub._id)}
                          className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-medium transition flex items-center justify-center gap-1"
                          title="Simulate setting approval date to 2.2 years ago so holding period is completed for verification testing"
                        >
                          <HiOutlineLightningBolt className="w-3.5 h-3.5" /> Simulate 2-Yr Complete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* FULL PLOT REVIEW MODAL */}
        {reviewModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-gray-200 mb-5">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{reviewModal.landTitle}</h3>
                  <p className="text-xs text-gray-500 font-mono mt-0.5">Plot ID: {reviewModal.plotId}</p>
                </div>
                <button
                  onClick={() => setReviewModal(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full"
                >
                  <HiX className="w-6 h-6" />
                </button>
              </div>

              {/* Modal Tabs */}
              <div className="flex border-b border-gray-200 mb-5 text-xs font-semibold">
                {[
                  { id: 'inventory', label: 'Tree Inventory & Allometry' },
                  { id: 'photos', label: 'Ground Photos & Proof' },
                  { id: 'documents', label: 'Ownership Documents' },
                  { id: 'map', label: 'Boundary & Coordinates' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`pb-2.5 px-3 -mb-px transition ${
                      activeTab === t.id
                        ? 'border-b-2 border-teal-600 text-teal-800'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* TAB: Inventory */}
              {activeTab === 'inventory' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-teal-50/60 p-4 rounded-2xl border border-teal-200 text-center">
                    <div>
                      <span className="text-xs text-gray-500">Reported Trees</span>
                      <p className="text-lg font-bold text-gray-900">{reviewModal.totalReportedTrees || reviewModal.numberOfTrees}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Baseline Carbon</span>
                      <p className="text-lg font-bold text-teal-800">{(reviewModal.baselineCarbonStockKg || 0).toLocaleString()} kg C</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Baseline CO₂e</span>
                      <p className="text-lg font-bold text-emerald-700">{(reviewModal.baselineCO2eTonnes || 0).toLocaleString()} t</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Holding Period</span>
                      <p className="text-lg font-bold text-gray-900">{reviewModal.holdingPeriodYears || 2} Years</p>
                    </div>
                  </div>

                  <div className="border border-gray-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-100 text-gray-700 font-semibold uppercase text-[11px]">
                        <tr>
                          <th className="py-2.5 px-3">Species</th>
                          <th className="py-2.5 px-2">Count</th>
                          <th className="py-2.5 px-2">DBH</th>
                          <th className="py-2.5 px-2">Height</th>
                          <th className="py-2.5 px-2">Density (ρ)</th>
                          <th className="py-2.5 px-2">Allometry</th>
                          <th className="py-2.5 px-2 text-right">CO₂e (t)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {reviewModal.trees?.map((tr, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 px-3 font-semibold text-gray-900">{tr.commonName || tr.species}</td>
                            <td className="py-2.5 px-2">{tr.numberOfTrees}</td>
                            <td className="py-2.5 px-2">{tr.avgDBH} cm</td>
                            <td className="py-2.5 px-2">{tr.avgHeight} m</td>
                            <td className="py-2.5 px-2 font-mono">{tr.woodDensity || '-'}</td>
                            <td className="py-2.5 px-2 text-gray-600 truncate max-w-[150px]" title={tr.equationUsed}>
                              {tr.equationUsed || 'Chave 2014'}
                            </td>
                            <td className="py-2.5 px-2 text-right font-bold text-teal-800">{tr.co2e_tonnes}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB: Photos */}
              {activeTab === 'photos' && (
                <div className="space-y-4">
                  {['overview', 'fullTree', 'leafBark', 'dbhMeasurement'].map((k) => {
                    const photos = reviewModal.categorizedImages?.[k] || [];
                    return (
                      <div key={k} className="border border-gray-200 rounded-xl p-3 bg-gray-50/50">
                        <span className="text-xs font-bold text-gray-800 uppercase block mb-2">
                          {k === 'overview'
                            ? `Field Overview Photographs (${photos.length} uploaded)`
                            : k === 'fullTree'
                            ? `Full Tree Canopy & Trunk (${photos.length} uploaded)`
                            : k === 'leafBark'
                            ? `Leaf & Bark Close-Ups (${photos.length} uploaded)`
                            : `Trunk DBH Measurement Readings (${photos.length} uploaded)`}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {photos.map((p, i) => (
                            <a key={i} href={p} target="_blank" rel="noreferrer" className="block w-24 h-24 rounded-lg overflow-hidden border">
                              <img src={p} alt="Evidence" className="w-full h-full object-cover hover:scale-105 transition" />
                            </a>
                          ))}
                          {photos.length === 0 && (
                            <p className="text-xs text-gray-400 italic py-2">No photos in this category</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB: Documents */}
              {activeTab === 'documents' && (
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-gray-700 uppercase">Uploaded Ownership & Legal Documents</h4>
                  {reviewModal.ownershipDocuments?.length === 0 ? (
                    <p className="text-xs text-gray-500 py-3">No legal ownership documents attached.</p>
                  ) : (
                    <div className="space-y-2">
                      {reviewModal.ownershipDocuments?.map((doc, idx) => (
                        <div key={idx} className="p-3 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between text-xs">
                          <span className="font-semibold text-gray-800 truncate">{doc.name}</span>
                          <a href={doc.url} target="_blank" rel="noreferrer" className="px-3 py-1 bg-teal-600 text-white rounded-lg font-medium">
                            Open Document
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: Map */}
              {activeTab === 'map' && (
                <div className="space-y-3">
                  <div style={{ height: '300px', width: '100%' }} className="rounded-xl overflow-hidden border border-gray-200">
                    <MapContainer
                      center={[reviewModal.landCoordinates?.lat || 20.5937, reviewModal.landCoordinates?.lng || 78.9629]}
                      zoom={14}
                      style={{ height: '100%', width: '100%' }}
                    >
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      {reviewModal.landCoordinates && (
                        <Marker position={[reviewModal.landCoordinates.lat, reviewModal.landCoordinates.lng]} />
                      )}
                      {reviewModal.landBoundary?.length >= 3 && (
                        <Polygon
                          positions={reviewModal.landBoundary.map((p) => [p.lat, p.lng])}
                          pathOptions={{ color: '#0d9488', fillColor: '#14b8a6', fillOpacity: 0.3 }}
                        />
                      )}
                    </MapContainer>
                  </div>
                  <p className="text-xs text-gray-600 font-mono">
                    Center: Lat {reviewModal.landCoordinates?.lat}, Lng {reviewModal.landCoordinates?.lng}
                  </p>
                </div>
              )}

              {/* Admin Review Action Form */}
              <div className="mt-6 pt-5 border-t border-gray-200 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Admin Audit Remarks</label>
                  <textarea
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    rows={2}
                    placeholder="Enter audit notes (e.g. Verified coordinates against satellite canopy and confirmed species identification)."
                    className="w-full px-3 py-2 border rounded-xl text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Rejection Reason <span className="text-gray-400 font-normal">(Required if rejecting)</span>
                  </label>
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Inconclusive tree height readings; satellite imagery indicates cleared plot."
                    className="w-full px-3 py-2 border rounded-xl text-xs focus:ring-2 focus:ring-red-500 outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    onClick={() => handleReview(reviewModal._id, 'approved')}
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <HiCheck className="w-5 h-5" /> Approve Baseline & Start Tracking
                  </button>
                  <button
                    onClick={() => handleReview(reviewModal._id, 'rejected')}
                    className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <HiX className="w-5 h-5" /> Reject Registration
                  </button>
                  <button
                    onClick={() => setReviewModal(null)}
                    className="px-5 py-3 border border-gray-300 rounded-xl text-xs font-semibold hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PERIODIC VERIFICATION AUDIT MODAL */}
        {verificationRequestModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 shadow-2xl">
              <div className="flex items-center justify-between pb-4 border-b border-gray-200 mb-5">
                <div>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Periodic Carbon Credit Issuance Audit
                  </span>
                  <h3 className="text-xl font-bold text-gray-900 mt-1">
                    {verificationRequestModal.submission.landTitle}
                  </h3>
                  <p className="text-xs text-gray-500 font-mono">
                    Owner: {verificationRequestModal.submission.userId?.name} ({verificationRequestModal.submission.userId?.email})
                  </p>
                </div>
                <button
                  onClick={() => setVerificationRequestModal(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full"
                >
                  <HiX className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Net Sequestration Calculation Banner */}
                <div className="bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 rounded-2xl p-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div>
                      <span className="text-xs text-gray-500">Baseline CO₂e</span>
                      <p className="text-base font-bold text-gray-900 mt-0.5">
                        {(verificationRequestModal.submission.baselineCO2eTonnes || 0).toLocaleString()} t
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">New Measured CO₂e</span>
                      <p className="text-base font-bold text-teal-800 mt-0.5">
                        {Math.round((verificationRequestModal.request.calculatedCO2eKg / 1000) * 100) / 100} t
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Gross Increase</span>
                      <p className="text-base font-bold text-emerald-700 mt-0.5">
                        {Math.round((verificationRequestModal.request.netIncreaseKg / 1000) * 100) / 100} t
                      </p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Buffer Deduction (10%)</span>
                      <p className="text-base font-bold text-amber-700 mt-0.5">10% buffer</p>
                    </div>
                  </div>
                </div>

                {/* Evidence Photos submitted with this request */}
                <div>
                  <h4 className="text-xs font-bold text-gray-700 uppercase mb-2">Submitted Verification Field Photos</h4>
                  <div className="flex flex-wrap gap-2.5">
                    {verificationRequestModal.request.evidencePhotos?.map((p, i) => (
                      <a key={i} href={p} target="_blank" rel="noreferrer" className="block w-20 h-20 rounded-lg overflow-hidden border">
                        <img src={p} alt="Verification audit proof" className="w-full h-full object-cover" />
                      </a>
                    ))}
                    {verificationRequestModal.request.evidencePhotos?.length === 0 && (
                      <p className="text-xs text-gray-400 italic">No additional photos uploaded</p>
                    )}
                  </div>
                </div>

                {/* Landowner growth notes */}
                {verificationRequestModal.request.notes && (
                  <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 text-xs">
                    <span className="font-bold text-gray-700 block mb-0.5">Landowner Audit Notes:</span>
                    <p className="text-gray-600">{verificationRequestModal.request.notes}</p>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Admin Audit Remarks</label>
                  <textarea
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    rows={2}
                    placeholder="e.g. Biomass growth authenticated. Issuing certified carbon credits to landowner tradable wallet."
                    className="w-full px-3 py-2 border rounded-xl text-xs"
                  />
                </div>

                <div className="flex gap-3 pt-3">
                  <button
                    onClick={() =>
                      handleReviewVerificationRequest(
                        verificationRequestModal.submission._id,
                        verificationRequestModal.request._id,
                        'approved'
                      )
                    }
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <HiShieldCheck className="w-5 h-5" /> Approve & Issue Verified Credits
                  </button>
                  <button
                    onClick={() =>
                      handleReviewVerificationRequest(
                        verificationRequestModal.submission._id,
                        verificationRequestModal.request._id,
                        'rejected'
                      )
                    }
                    className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <HiX className="w-5 h-5" /> Reject Request
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminSubmissions;
