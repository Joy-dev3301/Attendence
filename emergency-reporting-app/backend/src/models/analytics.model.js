const pool = require('../config/db');

const Analytics = {
  async overview() {
    const [[reportStats]] = await pool.query(`
      SELECT
        COUNT(*) AS total_reports,
        SUM(status = 'resolved') AS resolved_reports,
        ROUND(AVG(CASE WHEN status = 'resolved'
          THEN TIMESTAMPDIFF(HOUR, created_at, updated_at) END), 1) AS avg_resolution_hours
      FROM reports
    `);
    const [[requestStats]] = await pool.query(`
      SELECT
        SUM(status IN ('pending', 'dispatched')) AS active_requests,
        COUNT(*) AS total_requests
      FROM emergency_requests
    `);

    const resolvedPct = reportStats.total_reports
      ? Math.round((reportStats.resolved_reports / reportStats.total_reports) * 100)
      : 0;

    return {
      totalReports: reportStats.total_reports,
      resolvedReports: reportStats.resolved_reports || 0,
      resolvedPercent: resolvedPct,
      avgResolutionHours: reportStats.avg_resolution_hours || 0,
      activeEmergencyRequests: requestStats.active_requests || 0,
      totalEmergencyRequests: requestStats.total_requests
    };
  },

  async byDistrict() {
    const [rows] = await pool.query(`
      SELECT d.name AS district, COUNT(r.id) AS total,
             SUM(r.status = 'resolved') AS resolved
      FROM reports r
      JOIN districts d ON d.id = r.district_id
      GROUP BY d.id, d.name
      ORDER BY total DESC
    `);
    return rows.map((row) => ({
      district: row.district,
      total: row.total,
      resolved: row.resolved,
      resolvedPercent: row.total ? Math.round((row.resolved / row.total) * 100) : 0
    }));
  },

  async byCategory() {
    const [rows] = await pool.query(`
      SELECT category, COUNT(*) AS total
      FROM reports
      GROUP BY category
      ORDER BY total DESC
    `);
    return rows;
  },

  async bloodOverview() {
    const [[counts]] = await pool.query(`
      SELECT
        COUNT(*) AS total_requests,
        SUM(status = 'open') AS open_requests,
        SUM(status = 'completed') AS completed_requests,
        SUM(urgency = 'critical' AND status = 'open') AS critical_open
      FROM blood_requests
    `);
    const [byGroup] = await pool.query(`
      SELECT blood_group, COUNT(*) AS total FROM blood_requests GROUP BY blood_group ORDER BY total DESC
    `);
    const [[disputes]] = await pool.query(`
      SELECT COUNT(*) AS pending_disputes FROM blood_donations WHERE status = 'disputed'
    `);
    const [topDonors] = await pool.query(`
      SELECT u.id, u.name, u.reward_points,
             (SELECT COUNT(*) FROM blood_donations bd WHERE bd.donor_user_id = u.id AND bd.status = 'confirmed') AS confirmed_donations
      FROM users u WHERE u.reward_points > 0
      ORDER BY u.reward_points DESC LIMIT 10
    `);
    return {
      totalRequests: counts.total_requests,
      openRequests: counts.open_requests || 0,
      completedRequests: counts.completed_requests || 0,
      criticalOpen: counts.critical_open || 0,
      pendingDisputes: disputes.pending_disputes,
      byGroup,
      topDonors
    };
  },

  async staffPerformance() {
    const [rows] = await pool.query(`
      SELECT
        u.id AS staff_id,
        u.name AS staff_name,
        COUNT(DISTINCT r.id) AS reports_handled,
        COUNT(DISTINCT er.id) AS requests_handled,
        ROUND(AVG(rf.rating), 1) AS avg_report_rating,
        ROUND(AVG(reqf.rating), 1) AS avg_request_rating
      FROM users u
      LEFT JOIN reports r ON r.assigned_staff_id = u.id
      LEFT JOIN report_feedback rf ON rf.report_id = r.id
      LEFT JOIN emergency_requests er ON er.assigned_staff_id = u.id
      LEFT JOIN request_feedback reqf ON reqf.request_id = er.id
      WHERE u.role = 'staff'
      GROUP BY u.id, u.name
      ORDER BY reports_handled DESC
    `);
    return rows;
  }
};

module.exports = Analytics;
