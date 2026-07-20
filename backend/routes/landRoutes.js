const express = require('express');
const router = express.Router();
const { createSubmission, getMySubmissions, getSubmissionById } = require('../controllers/landController');
const { protect, farmerOnly } = require('../middleware/auth');

router.post('/submit', protect, farmerOnly, createSubmission);
router.get('/my-submissions', protect, getMySubmissions);
router.get('/:id', protect, getSubmissionById);

module.exports = router;
