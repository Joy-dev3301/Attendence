const Notification = require('../models/notification.model');

module.exports = {
  async list(req, res) {
    const notifications = await Notification.listForUser(req.user.id);
    const unread = await Notification.unreadCount(req.user.id);
    res.json({ notifications, unreadCount: unread });
  },

  async markRead(req, res) {
    await Notification.markRead(req.params.id, req.user.id);
    res.json({ success: true });
  },

  async markAllRead(req, res) {
    await Notification.markAllRead(req.user.id);
    res.json({ success: true });
  }
};
