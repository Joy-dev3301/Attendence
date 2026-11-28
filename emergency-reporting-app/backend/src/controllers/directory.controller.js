const Directory = require('../models/directory.model');

module.exports = {
  // Public - guest-accessible
  async list(req, res) {
    const rows = await Directory.list({ district_id: req.query.district_id });
    res.json(rows);
  },

  // Admin only
  async create(req, res) {
    const { serviceType, name, phone, districtId, address } = req.body;
    if (!serviceType || !name || !phone) {
      return res.status(400).json({ error: 'serviceType, name, and phone are required' });
    }
    const id = await Directory.create({ serviceType, name, phone, districtId, address });
    res.status(201).json({ id });
  },

  async update(req, res) {
    const { serviceType, name, phone, districtId, address } = req.body;
    await Directory.update(req.params.id, { serviceType, name, phone, districtId, address });
    res.json({ success: true });
  },

  async remove(req, res) {
    await Directory.remove(req.params.id);
    res.json({ success: true });
  }
};
