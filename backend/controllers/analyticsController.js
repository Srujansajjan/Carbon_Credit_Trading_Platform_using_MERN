const User = require('../models/User');
const LandSubmission = require('../models/LandSubmission');
const CarbonCredit = require('../models/CarbonCredit');
const MarketplaceListing = require('../models/MarketplaceListing');
const Transaction = require('../models/Transaction');

const getAnalytics = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalFarmers = await User.countDocuments({ role: 'farmer' });
    const totalCompanies = await User.countDocuments({ role: 'company' });

    const totalSubmissions = await LandSubmission.countDocuments();
    const approvedSubmissions = await LandSubmission.countDocuments({ verificationStatus: 'approved' });
    const pendingSubmissions = await LandSubmission.countDocuments({ verificationStatus: 'pending' });
    const rejectedSubmissions = await LandSubmission.countDocuments({ verificationStatus: 'rejected' });

    const treesResult = await LandSubmission.aggregate([
      { $match: { verificationStatus: 'approved' } },
      { $group: { _id: null, totalTrees: { $sum: '$numberOfTrees' }, totalArea: { $sum: '$landArea' } } },
    ]);
    const totalTreesPlanted = treesResult.length > 0 ? treesResult[0].totalTrees : 0;
    const totalLandArea = treesResult.length > 0 ? treesResult[0].totalArea : 0;

    const creditsResult = await CarbonCredit.aggregate([
      { $group: { _id: null, totalCredits: { $sum: '$creditsIssued' }, totalCO2: { $sum: '$co2Absorbed' } } },
    ]);
    const totalCreditsIssued = creditsResult.length > 0 ? creditsResult[0].totalCredits : 0;
    const totalCO2Absorbed = creditsResult.length > 0 ? creditsResult[0].totalCO2 : 0;

    const totalTransactions = await Transaction.countDocuments();
    const transactionValue = await Transaction.aggregate([
      { $group: { _id: null, totalValue: { $sum: '$totalPrice' } } },
    ]);
    const totalMarketValue = transactionValue.length > 0 ? transactionValue[0].totalValue : 0;

    const activeListings = await MarketplaceListing.countDocuments({ status: 'active' });

    // Monthly data for charts
    const monthlySubmissions = await LandSubmission.aggregate([
      { $match: { verificationStatus: 'approved' } },
      {
        $group: {
          _id: { $month: '$createdAt' },
          count: { $sum: 1 },
          trees: { $sum: '$numberOfTrees' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const monthlyTransactions = await Transaction.aggregate([
      {
        $group: {
          _id: { $month: '$createdAt' },
          count: { $sum: 1 },
          value: { $sum: '$totalPrice' },
          credits: { $sum: '$creditsTransferred' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      totalUsers,
      totalFarmers,
      totalCompanies,
      totalSubmissions,
      approvedSubmissions,
      pendingSubmissions,
      rejectedSubmissions,
      totalTreesPlanted,
      totalLandArea,
      totalCreditsIssued,
      totalCO2Absorbed,
      totalTransactions,
      totalMarketValue,
      activeListings,
      monthlySubmissions,
      monthlyTransactions,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getUserAnalytics = async (req, res) => {
  try {
    const userId = req.user._id;

    const mySubmissions = await LandSubmission.countDocuments({ userId });
    const approvedSubmissions = await LandSubmission.countDocuments({ userId, verificationStatus: 'approved' });

    const treesResult = await LandSubmission.aggregate([
      { $match: { userId: userId, verificationStatus: 'approved' } },
      { $group: { _id: null, totalTrees: { $sum: '$numberOfTrees' } } },
    ]);
    const totalTrees = treesResult.length > 0 ? treesResult[0].totalTrees : 0;

    const creditsResult = await CarbonCredit.aggregate([
      { $match: { userId: userId } },
      { $group: { _id: null, totalCredits: { $sum: '$creditsIssued' }, totalCO2: { $sum: '$co2Absorbed' } } },
    ]);
    const totalCreditsEarned = creditsResult.length > 0 ? creditsResult[0].totalCredits : 0;
    const totalCO2Offset = creditsResult.length > 0 ? creditsResult[0].totalCO2 : 0;

    const user = await User.findById(userId);

    res.json({
      totalSubmissions: mySubmissions,
      approvedSubmissions,
      totalTrees,
      totalCreditsEarned,
      totalCO2Offset,
      walletCredits: user.walletCredits,
      creditsSold: user.creditsSold,
      creditsBought: user.creditsBought,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getAnalytics, getUserAnalytics };
