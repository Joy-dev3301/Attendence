const pool = require('../config/db');

const BloodDonation = {
  async create(bloodRequestId, donorUserId) {
    const [result] = await pool.query(
      'INSERT INTO blood_donations (blood_request_id, donor_user_id) VALUES (?, ?)',
      [bloodRequestId, donorUserId]
    );
    return this.findById(result.insertId);
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM blood_donations WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async findByRequest(bloodRequestId) {
    const [rows] = await pool.query(
      'SELECT * FROM blood_donations WHERE blood_request_id = ? ORDER BY created_at DESC LIMIT 1',
      [bloodRequestId]
    );
    return rows[0] || null;
  },

  async setRequesterConfirmed(id, confirmed) {
    await pool.query(
      'UPDATE blood_donations SET requester_confirmed = ?, requester_confirmed_at = NOW() WHERE id = ?',
      [confirmed, id]
    );
    return this.findById(id);
  },

  async setDonorConfirmed(id, confirmed) {
    await pool.query(
      'UPDATE blood_donations SET donor_confirmed = ?, donor_confirmed_at = NOW() WHERE id = ?',
      [confirmed, id]
    );
    return this.findById(id);
  },

  async setStatus(id, status) {
    await pool.query('UPDATE blood_donations SET status = ? WHERE id = ?', [status, id]);
    return this.findById(id);
  },

  async adminResolve(id, adminId, approve, note) {
    await pool.query(
      `UPDATE blood_donations
       SET status = ?, resolved_by_admin_id = ?, admin_resolution_note = ?, resolved_at = NOW()
       WHERE id = ?`,
      [approve ? 'confirmed' : 'admin_resolved', adminId, note || null, id]
    );
    return this.findById(id);
  },

  async listDisputed() {
    const [rows] = await pool.query(`
      SELECT bdon.*, br.blood_group, br.hospital_name, donor.name AS donor_name,
             requester.name AS requester_name
      FROM blood_donations bdon
      JOIN blood_requests br ON br.id = bdon.blood_request_id
      JOIN users donor ON donor.id = bdon.donor_user_id
      JOIN users requester ON requester.id = br.requester_user_id
      WHERE bdon.status = 'disputed'
      ORDER BY bdon.created_at ASC
    `);
    return rows;
  },

  async countConfirmedForDonor(donorUserId) {
    const [[row]] = await pool.query(
      `SELECT COUNT(*) AS c FROM blood_donations WHERE donor_user_id = ? AND status = 'confirmed'`,
      [donorUserId]
    );
    return row.c;
  }
};

module.exports = BloodDonation;
