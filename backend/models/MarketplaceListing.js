const mongoose = require('mongoose');

const marketplaceListingSchema = new mongoose.Schema({
  sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  creditsAvailable: { type: Number, required: true },
  pricePerCredit: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  location: { type: String },
  description: { type: String },
  status: { type: String, enum: ['active', 'sold', 'cancelled'], default: 'active' },
}, { timestamps: true });

module.exports = mongoose.model('MarketplaceListing', marketplaceListingSchema);
