const express = require('express');
const router = express.Router();
const controller = require('../controllers/reward.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/role.middleware');

router.get('/history', requireAuth, checkRole(['citizen']), controller.history);
router.post('/redeem', requireAuth, checkRole(['citizen']), controller.redeem);

router.get('/redemptions', requireAuth, checkRole(['admin']), controller.listRedemptions);
router.patch('/redemptions/:id/resolve', requireAuth, checkRole(['admin']), controller.resolveRedemption);

module.exports = router;
