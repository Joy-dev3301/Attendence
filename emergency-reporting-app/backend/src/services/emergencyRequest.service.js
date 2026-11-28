const EmergencyRequest = require('../models/emergencyRequest.model');
const Notification = require('../models/notification.model');
const { generateTrackingCode } = require('../utils/trackingCode');

const emergencyRequestService = {
  // Handles both a logged-in Citizen's request AND a guest SOS - the only
  // difference is whether userId or guestName/guestPhone is supplied.
  async submit({ userId, guestName, guestPhone, emergencyType, description, latitude, longitude }) {
    let request;
    let attempts = 0;
    // Retry on the rare tracking-code collision rather than trusting a single draw.
    while (!request && attempts < 5) {
      try {
        request = await EmergencyRequest.create({
          userId, guestName, guestPhone,
          trackingCode: generateTrackingCode(),
          emergencyType, description, latitude, longitude
        });
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') attempts += 1;
        else throw err;
      }
    }
    if (!request) throw new Error('Could not generate a unique tracking code, please try again');
    return request;
  },

  async assign(requestId, staffId) {
    const request = await EmergencyRequest.assignStaff(requestId, staffId);
    await Notification.create({
      userId: staffId,
      message: `You have been assigned emergency request #${request.id} (${request.emergency_type})`,
      type: 'request_assigned',
      relatedId: request.id
    });
    if (request.user_id) {
      await Notification.create({
        userId: request.user_id,
        message: `Your emergency request ${request.tracking_code} has been dispatched`,
        type: 'request_status',
        relatedId: request.id
      });
    }
    return request;
  },

  async changeStatus(requestId, status) {
    const request = await EmergencyRequest.updateStatus(requestId, status);
    if (request.user_id) {
      await Notification.create({
        userId: request.user_id,
        message: `Your emergency request ${request.tracking_code} is now ${status}`,
        type: 'request_status',
        relatedId: request.id
      });
    }
    return request;
  },

  async giveFeedback(requestId, userId, rating, comment) {
    const request = await EmergencyRequest.findById(requestId);
    if (!request) throw Object.assign(new Error('Request not found'), { status: 404 });
    if (request.status !== 'completed') {
      throw Object.assign(new Error('Feedback is only allowed after a request is completed'), { status: 400 });
    }
    await EmergencyRequest.addFeedback(requestId, userId, rating, comment);
  }
};

module.exports = emergencyRequestService;
