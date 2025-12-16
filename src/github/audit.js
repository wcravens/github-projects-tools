import { rest } from './client.js';

/**
 * Project-related audit log event types
 */
const PROJECT_EVENTS = [
  'project.create',
  'project.delete',
  'project.update',
  'project_collaborator.create',
  'project_collaborator.destroy',
  'project_collaborator.update',
  'project_field.create',
  'project_field.destroy',
  'project_field.update',
  'project_view.create',
  'project_view.destroy',
  'project_view.update'
];

/**
 * Fetch audit log events for an organization
 * @param {string} org - Organization name
 * @param {Object} options - { since, until } date filters (ISO strings)
 * @returns {Array} - Array of normalized audit events, or empty array if no access
 */
export function fetchAuditLog(org, options = {}) {
  const { since, until } = options;

  try {
    const params = {
      phrase: 'action:project',
      per_page: '100'
    };

    const response = rest(`/orgs/${org}/audit-log`, { params });

    if (!Array.isArray(response)) {
      return [];
    }

    const events = [];

    for (const event of response) {
      // Filter by project-related events
      if (!PROJECT_EVENTS.includes(event.action)) {
        continue;
      }

      // Filter by date range
      const timestamp = new Date(event['@timestamp'] || event.created_at);

      if (since && timestamp < new Date(since)) {
        continue;
      }
      if (until && timestamp > new Date(until)) {
        continue;
      }

      events.push(normalizeAuditEvent(event));
    }

    return events;
  } catch (error) {
    // Handle permission errors gracefully - audit log requires org owner/admin
    if (error.message?.includes('403') || error.message?.includes('Must have admin rights')) {
      return [];
    }
    throw error;
  }
}

/**
 * Normalize an audit log event to internal activity format
 * @param {Object} event - Raw audit log event
 * @returns {Object} - Normalized activity event
 */
function normalizeAuditEvent(event) {
  const [category, action] = event.action.split('.');

  return {
    type: 'audit',
    action: event.action,
    category,
    actionType: action,
    timestamp: event['@timestamp'] || event.created_at,
    actor: event.actor,
    details: {
      projectName: event.project_name,
      fieldName: event.field_name,
      viewName: event.view_name,
      collaborator: event.user,
      permission: event.permission
    }
  };
}
