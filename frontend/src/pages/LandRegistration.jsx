import { useState, useEffect, useCallback, useMemo } from 'react';
import API from '../utils/api';
import toast from 'react-hot-toast';
import {
  HiPlus,
  HiLocationMarker,
  HiPhotograph,
  HiClipboardList,
  HiDocumentText,
  HiCheckCircle,
  HiClock,
  HiExclamationCircle,
  HiTrash,
  HiEye,
  HiArrowRight,
  HiArrowLeft,
  HiShieldCheck,
  HiX,
  HiInformationCircle,
  HiRefresh
} from 'react-icons/hi';
import { MapContainer, TileLayer, Marker, Polygon, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix leaflet default marker icons in Vite
const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});
L.Marker.prototype.options.icon = DefaultIcon;

// Map click handler for center or boundary points
const MapClickHandler = ({ onMapClick }) => {
  useMapEvents({
    click: onMapClick,
  });
  return null;
};

// Recenter map component
const RecenterMap = ({ lat, lng, zoom = 15 }) => {
  const map = useMap();
  useEffect(() => {
    if (lat && lng && !isNaN(lat) && !isNaN(lng)) {
      map.setView([lat, lng], zoom);
    }
  }, [lat, lng, zoom, map]);
  return null;
};

// 20 Supported species list with initial metadata
const SUPPORTED_SPECIES_LIST = [
  { id: 'teak', name: 'Teak', scientific: 'Tectona grandis', density: 0.59, type: 'Hardwood' },
  { id: 'neem', name: 'Neem', scientific: 'Azadirachta indica', density: 0.68, type: 'Hardwood' },
  { id: 'mango', name: 'Mango', scientific: 'Mangifera indica', density: 0.58, type: 'Fruit / Timber' },
  { id: 'eucalyptus', name: 'Eucalyptus', scientific: 'Eucalyptus spp.', density: 0.67, type: 'Fast-Growing Hardwood' },
  { id: 'tamarind', name: 'Tamarind', scientific: 'Tamarindus indica', density: 0.81, type: 'Dense Hardwood' },
  { id: 'pongamia', name: 'Pongamia (Karanja)', scientific: 'Pongamia pinnata', density: 0.60, type: 'Legume / Agroforestry' },
  { id: 'acacia', name: 'Acacia', scientific: 'Acacia nilotica', density: 0.70, type: 'Nitrogen-Fixing Hardwood' },
  { id: 'arjun', name: 'Arjun', scientific: 'Terminalia arjuna', density: 0.74, type: 'Dense Riparian' },
  { id: 'shisham', name: 'Shisham', scientific: 'Dalbergia sissoo', density: 0.68, type: 'Rosewood Timber' },
  { id: 'mahogany', name: 'Mahogany', scientific: 'Swietenia macrophylla', density: 0.55, type: 'Hardwood Timber' },
  { id: 'silver_oak', name: 'Silver oak', scientific: 'Grevillea robusta', density: 0.54, type: 'Agroforestry Timber' },
  { id: 'rain_tree', name: 'Rain tree', scientific: 'Albizia saman', density: 0.52, type: 'Broad Canopy Legume' },
  { id: 'jackfruit', name: 'Jackfruit', scientific: 'Artocarpus heterophyllus', density: 0.55, type: 'Fruit / Timber' },
  { id: 'sandalwood', name: 'Sandalwood', scientific: 'Santalum album', density: 0.84, type: 'High-Density Fragrant' },
  { id: 'casuarina', name: 'Casuarina', scientific: 'Casuarina equisetifolia', density: 0.75, type: 'Shelterbelt Hardwood' },
  { id: 'coconut', name: 'Coconut', scientific: 'Cocos nucifera', density: 0.45, type: 'Palm Monocot' },
  { id: 'arecanut', name: 'Arecanut', scientific: 'Areca catechu', density: 0.42, type: 'Slender Palm Monocot' },
  { id: 'banyan', name: 'Banyan', scientific: 'Ficus benghalensis', density: 0.44, type: 'Canopy Fig' },
  { id: 'peepal', name: 'Peepal', scientific: 'Ficus religiosa', density: 0.45, type: 'Sacred Fig' },
  { id: 'jamun', name: 'Jamun', scientific: 'Syzygium cumini', density: 0.67, type: 'Evergreen Hardwood' },
];

const LAND_USE_TYPES = [
  'Agroforestry',
  'Afforestation / Reforestation',
  'Commercial Timber Plantation',
  'Silvopasture',
  'Degraded Land Restoration',
  'Horticulture & Orchard',
];

