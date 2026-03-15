const LandSubmission = require('../models/LandSubmission');

const createSubmission = async (req, res) => {
  try {
    const { landTitle, landCoordinates, landBoundary, landArea, numberOfTrees, treeType, plantationDate, uploadedImages, description } = req.body;

    const submission = await LandSubmission.create({
      userId: req.user._id,
      landTitle,
      landCoordinates,
      landBoundary,
      landArea,
      numberOfTrees,
      treeType,
      plantationDate,
      uploadedImages: uploadedImages || [],
      description,
    });

    res.status(201).json(submission);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getMySubmissions = async (req, res) => {
  try {
    const submissions = await LandSubmission.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getSubmissionById = async (req, res) => {
  try {
    const submission = await LandSubmission.findById(req.params.id).populate('userId', 'name email');
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }
    res.json(submission);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createSubmission, getMySubmissions, getSubmissionById };
