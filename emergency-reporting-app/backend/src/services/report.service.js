const Report = require('../models/report.model');
const Notification = require('../models/notification.model');

const reportService = {
  async submitReport(userId, data) {
    return Report.create({ ...data, userId });
  },

  async changeStatus(reportId, newStatus) {
    const report = await Report.updateStatus(reportId, newStatus);
    // Notify the original reporter so they see it on their bell icon.
    await Notification.create({
      userId: report.user_id,
      message: `Your report #${report.id} status changed to ${newStatus.replace('_', ' ')}`,
      type: 'report_status',
      relatedId: report.id
    });
    return report;
  },

  async assign(reportId, staffId) {
    const report = await Report.assignStaff(reportId, staffId);
    await Notification.create({
      userId: staffId,
      message: `You have been assigned report #${report.id} (${report.category})`,
      type: 'report_assigned',
      relatedId: report.id
    });
    return report;
  },

  async vote(reportId, userId) {
    await Report.addVote(reportId, userId);
    return Report.findById(reportId);
  },

  async giveFeedback(reportId, userId, rating, comment) {
    const report = await Report.findById(reportId);
    if (!report) throw Object.assign(new Error('Report not found'), { status: 404 });
    if (report.user_id !== userId) {
      throw Object.assign(new Error('Only the reporter can rate this report'), { status: 403 });
    }
    if (report.status !== 'resolved') {
      throw Object.assign(new Error('Feedback is only allowed after a report is resolved'), { status: 400 });
    }
    await Report.addFeedback(reportId, userId, rating, comment);
  }
};

module.exports = reportService;
