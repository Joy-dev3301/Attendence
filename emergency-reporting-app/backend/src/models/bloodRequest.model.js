const pool = require('../config/db');

// Columns that are safe to expose publicly - patient_name and patient_note
// are deliberately excluded here so a leaked frontend bug can never expose
// them; the restriction lives in the SQL itself, not just in the UI.
const PUBLIC_COLUMNS = `
  br.id, br.requester_user_id, br.blood_group, br.units_needed, br.urgency,
  br.hospital_name, br.district_id, d.name AS district_name,
  br.needed_by_date, br.status, br.created_at
`;

const BloodRequest = {
  async create(data) {
    const [result] = await pool.query(
      `INSERT INTO blood_requests
        (requester_user_id, blood_group, units_needed, urgency, hospital_name,
         patient_name, patient_note, division_id, district_id, upazila_id, union_id, needed_by_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.requesterUserId, data.bloodGroup, data.unitsNeeded || 1, data.urgency || 'normal',
        data.hospitalName, data.patientName || null, data.patientNote || null,
        data.divisionId || null, data.districtId || null, data.upazilaId || null,
        data.unionId || null, data.neededByDate || null
      ]
    );
    return this.findByIdFull(result.insertId);
  },

  // Full record - only for the requester themselves or an Admin.
  async findByIdFull(id) {
    const [rows] = await pool.query('SELECT * FROM blood_requests WHERE id = ?', [id]);
    return rows[0] || null;
  },

  // Public-safe record - everyone else.
  async findByIdPublic(id) {
    const [rows] = await pool.query(
      `SELECT ${PUBLIC_COLUMNS} FROM blood_requests br LEFT JOIN districts d ON d.id = br.district_id WHERE br.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async listPublic({ bloodGroup, urgency, districtId, status = 'open' } = {}) {
    let sql = `SELECT ${PUBLIC_COLUMNS} FROM blood_requests br LEFT JOIN districts d ON d.id = br.district_id WHERE 1=1`;
    const params = [];
    if (status) { sql += ' AND br.status = ?'; params.push(status); }
    if (bloodGroup) { sql += ' AND br.blood_group = ?'; params.push(bloodGroup); }
    if (urgency) { sql += ' AND br.urgency = ?'; params.push(urgency); }
    if (districtId) { sql += ' AND br.district_id = ?'; params.push(districtId); }
    sql += ' ORDER BY FIELD(br.urgency,"critical","urgent","normal"), br.created_at DESC';
    const [rows] = await pool.query(sql, params);
    return rows;
  },

  async listMine(requesterUserId) {
    const [rows] = await pool.query(
      'SELECT * FROM blood_requests WHERE requester_user_id = ? ORDER BY created_at DESC',
      [requesterUserId]
    );
    return rows;
  },

  async updateStatus(id, status) {
    await pool.query('UPDATE blood_requests SET status = ? WHERE id = ?', [status, id]);
    return this.findByIdFull(id);
  }
};

module.exports = BloodRequest;
