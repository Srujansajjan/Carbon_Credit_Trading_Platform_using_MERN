const MarketplaceListing = require('../models/MarketplaceListing');
const Transaction = require('../models/Transaction');
const User = require('../models/User');

const createListing = async (req, res) => {
  try {
    const { creditsAvailable, pricePerCredit, location, description } = req.body;

    const user = await User.findById(req.user._id);
    if (user.walletCredits < creditsAvailable) {
      return res.status(400).json({ message: 'Insufficient credits in wallet' });
    }

    const listing = await MarketplaceListing.create({
      sellerId: req.user._id,
      creditsAvailable,
      pricePerCredit,
      totalPrice: creditsAvailable * pricePerCredit,
      location,
      description,
    });

    user.walletCredits -= creditsAvailable;
    await user.save();

    res.status(201).json(listing);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getListings = async (req, res) => {
  try {
    const { location, sortBy } = req.query;
    let query = { status: 'active' };
    if (location) query.location = { $regex: location, $options: 'i' };

    let sort = { createdAt: -1 };
    if (sortBy === 'price_low') sort = { pricePerCredit: 1 };
    else if (sortBy === 'price_high') sort = { pricePerCredit: -1 };
    else if (sortBy === 'credits') sort = { creditsAvailable: -1 };

    const listings = await MarketplaceListing.find(query)
      .populate('sellerId', 'name email companyName')
      .sort(sort);

    res.json(listings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMyListings = async (req, res) => {
  try {
    const listings = await MarketplaceListing.find({ sellerId: req.user._id }).sort({ createdAt: -1 });
    res.json(listings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const buyCredits = async (req, res) => {
  try {
    const { creditsToBuy } = req.body;
    const listing = await MarketplaceListing.findById(req.params.id);

    if (!listing || listing.status !== 'active') {
      return res.status(404).json({ message: 'Listing not found or not active' });
    }
    if (listing.sellerId.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Cannot buy your own credits' });
    }
    if (creditsToBuy > listing.creditsAvailable) {
      return res.status(400).json({ message: 'Not enough credits available' });
    }

    const totalPrice = creditsToBuy * listing.pricePerCredit;

    // Create transaction
    const transaction = await Transaction.create({
      buyerId: req.user._id,
      sellerId: listing.sellerId,
      listingId: listing._id,
      creditsTransferred: creditsToBuy,
      pricePerCredit: listing.pricePerCredit,
      totalPrice,
    });

    // Update listing
    listing.creditsAvailable -= creditsToBuy;
    listing.totalPrice = listing.creditsAvailable * listing.pricePerCredit;
    if (listing.creditsAvailable === 0) listing.status = 'sold';
    await listing.save();

    // Update buyer
    const buyer = await User.findById(req.user._id);
    buyer.walletCredits += creditsToBuy;
    buyer.creditsBought += creditsToBuy;
    await buyer.save();

    // Update seller
    const seller = await User.findById(listing.sellerId);
    seller.creditsSold += creditsToBuy;
    await seller.save();

    res.json({ transaction, message: 'Purchase successful!' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const cancelListing = async (req, res) => {
  try {
    const listing = await MarketplaceListing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    if (listing.sellerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    // Return credits to wallet
    const user = await User.findById(req.user._id);
    user.walletCredits += listing.creditsAvailable;
    await user.save();

    listing.status = 'cancelled';
    await listing.save();

    res.json({ message: 'Listing cancelled' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createListing, getListings, getMyListings, buyCredits, cancelListing };
