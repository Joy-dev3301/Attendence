const BloodRequest = require('../models/bloodRequest.model');
const BloodDonorInterest = require('../models/bloodDonorInterest.model');
const bloodRequestService = require('../services/bloodRequest.service');

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const URGENCIES = ['normal', 'urgent', 'critical'];

module.exports = {
  async create(req, res) {
    const { bloodGroup, unitsNeeded, urgency, hospitalName, patientName, patientNote,
      divisionId, districtId, upazilaId, unionId, neededByDate } = req.body;

    if (!bloodGroup || !BLOOD_GROUPS.includes(bloodGroup)) {
      return res.status(400).json({ error: 'A valid bloodGroup is required' });
    }
    if (!hospitalName) return res.status(400).json({ error: 'hospitalName is required' });
    if (urgency && !URGENCIES.includes(urgency)) {
      return res.status(400).json({ error: 'Invalid urgency value' });
    }

    const request = await bloodRequestService.create(req.user.id, {
      bloodGroup, unitsNeeded, urgency, hospitalName, patientName, patientNote,
      divisionId, districtId, upazilaId, unionId, neededByDate
    });
    res.status(201).json(request); // full record is fine here - it's the requester's own
  },

  // Public feed - patient_name/patient_note are never selected by the model.
  async listPublic(req, res) {
    const { blood_group, urgency, district_id, status } = req.query;
    const rows = await BloodRequest.listPublic({
      bloodGroup: blood_group, urgency, districtId: district_id, status
    });
    res.json(rows);
  },

  async getOnePublic(req, res) {
    const row = await BloodRequest.findByIdPublic(req.params.id);
    if (!row) return res.status(404).json({ error: 'Blood request not found' });
    res.json(row);
  },

  async listMine(req, res) {
    res.json(await BloodRequest.listMine(req.user.id));
  },

  async cancel(req, res) {
    try {
      const request = await bloodRequestService.cancel(req.params.id, req.user.id);
      res.json(request);
    } catch (err) {
      res.status(err.status || 500).json({ error: err.message });
    }
  },

  // Requester-only: see everyone who showed interest (phone hidden until selected).
  async listDonorsForRequest(req, res) {
    const request = await BloodRequest.findByIdFull(req.params.id);
    if (!request) return res.status(404).json({ error: 'Blood request not found' });
    if (request.requester_user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'This is not your request' });
    }
    res.json(await BloodDonorInterest.listForRequest(req.params.id));
  }
};
