const express = require('express');
const router = express.Router();
const controller = require('../controllers/location.controller');

// All public - needed on the report form before the user is necessarily
// interacting with anything that requires login.
router.get('/divisions', controller.divisions);
router.get('/districts', controller.districts);
router.get('/upazilas', controller.upazilas);
router.get('/unions', controller.unions);

module.exports = router;
