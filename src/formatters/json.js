/**
 * Format the activity report as JSON
 * @param {Object} report - Activity report from buildActivityReport
 * @returns {string} - JSON string output
 */
export function formatJson(report) {
  return JSON.stringify(report, null, 2);
}
