const express = require('express');
const router = express.Router();
const controller = require('../controllers/report.controller');
const upload = require('../middlewares/upload.middleware');
const { requireAuth } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/role.middleware');

// Order matters: specific paths before the generic '/:id'
router.get('/', controller.listPublic); // public/guest - map & hotspot
router.get('/mine', requireAuth, checkRole(['citizen']), controller.listMine);
router.get('/assigned', requireAuth, checkRole(['staff']), controller.listAssigned);
router.get('/:id', controller.getOne);

router.post('/', requireAuth, checkRole(['citizen']), upload.single('photo'), controller.create);
router.post('/:id/vote', requireAuth, controller.vote);
router.post('/:id/feedback', requireAuth, checkRole(['citizen']), controller.feedback);

router.patch('/:id/status', requireAuth, checkRole(['staff', 'admin']), controller.updateStatus);
router.patch('/:id/assign', requireAuth, checkRole(['admin']), controller.assign);

module.exports = router;
