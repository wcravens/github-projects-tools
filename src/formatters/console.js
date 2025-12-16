import { ActivityType } from '../activity/normalizer.js';

/**
 * Format a date for display (e.g., "Dec 15")
 * @param {string} isoDate - ISO date string
 * @returns {string} - Formatted date
 */
function formatDate(isoDate) {
  const date = new Date(isoDate);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Format a date range for display
 * @param {string} since - Start date ISO string
 * @param {string} until - End date ISO string
 * @returns {string} - Formatted range
 */
function formatDateRange(since, until) {
  const sinceDate = new Date(since);
  const untilDate = new Date(until);
  const year = untilDate.getFullYear();

  const sinceStr = sinceDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const untilStr = untilDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return `${sinceStr} - ${untilStr}, ${year}`;
}

/**
 * Check if activity is an item change
 * @param {Object} activity - Activity event
 * @returns {boolean}
 */
function isItemChange(activity) {
  return activity.type === ActivityType.ITEM_UPDATED;
}

/**
 * Check if activity is a project change (from audit log)
 * @param {Object} activity - Activity event
 * @returns {boolean}
 */
function isProjectChange(activity) {
  return !isItemChange(activity);
}

/**
 * Format an item change activity as Markdown
 * @param {Object} activity - Activity event
 * @returns {string} - Formatted output
 */
function formatItemChange(activity) {
  const date = formatDate(activity.timestamp);
  const title = activity.item?.title || 'Unknown item';
  const number = activity.item?.number ? `#${activity.item.number}` : '';
  const url = activity.item?.url;
  const assignees = activity.item?.assignees || [];

  const fields = Object.entries(activity.fieldValues || {})
    .map(([name, value]) => `**${name}:** ${value}`)
    .join(', ') || 'Updated';

  const titlePart = url ? `[${title}](${url})` : title;
  const numberPart = number ? ` (${number})` : '';
  const assigneePart = assignees.length > 0
    ? `\n  - Assignees: ${assignees.map(a => `@${a}`).join(', ')}`
    : '';

  return `- **${date}** - ${titlePart}${numberPart}\n  - ${fields}${assigneePart}`;
}

/**
 * Format a project change activity as Markdown
 * @param {Object} activity - Activity event
 * @returns {string} - Formatted output
 */
function formatProjectChange(activity) {
  const date = formatDate(activity.timestamp);
  const actor = activity.actor ? `@${activity.actor}` : '';

  let description;
  switch (activity.type) {
    case ActivityType.PROJECT_CREATED:
      description = 'Project created';
      break;
    case ActivityType.PROJECT_UPDATED:
      description = 'Project updated';
      break;
    case ActivityType.PROJECT_DELETED:
      description = 'Project deleted';
      break;
    case ActivityType.FIELD_CREATED:
      description = `Field created: "${activity.details?.fieldName || 'Unknown'}"`;
      break;
    case ActivityType.FIELD_UPDATED:
      description = `Field updated: "${activity.details?.fieldName || 'Unknown'}"`;
      break;
    case ActivityType.FIELD_DELETED:
      description = `Field deleted: "${activity.details?.fieldName || 'Unknown'}"`;
      break;
    case ActivityType.VIEW_CREATED:
      description = `View created: "${activity.details?.viewName || 'Unknown'}"`;
      break;
    case ActivityType.VIEW_UPDATED:
      description = `View updated: "${activity.details?.viewName || 'Unknown'}"`;
      break;
    case ActivityType.VIEW_DELETED:
      description = `View deleted: "${activity.details?.viewName || 'Unknown'}"`;
      break;
    case ActivityType.COLLABORATOR_ADDED:
      description = `Collaborator added: ${activity.details?.collaborator || 'Unknown'}`;
      break;
    case ActivityType.COLLABORATOR_UPDATED:
      description = `Collaborator updated: ${activity.details?.collaborator || 'Unknown'}`;
      break;
    case ActivityType.COLLABORATOR_REMOVED:
      description = `Collaborator removed: ${activity.details?.collaborator || 'Unknown'}`;
      break;
    default:
      description = activity.type;
  }

  const actorPart = actor ? ` by ${actor}` : '';
  return `- **${date}** - ${description}${actorPart}`;
}

/**
 * Format the activity report for console output (Markdown)
 * @param {Object} report - Activity report from buildActivityReport
 * @returns {string} - Formatted Markdown output
 */
export function formatConsole(report) {
  const lines = [];

  // Header
  lines.push(`# ${report.project.title}`);
  lines.push('');
  lines.push(`**Activity:** ${formatDateRange(report.queryRange.since, report.queryRange.until)}`);
  lines.push('');

  const itemChanges = report.activity.filter(isItemChange);
  const projectChanges = report.activity.filter(isProjectChange);

  // Handle empty results
  if (itemChanges.length === 0 && projectChanges.length === 0) {
    lines.push('*No activity found in the specified date range.*');
    return lines.join('\n');
  }

  // Item changes section
  if (itemChanges.length > 0) {
    lines.push('## Item Changes');
    lines.push('');
    for (const activity of itemChanges) {
      lines.push(formatItemChange(activity));
      lines.push('');
    }
  }

  // Project changes section
  if (projectChanges.length > 0) {
    lines.push('## Project Changes');
    lines.push('');
    for (const activity of projectChanges) {
      lines.push(formatProjectChange(activity));
    }
    lines.push('');
  }

  // Summary
  lines.push('---');
  const itemCount = itemChanges.length;
  const projectCount = projectChanges.length;
  const parts = [];
  if (itemCount > 0) {
    parts.push(`${itemCount} item change${itemCount !== 1 ? 's' : ''}`);
  }
  if (projectCount > 0) {
    parts.push(`${projectCount} project change${projectCount !== 1 ? 's' : ''}`);
  }
  lines.push(`*${parts.join(', ')}*`);

  return lines.join('\n');
}
