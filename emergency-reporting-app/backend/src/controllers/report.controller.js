const Report = require('../models/report.model');
const reportService = require('../services/report.service');

const VALID_CATEGORIES = ['pothole', 'waterlogging', 'broken_light', 'fallen_tree', 'accident', 'others'];
const VALID_STATUSES = ['pending', 'under_review', 'in_progress', 'resolved'];

module.exports = {
  // POST /api/reports (Citizen)
  async create(req, res) {
    const {
      category, description, referenceLink, divisionId, districtId, upazilaId, unionId,
      latitude, longitude, severity, vehiclesInvolved, injuries
    } = req.body;

    if (!category || !VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'A valid category is required' });
    }
    if (!description) {
      return res.status(400).json({ error: 'Description is required' });
    }
    if (category === 'accident' && !severity) {
      return res.status(400).json({ error: 'Severity is required for accident reports' });
    }
    // Without a district the report is missing from area analytics, and without
    // coordinates it never shows on the Safety Map - so both are required.
    if (!districtId) {
      return res.status(400).json({ error: 'Please select the division and district' });
    }
    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'Please mark the exact spot on the map' });
    }

    const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const report = await reportService.submitReport(req.user.id, {
      category, description, referenceLink, photoUrl,
      divisionId, districtId, upazilaId, unionId, latitude, longitude,
      severity: category === 'accident' ? severity : null,
      vehiclesInvolved: category === 'accident' ? vehiclesInvolved : null,
      injuries: category === 'accident' ? injuries === 'true' || injuries === true : null
    });

    res.status(201).json(report);
  },

  // GET /api/reports (public - map & hotspot view)
  async listPublic(req, res) {
    const { status, category, district_id } = req.query;
    const rows = await Report.listPublic({ status, category, district_id });
    res.json(rows);
  },

  // GET /api/reports/mine (Citizen)
  async listMine(req, res) {
    res.json(await Report.listForUser(req.user.id));
  },

  // GET /api/reports/assigned (Staff)
  async listAssigned(req, res) {
    res.json(await Report.listAssignedToStaff(req.user.id));
  },

  // GET /api/reports/:id
  async getOne(req, res) {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });
    res.json(report);
  },

  // POST /api/reports/:id/vote (any logged-in user)
  async vote(req, res) {
    const report = await reportService.vote(req.params.id, req.user.id);
    res.json(report);
  },

  // PATCH /api/reports/:id/status (Staff: only if assigned to them, Admin: any)
  async updateStatus(req, res) {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });

    if (req.user.role === 'staff' && report.assigned_staff_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only update reports assigned to you' });
    }

    const updated = await reportService.changeStatus(req.params.id, status);
    res.json(updated);
  },

  // PATCH /api/reports/:id/assign (Admin only)
  async assign(req, res) {
    const { staffId } = req.body;
    if (!staffId) return res.status(400).json({ error: 'staffId is required' });
    const report = await reportService.assign(req.params.id, staffId);
    res.json(report);
  },

  // POST /api/reports/:id/feedback (Citizen who owns the report)
  async feedback(req, res) {
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }
    try {
      await reportService.giveFeedback(req.params.id, req.user.id, rating, comment);
      res.json({ success: true });
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  }
};
