const pool = require('../config/db');

const BloodDonorInterest = {
  // Relies on the UNIQUE(blood_request_id, donor_user_id) constraint for
  // duplicate prevention - the service layer turns the DB error into a
  // friendly message.
  async create(bloodRequestId, donorUserId) {
    const [result] = await pool.query(
      'INSERT INTO blood_donor_interests (blood_request_id, donor_user_id) VALUES (?, ?)',
      [bloodRequestId, donorUserId]
    );
    return result.insertId;
  },

  async findOne(bloodRequestId, donorUserId) {
    const [rows] = await pool.query(
      'SELECT * FROM blood_donor_interests WHERE blood_request_id = ? AND donor_user_id = ?',
      [bloodRequestId, donorUserId]
    );
    return rows[0] || null;
  },

  // Requester-facing list: donor name + blood group only, NO phone number -
  // phone is only ever returned once a donor is 'selected' (see the join
  // condition on users below, guarded further in the service layer).
  async listForRequest(bloodRequestId) {
    const [rows] = await pool.query(
      `SELECT bdi.id, bdi.status, bdi.created_at,
              u.id AS donor_id, u.name AS donor_name, u.blood_group,
              u.reward_points,
              CASE WHEN bdi.status = 'selected' THEN u.phone ELSE NULL END AS donor_phone
       FROM blood_donor_interests bdi
       JOIN users u ON u.id = bdi.donor_user_id
       WHERE bdi.blood_request_id = ?
       ORDER BY bdi.created_at ASC`,
      [bloodRequestId]
    );
    return rows;
  },

  async listMineAsDonor(donorUserId) {
    const [rows] = await pool.query(
      `SELECT bdi.*, br.blood_group, br.hospital_name, br.urgency, br.status AS request_status,
              CASE WHEN bdi.status = 'selected' THEN requester.phone ELSE NULL END AS requester_phone,
              CASE WHEN bdi.status = 'selected' THEN requester.name ELSE NULL END AS requester_name
       FROM blood_donor_interests bdi
       JOIN blood_requests br ON br.id = bdi.blood_request_id
       JOIN users requester ON requester.id = br.requester_user_id
       WHERE bdi.donor_user_id = ?
       ORDER BY bdi.created_at DESC`,
      [donorUserId]
    );
    return rows;
  },

  async setStatus(id, status) {
    await pool.query('UPDATE blood_donor_interests SET status = ? WHERE id = ?', [status, id]);
  },

  // When a donor is selected, everyone else who showed interest flips to 'not_selected'.
  async markOthersNotSelected(bloodRequestId, exceptInterestId) {
    await pool.query(
      `UPDATE blood_donor_interests SET status = 'not_selected'
       WHERE blood_request_id = ? AND id != ? AND status = 'interested'`,
      [bloodRequestId, exceptInterestId]
    );
  }
};

module.exports = BloodDonorInterest;
