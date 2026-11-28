const express = require('express');
const router = express.Router();
const controller = require('../controllers/user.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/role.middleware');

router.use(requireAuth, checkRole(['admin']));

router.get('/', controller.listAll);
router.patch('/:id/status', controller.setStatus);

module.exports = router;
