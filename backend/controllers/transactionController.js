const Transaction = require('../models/Transaction');

const getMyTransactions = async (req, res) => {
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
};

const getTransactionById = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('buyerId', 'name email companyName')
      .populate('sellerId', 'name email companyName')
      .populate('listingId');

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    if (
      transaction.buyerId._id.toString() !== req.user._id.toString() &&
      transaction.sellerId._id.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json(transaction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getMyTransactions, getTransactionById };
