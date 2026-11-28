const Reward = require('../models/reward.model');
const BloodDonation = require('../models/bloodDonation.model');
const rewardService = require('../services/reward.service');
const pool = require('../config/db');

function handle(res, fn) {
  return fn().catch((err) => res.status(err.status || 500).json({ error: err.message }));
}

module.exports = {
  // GET /rewards/history (own)
  async history(req, res) {
    const [[user]] = await pool.query('SELECT reward_points FROM users WHERE id = ?', [req.user.id]);
    const confirmedCount = await BloodDonation.countConfirmedForDonor(req.user.id);
    const transactions = await Reward.listForUser(req.user.id);
    res.json({
      currentPoints: user.reward_points,
      confirmedDonations: confirmedCount,
      badge: rewardService.badgeForCount(confirmedCount),
      transactions
    });
  },

  // POST /rewards/redeem  { pointsRequested, note }
  redeem(req, res) {
    return handle(res, async () => {
      const { pointsRequested, note } = req.body;
      if (!pointsRequested || pointsRequested <= 0) {
        return res.status(400).json({ error: 'pointsRequested must be a positive number' });
      }
      const [[user]] = await pool.query('SELECT reward_points FROM users WHERE id = ?', [req.user.id]);
      const id = await rewardService.requestRedemption(req.user.id, pointsRequested, note, user.reward_points);
      res.status(201).json({ id });
    });
  },

  // GET /rewards/redemptions (Admin)
  async listRedemptions(req, res) {
    res.json(await Reward.listPendingRedemptions());
  },

  // PATCH /rewards/redemptions/:id/resolve (Admin)  { approve, note }
  resolveRedemption(req, res) {
    return handle(res, async () => {
      await rewardService.resolveRedemption(req.params.id, !!req.body.approve, req.body.note);
      res.json({ success: true });
    });
  }
};
