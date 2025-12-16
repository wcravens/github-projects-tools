import { ActivityType } from '../activity/normalizer.js';

/**
 * Escape HTML special characters
 * @param {string} str - String to escape
 * @returns {string} - Escaped string
 */
function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Format a date for display
 * @param {string} isoDate - ISO date string
 * @returns {string} - Formatted date
 */
function formatDate(isoDate) {
  const date = new Date(isoDate);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Format date range for header
 * @param {string} since - Start date
 * @param {string} until - End date
 * @returns {string} - Formatted range
 */
function formatDateRange(since, until) {
  const sinceDate = new Date(since);
  const untilDate = new Date(until);
  const opts = { month: 'short', day: 'numeric', year: 'numeric' };
  return `${sinceDate.toLocaleDateString('en-US', opts)} - ${untilDate.toLocaleDateString('en-US', opts)}`;
}

/**
 * Check if activity is an item change
 */
function isItemChange(activity) {
  return activity.type === ActivityType.ITEM_UPDATED;
}

/**
 * Get description for project change activity
 */
function getProjectChangeDescription(activity) {
  switch (activity.type) {
    case ActivityType.PROJECT_CREATED: return 'Project created';
    case ActivityType.PROJECT_UPDATED: return 'Project updated';
    case ActivityType.PROJECT_DELETED: return 'Project deleted';
    case ActivityType.FIELD_CREATED: return `Field created: "${activity.details?.fieldName || 'Unknown'}"`;
    case ActivityType.FIELD_UPDATED: return `Field updated: "${activity.details?.fieldName || 'Unknown'}"`;
    case ActivityType.FIELD_DELETED: return `Field deleted: "${activity.details?.fieldName || 'Unknown'}"`;
    case ActivityType.VIEW_CREATED: return `View created: "${activity.details?.viewName || 'Unknown'}"`;
    case ActivityType.VIEW_UPDATED: return `View updated: "${activity.details?.viewName || 'Unknown'}"`;
    case ActivityType.VIEW_DELETED: return `View deleted: "${activity.details?.viewName || 'Unknown'}"`;
    case ActivityType.COLLABORATOR_ADDED: return `Collaborator added: ${activity.details?.collaborator || 'Unknown'}`;
    case ActivityType.COLLABORATOR_UPDATED: return `Collaborator updated: ${activity.details?.collaborator || 'Unknown'}`;
    case ActivityType.COLLABORATOR_REMOVED: return `Collaborator removed: ${activity.details?.collaborator || 'Unknown'}`;
    default: return activity.type;
  }
}

/**
 * Generate inline CSS styles
 */
function getStyles() {
  return `
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 900px;
      margin: 0 auto;
      padding: 20px;
      background: #f6f8fa;
      color: #24292f;
    }
    .header {
      background: #fff;
      padding: 20px;
      border-radius: 6px;
      border: 1px solid #d0d7de;
      margin-bottom: 16px;
    }
    .header h1 { margin: 0 0 8px 0; font-size: 24px; }
    .header .meta { color: #57606a; font-size: 14px; }
    .header a { color: #0969da; text-decoration: none; }
    .header a:hover { text-decoration: underline; }
    .section {
      background: #fff;
      border-radius: 6px;
      border: 1px solid #d0d7de;
      margin-bottom: 16px;
    }
    .section-header {
      padding: 12px 16px;
      background: #f6f8fa;
      border-bottom: 1px solid #d0d7de;
      cursor: pointer;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .section-header h2 { margin: 0; font-size: 14px; font-weight: 600; }
    .section-header .count {
      background: #ddf4ff;
      color: #0969da;
      padding: 2px 8px;
      border-radius: 10px;
      font-size: 12px;
    }
    .section-content { padding: 0; }
    .section-content.collapsed { display: none; }
    .activity {
      padding: 12px 16px;
      border-bottom: 1px solid #d0d7de;
      display: flex;
      gap: 12px;
    }
    .activity:last-child { border-bottom: none; }
    .activity .timestamp {
      color: #57606a;
      font-size: 12px;
      min-width: 140px;
    }
    .activity .actor {
      color: #0969da;
      font-size: 14px;
      min-width: 100px;
    }
    .activity .details { flex: 1; }
    .activity .item-title { font-weight: 500; }
    .activity .item-title a { color: #0969da; text-decoration: none; }
    .activity .item-title a:hover { text-decoration: underline; }
    .activity .field-values { color: #57606a; font-size: 13px; margin-top: 4px; }
    .activity .assignees { color: #0969da; font-size: 13px; margin-top: 4px; }
    .empty { padding: 40px; text-align: center; color: #57606a; }
    .summary {
      text-align: center;
      padding: 12px;
      color: #57606a;
      font-size: 13px;
    }
  `;
}

/**
 * Generate collapsible section script
 */
function getScript() {
  return `
    document.querySelectorAll('.section-header').forEach(header => {
      header.addEventListener('click', () => {
        const content = header.nextElementSibling;
        content.classList.toggle('collapsed');
      });
    });
  `;
}

/**
 * Format the activity report as HTML
 * @param {Object} report - Activity report from buildActivityReport
 * @returns {string} - HTML string output
 */
export function formatHtml(report) {
  const itemChanges = report.activity.filter(isItemChange);
  const projectChanges = report.activity.filter(a => !isItemChange(a));

  let html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(report.project.title)} - Activity Report</title>
  <style>${getStyles()}</style>
</head>
<body>
  <div class="header">
    <h1>${escapeHtml(report.project.title)}</h1>
    <div class="meta">
      <a href="${escapeHtml(report.project.url)}" target="_blank">${escapeHtml(report.project.url)}</a><br>
      Activity: ${formatDateRange(report.queryRange.since, report.queryRange.until)}
    </div>
  </div>
`;

  if (itemChanges.length === 0 && projectChanges.length === 0) {
    html += `  <div class="section"><div class="empty">No activity found in the specified date range.</div></div>\n`;
  } else {
    // Item changes section
    if (itemChanges.length > 0) {
      html += `  <div class="section">
    <div class="section-header">
      <h2>Item Changes</h2>
      <span class="count">${itemChanges.length}</span>
    </div>
    <div class="section-content">
`;
      for (const activity of itemChanges) {
        const title = escapeHtml(activity.item?.title || 'Unknown item');
        const number = activity.item?.number ? `#${activity.item.number}` : '';
        const url = activity.item?.url;
        const actor = activity.actor ? `@${escapeHtml(activity.actor)}` : '';
        const assignees = activity.item?.assignees || [];
        const fields = Object.entries(activity.fieldValues || {})
          .map(([k, v]) => `${escapeHtml(k)}: ${escapeHtml(String(v))}`)
          .join(', ') || 'Updated';
        const assigneeHtml = assignees.length > 0
          ? `<div class="assignees">Assignees: ${assignees.map(a => `@${escapeHtml(a)}`).join(', ')}</div>`
          : '';

        html += `      <div class="activity">
        <span class="timestamp">${formatDate(activity.timestamp)}</span>
        <span class="actor">${actor}</span>
        <div class="details">
          <div class="item-title">${url ? `<a href="${escapeHtml(url)}" target="_blank">${title} ${number}</a>` : `${title} ${number}`}</div>
          <div class="field-values">${fields}</div>
          ${assigneeHtml}
        </div>
      </div>
`;
      }
      html += `    </div>
  </div>
`;
    }

    // Project changes section
    if (projectChanges.length > 0) {
      html += `  <div class="section">
    <div class="section-header">
      <h2>Project Changes</h2>
      <span class="count">${projectChanges.length}</span>
    </div>
    <div class="section-content">
`;
      for (const activity of projectChanges) {
        const actor = activity.actor ? `@${escapeHtml(activity.actor)}` : '';
        const description = escapeHtml(getProjectChangeDescription(activity));

        html += `      <div class="activity">
        <span class="timestamp">${formatDate(activity.timestamp)}</span>
        <span class="actor">${actor}</span>
        <div class="details">${description}</div>
      </div>
`;
      }
      html += `    </div>
  </div>
`;
    }
  }

  // Summary
  const parts = [];
  if (itemChanges.length > 0) parts.push(`${itemChanges.length} item change${itemChanges.length !== 1 ? 's' : ''}`);
  if (projectChanges.length > 0) parts.push(`${projectChanges.length} project change${projectChanges.length !== 1 ? 's' : ''}`);
  if (parts.length > 0) {
    html += `  <div class="summary">${parts.join(', ')}</div>\n`;
  }

  html += `  <script>${getScript()}</script>
</body>
</html>`;

  return html;
}
