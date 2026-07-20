const express = require('express');
const router = express.Router();
const { getPendingSubmissions, reviewSubmission, getAllSubmissions, getAllUsers, getAllTransactions } = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/submissions', protect, adminOnly, getAllSubmissions);
router.get('/submissions/pending', protect, adminOnly, getPendingSubmissions);
router.put('/submissions/:id/review', protect, adminOnly, reviewSubmission);
router.get('/users', protect, adminOnly, getAllUsers);
router.get('/transactions', protect, adminOnly, getAllTransactions);

module.exports = router;
