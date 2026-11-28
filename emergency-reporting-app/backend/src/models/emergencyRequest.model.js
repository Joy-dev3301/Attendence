const pool = require('../config/db');

const EmergencyRequest = {
  async create(data) {
    const [result] = await pool.query(
      `INSERT INTO emergency_requests
        (user_id, guest_name, guest_phone, tracking_code, emergency_type, description, latitude, longitude)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.userId || null, data.guestName || null, data.guestPhone || null,
        data.trackingCode, data.emergencyType, data.description || null,
        data.latitude || null, data.longitude || null
      ]
    );
    return this.findById(result.insertId);
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM emergency_requests WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async findByTrackingCode(code, phone) {
    const [rows] = await pool.query(
      `SELECT * FROM emergency_requests
       WHERE tracking_code = ? AND (guest_phone = ? OR user_id IN (SELECT id FROM users WHERE phone = ?))`,
      [code, phone, phone]
    );
    return rows[0] || null;
  },

  async listForUser(userId) {
    const [rows] = await pool.query(
      'SELECT * FROM emergency_requests WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    return rows;
  },

  async listAssignedToStaff(staffId) {
    const [rows] = await pool.query(
      'SELECT * FROM emergency_requests WHERE assigned_staff_id = ? ORDER BY created_at DESC',
      [staffId]
    );
    return rows;
  },

  async listAll({ status } = {}) {
    let sql = 'SELECT * FROM emergency_requests WHERE 1=1';
    const params = [];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    const [rows] = await pool.query(sql, params);
    return rows;
  },

  async updateStatus(id, status) {
    await pool.query('UPDATE emergency_requests SET status = ? WHERE id = ?', [status, id]);
    return this.findById(id);
  },

  async assignStaff(id, staffId) {
    await pool.query(
      `UPDATE emergency_requests SET assigned_staff_id = ?, status = 'dispatched' WHERE id = ?`,
      [staffId, id]
    );
    return this.findById(id);
  },

  async addFeedback(requestId, userId, rating, comment) {
    await pool.query(
      'INSERT INTO request_feedback (request_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
      [requestId, userId || null, rating, comment || null]
    );
  }
};

module.exports = EmergencyRequest;
