const pool = require('../config/db');

const Directory = {
  async list({ district_id } = {}) {
    let sql = `SELECT d.*, dist.name AS district_name FROM emergency_directory d
               LEFT JOIN districts dist ON dist.id = d.district_id`;
    const params = [];
    if (district_id) {
      sql += ' WHERE d.district_id = ?';
      params.push(district_id);
    }
    sql += ' ORDER BY d.service_type';
    const [rows] = await pool.query(sql, params);
    return rows;
  },

  async create({ serviceType, name, phone, districtId, address }) {
    const [result] = await pool.query(
      `INSERT INTO emergency_directory (service_type, name, phone, district_id, address)
       VALUES (?, ?, ?, ?, ?)`,
      [serviceType, name, phone, districtId || null, address || null]
    );
    return result.insertId;
  },

  async update(id, { serviceType, name, phone, districtId, address }) {
    await pool.query(
      `UPDATE emergency_directory
       SET service_type = ?, name = ?, phone = ?, district_id = ?, address = ?
       WHERE id = ?`,
      [serviceType, name, phone, districtId || null, address || null, id]
    );
  },

  async remove(id) {
    await pool.query('DELETE FROM emergency_directory WHERE id = ?', [id]);
  }
};

module.exports = Directory;
