const express = require('express');
const router = express.Router();
const controller = require('../controllers/emergencyRequest.controller');
const { requireAuth, optionalAuth } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/role.middleware');

// Guest SOS - no auth at all
router.post('/sos', controller.createAsGuest);
// Public tracking lookup - no auth at all
router.get('/track', controller.track);

// Citizen-submitted request - requires login
router.post('/', requireAuth, checkRole(['citizen']), controller.createAsCitizen);

router.get('/mine', requireAuth, checkRole(['citizen']), controller.listMine);
router.get('/assigned', requireAuth, checkRole(['staff']), controller.listAssigned);
router.get('/', requireAuth, checkRole(['admin']), controller.listAll);

router.patch('/:id/assign', requireAuth, checkRole(['admin']), controller.assign);
router.patch('/:id/status', requireAuth, checkRole(['staff', 'admin']), controller.updateStatus);
router.post('/:id/feedback', optionalAuth, controller.feedback);

module.exports = router;
