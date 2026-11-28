const Analytics = require('../models/analytics.model');

module.exports = {
  async overview(req, res) {
    res.json(await Analytics.overview());
  },
  async byDistrict(req, res) {
    res.json(await Analytics.byDistrict());
  },
  async byCategory(req, res) {
    res.json(await Analytics.byCategory());
  },
  async staffPerformance(req, res) {
    res.json(await Analytics.staffPerformance());
  },
  async bloodOverview(req, res) {
    res.json(await Analytics.bloodOverview());
  }
};
