const express = require('express');
const router = express.Router();
const controller = require('../controllers/directory.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { checkRole } = require('../middlewares/role.middleware');

router.get('/', controller.list); // public/guest
router.post('/', requireAuth, checkRole(['admin']), controller.create);
router.put('/:id', requireAuth, checkRole(['admin']), controller.update);
router.delete('/:id', requireAuth, checkRole(['admin']), controller.remove);

module.exports = router;
