const mongoose = require('mongoose');

const carbonCreditSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  landSubmissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'LandSubmission', required: true },
  creditsIssued: { type: Number, required: true },
  co2Absorbed: { type: Number, required: true },
  issuedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['active', 'sold', 'expired'], default: 'active' },
}, { timestamps: true });

module.exports = mongoose.model('CarbonCredit', carbonCreditSchema);
