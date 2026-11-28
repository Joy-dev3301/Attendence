const BloodRequest = require('../models/bloodRequest.model');

const bloodRequestService = {
  async create(requesterUserId, data) {
    return BloodRequest.create({ ...data, requesterUserId });
  },

  async cancel(requestId, requesterUserId) {
    const request = await BloodRequest.findByIdFull(requestId);
    if (!request) throw Object.assign(new Error('Blood request not found'), { status: 404 });
    if (request.requester_user_id !== requesterUserId) {
      throw Object.assign(new Error('This is not your request'), { status: 403 });
    }
    if (request.status === 'completed') {
      throw Object.assign(new Error('A completed request cannot be cancelled'), { status: 400 });
    }
    return BloodRequest.updateStatus(requestId, 'cancelled');
  }
};

module.exports = bloodRequestService;
