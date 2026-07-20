const express = require('express');
const router = express.Router();
const { createListing, getListings, getMyListings, buyCredits, cancelListing } = require('../controllers/marketplaceController');
const { protect } = require('../middleware/auth');

router.get('/', protect, getListings);
router.post('/create', protect, createListing);
router.get('/my-listings', protect, getMyListings);
router.post('/:id/buy', protect, buyCredits);
router.put('/:id/cancel', protect, cancelListing);

module.exports = router;
