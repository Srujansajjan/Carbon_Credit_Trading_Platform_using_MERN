const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/auth');

router.get('/my-transactions', protect, async (req, res) => {
  try {
    const transactions = await Transaction.find({
      $or: [{ buyerId: req.user._id }, { sellerId: req.user._id }],
    })
      .populate('buyerId', 'name email companyName')
      .populate('sellerId', 'name email companyName')
      .populate('listingId')
      .sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
