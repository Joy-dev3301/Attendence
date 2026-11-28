const pool = require('../config/db');

module.exports = {
  async divisions(req, res) {
    const [rows] = await pool.query('SELECT id, name, bn_name FROM divisions ORDER BY name');
    res.json(rows);
  },

  async districts(req, res) {
    const { division_id } = req.query;
    if (!division_id) return res.status(400).json({ error: 'division_id is required' });
    const [rows] = await pool.query(
      'SELECT id, name, bn_name, latitude, longitude FROM districts WHERE division_id = ? ORDER BY name',
      [division_id]
    );
    res.json(rows);
  },

  async upazilas(req, res) {
    const { district_id } = req.query;
    if (!district_id) return res.status(400).json({ error: 'district_id is required' });
    const [rows] = await pool.query(
      'SELECT id, name, bn_name FROM upazilas WHERE district_id = ? ORDER BY name',
      [district_id]
    );
    res.json(rows);
  },

  async unions(req, res) {
    const { upazila_id } = req.query;
    if (!upazila_id) return res.status(400).json({ error: 'upazila_id is required' });
    const [rows] = await pool.query(
      'SELECT id, name, bn_name FROM unions WHERE upazila_id = ? ORDER BY name',
      [upazila_id]
    );
    res.json(rows);
  }
};
