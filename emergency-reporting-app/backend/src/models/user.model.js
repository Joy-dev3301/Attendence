const pool = require('../config/db');

const User = {
  async findByGoogleId(googleId) {
    const [rows] = await pool.query('SELECT * FROM users WHERE google_id = ?', [googleId]);
    return rows[0] || null;
  },

  async findByEmail(email) {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async createCitizenFromGoogle({ googleId, name, email, profilePicture }) {
    const [result] = await pool.query(
      `INSERT INTO users (name, email, google_id, profile_picture, role)
       VALUES (?, ?, ?, ?, 'citizen')`,
      [name, email, googleId, profilePicture]
    );
    return this.findById(result.insertId);
  },

  async createStaff({ name, email, passwordHash }) {
    const [result] = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, ?, 'staff')`,
      [name, email, passwordHash]
    );
    return this.findById(result.insertId);
  },

  async updatePhone(userId, phone) {
    await pool.query('UPDATE users SET phone = ? WHERE id = ?', [phone, userId]);
    return this.findById(userId);
  },

  async updateDonorProfile(userId, { bloodGroup, isAvailableDonor }) {
    const fields = [];
    const values = [];
    if (bloodGroup !== undefined) { fields.push('blood_group = ?'); values.push(bloodGroup); }
    if (isAvailableDonor !== undefined) { fields.push('is_available_donor = ?'); values.push(!!isAvailableDonor); }
    if (fields.length) {
      values.push(userId);
      await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
    }
    return this.findById(userId);
  },

  async setStatus(userId, status) {
    await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, userId]);
    return this.findById(userId);
  }
};

module.exports = User;
