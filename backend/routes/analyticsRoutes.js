const express = require('express');
const router = express.Router();
const { getAnalytics, getUserAnalytics } = require('../controllers/analyticsController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', protect, adminOnly, getAnalytics);
router.get('/user', protect, getUserAnalytics);

module.exports = router;
