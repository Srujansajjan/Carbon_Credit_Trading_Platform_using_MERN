const express = require('express');
const router = express.Router();
const {
  getSupportedSpecies,
  calculatePreview,
  createSubmission,
  getMySubmissions,
  getSubmissionById,
  requestVerification,
} = require('../controllers/landController');
const { protect, farmerOnly } = require('../middleware/auth');

// Public or authenticated species & preview
router.get('/species', getSupportedSpecies);
router.post('/calculate-preview', calculatePreview);

// Protected routes
router.post('/submit', protect, farmerOnly, createSubmission);
router.get('/my-submissions', protect, getMySubmissions);
router.post('/:id/request-verification', protect, farmerOnly, requestVerification);
router.get('/:id', protect, getSubmissionById);

module.exports = router;
