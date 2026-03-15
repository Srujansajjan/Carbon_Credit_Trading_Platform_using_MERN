const express = require('express');
const router = express.Router();
const { generateCertificate } = require('../controllers/certificateController');
const { protect } = require('../middleware/auth');

router.get('/:transactionId', protect, generateCertificate);

module.exports = router;
