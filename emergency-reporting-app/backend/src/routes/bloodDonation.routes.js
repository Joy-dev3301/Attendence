const express = require('express');
const router = express.Router();
const controller = require('../controllers/bloodDonation.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/role.middleware');

router.get('/mine', requireAuth, checkRole(['citizen']), controller.listMineAsDonor);
router.get('/disputed', requireAuth, checkRole(['admin']), controller.listDisputed);

router.post('/:id/confirm', requireAuth, checkRole(['citizen']), controller.confirm);
router.post('/:id/dispute', requireAuth, checkRole(['citizen']), controller.dispute);
router.patch('/:id/resolve', requireAuth, checkRole(['admin']), controller.resolveDispute);

module.exports = router;
