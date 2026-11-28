const pool = require('../config/db');

const Reward = {
  async addTransaction({ userId, points, type, referenceId, description }) {
    await pool.query(
      `INSERT INTO reward_transactions (user_id, points, type, reference_id, description)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, points, type, referenceId || null, description || null]
    );
    await pool.query('UPDATE users SET reward_points = reward_points + ? WHERE id = ?', [points, userId]);
  },

  async listForUser(userId) {
    const [rows] = await pool.query(
      'SELECT * FROM reward_transactions WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    return rows;
  },

  async createRedemption(userId, pointsRequested, note) {
    const [result] = await pool.query(
      'INSERT INTO reward_redemptions (user_id, points_requested, note) VALUES (?, ?, ?)',
      [userId, pointsRequested, note || null]
    );
    return result.insertId;
  },

  async listPendingRedemptions() {
    const [rows] = await pool.query(
      `SELECT rr.*, u.name AS user_name, u.reward_points AS current_points
       FROM reward_redemptions rr JOIN users u ON u.id = rr.user_id
       WHERE rr.status = 'pending' ORDER BY rr.created_at ASC`
    );
    return rows;
  },

  async findRedemption(id) {
    const [rows] = await pool.query('SELECT * FROM reward_redemptions WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async resolveRedemption(id, status, adminNote) {
    await pool.query(
      'UPDATE reward_redemptions SET status = ?, admin_note = ?, resolved_at = NOW() WHERE id = ?',
      [status, adminNote || null, id]
    );
  }
};

module.exports = Reward;
