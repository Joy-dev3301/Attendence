const pool = require('../config/db');

const Notification = {
  async create({ userId, message, type, relatedId = null }) {
    const [result] = await pool.query(
      `INSERT INTO notifications (user_id, message, type, related_id) VALUES (?, ?, ?, ?)`,
      [userId, message, type, relatedId]
    );
    return result.insertId;
  },

  async listForUser(userId) {
    const [rows] = await pool.query(
      `SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
      [userId]
    );
    return rows;
  },

  async markRead(id, userId) {
    await pool.query(
      `UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?`,
      [id, userId]
    );
  },

  async markAllRead(userId) {
    await pool.query(`UPDATE notifications SET is_read = TRUE WHERE user_id = ?`, [userId]);
  },

  async unreadCount(userId) {
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = FALSE`,
      [userId]
    );
    return rows[0].c;
  }
};

module.exports = Notification;
