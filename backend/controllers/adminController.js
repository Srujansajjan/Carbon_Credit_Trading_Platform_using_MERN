const LandSubmission = require('../models/LandSubmission');
const User = require('../models/User');
const CarbonCredit = require('../models/CarbonCredit');
const Transaction = require('../models/Transaction');

const CO2_PER_TREE = 22; // kg CO2 per tree per year
const CREDITS_PER_TON = 1; // 1 credit per ton of CO2

const getPendingSubmissions = async (req, res) => {
  try {
    const submissions = await LandSubmission.find({ verificationStatus: 'pending' })
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 });
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllSubmissions = async (req, res) => {
  try {
    const submissions = await LandSubmission.find()
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 });
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const reviewSubmission = async (req, res) => {
  try {
    const { status, adminRemarks } = req.body;
    const submission = await LandSubmission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    submission.verificationStatus = status;
    submission.adminRemarks = adminRemarks;
    submission.reviewedBy = req.user._id;
    submission.reviewedAt = new Date();

    if (status === 'approved') {
      // Calculate carbon credits
      const co2AbsorptionKg = submission.numberOfTrees * CO2_PER_TREE;
      const co2AbsorptionTons = co2AbsorptionKg / 1000;
      const creditsToIssue = Math.floor(co2AbsorptionTons * CREDITS_PER_TON);
      const finalCredits = Math.max(creditsToIssue, 1);

      submission.creditsGenerated = finalCredits;

      // Create carbon credit record
      await CarbonCredit.create({
        userId: submission.userId,
        landSubmissionId: submission._id,
        creditsIssued: finalCredits,
        co2Absorbed: co2AbsorptionKg,
        issuedBy: req.user._id,
      });

      // Update user wallet
      const user = await User.findById(submission.userId);
      user.walletCredits += finalCredits;
      await user.save();
    }

    await submission.save();
    res.json(submission);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getAllTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find()
      .populate('buyerId', 'name email companyName')
      .populate('sellerId', 'name email companyName')
      .sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getPendingSubmissions, reviewSubmission, getAllSubmissions, getAllUsers, getAllTransactions };
