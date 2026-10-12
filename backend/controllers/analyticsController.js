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
      {
        $group: {
          _id: null,
          totalTrees: { $sum: { $ifNull: ['$verifiedTreeCount', '$numberOfTrees'] } },
          totalReported: { $sum: { $ifNull: ['$totalReportedTrees', '$numberOfTrees'] } },
          totalArea: { $sum: '$landArea' },
          totalBaselineCarbon: { $sum: '$baselineCarbonStockKg' },
          totalBaselineCO2e: { $sum: '$baselineCO2eKg' },
        },
      },
    ]);
    const totalTreesPlanted = treesResult.length > 0 ? treesResult[0].totalTrees : 0;
    const totalReportedTrees = treesResult.length > 0 ? treesResult[0].totalReported : 0;
    const totalLandArea = treesResult.length > 0 ? treesResult[0].totalArea : 0;
    const totalBaselineCarbon = treesResult.length > 0 ? treesResult[0].totalBaselineCarbon : 0;
    const totalBaselineCO2e = treesResult.length > 0 ? treesResult[0].totalBaselineCO2e : 0;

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
          trees: { $sum: { $ifNull: ['$verifiedTreeCount', '$numberOfTrees'] } },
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
      totalReportedTrees,
      totalLandArea,
      totalBaselineCarbon,
      totalBaselineCO2e,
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
    const pendingSubmissions = await LandSubmission.countDocuments({ userId, verificationStatus: 'pending' });

    // Aggregations across all user's submissions
    const submissionAgg = await LandSubmission.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: null,
          reportedTrees: { $sum: { $ifNull: ['$totalReportedTrees', '$numberOfTrees'] } },
          verifiedTrees: { $sum: '$verifiedTreeCount' },
          baselineCarbonStockKg: { $sum: '$baselineCarbonStockKg' },
          baselineCO2eKg: { $sum: '$baselineCO2eKg' },
          baselineCO2eTonnes: { $sum: '$baselineCO2eTonnes' },
          currentCarbonStockKg: { $sum: '$currentCarbonStockKg' },
          currentCO2eKg: { $sum: '$currentCO2eKg' },
          currentCO2eTonnes: { $sum: '$currentCO2eTonnes' },
        },
      },
    ]);

    const reportedTrees = submissionAgg.length > 0 ? submissionAgg[0].reportedTrees : 0;
    const verifiedTrees = submissionAgg.length > 0 ? submissionAgg[0].verifiedTrees : 0;
    const baselineCarbonStockKg = submissionAgg.length > 0 ? Math.round(submissionAgg[0].baselineCarbonStockKg * 100) / 100 : 0;
    const baselineCO2eKg = submissionAgg.length > 0 ? Math.round(submissionAgg[0].baselineCO2eKg * 100) / 100 : 0;
    const baselineCO2eTonnes = submissionAgg.length > 0 ? Math.round(submissionAgg[0].baselineCO2eTonnes * 1000) / 1000 : 0;
    const currentCarbonStockKg = submissionAgg.length > 0 ? Math.round(submissionAgg[0].currentCarbonStockKg * 100) / 100 : 0;
    const currentCO2eKg = submissionAgg.length > 0 ? Math.round(submissionAgg[0].currentCO2eKg * 100) / 100 : 0;
    const currentCO2eTonnes = submissionAgg.length > 0 ? Math.round(submissionAgg[0].currentCO2eTonnes * 1000) / 1000 : 0;
    const netCO2eIncreaseKg = Math.max(0, currentCO2eKg - baselineCO2eKg);
    const netCO2eIncreaseTonnes = Math.round((netCO2eIncreaseKg / 1000) * 1000) / 1000;

    // Credits currently active in listings on the marketplace
    const listingAgg = await MarketplaceListing.aggregate([
      { $match: { sellerId: userId, status: 'active' } },
      { $group: { _id: null, creditsListed: { $sum: '$creditsAvailable' } } },
    ]);
    const creditsListed = listingAgg.length > 0 ? listingAgg[0].creditsListed : 0;

    // Carbon Credits issued
    const creditsResult = await CarbonCredit.aggregate([
      { $match: { userId } },
      { $group: { _id: null, totalCredits: { $sum: '$creditsIssued' }, totalCO2: { $sum: '$co2Absorbed' } } },
    ]);
    const totalCreditsEarned = creditsResult.length > 0 ? creditsResult[0].totalCredits : 0;
    const totalCO2Offset = creditsResult.length > 0 ? creditsResult[0].totalCO2 : 0;

    // Pending verification requests
    const pendingVerificationPlots = await LandSubmission.countDocuments({
      userId,
      'verificationRequests.status': 'pending',
    });

    const user = await User.findById(userId);

    res.json({
      totalSubmissions: mySubmissions,
      approvedSubmissions,
      pendingSubmissions,
      pendingVerificationPlots,
      totalTrees: verifiedTrees || reportedTrees,
      reportedTrees,
      verifiedTrees,
      baselineCarbonStockKg,
      baselineCO2eTonnes,
      currentCarbonStockKg,
      currentCO2eTonnes,
      netCO2eIncreaseKg,
      netCO2eIncreaseTonnes,
      totalCreditsEarned,
      totalCO2Offset,
      walletCredits: user ? user.walletCredits : 0,
      creditsListed,
      creditsSold: user ? user.creditsSold : 0,
      creditsBought: user ? user.creditsBought : 0,
      retiredCredits: user ? user.creditsBought : 0,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getAnalytics, getUserAnalytics };
