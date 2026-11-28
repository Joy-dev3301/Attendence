const express = require('express');
const router = express.Router();
const controller = require('../controllers/bloodRequest.controller');
const donationController = require('../controllers/bloodDonation.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/role.middleware');

// Public feed - Guest, Citizen, and Staff (read-only) can all view it.
router.get('/', controller.listPublic);
router.get('/mine', requireAuth, checkRole(['citizen']), controller.listMine);
router.get('/:id', controller.getOnePublic);

router.post('/', requireAuth, checkRole(['citizen']), controller.create);
router.patch('/:id/cancel', requireAuth, checkRole(['citizen']), controller.cancel);

// Donor interest + requester's donor list
router.post('/:id/interest', requireAuth, checkRole(['citizen']), donationController.expressInterest);
router.get('/:id/donors', requireAuth, checkRole(['citizen', 'admin']), controller.listDonorsForRequest);
router.patch('/:id/select/:interestId', requireAuth, checkRole(['citizen']), donationController.selectDonor);

module.exports = router;
