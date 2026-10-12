const LandSubmission = require('../models/LandSubmission');
const CarbonAssessment = require('../models/CarbonAssessment');
const SystemSetting = require('../models/SystemSetting');
const carbonEngine = require('../services/carbonEngine');

/**
 * Get list of 20 supported tree species and their scientific metadata
 */
const getSupportedSpecies = async (req, res) => {
  try {
    const speciesList = Object.values(carbonEngine.TREE_SPECIES_DATABASE).map((s) => ({
      id: s.id,
      commonName: s.commonName,
      scientificName: s.scientificName,
      family: s.family,
      woodDensity: s.woodDensity,
      isPalm: s.isPalm,
      equationType: s.equationType,
      reference: s.reference,
      minDbhCm: s.minDbhCm,
      maxDbhCm: s.maxDbhCm,
      minHeightM: s.minHeightM,
      maxHeightM: s.maxHeightM,
    }));
    res.json(speciesList);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Calculate carbon preview in real time for frontend form validation
 */
const calculatePreview = async (req, res) => {
  try {
    const { trees } = req.body;
    if (!trees || !Array.isArray(trees)) {
      return res.status(400).json({ message: 'Trees array is required' });
    }
    const calculation = carbonEngine.calculatePlotCarbon(trees);
    res.json(calculation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Create new landowner registration submission
 */
const createSubmission = async (req, res) => {
  try {
    const {
      landTitle,
      plotId,
      landCoordinates,
      landBoundary,
      landArea,
      landAreaUnit,
      landLocation,
      landUseType,
      plantationHistory,
      plantingYear,
      trees,
      categorizedImages,
      ownershipDocuments,
      additionalDocuments,
      uploadedImages,
      description,
    } = req.body;

    if (!landTitle || !landCoordinates || !landArea) {
      return res.status(400).json({ message: 'Land title, coordinates, and area are required' });
    }

    if (!trees || !Array.isArray(trees) || trees.length === 0) {
      return res.status(400).json({ message: 'At least one tree species measurement is required' });
    }

    // Categorized photos validation check
    const overviewPhotos = categorizedImages?.overview || [];
    if (overviewPhotos.length < 3) {
      return res.status(400).json({
        message: `Field overview photographs must have at least 3 photos (currently ${overviewPhotos.length})`
      });
    }

    // Run scientific carbon engine calculation
    const plotCarbon = carbonEngine.calculatePlotCarbon(trees);

    // Fetch current system setting for minimum holding period (default 2 years)
    let holdingPeriodYears = 2;
    const holdingSetting = await SystemSetting.findOne({ key: 'holdingPeriodYears' });
    if (holdingSetting && typeof holdingSetting.value === 'number') {
      holdingPeriodYears = holdingSetting.value;
    }

    // Map legacy fields
    const legacyUploadedImages = uploadedImages || [
      ...(overviewPhotos || []),
      ...(categorizedImages?.fullTree || []),
      ...(categorizedImages?.leafBark || []),
      ...(categorizedImages?.dbhMeasurement || []),
    ];

    const submission = new LandSubmission({
      userId: req.user._id,
      landTitle,
      plotId: plotId || `PLOT-${Date.now().toString().slice(-6)}`,
      landCoordinates,
      landBoundary: landBoundary || [],
      landArea: parseFloat(landArea),
      landAreaUnit: landAreaUnit || 'acres',
      landLocation: landLocation || '',
      landUseType: landUseType || 'Agroforestry',
      plantationHistory: plantationHistory || '',
      plantingYear: plantingYear ? parseInt(plantingYear, 10) : undefined,
      trees: plotCarbon.speciesBreakdown,
      numberOfTrees: plotCarbon.totalTrees,
      treeType: plotCarbon.speciesBreakdown.map((s) => s.commonName).join(', ') || 'Mixed',
      plantationDate: plantingYear ? new Date(plantingYear, 0, 1) : new Date(),
      uploadedImages: legacyUploadedImages,
      categorizedImages: {
        overview: categorizedImages?.overview || [],
        fullTree: categorizedImages?.fullTree || [],
        leafBark: categorizedImages?.leafBark || [],
        dbhMeasurement: categorizedImages?.dbhMeasurement || [],
        additional: categorizedImages?.additional || [],
      },
      ownershipDocuments: ownershipDocuments || [],
      additionalDocuments: additionalDocuments || [],
      description: description || '',
      totalReportedTrees: plotCarbon.totalTrees,
      verifiedTreeCount: 0, // 0 until admin verifies and approves
      baselineCarbonStockKg: plotCarbon.totalCarbonStock_kg,
      baselineCO2eKg: plotCarbon.totalCO2e_kg,
      baselineCO2eTonnes: plotCarbon.totalCO2e_tonnes,
      currentCarbonStockKg: plotCarbon.totalCarbonStock_kg,
      currentCO2eKg: plotCarbon.totalCO2e_kg,
      currentCO2eTonnes: plotCarbon.totalCO2e_tonnes,
      holdingPeriodYears,
      verificationStatus: 'pending',
      flaggedForReview: plotCarbon.flaggedForReview,
      flagReason: plotCarbon.flagReason,
      creditsGenerated: 0,
      creditsIssuedTotal: 0,
    });

    await submission.save();

    // Create initial baseline CarbonAssessment record
    const baselineAssessment = await CarbonAssessment.create({
      landSubmissionId: submission._id,
      userId: req.user._id,
      assessmentType: 'baseline',
      assessmentDate: new Date(),
      equationVersion: plotCarbon.calculationEngineVersion,
      speciesBreakdown: plotCarbon.speciesBreakdown,
      totalTrees: plotCarbon.totalTrees,
      totalAGB_kg: plotCarbon.totalAGB_kg,
      totalBGB_kg: plotCarbon.totalBGB_kg,
      totalBiomass_kg: plotCarbon.totalBiomass_kg,
      totalCarbonStock_kg: plotCarbon.totalCarbonStock_kg,
      totalCarbonStock_tonnes: plotCarbon.totalCarbonStock_tonnes,
      totalCO2e_kg: plotCarbon.totalCO2e_kg,
      totalCO2e_tonnes: plotCarbon.totalCO2e_tonnes,
      carbonFractionUsed: plotCarbon.carbonFractionUsed,
      flaggedForReview: plotCarbon.flaggedForReview,
      flagReason: plotCarbon.flagReason,
    });

    submission.baselineAssessmentId = baselineAssessment._id;
    submission.latestAssessmentId = baselineAssessment._id;
    await submission.save();

    res.status(201).json({
      submission,
      calculation: plotCarbon,
      message: 'Land registration submitted successfully. Status is Pending Approval.',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Get submissions belonging to authenticated landowner
 * Calculates holding period countdown, days remaining, and verification readiness
 */
const getMySubmissions = async (req, res) => {
  try {
    const submissions = await LandSubmission.find({ userId: req.user._id })
      .populate('baselineAssessmentId')
      .populate('latestAssessmentId')
      .sort({ createdAt: -1 });

    const now = new Date();

    const enhanced = submissions.map((sub) => {
      const obj = sub.toObject();

      let holdingStatus = 'not_started';
      let daysRemaining = null;
      let holdingTargetDate = null;
      let canRequestVerification = false;

      if (obj.verificationStatus === 'approved' && obj.approvalDate) {
        const approvalDate = new Date(obj.approvalDate);
        const years = obj.holdingPeriodYears || 2;
        holdingTargetDate = new Date(approvalDate.getTime() + years * 365.25 * 24 * 3600 * 1000);

        const diffMs = holdingTargetDate.getTime() - now.getTime();
        daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 3600 * 24)));

        if (daysRemaining === 0) {
          holdingStatus = 'completed';
          canRequestVerification = true;
        } else {
          holdingStatus = 'in_progress';
          canRequestVerification = false;
        }
      } else if (obj.verificationStatus === 'pending') {
        holdingStatus = 'pending_approval';
      } else if (obj.verificationStatus === 'rejected') {
        holdingStatus = 'rejected';
      }

      // Check if there is an active pending verification request
      const hasPendingVerificationRequest = (obj.verificationRequests || []).some(
        (v) => v.status === 'pending'
      );

      return {
        ...obj,
        holdingPeriodCountdown: {
          status: holdingStatus,
          holdingPeriodYears: obj.holdingPeriodYears || 2,
          approvalDate: obj.approvalDate || null,
          targetCompletionDate: holdingTargetDate,
          daysRemaining,
          canRequestVerification,
          hasPendingVerificationRequest,
        },
      };
    });

    res.json(enhanced);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Get submission by ID
 */
const getSubmissionById = async (req, res) => {
  try {
    const submission = await LandSubmission.findById(req.params.id)
      .populate('userId', 'name email phone companyName')
      .populate('reviewedBy', 'name email')
      .populate('baselineAssessmentId')
      .populate('latestAssessmentId');

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Enforce that only the landowner or an admin can view the record
    if (req.user.role !== 'admin' && submission.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to access this submission' });
    }

    // Historical assessments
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
 * Landowner submits updated measurements and photos for periodic carbon-credit verification
 * Allowed after holding period ends (or for manual audit)
 */
const requestVerification = async (req, res) => {
  try {
    const { updatedTrees, evidencePhotos, notes } = req.body;
    const submission = await LandSubmission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    if (submission.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (submission.verificationStatus !== 'approved') {
      return res.status(400).json({ message: 'Only approved plots can request credit verification' });
    }

    if (!updatedTrees || !Array.isArray(updatedTrees) || updatedTrees.length === 0) {
      return res.status(400).json({ message: 'Updated tree measurements are required' });
    }

    // Calculate new carbon assessment
    const newCalculation = carbonEngine.calculatePlotCarbon(updatedTrees);

    // Calculate preliminary net sequestration
    const baseline = {
      totalCO2e_kg: submission.baselineCO2eKg || 0,
    };
    const sequestration = carbonEngine.calculateNetSequestration(
      baseline,
      updatedTrees,
      submission.creditsIssuedTotal || 0
    );

    const verificationRecord = {
      requestedAt: new Date(),
      status: 'pending',
      updatedTrees: newCalculation.speciesBreakdown,
      evidencePhotos: evidencePhotos || [],
      notes: notes || '',
      calculatedCO2eKg: newCalculation.totalCO2e_kg,
      netIncreaseKg: sequestration.grossIncreaseKg,
      eligibleCreditsIssued: 0,
    };

    submission.verificationRequests.push(verificationRecord);
    await submission.save();

    res.status(201).json({
      message: 'Verification request submitted successfully. Awaiting admin review.',
      sequestrationPreview: sequestration,
      submission,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getSupportedSpecies,
  calculatePreview,
  createSubmission,
  getMySubmissions,
  getSubmissionById,
  requestVerification,
};
