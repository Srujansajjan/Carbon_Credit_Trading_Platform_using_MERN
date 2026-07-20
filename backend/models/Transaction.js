const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  listingId: { type: mongoose.Schema.Types.ObjectId, ref: 'MarketplaceListing', required: true },
  creditsTransferred: { type: Number, required: true },
  pricePerCredit: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  transactionType: { type: String, enum: ['purchase', 'transfer'], default: 'purchase' },
  status: { type: String, enum: ['completed', 'pending', 'failed'], default: 'completed' },
  certificateUrl: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Transaction', transactionSchema);
