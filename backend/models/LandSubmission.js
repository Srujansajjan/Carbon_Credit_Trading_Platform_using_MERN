const mongoose = require('mongoose');

const treeInventoryItemSchema = new mongoose.Schema({
  speciesKey: { type: String },
  species: { type: String, required: true },
  commonName: { type: String },
  scientificName: { type: String },
  woodDensity: { type: Number },
  equationUsed: { type: String },
  equationReference: { type: String },
  numberOfTrees: { type: Number, required: true },
  plantingYear: { type: Number },
  estimatedAge: { type: Number },
  avgHeight: { type: Number, required: true }, // meters
  avgDBH: { type: Number, required: true }, // cm
  measurementDate: { type: Date, default: Date.now },
  condition: { type: String, enum: ['healthy', 'damaged', 'dead'], default: 'healthy' },
  conditionFactor: { type: Number, default: 1.0 },
  singleTreeAGB_kg: { type: Number, default: 0 },
  totalSpeciesAGB_kg: { type: Number, default: 0 },
  totalSpeciesBGB_kg: { type: Number, default: 0 },
  totalBiomass_kg: { type: Number, default: 0 },
  carbonStock_kg: { type: Number, default: 0 },
  co2e_kg: { type: Number, default: 0 },
  co2e_tonnes: { type: Number, default: 0 },
  flagged: { type: Boolean, default: false },
  flagReason: { type: String },
}, { _id: false });

const documentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  url: { type: String, required: true },
  fileType: { type: String },
  size: { type: Number },
  uploadedAt: { type: Date, default: Date.now },
}, { _id: false });

const verificationRequestSchema = new mongoose.Schema({
  requestedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  updatedTrees: [treeInventoryItemSchema],
  evidencePhotos: [{ type: String }],
  notes: { type: String },
  calculatedCO2eKg: { type: Number, default: 0 },
  netIncreaseKg: { type: Number, default: 0 },
  eligibleCreditsIssued: { type: Number, default: 0 },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date },
  adminRemarks: { type: String },
});

const landSubmissionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  landTitle: { type: String, required: true },
  plotId: { type: String },
  landCoordinates: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  landBoundary: [{
    lat: { type: Number },
    lng: { type: Number },
  }],
  landArea: { type: Number, required: true },
  landAreaUnit: { type: String, enum: ['acres', 'hectares'], default: 'acres' },
  landLocation: { type: String },
  landUseType: { type: String, default: 'Agroforestry' },
  plantationHistory: { type: String },
  plantingYear: { type: Number },
  
  // Multi-species tree inventory
  trees: [treeInventoryItemSchema],
  
  // Legacy fields preserved for backward compatibility
  numberOfTrees: { type: Number, default: 0 },
  treeType: { type: String, default: 'Mixed' },
  plantationDate: { type: Date, default: Date.now },
  uploadedImages: [{ type: String }],
  description: { type: String },

  // Categorized photographs & documents
  categorizedImages: {
    overview: [{ type: String }], // 3-5 required
    fullTree: [{ type: String }],
    leafBark: [{ type: String }],
    dbhMeasurement: [{ type: String }],
    additional: [{ type: String }],
  },
  ownershipDocuments: [documentSchema],
  additionalDocuments: [documentSchema],

  // Tree count separation: reported vs verified
  totalReportedTrees: { type: Number, default: 0 },
  verifiedTreeCount: { type: Number, default: 0 },

  // Carbon baseline and current assessment
  baselineCarbonStockKg: { type: Number, default: 0 },
  baselineCO2eKg: { type: Number, default: 0 },
  baselineCO2eTonnes: { type: Number, default: 0 },
  baselineAssessmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'CarbonAssessment' },
  
  currentCarbonStockKg: { type: Number, default: 0 },
  currentCO2eKg: { type: Number, default: 0 },
  currentCO2eTonnes: { type: Number, default: 0 },
  latestAssessmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'CarbonAssessment' },

  // Holding period & verification schedule
  holdingPeriodYears: { type: Number, default: 2 },
  approvalDate: { type: Date },
  nextVerificationDate: { type: Date },

  // Administrative verification
  verificationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  rejectionReason: { type: String },
  adminRemarks: { type: String },
  flaggedForReview: { type: Boolean, default: false },
  flagReason: { type: String },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date },

  // Credit tracking: separate baseline vs verified issued credits
  creditsGenerated: { type: Number, default: 0 }, // legacy alias
  creditsIssuedTotal: { type: Number, default: 0 },

  // Periodic verification requests submitted by landowner
  verificationRequests: [verificationRequestSchema],
}, { timestamps: true });

module.exports = mongoose.model('LandSubmission', landSubmissionSchema);
