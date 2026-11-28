const crypto = require('crypto');
const authService = require('../services/auth.service');
const User = require('../models/user.model');
const pool = require('../config/db');

const userController = {
  // POST /api/auth/staff  { name, email }  -- Admin only
  // Generates a temporary password; the new Staff member should change it
  // after their first login (a "must change password" flag can be added
  // later if the course wants that extra step shown in the demo).
  async createStaff(req, res) {
    const { name, email } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    const existing = await User.findByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'A user with this email already exists' });
    }

    const tempPassword = crypto.randomBytes(4).toString('hex'); // e.g. "a1b2c3d4"
    const passwordHash = await authService.hashPassword(tempPassword);
    const staff = await User.createStaff({ name, email, passwordHash });

    res.status(201).json({
      id: staff.id,
      name: staff.name,
      email: staff.email,
      role: staff.role,
      temporaryPassword: tempPassword // shown once, only to the Admin who created the account
    });
  }
};

// GET /api/users -- Admin only, powers the Management screen
userController.listAll = async (req, res) => {
  const [rows] = await pool.query(
    `SELECT id, name, email, role, status,
            (google_id IS NOT NULL) AS uses_google
     FROM users ORDER BY role, name`
  );
  res.json(rows);
};

// PATCH /api/users/:id/status  { status: 'active' | 'inactive' } -- Admin only
userController.setStatus = async (req, res) => {
  const { status } = req.body;
  if (!['active', 'inactive'].includes(status)) {
    return res.status(400).json({ error: "status must be 'active' or 'inactive'" });
  }
  const user = await User.setStatus(req.params.id, status);
  res.json({ id: user.id, status: user.status });
};

module.exports = userController;
