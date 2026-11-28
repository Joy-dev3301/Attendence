const express = require('express');
const router = express.Router();
const controller = require('../controllers/notification.controller');
const { requireAuth } = require('../middlewares/auth.middleware');

router.get('/', requireAuth, controller.list);
router.patch('/:id/read', requireAuth, controller.markRead);
router.patch('/read-all', requireAuth, controller.markAllRead);

module.exports = router;