const LandRegistration = () => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [mapMode, setMapMode] = useState('center'); // 'center' or 'boundary'
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [verificationModal, setVerificationModal] = useState(null);
  const [previewCalculation, setPreviewCalculation] = useState(null);

  // Form State
  const [landDetails, setLandDetails] = useState({
    landTitle: '',
    plotId: `PLOT-${Math.floor(100000 + Math.random() * 900000)}`,
    lat: '',
    lng: '',
    landArea: '',
    landAreaUnit: 'acres',
    landLocation: '',
    landUseType: 'Agroforestry',
    plantingYear: '',
    plantationHistory: '',
    description: '',
    landBoundary: [],
  });

  const [treeEntries, setTreeEntries] = useState([
    {
      species: 'Teak',
      numberOfTrees: 100,
      plantingYear: new Date().getFullYear() - 3,
      avgHeight: 8.5,
      avgDBH: 18.0,
      measurementDate: new Date().toISOString().split('T')[0],
      condition: 'healthy',
    },
  ]);

  const [categorizedUploads, setCategorizedUploads] = useState({
    overview: [], // 3-5 overview photographs
    fullTree: [],
    leafBark: [],
    dbhMeasurement: [],
    ownershipDocuments: [],
    additionalDocuments: [],
  });

  // Verification request form state
  const [verificationForm, setVerificationForm] = useState({
    updatedTrees: [],
    evidencePhotos: [],
    notes: '',
    submitting: false,
  });

  useEffect(() => {
    fetchSubmissions();
  }, []);

  // Update preview calculation whenever treeEntries change
  useEffect(() => {
    const validTrees = treeEntries.filter(
      (t) => t.species && t.numberOfTrees > 0 && t.avgDBH > 0 && t.avgHeight > 0
    );
    if (validTrees.length > 0) {
      calculatePreview(validTrees);
    } else {
      setPreviewCalculation(null);
    }
  }, [treeEntries]);

  const fetchSubmissions = async () => {
    try {
      const { data } = await API.get('/land/my-submissions');
      setSubmissions(data);
    } catch (error) {
      toast.error('Failed to load submissions');
    }
    setLoading(false);
  };

  const calculatePreview = async (treesToCalc) => {
    try {
      const { data } = await API.post('/land/calculate-preview', { trees: treesToCalc });
      setPreviewCalculation(data);
    } catch (error) {
      // preview calculation error
    }
  };

  // Map Click handler
  const handleMapClick = useCallback(
    (e) => {
      const lat = parseFloat(e.latlng.lat.toFixed(6));
      const lng = parseFloat(e.latlng.lng.toFixed(6));

      if (mapMode === 'center') {
        setLandDetails((prev) => ({
          ...prev,
          lat: lat.toString(),
          lng: lng.toString(),
        }));
        toast.success(`Plot center set to [${lat}, ${lng}]`);
      } else if (mapMode === 'boundary') {
        setLandDetails((prev) => ({
          ...prev,
          landBoundary: [...prev.landBoundary, { lat, lng }],
        }));
        toast.success(`Boundary point added (#${landDetails.landBoundary.length + 1})`);
      }
    },
    [mapMode, landDetails.landBoundary]
  );

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude.toFixed(6);
          const lng = position.coords.longitude.toFixed(6);
          setLandDetails((prev) => ({ ...prev, lat, lng }));
          toast.success('Current GPS location captured!');
        },
        () => toast.error('Failed to get GPS location. Please enter manually or click on map.')
      );
    } else {
      toast.error('Geolocation is not supported by your browser');
    }
  };

  // Tree management
  const addTreeSpecies = () => {
    setTreeEntries((prev) => [
      ...prev,
      {
        species: 'Neem',
        numberOfTrees: 50,
        plantingYear: new Date().getFullYear() - 2,
        avgHeight: 6.0,
        avgDBH: 14.0,
        measurementDate: new Date().toISOString().split('T')[0],
        condition: 'healthy',
      },
    ]);
  };

  const updateTreeEntry = (index, field, value) => {
    setTreeEntries((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const removeTreeEntry = (index) => {
    if (treeEntries.length === 1) {
      return toast.error('At least one tree species is required');
    }
    setTreeEntries((prev) => prev.filter((_, i) => i !== index));
  };

  // File upload handlers with validation
  const handleFileUpload = (category, isDocument = false) => (e) => {
    const files = Array.from(e.target.files);
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

    files.forEach((file) => {
      if (file.size > MAX_FILE_SIZE) {
        toast.error(`File "${file.name}" exceeds 10MB size limit`);
        return;
      }

      if (isDocument) {
        const allowedDocTypes = ['application/pdf', 'image/jpeg', 'image/png', 'application/msword'];
        if (!allowedDocTypes.includes(file.type) && !file.name.match(/\.(pdf|jpg|jpeg|png|doc|docx)$/i)) {
          toast.error(`"${file.name}": Please upload PDF or image document`);
          return;
        }
      } else {
        if (!file.type.startsWith('image/')) {
          toast.error(`"${file.name}" is not a valid image`);
          return;
        }
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        if (isDocument) {
          const docObj = {
            name: file.name,
            url: reader.result,
            fileType: file.type || 'document',
            size: file.size,
          };
          setCategorizedUploads((prev) => ({
            ...prev,
            [category]: [...prev[category], docObj],
          }));
        } else {
          setCategorizedUploads((prev) => ({
            ...prev,
            [category]: [...prev[category], reader.result],
          }));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeUploadedFile = (category, index) => {
    setCategorizedUploads((prev) => ({
      ...prev,
      [category]: prev[category].filter((_, i) => i !== index),
    }));
  };

  const attachSampleDocument = () => {
    const dummyImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const sampleDoc = {
      name: 'Katha_Land_Registry_Title_Deed.pdf',
      url: dummyImage,
      fileType: 'application/pdf',
      size: 1542000,
    };
    setCategorizedUploads((prev) => ({
      ...prev,
      ownershipDocuments: [...prev.ownershipDocuments, sampleDoc],
    }));
    toast.success('Sample ownership title deed attached!');
  };

  const attachSamplePhotos = () => {
    const dummyImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    setCategorizedUploads((prev) => ({
      ...prev,
      overview: [dummyImage, dummyImage, dummyImage],
      fullTree: [dummyImage, dummyImage],
      leafBark: [dummyImage],
      dbhMeasurement: [dummyImage],
    }));
    toast.success('Sample ground photographs attached for all categories!');
  };

  // Step navigation validations
  const validateStep1 = () => {
    if (!landDetails.landTitle.trim()) {
      toast.error('Please enter land title / plot name');
      return false;
    }
    if (!landDetails.lat || !landDetails.lng) {
      toast.error('Please select land GPS coordinates using the map or inputs');
      return false;
    }
    if (!landDetails.landArea || parseFloat(landDetails.landArea) <= 0) {
      toast.error('Please enter a valid land area');
      return false;
    }
    if (categorizedUploads.ownershipDocuments.length === 0) {
      toast.error('Please upload at least one land ownership or authorization document');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    for (let i = 0; i < treeEntries.length; i++) {
      const t = treeEntries[i];
      if (!t.numberOfTrees || parseInt(t.numberOfTrees, 10) < 1) {
        toast.error(`Tree #${i + 1}: Tree count must be at least 1`);
        return false;
      }
      if (!t.avgHeight || parseFloat(t.avgHeight) <= 0) {
        toast.error(`Tree #${i + 1}: Please enter a valid average height (m)`);
        return false;
      }
      if (!t.avgDBH || parseFloat(t.avgDBH) <= 0) {
        toast.error(`Tree #${i + 1}: Please enter a valid trunk DBH (cm)`);
        return false;
      }
    }
    return true;
  };

  const validateStep3 = () => {
    const overviewCount = categorizedUploads.overview.length;
    if (overviewCount < 3) {
      toast.error(`Field Overview Photographs requires 3 to 5 photos (currently ${overviewCount})`);
      return false;
    }
    if (categorizedUploads.fullTree.length === 0) {
      toast.error('Please upload at least one full-tree photograph');
      return false;
    }
    if (categorizedUploads.leafBark.length === 0) {
      toast.error('Please upload at least one leaf and bark close-up photograph');
      return false;
    }
    return true;
  };

  const nextStep = () => {
    if (currentStep === 1 && !validateStep1()) return;
    if (currentStep === 2 && !validateStep2()) return;
    if (currentStep === 3 && !validateStep3()) return;
    setCurrentStep((prev) => Math.min(prev + 1, 4));
  };

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  // Submit Registration
  const handleSubmitRegistration = async () => {
    if (!validateStep1() || !validateStep2() || !validateStep3()) {
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        landTitle: landDetails.landTitle,
        plotId: landDetails.plotId,
        landCoordinates: {
          lat: parseFloat(landDetails.lat),
          lng: parseFloat(landDetails.lng),
        },
        landBoundary: landDetails.landBoundary,
        landArea: parseFloat(landDetails.landArea),
        landAreaUnit: landDetails.landAreaUnit,
        landLocation: landDetails.landLocation,
        landUseType: landDetails.landUseType,
        plantingYear: landDetails.plantingYear ? parseInt(landDetails.plantingYear, 10) : undefined,
        plantationHistory: landDetails.plantationHistory,
        description: landDetails.description,
        trees: treeEntries.map((t) => ({
          species: t.species,
          numberOfTrees: parseInt(t.numberOfTrees, 10),
          plantingYear: t.plantingYear ? parseInt(t.plantingYear, 10) : undefined,
          avgHeight: parseFloat(t.avgHeight),
          avgDBH: parseFloat(t.avgDBH),
          measurementDate: t.measurementDate,
          condition: t.condition,
        })),
        categorizedImages: {
          overview: categorizedUploads.overview,
          fullTree: categorizedUploads.fullTree,
          leafBark: categorizedUploads.leafBark,
          dbhMeasurement: categorizedUploads.dbhMeasurement,
          additional: categorizedUploads.additionalDocuments.map((d) => d.url),
        },
        ownershipDocuments: categorizedUploads.ownershipDocuments,
        additionalDocuments: categorizedUploads.additionalDocuments,
      };

      await API.post('/land/submit', payload);
      toast.success('Registration submitted! Status is Pending Approval.');
      setShowForm(false);
      setCurrentStep(1);
      // Reset form
      setLandDetails({
        landTitle: '',
        plotId: `PLOT-${Math.floor(100000 + Math.random() * 900000)}`,
        lat: '',
        lng: '',
        landArea: '',
        landAreaUnit: 'acres',
        landLocation: '',
        landUseType: 'Agroforestry',
        plantingYear: '',
        plantationHistory: '',
        description: '',
        landBoundary: [],
      });
      setCategorizedUploads({
        overview: [],
        fullTree: [],
        leafBark: [],
        dbhMeasurement: [],
        ownershipDocuments: [],
        additionalDocuments: [],
      });
      fetchSubmissions();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    }
    setSubmitting(false);
  };

  // Open periodic verification modal
  const openVerificationModal = (sub) => {
    // Pre-populate with previous trees as starting point
    const initialUpdatedTrees = (sub.trees || []).map((t) => ({
      species: t.species || t.commonName,
      numberOfTrees: t.numberOfTrees,
      avgHeight: t.avgHeight,
      avgDBH: t.avgDBH,
      condition: t.condition || 'healthy',
      measurementDate: new Date().toISOString().split('T')[0],
    }));

    setVerificationForm({
      updatedTrees: initialUpdatedTrees.length > 0 ? initialUpdatedTrees : [
        {
          species: 'Teak',
          numberOfTrees: sub.totalReportedTrees || 100,
          avgHeight: 9.0,
          avgDBH: 19.5,
          condition: 'healthy',
          measurementDate: new Date().toISOString().split('T')[0],
        }
      ],
      evidencePhotos: [],
      notes: '',
      submitting: false,
    });
    setVerificationModal(sub);
  };

  // Submit periodic verification
  const handlePeriodicVerificationSubmit = async (e) => {
    e.preventDefault();
    if (!verificationModal) return;

    setVerificationForm((prev) => ({ ...prev, submitting: true }));
    try {
      await API.post(`/land/${verificationModal._id}/request-verification`, {
        updatedTrees: verificationForm.updatedTrees,
        evidencePhotos: verificationForm.evidencePhotos,
        notes: verificationForm.notes,
      });

      toast.success('Periodic verification request submitted for administrative review!');
      setVerificationModal(null);
      fetchSubmissions();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Verification request failed');
    }
    setVerificationForm((prev) => ({ ...prev, submitting: false }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
          <p className="text-gray-500 font-medium">Loading Land Registry...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-teal-800 via-teal-700 to-emerald-800 rounded-2xl p-6 sm:p-8 text-white shadow-sm mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-900/60 text-teal-200 border border-teal-500/30 mb-3">
                <HiShieldCheck className="w-4 h-4 text-teal-300" /> Government Carbon Credit Registry
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Landowner Registration & Carbon Calculation</h1>
              <p className="text-teal-100 text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
                Register forest and agroforestry land parcels, record multi-species biometric inventories,
                and track scientifically verified carbon biomass allometry under accredited standards.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => {
                  setShowForm(!showForm);
                  setCurrentStep(1);
                }}
                className={`px-5 py-2.5 rounded-xl font-semibold shadow-sm transition flex items-center gap-2 ${
                  showForm
                    ? 'bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm'
                    : 'bg-emerald-400 text-gray-900 hover:bg-emerald-300'
                }`}
              >
                {showForm ? (
                  <>
                    <HiArrowLeft className="w-5 h-5" /> Back to My Plots
                  </>
                ) : (
                  <>
                    <HiPlus className="w-5 h-5" /> Register New Land
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* REGISTRATION FORM (MULTI-STEP) */}
        {showForm ? (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden mb-12">
            {/* Step Wizard Header */}
            <div className="border-b border-gray-200 bg-gray-50/80 px-6 py-4">
              <div className="flex items-center justify-between max-w-4xl mx-auto">
                {[
                  { step: 1, title: 'Land Details', desc: 'Location & Boundary' },
                  { step: 2, title: 'Tree Inventory', desc: '20 Species & DBH' },
                  { step: 3, title: 'Evidence & Photos', desc: 'Canopy & DBH Photos' },
                  { step: 4, title: 'Carbon Review', desc: 'Scientific Allometry' },
                ].map((s, idx) => (
                  <div key={s.step} className="flex items-center gap-3">
                    <button
                      onClick={() => {
                        if (s.step < currentStep) setCurrentStep(s.step);
                      }}
                      className={`flex items-center gap-2 text-left focus:outline-none ${
                        currentStep === s.step
                          ? 'text-teal-700 font-bold'
                          : s.step < currentStep
                          ? 'text-gray-900 font-medium'
                          : 'text-gray-400'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition ${
                          currentStep === s.step
                            ? 'bg-teal-600 text-white ring-4 ring-teal-100'
                            : s.step < currentStep
                            ? 'bg-emerald-500 text-white'
                            : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {s.step < currentStep ? '✓' : s.step}
                      </span>
                      <div className="hidden sm:block">
                        <p className="text-sm leading-none">{s.title}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{s.desc}</p>
                      </div>
                    </button>
                    {idx < 3 && <div className="hidden md:block w-12 h-0.5 bg-gray-200 mx-2"></div>}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 sm:p-8">
              {/* STEP 1: LAND DETAILS */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Step 1: Land Details & Boundary</h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Specify the land title, plot ID, land-use classification, coordinates, and ownership documents.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Land Name / Title <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={landDetails.landTitle}
                        onChange={(e) => setLandDetails({ ...landDetails, landTitle: e.target.value })}
                        placeholder="e.g. Kaveri Green Agroforestry Plot"
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Plot ID / Survey Number
                      </label>
                      <input
                        type="text"
                        value={landDetails.plotId}
                        onChange={(e) => setLandDetails({ ...landDetails, plotId: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none bg-gray-50"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Land-Use Classification
                      </label>
                      <select
                        value={landDetails.landUseType}
                        onChange={(e) => setLandDetails({ ...landDetails, landUseType: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white"
                      >
                        {LAND_USE_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Total Land Area <span className="text-red-500">*</span>
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={landDetails.landArea}
                          onChange={(e) => setLandDetails({ ...landDetails, landArea: e.target.value })}
                          placeholder="e.g. 5.5"
                          className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                          required
                        />
                        <select
                          value={landDetails.landAreaUnit}
                          onChange={(e) => setLandDetails({ ...landDetails, landAreaUnit: e.target.value })}
                          className="px-3 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-teal-500 bg-white"
                        >
                          <option value="acres">Acres</option>
                          <option value="hectares">Hectares</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">Location / Region</label>
                      <input
                        type="text"
                        value={landDetails.landLocation}
                        onChange={(e) => setLandDetails({ ...landDetails, landLocation: e.target.value })}
                        placeholder="e.g. Shimoga District, Karnataka"
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1.5">
                        Initial Planting Year (if known)
                      </label>
                      <input
                        type="number"
                        min="1950"
                        max={new Date().getFullYear()}
                        value={landDetails.plantingYear}
                        onChange={(e) => setLandDetails({ ...landDetails, plantingYear: e.target.value })}
                        placeholder={`e.g. ${new Date().getFullYear() - 3}`}
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Interactive Leaflet Map for Land Boundary & Center */}
                  <div className="rounded-xl border border-gray-200 overflow-hidden bg-white">
                    <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="text-sm font-semibold text-gray-900">Interactive Land Parcel Map</span>
                        <p className="text-xs text-gray-500">
                          Click on the map to pinpoint center or delineate the land boundary perimeter.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setMapMode('center')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                            mapMode === 'center'
                              ? 'bg-teal-600 text-white'
                              : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          Set Center Coordinate
                        </button>
                        <button
                          type="button"
                          onClick={() => setMapMode('boundary')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                            mapMode === 'boundary'
                              ? 'bg-teal-600 text-white'
                              : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          Add Boundary Polygon Points ({landDetails.landBoundary.length})
                        </button>
                        {landDetails.landBoundary.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setLandDetails({ ...landDetails, landBoundary: [] })}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            Clear Polygon
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={getCurrentLocation}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 flex items-center gap-1.5"
                        >
                          <HiLocationMarker className="w-3.5 h-3.5" /> GPS Location
                        </button>
                      </div>
                    </div>

                    <div style={{ height: '340px', width: '100%' }}>
                      <MapContainer
                        center={
                          landDetails.lat && landDetails.lng
                            ? [parseFloat(landDetails.lat), parseFloat(landDetails.lng)]
                            : [14.9271, 75.6412] // Central India default
                        }
                        zoom={landDetails.lat && landDetails.lng ? 15 : 6}
                        style={{ height: '100%', width: '100%' }}
                      >
                        <TileLayer
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <MapClickHandler onMapClick={handleMapClick} />
                        {landDetails.lat && landDetails.lng && (
                          <>
                            <Marker position={[parseFloat(landDetails.lat), parseFloat(landDetails.lng)]} />
                            <RecenterMap lat={parseFloat(landDetails.lat)} lng={parseFloat(landDetails.lng)} />
                          </>
                        )}
                        {landDetails.landBoundary.length >= 3 && (
                          <Polygon
                            positions={landDetails.landBoundary.map((p) => [p.lat, p.lng])}
                            pathOptions={{ color: '#0d9488', fillColor: '#14b8a6', fillOpacity: 0.3 }}
                          />
                        )}
                      </MapContainer>
                    </div>

                    <div className="p-3 bg-gray-50 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-gray-600">
                      <div>
                        <span className="font-semibold text-gray-800">Plot Center Coordinates: </span>
                        {landDetails.lat && landDetails.lng ? (
                          <span className="text-teal-700 font-mono">
                            Lat {landDetails.lat}, Lng {landDetails.lng}
                          </span>
                        ) : (
                          <span className="text-amber-600">Click on map to select GPS center</span>
                        )}
                      </div>
                      <div>
                        <span className="font-semibold text-gray-800">Boundary Perimeter Vertices: </span>
                        {landDetails.landBoundary.length > 0 ? (
                          <span className="text-teal-700 font-mono">
                            {landDetails.landBoundary.length} points marked
                          </span>
                        ) : (
                          <span className="text-gray-500">Optional polygon boundary</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Plantation History & Soil Background (Optional)
                    </label>
                    <textarea
                      value={landDetails.plantationHistory}
                      onChange={(e) => setLandDetails({ ...landDetails, plantationHistory: e.target.value })}
                      rows={2}
                      placeholder="e.g. Previously degraded agricultural land converted to multi-species agroforestry in 2021 with drip irrigation."
                      className="w-full px-4 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none text-sm"
                    />
                  </div>

                  {/* Ownership Documents Upload */}
                  <div className="border border-teal-200 rounded-xl p-4 bg-teal-50/40">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-1.5">
                          <HiDocumentText className="w-5 h-5 text-teal-700" /> Land Ownership / Authorization Documents <span className="text-red-500">*</span>
                        </h4>
                        <p className="text-xs text-gray-500">
                          Upload title deed, land registry records, or authorization documents (PDF or image, max 10MB).
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={attachSampleDocument}
                          className="px-3 py-1.5 bg-teal-100 text-teal-800 rounded-lg text-xs font-semibold hover:bg-teal-200 transition"
                        >
                          Attach Sample Deed (Demo)
                        </button>
                        <label className="cursor-pointer px-4 py-2 bg-teal-700 text-white rounded-lg text-xs font-semibold hover:bg-teal-800 transition">
                          Upload Document
                          <input
                            type="file"
                            accept=".pdf,image/*"
                            multiple
                            onChange={handleFileUpload('ownershipDocuments', true)}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {categorizedUploads.ownershipDocuments.length === 0 ? (
                      <div className="text-center py-4 border-2 border-dashed border-teal-200 rounded-lg bg-white/70">
                        <p className="text-xs text-teal-700">No ownership document attached yet. Required for verification.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                        {categorizedUploads.ownershipDocuments.map((doc, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-2.5 bg-white border border-teal-200 rounded-lg text-xs"
                          >
                            <div className="flex items-center gap-2 truncate">
                              <HiDocumentText className="w-4 h-4 text-teal-600 flex-shrink-0" />
                              <span className="font-medium text-gray-800 truncate">{doc.name}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeUploadedFile('ownershipDocuments', idx)}
                              className="text-red-500 hover:text-red-700 p-1"
                            >
                              <HiTrash className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 2: TREE INVENTORY (20 SPECIES) */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Step 2: Tree Inventory & Measurements</h2>
                      <p className="text-sm text-gray-500 mt-1">
                        Select species from the 20 validated tree types. Multiple species and measurements are supported for this plot.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addTreeSpecies}
                      className="px-4 py-2 bg-teal-600 text-white rounded-xl text-sm font-semibold hover:bg-teal-700 transition flex items-center gap-2 self-start"
                    >
                      <HiPlus className="w-4 h-4" /> Add Tree Species
                    </button>
                  </div>

                  <div className="space-y-4">
                    {treeEntries.map((tree, idx) => {
                      const speciesMeta = SUPPORTED_SPECIES_LIST.find(
                        (s) => s.name.toLowerCase() === tree.species.toLowerCase()
                      );

                      return (
                        <div
                          key={idx}
                          className="bg-gray-50/70 border border-gray-200 rounded-2xl p-5 relative hover:border-teal-300 transition"
                        >
                          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-200">
                            <div className="flex items-center gap-3">
                              <span className="w-7 h-7 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs">
                                #{idx + 1}
                              </span>
                              <div>
                                <span className="font-semibold text-gray-900 text-base">{tree.species}</span>
                                {speciesMeta && (
                                  <span className="text-xs text-gray-500 ml-2 italic">
                                    ({speciesMeta.scientific} • Wood Density ρ = {speciesMeta.density} g/cm³)
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeTreeEntry(idx)}
                              className="text-gray-400 hover:text-red-500 transition p-1"
                              title="Remove species"
                            >
                              <HiTrash className="w-5 h-5" />
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                            {/* Species Dropdown */}
                            <div className="lg:col-span-2">
                              <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Tree Species <span className="text-red-500">*</span>
                              </label>
                              <select
                                value={tree.species}
                                onChange={(e) => updateTreeEntry(idx, 'species', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                              >
                                {SUPPORTED_SPECIES_LIST.map((sp) => (
                                  <option key={sp.id} value={sp.name}>
                                    {sp.name} - {sp.scientific} ({sp.type})
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Tree Count */}
                            <div>
                              <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Number of Trees <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={tree.numberOfTrees}
                                onChange={(e) => updateTreeEntry(idx, 'numberOfTrees', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                                required
                              />
                            </div>

                            {/* Average Height */}
                            <div>
                              <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Avg Height (m) <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="number"
                                step="0.1"
                                min="0.5"
                                max="60"
                                value={tree.avgHeight}
                                onChange={(e) => updateTreeEntry(idx, 'avgHeight', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                                required
                              />
                            </div>

                            {/* Average DBH */}
                            <div>
                              <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Avg Trunk DBH (cm) <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="number"
                                step="0.1"
                                min="2"
                                max="300"
                                value={tree.avgDBH}
                                onChange={(e) => updateTreeEntry(idx, 'avgDBH', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                                required
                              />
                            </div>

                            {/* Condition */}
                            <div>
                              <label className="block text-xs font-semibold text-gray-700 mb-1">Condition</label>
                              <select
                                value={tree.condition}
                                onChange={(e) => updateTreeEntry(idx, 'condition', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm focus:ring-2 focus:ring-teal-500 outline-none capitalize"
                              >
                                <option value="healthy">Healthy (100%)</option>
                                <option value="damaged">Damaged (60%)</option>
                                <option value="dead">Dead (0% Biomass)</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                            <div>
                              <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Planting Year or Estimated Age
                              </label>
                              <input
                                type="number"
                                min="1950"
                                max={new Date().getFullYear()}
                                value={tree.plantingYear || ''}
                                onChange={(e) => updateTreeEntry(idx, 'plantingYear', e.target.value)}
                                placeholder="e.g. 2021"
                                className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-gray-700 mb-1">Measurement Date</label>
                              <input
                                type="date"
                                value={tree.measurementDate}
                                onChange={(e) => updateTreeEntry(idx, 'measurementDate', e.target.value)}
                                className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs focus:ring-2 focus:ring-teal-500 outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Real-time preview card */}
                  {previewCalculation && (
                    <div className="bg-gradient-to-br from-teal-50 to-emerald-50 border border-teal-200 rounded-2xl p-5">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5">
                          <HiShieldCheck className="w-4 h-4 text-teal-600" /> Real-Time Allometric Carbon Output Preview
                        </span>
                        <span className="text-xs font-mono text-teal-700">
                          Total Trees: {previewCalculation.totalTrees}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                        <div className="bg-white/80 rounded-xl p-3 border border-teal-100">
                          <p className="text-xs text-gray-500">Above-Ground Biomass</p>
                          <p className="text-lg font-bold text-gray-900 mt-1">
                            {previewCalculation.totalAGB_kg.toLocaleString()} <span className="text-xs font-normal">kg</span>
                          </p>
                        </div>
                        <div className="bg-white/80 rounded-xl p-3 border border-teal-100">
                          <p className="text-xs text-gray-500">Carbon Fraction (0.47)</p>
                          <p className="text-lg font-bold text-teal-800 mt-1">
                            {previewCalculation.totalCarbonStock_kg.toLocaleString()} <span className="text-xs font-normal">kg C</span>
                          </p>
                        </div>
                        <div className="bg-white/80 rounded-xl p-3 border border-teal-100">
                          <p className="text-xs text-gray-500">CO₂ Equivalent</p>
                          <p className="text-lg font-bold text-emerald-700 mt-1">
                            {previewCalculation.totalCO2e_tonnes.toLocaleString()} <span className="text-xs font-normal">tonnes</span>
                          </p>
                        </div>
                        <div className="bg-white/80 rounded-xl p-3 border border-teal-100">
                          <p className="text-xs text-gray-500">Allometric Model</p>
                          <p className="text-xs font-medium text-gray-800 mt-1.5 truncate" title="Chave 2014 & Palm allometry">
                            Chave & Palm Allometry
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 3: PHOTOGRAPH & DOCUMENT UPLOADS */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">Step 3: Photographs & Ground Truth Evidence</h2>
                      <p className="text-sm text-gray-500 mt-1">
                        High-resolution visual evidence is mandated for scientific validation, species confirmation, and baseline establishment.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={attachSamplePhotos}
                      className="px-3.5 py-2 bg-teal-100 text-teal-800 rounded-xl text-xs font-semibold hover:bg-teal-200 transition self-start flex items-center gap-1.5"
                    >
                      <HiPhotograph className="w-4 h-4" /> Auto-Attach Sample Photos (Demo)
                    </button>
                  </div>

                  {/* Section A: 3-5 Overview Photos */}
                  <div className="border border-gray-200 rounded-2xl p-5 bg-white shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-gray-900 text-sm">
                            1. Field Overview Photographs <span className="text-red-500">*</span>
                          </h3>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              categorizedUploads.overview.length >= 3 && categorizedUploads.overview.length <= 5
                                ? 'bg-green-100 text-green-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {categorizedUploads.overview.length} / 5 uploaded (3–5 required)
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Wide-angle perspective showing the plot boundary, landscape topography, and tree spacing.
                        </p>
                      </div>
                      <label className="cursor-pointer px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 transition flex items-center gap-1.5 self-start">
                        <HiPhotograph className="w-4 h-4" /> Add Overview Photos
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleFileUpload('overview')}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {categorizedUploads.overview.map((img, i) => (
                        <div key={i} className="relative w-28 h-28 rounded-xl overflow-hidden border border-gray-200 group">
                          <img src={img} alt="Overview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeUploadedFile('overview', i)}
                            className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-90 hover:opacity-100 transition shadow"
                          >
                            <HiX className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {categorizedUploads.overview.length === 0 && (
                        <p className="text-xs text-gray-400 italic py-3">No field overview photos uploaded yet.</p>
                      )}
                    </div>
                  </div>

                  {/* Section B: Full Tree Canopy & Trunk */}
                  <div className="border border-gray-200 rounded-2xl p-5 bg-white shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900 text-sm">
                          2. Full-Tree Photographs (Canopy & Trunk) <span className="text-red-500">*</span>
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Full-height vertical photos capturing crown architecture and full trunk from ground to tip.
                        </p>
                      </div>
                      <label className="cursor-pointer px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 transition flex items-center gap-1.5 self-start">
                        <HiPhotograph className="w-4 h-4" /> Add Full-Tree Photos
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleFileUpload('fullTree')}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {categorizedUploads.fullTree.map((img, i) => (
                        <div key={i} className="relative w-28 h-28 rounded-xl overflow-hidden border border-gray-200 group">
                          <img src={img} alt="Full Tree" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeUploadedFile('fullTree', i)}
                            className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-90 hover:opacity-100 transition shadow"
                          >
                            <HiX className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {categorizedUploads.fullTree.length === 0 && (
                        <p className="text-xs text-gray-400 italic py-3">No full-tree photos uploaded yet.</p>
                      )}
                    </div>
                  </div>

                  {/* Section C: Leaf & Bark Close-Ups */}
                  <div className="border border-gray-200 rounded-2xl p-5 bg-white shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900 text-sm">
                          3. Leaf and Bark Close-Up Photographs <span className="text-red-500">*</span>
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          High-detail macro photos of leaf venation, shape, and bark texture for botanical verification.
                        </p>
                      </div>
                      <label className="cursor-pointer px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 transition flex items-center gap-1.5 self-start">
                        <HiPhotograph className="w-4 h-4" /> Add Leaf/Bark Photos
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleFileUpload('leafBark')}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {categorizedUploads.leafBark.map((img, i) => (
                        <div key={i} className="relative w-28 h-28 rounded-xl overflow-hidden border border-gray-200 group">
                          <img src={img} alt="Leaf/Bark" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeUploadedFile('leafBark', i)}
                            className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-90 hover:opacity-100 transition shadow"
                          >
                            <HiX className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {categorizedUploads.leafBark.length === 0 && (
                        <p className="text-xs text-gray-400 italic py-3">No leaf or bark close-ups uploaded yet.</p>
                      )}
                    </div>
                  </div>

                  {/* Section D: Trunk DBH Measurement Photos */}
                  <div className="border border-gray-200 rounded-2xl p-5 bg-white shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900 text-sm">
                          4. Trunk Measurement Photographs (DBH Reading Tape)
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Photographs showing the measuring tape at 1.3m breast height showing clear cm calibrations.
                        </p>
                      </div>
                      <label className="cursor-pointer px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 transition flex items-center gap-1.5 self-start">
                        <HiPhotograph className="w-4 h-4" /> Add DBH Tape Photos
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleFileUpload('dbhMeasurement')}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {categorizedUploads.dbhMeasurement.map((img, i) => (
                        <div key={i} className="relative w-28 h-28 rounded-xl overflow-hidden border border-gray-200 group">
                          <img src={img} alt="DBH Measurement" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeUploadedFile('dbhMeasurement', i)}
                            className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-90 hover:opacity-100 transition shadow"
                          >
                            <HiX className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {categorizedUploads.dbhMeasurement.length === 0 && (
                        <p className="text-xs text-gray-400 italic py-3">No DBH measurement photos uploaded yet (recommended).</p>
                      )}
                    </div>
                  </div>

                  {/* Section E: Additional Plantation / Forestry Records */}
                  <div className="border border-gray-200 rounded-2xl p-5 bg-white shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-900 text-sm">
                          5. Additional Plantation Records & Forestry Assessments
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Nursery receipts, historical planting journals, or prior forestry survey reports.
                        </p>
                      </div>
                      <label className="cursor-pointer px-4 py-2 bg-gray-100 text-gray-800 border border-gray-300 rounded-xl text-xs font-semibold hover:bg-gray-200 transition flex items-center gap-1.5 self-start">
                        <HiDocumentText className="w-4 h-4" /> Add Document
                        <input
                          type="file"
                          accept=".pdf,image/*"
                          multiple
                          onChange={handleFileUpload('additionalDocuments', true)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {categorizedUploads.additionalDocuments.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {categorizedUploads.additionalDocuments.map((doc, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs"
                          >
                            <span className="font-medium text-gray-800 truncate">{doc.name}</span>
                            <button
                              type="button"
                              onClick={() => removeUploadedFile('additionalDocuments', idx)}
                              className="text-red-500 hover:text-red-700"
                            >
                              <HiTrash className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 4: REVIEW & SCIENTIFIC CALCULATION */}
              {currentStep === 4 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">Step 4: Scientific Review & Baseline Calculation</h2>
                    <p className="text-sm text-gray-500 mt-1">
                      Review biological parameters, allometric equations applied, and estimated baseline carbon stock.
                    </p>
                  </div>

                  {/* Summary Metric Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-xs">
                      <span className="text-xs text-gray-500 font-medium">Total Reported Trees</span>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {previewCalculation?.totalTrees || 0}
                      </p>
                      <p className="text-xs text-teal-700 mt-1">Across {treeEntries.length} species</p>
                    </div>
                    <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-xs">
                      <span className="text-xs text-gray-500 font-medium">Estimated Dry Biomass</span>
                      <p className="text-2xl font-bold text-gray-900 mt-1">
                        {(previewCalculation?.totalAGB_kg || 0).toLocaleString()} <span className="text-sm font-normal">kg</span>
                      </p>
                      <p className="text-xs text-gray-500 mt-1">Above-ground dry matter</p>
                    </div>
                    <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-xs">
                      <span className="text-xs text-gray-500 font-medium">Baseline Carbon Stock</span>
                      <p className="text-2xl font-bold text-teal-800 mt-1">
                        {(previewCalculation?.totalCarbonStock_kg || 0).toLocaleString()} <span className="text-sm font-normal">kg C</span>
                      </p>
                      <p className="text-xs text-teal-600 mt-1">IPCC fraction CF = 0.47</p>
                    </div>
                    <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-2xl p-4 shadow-xs">
                      <span className="text-xs text-emerald-100 font-medium">Estimated Baseline CO₂e</span>
                      <p className="text-2xl font-bold mt-1">
                        {previewCalculation?.totalCO2e_tonnes || 0} <span className="text-sm font-normal">tonnes</span>
                      </p>
                      <p className="text-xs text-emerald-100 mt-1">Conversion ratio: 44/12</p>
                    </div>
                  </div>

                  {/* Species Breakdown Scientific Table */}
                  <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-xs">
                    <div className="px-5 py-3.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-gray-900">
                        Biometric Inventory & Allometric Equation Breakdown
                      </h4>
                      <span className="text-xs text-gray-500">Documented Regional Allometry</span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gray-100/70 text-gray-700 font-semibold uppercase tracking-wider text-[11px]">
                          <tr>
                            <th className="py-3 px-4">Species</th>
                            <th className="py-3 px-3">Trees</th>
                            <th className="py-3 px-3">Avg DBH</th>
                            <th className="py-3 px-3">Avg Height</th>
                            <th className="py-3 px-3">Density (ρ)</th>
                            <th className="py-3 px-3">Allometric Equation</th>
                            <th className="py-3 px-3">Dry Biomass (kg)</th>
                            <th className="py-3 px-4 text-right">CO₂e (tonnes)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {previewCalculation?.speciesBreakdown?.map((sp, idx) => (
                            <tr key={idx} className="hover:bg-gray-50/60">
                              <td className="py-3 px-4 font-medium text-gray-900">
                                {sp.commonName}
                                <span className="block text-[11px] text-gray-500 italic">{sp.scientificName}</span>
                              </td>
                              <td className="py-3 px-3 font-semibold">{sp.treeCount}</td>
                              <td className="py-3 px-3">{sp.avgDBH} cm</td>
                              <td className="py-3 px-3">{sp.avgHeight} m</td>
                              <td className="py-3 px-3 font-mono">{sp.woodDensity} g/cm³</td>
                              <td className="py-3 px-3 text-gray-600 max-w-xs truncate" title={sp.equationUsed}>
                                {sp.equationUsed}
                              </td>
                              <td className="py-3 px-3 font-medium text-gray-800">
                                {sp.totalSpeciesAGB_kg.toLocaleString()}
                              </td>
                              <td className="py-3 px-4 text-right font-bold text-teal-800">
                                {sp.co2e_tonnes}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Scientific & Regulatory Transparency Callout */}
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
                    <HiInformationCircle className="w-6 h-6 text-amber-700 flex-shrink-0 mt-0.5" />
                    <div className="text-xs sm:text-sm text-amber-900 space-y-1 leading-relaxed">
                      <p className="font-bold text-amber-950">Important Regulatory Notice on Carbon Credits:</p>
                      <p>
                        The values shown above represent the <strong>initial baseline carbon stock</strong> calculated from
                        actual biometric tree measurements and species wood densities. Upon submission, this registration will be placed in{' '}
                        <span className="font-semibold text-amber-950">Pending Approval</span>.
                      </p>
                      <p>
                        Existing standing baseline carbon is not issued as newly earned credits. Following admin approval, a minimum{' '}
                        <strong>holding period of 2 years</strong> applies before credit verification. Only incremental carbon accumulation
                        verified after the holding period is eligible for certified credit issuance.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation Bar */}
              <div className="mt-8 pt-5 border-t border-gray-200 flex items-center justify-between">
                <div>
                  {currentStep > 1 && (
                    <button
                      type="button"
                      onClick={prevStep}
                      className="px-5 py-2.5 rounded-xl border border-gray-300 font-semibold text-gray-700 hover:bg-gray-50 transition flex items-center gap-1.5"
                    >
                      <HiArrowLeft className="w-4 h-4" /> Back
                    </button>
                  )}
                </div>

                <div>
                  {currentStep < 4 ? (
                    <button
                      type="button"
                      onClick={nextStep}
                      className="px-6 py-2.5 bg-teal-600 text-white rounded-xl font-semibold hover:bg-teal-700 transition flex items-center gap-1.5 shadow-sm"
                    >
                      Continue <HiArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmitRegistration}
                      className="px-7 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 disabled:opacity-50 transition shadow-md flex items-center gap-2"
                    >
                      {submitting ? 'Submitting Registration...' : 'Submit for Verification'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* REGISTERED LAND SUBMISSIONS LIST */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">My Registered Plots ({submissions.length})</h2>
              <p className="text-sm text-gray-500">
                Track approval status, holding period countdowns, baseline carbon stocks, and verification requests.
              </p>
            </div>
            <button
              onClick={fetchSubmissions}
              className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition"
              title="Refresh plots"
            >
              <HiRefresh className="w-5 h-5" />
            </button>
          </div>

          {submissions.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 shadow-xs">
              <HiClipboardList className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-gray-900">No plantation plots registered yet</h3>
              <p className="text-gray-500 text-sm mt-1 max-w-md mx-auto">
                Begin by clicking "Register New Land" above to register your first plot with species inventory and ground photos.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {submissions.map((sub) => {
                const countdown = sub.holdingPeriodCountdown || {};
                const isApproved = sub.verificationStatus === 'approved';
                const isPending = sub.verificationStatus === 'pending';
                const isRejected = sub.verificationStatus === 'rejected';

                return (
                  <div
                    key={sub._id}
                    className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6 hover:shadow-md transition"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                      {/* Left: Plot Info */}
                      <div className="flex-1 space-y-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-lg font-bold text-gray-900">{sub.landTitle}</h3>
                          <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-700">
                            {sub.plotId || 'NO-PLOT-ID'}
                          </span>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                              isApproved
                                ? 'bg-green-100 text-green-800 border border-green-200'
                                : isPending
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-red-100 text-red-800 border border-red-200'
                            }`}
                          >
                            {isApproved ? 'Approved & Baseline Active' : sub.verificationStatus}
                          </span>
                        </div>

                        {/* Metrics Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-gray-50/80 p-3.5 rounded-xl border border-gray-100">
                          <div>
                            <span className="text-gray-500 block">Reported Trees:</span>
                            <span className="font-bold text-gray-900 text-sm">
                              {sub.totalReportedTrees || sub.numberOfTrees} trees
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500 block">Verified Tree Count:</span>
                            <span className="font-bold text-emerald-800 text-sm">
                              {isApproved ? `${sub.verifiedTreeCount || sub.totalReportedTrees} trees` : 'Pending Verification'}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500 block">Baseline Carbon:</span>
                            <span className="font-bold text-teal-800 text-sm">
                              {(sub.baselineCO2eTonnes || 0).toLocaleString()} t CO₂e
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500 block">Issued Tradable Credits:</span>
                            <span className="font-bold text-purple-700 text-sm">
                              {sub.creditsIssuedTotal || 0} credits
                            </span>
                          </div>
                        </div>

                        {/* Holding Period Countdown Box */}
                        {isApproved && (
                          <div className="bg-teal-50/60 border border-teal-200 rounded-xl p-3.5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <HiClock className="w-5 h-5 text-teal-700" />
                                <div>
                                  <span className="text-xs font-bold text-teal-950">
                                    Holding Period Status: {countdown.status === 'completed' ? 'Completed' : 'Active (Restricted)'}
                                  </span>
                                  <p className="text-xs text-teal-700">
                                    Approved:{' '}
                                    {sub.approvalDate
                                      ? new Date(sub.approvalDate).toLocaleDateString()
                                      : 'Recently approved'}{' '}
                                    • Mandatory Holding Period: {sub.holdingPeriodYears || 2} Years
                                  </p>
                                </div>
                              </div>

                              <div>
                                {countdown.canRequestVerification ? (
                                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                    Eligible for Verification
                                  </span>
                                ) : (
                                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                                    {countdown.daysRemaining} days remaining until verification
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Rejection Reason Notice */}
                        {isRejected && (
                          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-800">
                            <span className="font-bold">Rejection Reason: </span>
                            {sub.rejectionReason || sub.adminRemarks || 'Does not satisfy accreditation criteria.'}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                          <span>
                            <strong>Area:</strong> {sub.landArea} {sub.landAreaUnit || 'acres'}
                          </span>
                          <span>
                            <strong>Land-Use:</strong> {sub.landUseType || 'Agroforestry'}
                          </span>
                          {sub.landLocation && (
                            <span>
                              <strong>Location:</strong> {sub.landLocation}
                            </span>
                          )}
                          <span>
                            <strong>Submitted:</strong> {new Date(sub.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex flex-col sm:flex-row lg:flex-col gap-2 flex-shrink-0">
                        <button
                          onClick={() => setSelectedSubmission(sub)}
                          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5"
                        >
                          <HiEye className="w-4 h-4" /> View Details & Evidence
                        </button>

                        {isApproved && (
                          <button
                            onClick={() => openVerificationModal(sub)}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
                          >
                            <HiShieldCheck className="w-4 h-4" /> Periodic Verification
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* FULL DETAILS MODAL */}
      {selectedSubmission && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 mb-6">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{selectedSubmission.landTitle}</h3>
                <p className="text-xs text-gray-500 mt-0.5 font-mono">Plot ID: {selectedSubmission.plotId}</p>
              </div>
              <button
                onClick={() => setSelectedSubmission(null)}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-full"
              >
                <HiX className="w-6 h-6" />
              </button>
            </div>

            {/* Species Inventory */}
            <div className="mb-6">
              <h4 className="font-semibold text-gray-900 text-sm mb-3">Tree Biometric Inventory</h4>
              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-100 text-gray-700 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Species</th>
                      <th className="py-2.5 px-3">Count</th>
                      <th className="py-2.5 px-3">DBH (cm)</th>
                      <th className="py-2.5 px-3">Height (m)</th>
                      <th className="py-2.5 px-3">Condition</th>
                      <th className="py-2.5 px-3 text-right">CO₂e (t)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {selectedSubmission.trees?.map((tr, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3 font-medium text-gray-900">{tr.commonName || tr.species}</td>
                        <td className="py-2 px-3">{tr.numberOfTrees}</td>
                        <td className="py-2 px-3">{tr.avgDBH}</td>
                        <td className="py-2 px-3">{tr.avgHeight}</td>
                        <td className="py-2 px-3 capitalize">{tr.condition}</td>
                        <td className="py-2 px-3 text-right font-bold text-teal-800">{tr.co2e_tonnes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Categorized Photographs */}
            <div className="mb-6">
              <h4 className="font-semibold text-gray-900 text-sm mb-3">Ground Photographs & Visual Evidence</h4>
              <div className="space-y-4">
                {['overview', 'fullTree', 'leafBark', 'dbhMeasurement'].map((catKey) => {
                  const imgs = selectedSubmission.categorizedImages?.[catKey] || [];
                  if (imgs.length === 0) return null;
                  return (
                    <div key={catKey}>
                      <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider block mb-2">
                        {catKey === 'overview'
                          ? 'Field Overview'
                          : catKey === 'fullTree'
                          ? 'Full Tree Canopy & Trunk'
                          : catKey === 'leafBark'
                          ? 'Leaf & Bark Close-Ups'
                          : 'DBH Measurement'}
                      </span>
                      <div className="flex flex-wrap gap-2.5">
                        {imgs.map((img, i) => (
                          <a key={i} href={img} target="_blank" rel="noreferrer" className="block w-24 h-24 rounded-lg overflow-hidden border">
                            <img src={img} alt="Evidence" className="w-full h-full object-cover hover:scale-105 transition" />
                          </a>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Ownership Documents */}
            {selectedSubmission.ownershipDocuments?.length > 0 && (
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 text-sm mb-2">Ownership & Authorization Documents</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedSubmission.ownershipDocuments.map((doc, idx) => (
                    <a
                      key={idx}
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3 bg-gray-50 hover:bg-teal-50 border border-gray-200 rounded-xl text-xs flex items-center justify-between text-teal-800"
                    >
                      <span className="truncate font-medium">{doc.name}</span>
                      <span className="text-[11px] text-gray-500">View</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={() => setSelectedSubmission(null)}
              className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-xl text-sm font-semibold transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* PERIODIC VERIFICATION REQUEST MODAL */}
      {verificationModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 mb-5">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Periodic Carbon Verification Request</h3>
                <p className="text-xs text-gray-500 mt-0.5">Plot: {verificationModal.landTitle}</p>
              </div>
              <button
                onClick={() => setVerificationModal(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full"
              >
                <HiX className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handlePeriodicVerificationSubmit} className="space-y-4">
              <div className="bg-teal-50 border border-teal-200 rounded-xl p-3.5 text-xs text-teal-900">
                <span className="font-bold">Accreditation Protocol: </span>
                Submit updated biometric measurements (height, DBH, living tree count) and recent photographs. Net carbon
                sequestration will be calculated by comparing this assessment against the baseline.
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-2">Updated Tree Measurements</label>
                <div className="space-y-3">
                  {verificationForm.updatedTrees.map((tr, idx) => (
                    <div key={idx} className="p-3 bg-gray-50 rounded-xl border border-gray-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="col-span-2 sm:col-span-1">
                        <span className="font-bold text-gray-900 block">{tr.species}</span>
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-500 block">Living Trees</label>
                        <input
                          type="number"
                          min="1"
                          value={tr.numberOfTrees}
                          onChange={(e) => {
                            const updated = [...verificationForm.updatedTrees];
                            updated[idx].numberOfTrees = parseInt(e.target.value, 10);
                            setVerificationForm({ ...verificationForm, updatedTrees: updated });
                          }}
                          className="w-full px-2 py-1 rounded border bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-500 block">Height (m)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={tr.avgHeight}
                          onChange={(e) => {
                            const updated = [...verificationForm.updatedTrees];
                            updated[idx].avgHeight = parseFloat(e.target.value);
                            setVerificationForm({ ...verificationForm, updatedTrees: updated });
                          }}
                          className="w-full px-2 py-1 rounded border bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-gray-500 block">Trunk DBH (cm)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={tr.avgDBH}
                          onChange={(e) => {
                            const updated = [...verificationForm.updatedTrees];
                            updated[idx].avgDBH = parseFloat(e.target.value);
                            setVerificationForm({ ...verificationForm, updatedTrees: updated });
                          }}
                          className="w-full px-2 py-1 rounded border bg-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Upload Recent Verification Field Photos
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files);
                    files.forEach((f) => {
                      const r = new FileReader();
                      r.onloadend = () => {
                        setVerificationForm((prev) => ({
                          ...prev,
                          evidencePhotos: [...prev.evidencePhotos, r.result],
                        }));
                      };
                      r.readAsDataURL(f);
                    });
                  }}
                  className="w-full px-3 py-2 border rounded-xl text-xs bg-white"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  {verificationForm.evidencePhotos.map((img, i) => (
                    <img key={i} src={img} alt="Verification proof" className="w-14 h-14 object-cover rounded-lg border" />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Audit Notes / Growth Observations</label>
                <textarea
                  value={verificationForm.notes}
                  onChange={(e) => setVerificationForm({ ...verificationForm, notes: e.target.value })}
                  rows={2}
                  placeholder="e.g. Canopy expansion noted, all specimens healthy with active irrigation."
                  className="w-full px-3 py-2 border rounded-xl text-xs"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={verificationForm.submitting}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition"
                >
                  {verificationForm.submitting ? 'Submitting...' : 'Submit Verification Request'}
                </button>
                <button
                  type="button"
                  onClick={() => setVerificationModal(null)}
                  className="px-4 py-2.5 border border-gray-300 rounded-xl text-xs font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LandRegistration;
