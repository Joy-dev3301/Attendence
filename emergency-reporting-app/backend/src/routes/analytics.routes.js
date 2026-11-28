const express = require('express');
const router = express.Router();
const controller = require('../controllers/analytics.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/role.middleware');

router.use(requireAuth, checkRole(['admin']));

router.get('/overview', controller.overview);
router.get('/by-district', controller.byDistrict);
router.get('/by-category', controller.byCategory);
router.get('/staff-performance', controller.staffPerformance);
router.get('/blood-overview', controller.bloodOverview);

module.exports = router;
