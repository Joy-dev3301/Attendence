const Reward = require('../models/reward.model');
const BloodDonation = require('../models/bloodDonation.model');
const Notification = require('../models/notification.model');

const MILESTONES = { 5: 'Bronze Donor', 10: 'Silver Donor', 20: 'Gold Donor' };

const rewardService = {
  // Called only after BOTH sides have confirmed a donation (see bloodDonation.service.js).
  async awardForConfirmedDonation(donorUserId, bloodDonationId) {
    const confirmedCount = await BloodDonation.countConfirmedForDonor(donorUserId);
    const isFirstEver = confirmedCount === 1;

    const points = isFirstEver ? 100 : 50;
    await Reward.addTransaction({
      userId: donorUserId,
      points,
      type: isFirstEver ? 'first_donation_bonus' : 'donation_bonus',
      referenceId: bloodDonationId,
      description: isFirstEver ? 'First donation bonus' : 'Donation confirmed'
    });
    await Notification.create({
      userId: donorUserId,
      message: `You earned ${points} points for your confirmed blood donation!`,
      type: 'reward',
      relatedId: bloodDonationId
    });

    if (MILESTONES[confirmedCount]) {
      const badge = MILESTONES[confirmedCount];
      await Reward.addTransaction({
        userId: donorUserId,
        points: 0,
        type: 'milestone_badge',
        referenceId: bloodDonationId,
        description: `Reached ${badge} (${confirmedCount} donations)`
      });
      await Notification.create({
        userId: donorUserId,
        message: `Congratulations! You've reached ${badge} status (${confirmedCount} donations).`,
        type: 'badge',
        relatedId: bloodDonationId
      });
    }
  },

  badgeForCount(count) {
    if (count >= 20) return 'Gold Donor';
    if (count >= 10) return 'Silver Donor';
    if (count >= 5) return 'Bronze Donor';
    return 'New Donor';
  },

  async requestRedemption(userId, pointsRequested, note, currentPoints) {
    if (pointsRequested > currentPoints) {
      throw Object.assign(new Error('You do not have enough points for this redemption'), { status: 400 });
    }
    return Reward.createRedemption(userId, pointsRequested, note);
  },

  async resolveRedemption(id, approve, adminNote) {
    const redemption = await Reward.findRedemption(id);
    if (!redemption) throw Object.assign(new Error('Redemption request not found'), { status: 404 });
    if (redemption.status !== 'pending') {
      throw Object.assign(new Error('This redemption has already been resolved'), { status: 400 });
    }

    if (approve) {
      await Reward.addTransaction({
        userId: redemption.user_id,
        points: -redemption.points_requested,
        type: 'redemption',
        referenceId: id,
        description: adminNote || 'Redemption approved'
      });
    }
    await Reward.resolveRedemption(id, approve ? 'approved' : 'rejected', adminNote);
    await Notification.create({
      userId: redemption.user_id,
      message: `Your redemption request for ${redemption.points_requested} points was ${approve ? 'approved' : 'rejected'}.`,
      type: 'redemption',
      relatedId: id
    });
  }
};

module.exports = rewardService;
