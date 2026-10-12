const LandSubmission = require('../models/LandSubmission');
const User = require('../models/User');
const CarbonCredit = require('../models/CarbonCredit');
const Transaction = require('../models/Transaction');
const CarbonAssessment = require('../models/CarbonAssessment');
const SystemSetting = require('../models/SystemSetting');
const carbonEngine = require('../services/carbonEngine');

/**
 * Get all land submissions with optional filters
 */
const getAllSubmissions = async (req, res) => {
  try {
    const { status, flagged } = req.query;
    let query = {};

    if (status && status !== 'all') {
      query.verificationStatus = status;
    }
    if (flagged === 'true') {
      query.flaggedForReview = true;
    }

    const submissions = await LandSubmission.find(query)
      .populate('userId', 'name email phone companyName')
      .populate('reviewedBy', 'name email')
      .populate('baselineAssessmentId')
      .populate('latestAssessmentId')
      .sort({ createdAt: -1 });

    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Get pending registrations and pending verification requests
 */
const getPendingSubmissions = async (req, res) => {
  try {
    const submissions = await LandSubmission.find({
      $or: [
        { verificationStatus: 'pending' },
        { 'verificationRequests.status': 'pending' },
      ],
    })
      .populate('userId', 'name email phone companyName')
      .populate('baselineAssessmentId')
      .populate('latestAssessmentId')
      .sort({ createdAt: -1 });

    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Get single submission with full evidence, tree inventory, and assessments
 */
const getSubmissionDetails = async (req, res) => {
  try {
    const submission = await LandSubmission.findById(req.params.id)
      .populate('userId', 'name email phone companyName')
      .populate('reviewedBy', 'name email')
      .populate('baselineAssessmentId')
      .populate('latestAssessmentId');

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    const assessments = await CarbonAssessment.find({ landSubmissionId: submission._id })
      .sort({ createdAt: -1 });

    res.json({
      submission,
      assessments,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Initial Landowner Registration Review
 * Approves or rejects registration. Starts baseline tracking upon approval.
 * Tradable credits are NOT issued at baseline approval.
 */
const reviewSubmission = async (req, res) => {
  try {
    const { status, adminRemarks, rejectionReason } = req.body;
    const submission = await LandSubmission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected' });
    }

    submission.verificationStatus = status;
    submission.adminRemarks = adminRemarks || '';
    submission.reviewedBy = req.user._id;
    submission.reviewedAt = new Date();

    if (status === 'approved') {
      // Establish approved baseline
      const approvalDate = new Date();
      submission.approvalDate = approvalDate;
      submission.verifiedTreeCount = submission.totalReportedTrees;

      const holdingYears = submission.holdingPeriodYears || 2;
      submission.nextVerificationDate = new Date(
        approvalDate.getTime() + holdingYears * 365.25 * 24 * 3600 * 1000
      );

      // Baseline carbon stock remains locked
      if (submission.baselineAssessmentId) {
        await CarbonAssessment.findByIdAndUpdate(submission.baselineAssessmentId, {
          reviewedBy: req.user._id,
          reviewedAt: new Date(),
          adminRemarks: adminRemarks || 'Approved baseline',
        });
      }
    } else if (status === 'rejected') {
      submission.rejectionReason = rejectionReason || adminRemarks || 'Registration rejected by administrator';
    }

    await submission.save();

    const updated = await LandSubmission.findById(submission._id)
      .populate('userId', 'name email phone companyName')
      .populate('baselineAssessmentId')
      .populate('latestAssessmentId');

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Review and approve/reject periodic verification request
 * Calculates net eligible CO2e increase, applies 10% risk buffer deduction,
 * subtracts previously issued credits, and issues certified credits into wallet.
 */
const reviewVerificationRequest = async (req, res) => {
  try {
    const { submissionId, requestId } = req.params;
    const { status, adminRemarks } = req.body;

    const submission = await LandSubmission.findById(submissionId);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    const verificationReq = submission.verificationRequests.id(requestId);
    if (!verificationReq) {
      return res.status(404).json({ message: 'Verification request not found' });
    }

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected' });
    }

    verificationReq.status = status;
    verificationReq.reviewedBy = req.user._id;
    verificationReq.reviewedAt = new Date();
    verificationReq.adminRemarks = adminRemarks || '';

    if (status === 'approved') {
      // Calculate new carbon assessment from updated tree measurements
      const newPlotCalculation = carbonEngine.calculatePlotCarbon(verificationReq.updatedTrees);

      // Calculate net sequestration against baseline
      const baseline = {
        totalCO2e_kg: submission.baselineCO2eKg || 0,
      };

      const sequestration = carbonEngine.calculateNetSequestration(
        baseline,
        verificationReq.updatedTrees,
        submission.creditsIssuedTotal || 0
      );

      const eligibleCredits = sequestration.eligibleNewCredits;
      verificationReq.eligibleCreditsIssued = eligibleCredits;
      verificationReq.calculatedCO2eKg = newPlotCalculation.totalCO2e_kg;
      verificationReq.netIncreaseKg = sequestration.grossIncreaseKg;

      // Create new historical CarbonAssessment record
      const newAssessment = await CarbonAssessment.create({
        landSubmissionId: submission._id,
        userId: submission.userId,
        assessmentType: 'periodic_verification',
        assessmentDate: new Date(),
        equationVersion: newPlotCalculation.calculationEngineVersion,
        speciesBreakdown: newPlotCalculation.speciesBreakdown,
        totalTrees: newPlotCalculation.totalTrees,
        totalAGB_kg: newPlotCalculation.totalAGB_kg,
        totalBGB_kg: newPlotCalculation.totalBGB_kg,
        totalBiomass_kg: newPlotCalculation.totalBiomass_kg,
        totalCarbonStock_kg: newPlotCalculation.totalCarbonStock_kg,
        totalCarbonStock_tonnes: newPlotCalculation.totalCarbonStock_tonnes,
        totalCO2e_kg: newPlotCalculation.totalCO2e_kg,
        totalCO2e_tonnes: newPlotCalculation.totalCO2e_tonnes,
        carbonFractionUsed: newPlotCalculation.carbonFractionUsed,
        baselineReferenceCO2eKg: submission.baselineCO2eKg,
        grossIncreaseCO2eKg: sequestration.grossIncreaseKg,
        conservatismBufferPercent: sequestration.conservatismBufferPercent,
        bufferDeductionTonnes: sequestration.bufferDeductionTonnes,
        netRiskAdjustedTonnes: sequestration.netRiskAdjustedTonnes,
        previouslyIssuedCredits: submission.creditsIssuedTotal || 0,
        eligibleCreditsIssued: eligibleCredits,
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
        adminRemarks: adminRemarks || 'Periodic verification approved',
      });

      // Update plot metrics
      submission.currentCarbonStockKg = newPlotCalculation.totalCarbonStock_kg;
      submission.currentCO2eKg = newPlotCalculation.totalCO2e_kg;
      submission.currentCO2eTonnes = newPlotCalculation.totalCO2e_tonnes;
      submission.latestAssessmentId = newAssessment._id;
      submission.verifiedTreeCount = newPlotCalculation.totalTrees;
      submission.creditsIssuedTotal = (submission.creditsIssuedTotal || 0) + eligibleCredits;
      submission.creditsGenerated = submission.creditsIssuedTotal; // legacy alias

      // Set next verification date (1 year later)
      submission.nextVerificationDate = new Date(Date.now() + 365.25 * 24 * 3600 * 1000);

      // Issue credits to landowner's wallet
      if (eligibleCredits > 0) {
        await CarbonCredit.create({
          userId: submission.userId,
          landSubmissionId: submission._id,
          creditsIssued: eligibleCredits,
          co2Absorbed: sequestration.grossIncreaseKg,
          issuedBy: req.user._id,
          status: 'active',
        });

        const user = await User.findById(submission.userId);
        if (user) {
          user.walletCredits = (user.walletCredits || 0) + eligibleCredits;
          await user.save();
        }
      }
    }

    await submission.save();

    res.json({
      message: `Verification request ${status} successfully`,
      submission,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Get platform configuration settings (e.g. holding period)
 */
const getSystemSettings = async (req, res) => {
  try {
    let holdingSetting = await SystemSetting.findOne({ key: 'holdingPeriodYears' });
    if (!holdingSetting) {
      holdingSetting = await SystemSetting.create({
        key: 'holdingPeriodYears',
        value: 2,
        description: 'Minimum holding period in years before carbon credits can be verified and traded',
      });
    }
    res.json({
      holdingPeriodYears: holdingSetting.value,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Update system holding period (2 or 3 years)
 */
const updateHoldingPeriod = async (req, res) => {
  try {
    const { years } = req.body;
    const numYears = parseInt(years, 10);
    if (![2, 3].includes(numYears)) {
      return res.status(400).json({ message: 'Holding period must be 2 or 3 years' });
    }

    let setting = await SystemSetting.findOne({ key: 'holdingPeriodYears' });
    if (!setting) {
      setting = new SystemSetting({
        key: 'holdingPeriodYears',
        value: numYears,
        description: 'Minimum holding period in years',
      });
    } else {
      setting.value = numYears;
      setting.updatedBy = req.user._id;
    }
    await setting.save();

    res.json({
      message: `Holding period updated to ${numYears} years`,
      holdingPeriodYears: numYears,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Fast-Forward Simulation Helper for Testing
 * Adjusts approval date to simulated past date (e.g. 2.1 years ago)
 * so that the holding period is fulfilled and credit verification can be tested end-to-end.
 */
const fastForwardSimulation = async (req, res) => {
  try {
    const { id } = req.params;
    const { simulatedYearsAgo = 2.5 } = req.body;

    const submission = await LandSubmission.findById(id);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    const pastDate = new Date(Date.now() - simulatedYearsAgo * 365.25 * 24 * 3600 * 1000);
    submission.approvalDate = pastDate;
    submission.verificationStatus = 'approved';
    submission.verifiedTreeCount = submission.totalReportedTrees;
    await submission.save();

    res.json({
      message: `Plot simulated to approval date: ${pastDate.toISOString().split('T')[0]}. Holding period is now complete for verification testing.`,
      submission,
    });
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

module.exports = {
  getAllSubmissions,
  getPendingSubmissions,
  getSubmissionDetails,
  reviewSubmission,
  reviewVerificationRequest,
  getSystemSettings,
  updateHoldingPeriod,
  fastForwardSimulation,
  getAllUsers,
  getAllTransactions,
};
