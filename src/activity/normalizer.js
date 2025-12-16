/**
 * Activity types for the internal data structure
 */
export const ActivityType = {
  ITEM_UPDATED: 'item_updated',
  PROJECT_CREATED: 'project_created',
  PROJECT_UPDATED: 'project_updated',
  PROJECT_DELETED: 'project_deleted',
  FIELD_CREATED: 'field_created',
  FIELD_UPDATED: 'field_updated',
  FIELD_DELETED: 'field_deleted',
  VIEW_CREATED: 'view_created',
  VIEW_UPDATED: 'view_updated',
  VIEW_DELETED: 'view_deleted',
  COLLABORATOR_ADDED: 'collaborator_added',
  COLLABORATOR_UPDATED: 'collaborator_updated',
  COLLABORATOR_REMOVED: 'collaborator_removed'
};

/**
 * Transform project items into activity events
 * @param {Array} items - Project items from fetchProjectItems
 * @returns {Array} - Normalized activity events
 */
export function transformItemsToActivities(items) {
  return items.map(item => ({
    type: ActivityType.ITEM_UPDATED,
    timestamp: item.updatedAt,
    item: {
      id: item.id,
      title: item.content?.title,
      number: item.content?.number,
      url: item.content?.url,
      state: item.content?.state,
      assignees: item.content?.assignees || []
    },
    fieldValues: item.fieldValues,
    actor: null // Item updates don't include actor info from the API
  }));
}

/**
 * Transform audit log events into activity events
 * @param {Array} auditEvents - Audit events from fetchAuditLog
 * @returns {Array} - Normalized activity events
 */
export function transformAuditToActivities(auditEvents) {
  const actionTypeMap = {
    'project.create': ActivityType.PROJECT_CREATED,
    'project.update': ActivityType.PROJECT_UPDATED,
    'project.delete': ActivityType.PROJECT_DELETED,
    'project_field.create': ActivityType.FIELD_CREATED,
    'project_field.update': ActivityType.FIELD_UPDATED,
    'project_field.destroy': ActivityType.FIELD_DELETED,
    'project_view.create': ActivityType.VIEW_CREATED,
    'project_view.update': ActivityType.VIEW_UPDATED,
    'project_view.destroy': ActivityType.VIEW_DELETED,
    'project_collaborator.create': ActivityType.COLLABORATOR_ADDED,
    'project_collaborator.update': ActivityType.COLLABORATOR_UPDATED,
    'project_collaborator.destroy': ActivityType.COLLABORATOR_REMOVED
  };

  return auditEvents.map(event => ({
    type: actionTypeMap[event.action] || event.action,
    timestamp: event.timestamp,
    actor: event.actor,
    details: event.details
  }));
}

/**
 * Merge and sort activities by timestamp (newest first)
 * @param {Array} itemActivities - Activities from items
 * @param {Array} auditActivities - Activities from audit log
 * @returns {Array} - Merged and sorted activities
 */
export function mergeActivities(itemActivities, auditActivities) {
  const merged = [...itemActivities, ...auditActivities];
  return merged.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

/**
 * Deduplicate overlapping events
 * Events are considered duplicates if they have the same type, timestamp, and item/details
 * @param {Array} activities - Sorted activities
 * @returns {Array} - Deduplicated activities
 */
export function deduplicateActivities(activities) {
  const seen = new Set();
  const deduplicated = [];

  for (const activity of activities) {
    const key = generateActivityKey(activity);
    if (!seen.has(key)) {
      seen.add(key);
      deduplicated.push(activity);
    }
  }

  return deduplicated;
}

/**
 * Generate a unique key for an activity for deduplication
 * @param {Object} activity - Activity event
 * @returns {string} - Unique key
 */
function generateActivityKey(activity) {
  const parts = [
    activity.type,
    activity.timestamp,
    activity.item?.id || '',
    activity.actor || '',
    JSON.stringify(activity.details || {})
  ];
  return parts.join('|');
}

/**
 * Build the complete activity report structure
 * @param {Object} project - Project metadata
 * @param {Object} queryRange - { since, until }
 * @param {Array} activities - Processed activities
 * @returns {Object} - Complete report structure
 */
export function buildActivityReport(project, queryRange, activities) {
  return {
    project: {
      id: project.id,
      title: project.title,
      owner: project.owner,
      number: project.number,
      url: project.url
    },
    queryRange: {
      since: queryRange.since,
      until: queryRange.until
    },
    activity: activities
  };
}
