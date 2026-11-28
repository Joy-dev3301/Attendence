const pool = require('../config/db');
const BloodRequest = require('../models/bloodRequest.model');
const BloodDonorInterest = require('../models/bloodDonorInterest.model');
const BloodDonation = require('../models/bloodDonation.model');
const Notification = require('../models/notification.model');
const rewardService = require('./reward.service');

function notFound(msg) { return Object.assign(new Error(msg), { status: 404 }); }
function forbidden(msg) { return Object.assign(new Error(msg), { status: 403 }); }
function badRequest(msg) { return Object.assign(new Error(msg), { status: 400 }); }

const bloodDonationService = {
  async expressInterest(bloodRequestId, donorUserId) {
    const request = await BloodRequest.findByIdFull(bloodRequestId);
    if (!request) throw notFound('Blood request not found');
    if (request.status !== 'open') throw badRequest('This request is no longer open');
    if (request.requester_user_id === donorUserId) throw badRequest('You cannot donate to your own request');

    try {
      await BloodDonorInterest.create(bloodRequestId, donorUserId);
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        throw badRequest('You have already shown interest in this request');
      }
      throw err;
    }

    await Notification.create({
      userId: request.requester_user_id,
      message: 'A donor has shown interest in your blood request',
      type: 'blood_interest',
      relatedId: bloodRequestId
    });
  },

  // Requester picks one donor - this is the ONLY point where contact info unlocks.
  async selectDonor(bloodRequestId, requesterUserId, interestId) {
    const request = await BloodRequest.findByIdFull(bloodRequestId);
    if (!request) throw notFound('Blood request not found');
    if (request.requester_user_id !== requesterUserId) throw forbidden('This is not your request');
    if (request.status !== 'open') throw badRequest('This request is no longer open');

    const [[interest]] = await pool.query(
      'SELECT * FROM blood_donor_interests WHERE id = ? AND blood_request_id = ?',
      [interestId, bloodRequestId]
    );
    if (!interest) throw notFound('Interest record not found');

    await BloodDonorInterest.setStatus(interestId, 'selected');
    await BloodDonorInterest.markOthersNotSelected(bloodRequestId, interestId);
    await BloodRequest.updateStatus(bloodRequestId, 'donor_selected');
    const donation = await BloodDonation.create(bloodRequestId, interest.donor_user_id);

    await Notification.create({
      userId: interest.donor_user_id,
      message: `You were selected as the donor for a ${request.blood_group} request at ${request.hospital_name}. Contact details are now visible.`,
      type: 'blood_selected',
      relatedId: bloodRequestId
    });

    return donation;
  },

  async confirm({ donationId, actorUserId, actorRole }) {
    const donation = await BloodDonation.findById(donationId);
    if (!donation) throw notFound('Donation record not found');
    const request = await BloodRequest.findByIdFull(donation.blood_request_id);

    const isDonor = donation.donor_user_id === actorUserId;
    const isRequester = request.requester_user_id === actorUserId;
    if (!isDonor && !isRequester) throw forbidden('You are not part of this donation');

    let updated = donation;
    if (isRequester) updated = await BloodDonation.setRequesterConfirmed(donationId, true);
    if (isDonor) updated = await BloodDonation.setDonorConfirmed(donationId, true);

    if (updated.requester_confirmed && updated.donor_confirmed) {
      updated = await BloodDonation.setStatus(donationId, 'confirmed');
      await BloodRequest.updateStatus(request.id, 'completed');
      await pool.query('UPDATE users SET last_donation_date = CURDATE() WHERE id = ?', [donation.donor_user_id]);
      await rewardService.awardForConfirmedDonation(donation.donor_user_id, donationId);
      await Notification.create({
        userId: request.requester_user_id,
        message: 'Donation confirmed by both sides. Thank you!',
        type: 'blood_confirmed',
        relatedId: request.id
      });
    }

    return updated;
  },

  // Either side can raise a dispute instead of confirming, e.g. "this never happened".
  async raiseDispute({ donationId, actorUserId, reason }) {
    const donation = await BloodDonation.findById(donationId);
    if (!donation) throw notFound('Donation record not found');
    const request = await BloodRequest.findByIdFull(donation.blood_request_id);

    const isDonor = donation.donor_user_id === actorUserId;
    const isRequester = request.requester_user_id === actorUserId;
    if (!isDonor && !isRequester) throw forbidden('You are not part of this donation');

    await pool.query(
      'UPDATE blood_donations SET status = ?, admin_resolution_note = ? WHERE id = ?',
      ['disputed', reason ? `Raised by ${isDonor ? 'donor' : 'requester'}: ${reason}` : null, donationId]
    );
    return BloodDonation.findById(donationId);
  },

  async adminResolveDispute(donationId, adminId, approve, note) {
    const donation = await BloodDonation.findById(donationId);
    if (!donation) throw notFound('Donation record not found');
    if (donation.status !== 'disputed') throw badRequest('This donation is not currently disputed');

    const resolved = await BloodDonation.adminResolve(donationId, adminId, approve, note);

    if (approve) {
      // Admin sides with "the donation did happen" - complete it and award points.
      await BloodRequest.updateStatus(donation.blood_request_id, 'completed');
      await pool.query('UPDATE users SET last_donation_date = CURDATE() WHERE id = ?', [donation.donor_user_id]);
      await rewardService.awardForConfirmedDonation(donation.donor_user_id, donationId);
    } else {
      // Admin sides with "it did not happen" - reopen the request so the requester can pick someone else.
      await BloodRequest.updateStatus(donation.blood_request_id, 'open');
    }

    return resolved;
  }
};

module.exports = bloodDonationService;
