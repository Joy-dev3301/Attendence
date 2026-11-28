const EmergencyRequest = require('../models/emergencyRequest.model');
const emergencyRequestService = require('../services/emergencyRequest.service');

const VALID_TYPES = ['accident', 'medical', 'fire', 'police', 'other'];
const VALID_STATUSES = ['pending', 'dispatched', 'completed'];

module.exports = {
  // POST /api/emergency-requests (logged-in Citizen)
  async createAsCitizen(req, res) {
    const { emergencyType, description, latitude, longitude, phone } = req.body;
    if (!emergencyType || !VALID_TYPES.includes(emergencyType)) {
      return res.status(400).json({ error: 'A valid emergencyType is required' });
    }

    // Tracking works with "code + phone", so a citizen request needs a phone too.
    // Use the one sent with the form, else the one saved on the profile.
    const User = require('../models/user.model');
    const profile = await User.findById(req.user.id);
    const contactPhone = (phone || '').trim() || profile.phone;
    if (!contactPhone) {
      return res.status(400).json({ error: 'A contact phone number is required' });
    }
    if (!profile.phone) await User.updatePhone(req.user.id, contactPhone); // remember it for next time

    const request = await emergencyRequestService.submit({
      userId: req.user.id, guestName: profile.name, guestPhone: contactPhone,
      emergencyType, description, latitude, longitude
    });
    res.status(201).json({ trackingCode: request.tracking_code, status: request.status });
  },

  // POST /api/emergency-requests/sos (Guest - no login)
  async createAsGuest(req, res) {
    const { name, phone, emergencyType, description, latitude, longitude } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }
    if (!emergencyType || !VALID_TYPES.includes(emergencyType)) {
      return res.status(400).json({ error: 'A valid emergencyType is required' });
    }
    const request = await emergencyRequestService.submit({
      guestName: name, guestPhone: phone, emergencyType, description, latitude, longitude
    });
    res.status(201).json({ trackingCode: request.tracking_code, status: request.status });
  },

  // GET /api/emergency-requests/track?code=&phone= (public)
  async track(req, res) {
    const { code, phone } = req.query;
    if (!code || !phone) {
      return res.status(400).json({ error: 'code and phone are required' });
    }
    const request = await EmergencyRequest.findByTrackingCode(code, phone);
    if (!request) return res.status(404).json({ error: 'No matching request found' });
    res.json(request);
  },

  // GET /api/emergency-requests/mine (Citizen)
  async listMine(req, res) {
    res.json(await EmergencyRequest.listForUser(req.user.id));
  },

  // GET /api/emergency-requests/assigned (Staff)
  async listAssigned(req, res) {
    res.json(await EmergencyRequest.listAssignedToStaff(req.user.id));
  },

  // GET /api/emergency-requests (Admin - full overview)
  async listAll(req, res) {
    res.json(await EmergencyRequest.listAll({ status: req.query.status }));
  },

  // PATCH /api/emergency-requests/:id/assign (Admin)
  async assign(req, res) {
    const { staffId } = req.body;
    if (!staffId) return res.status(400).json({ error: 'staffId is required' });
    res.json(await emergencyRequestService.assign(req.params.id, staffId));
  },

  // PATCH /api/emergency-requests/:id/status (Staff: only if assigned, Admin: any)
  async updateStatus(req, res) {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }
    const request = await require('../models/emergencyRequest.model').findById(req.params.id);
    if (!request) return res.status(404).json({ error: 'Request not found' });
    if (req.user.role === 'staff' && request.assigned_staff_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only update requests assigned to you' });
    }
    res.json(await emergencyRequestService.changeStatus(req.params.id, status));
  },

  // POST /api/emergency-requests/:id/feedback (Citizen, or guest via tracking code - kept simple: logged-in only for now)
  async feedback(req, res) {
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }
    try {
      await emergencyRequestService.giveFeedback(req.params.id, req.user ? req.user.id : null, rating, comment);
      res.json({ success: true });
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  }
};
