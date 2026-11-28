const BloodDonation = require('../models/bloodDonation.model');
const BloodDonorInterest = require('../models/bloodDonorInterest.model');
const bloodDonationService = require('../services/bloodDonation.service');

function handle(res, fn) {
  return fn().catch((err) => res.status(err.status || 500).json({ error: err.message }));
}

module.exports = {
  // POST /blood-requests/:id/interest (Citizen = donor)
  expressInterest(req, res) {
    return handle(res, async () => {
      await bloodDonationService.expressInterest(req.params.id, req.user.id);
      res.status(201).json({ success: true });
    });
  },

  // GET /blood-donations/mine (Citizen = donor's own interests/requests they're in)
  async listMineAsDonor(req, res) {
    res.json(await BloodDonorInterest.listMineAsDonor(req.user.id));
  },

  // PATCH /blood-requests/:id/select/:interestId (Requester)
  selectDonor(req, res) {
    return handle(res, async () => {
      const donation = await bloodDonationService.selectDonor(req.params.id, req.user.id, req.params.interestId);
      res.json(donation);
    });
  },

  // POST /blood-donations/:id/confirm (either donor or requester)
  confirm(req, res) {
    return handle(res, async () => {
      const donation = await bloodDonationService.confirm({
        donationId: req.params.id, actorUserId: req.user.id, actorRole: req.user.role
      });
      res.json(donation);
    });
  },

  // POST /blood-donations/:id/dispute (either side)
  dispute(req, res) {
    return handle(res, async () => {
      const donation = await bloodDonationService.raiseDispute({
        donationId: req.params.id, actorUserId: req.user.id, reason: req.body.reason
      });
      res.json(donation);
    });
  },

  // GET /blood-donations/disputed (Admin)
  async listDisputed(req, res) {
    res.json(await BloodDonation.listDisputed());
  },

  // PATCH /blood-donations/:id/resolve (Admin)  { approve: true/false, note }
  resolveDispute(req, res) {
    return handle(res, async () => {
      const donation = await require('../services/bloodDonation.service').adminResolveDispute(
        req.params.id, req.user.id, !!req.body.approve, req.body.note
      );
      res.json(donation);
    });
  }
};
