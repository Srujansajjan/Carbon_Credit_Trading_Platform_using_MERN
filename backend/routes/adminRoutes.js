const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/submissions', protect, adminOnly, getAllSubmissions);
router.get('/submissions/pending', protect, adminOnly, getPendingSubmissions);
router.get('/submissions/:id', protect, adminOnly, getSubmissionDetails);
router.put('/submissions/:id/review', protect, adminOnly, reviewSubmission);
router.put('/submissions/:submissionId/verification-requests/:requestId/review', protect, adminOnly, reviewVerificationRequest);
router.post('/submissions/:id/fast-forward', protect, adminOnly, fastForwardSimulation);

router.get('/settings', protect, adminOnly, getSystemSettings);
router.put('/settings/holding-period', protect, adminOnly, updateHoldingPeriod);

router.get('/users', protect, adminOnly, getAllUsers);
router.get('/transactions', protect, adminOnly, getAllTransactions);

module.exports = router;
