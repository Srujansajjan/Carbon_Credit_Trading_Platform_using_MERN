const mongoose = require('mongoose');

const landSubmissionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  landTitle: { type: String, required: true },
  landCoordinates: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  landBoundary: [{
    lat: { type: Number },
    lng: { type: Number },
  }],
  landArea: { type: Number, required: true },
  numberOfTrees: { type: Number, required: true },
  treeType: { type: String, required: true },
  plantationDate: { type: Date, required: true },
  uploadedImages: [{ type: String }],
  description: { type: String },
  verificationStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  adminRemarks: { type: String },
  creditsGenerated: { type: Number, default: 0 },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('LandSubmission', landSubmissionSchema);
