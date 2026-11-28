const pool = require('../config/db');

const Report = {
  async create(data) {
    const [result] = await pool.query(
      `INSERT INTO reports
        (user_id, category, description, reference_link, photo_url,
         division_id, district_id, upazila_id, union_id, latitude, longitude,
         severity, vehicles_involved, injuries)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.userId, data.category, data.description, data.referenceLink || null,
        data.photoUrl || null, data.divisionId || null, data.districtId || null,
        data.upazilaId || null, data.unionId || null, data.latitude || null,
        data.longitude || null, data.severity || null, data.vehiclesInvolved || null,
        data.injuries === undefined ? null : data.injuries
      ]
    );
    return this.findById(result.insertId);
  },

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT r.*, u.name AS reporter_name,
        (SELECT COUNT(*) FROM report_votes v WHERE v.report_id = r.id) AS vote_count
       FROM reports r JOIN users u ON u.id = r.user_id WHERE r.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  // Public feed - used by the safety map + hotspot view
  async listPublic({ status, category, district_id } = {}) {
    let sql = `SELECT r.id, r.category, r.status, r.severity, r.latitude, r.longitude,
                       r.district_id, r.created_at,
                       (SELECT COUNT(*) FROM report_votes v WHERE v.report_id = r.id) AS vote_count
                FROM reports r WHERE 1=1`;
    const params = [];
    if (status) { sql += ' AND r.status = ?'; params.push(status); }
    if (category) { sql += ' AND r.category = ?'; params.push(category); }
    if (district_id) { sql += ' AND r.district_id = ?'; params.push(district_id); }
    sql += ' ORDER BY r.created_at DESC';
    const [rows] = await pool.query(sql, params);
    return rows;
  },

  async listForUser(userId) {
    const [rows] = await pool.query(
      `SELECT r.*, (SELECT COUNT(*) FROM report_votes v WHERE v.report_id = r.id) AS vote_count
       FROM reports r WHERE r.user_id = ? ORDER BY r.created_at DESC`,
      [userId]
    );
    return rows;
  },

  async listAssignedToStaff(staffId) {
    const [rows] = await pool.query(
      `SELECT r.* FROM reports r WHERE r.assigned_staff_id = ? ORDER BY r.created_at DESC`,
      [staffId]
    );
    return rows;
  },

  async updateStatus(id, status) {
    await pool.query('UPDATE reports SET status = ? WHERE id = ?', [status, id]);
    return this.findById(id);
  },

  async assignStaff(id, staffId) {
    await pool.query(
      `UPDATE reports SET assigned_staff_id = ?, status = 'in_progress' WHERE id = ?`,
      [staffId, id]
    );
    return this.findById(id);
  },

  async addVote(reportId, userId) {
    await pool.query(
      'INSERT IGNORE INTO report_votes (report_id, user_id) VALUES (?, ?)',
      [reportId, userId]
    );
  },

  async addFeedback(reportId, userId, rating, comment) {
    await pool.query(
      'INSERT INTO report_feedback (report_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
      [reportId, userId, rating, comment || null]
    );
  }
};

module.exports = Report;
