import { describe, it, expect } from 'vitest';
import {
  ActivityType,
  transformItemsToActivities,
  transformAuditToActivities,
  mergeActivities,
  deduplicateActivities,
  buildActivityReport
} from '../../src/activity/normalizer.js';

describe('ActivityType', () => {
  it('exports activity type constants', () => {
    expect(ActivityType.ITEM_UPDATED).toBe('item_updated');
    expect(ActivityType.PROJECT_CREATED).toBe('project_created');
    expect(ActivityType.FIELD_CREATED).toBe('field_created');
  });
});

describe('transformItemsToActivities', () => {
  it('transforms items to activity events', () => {
    const items = [
      {
        id: 'PVTI_123',
        updatedAt: '2024-12-15T10:00:00Z',
        content: {
          title: 'Fix bug',
          number: 42,
          url: 'https://github.com/org/repo/issues/42',
          state: 'OPEN',
          assignees: ['alice', 'bob']
        },
        fieldValues: { Status: 'In Progress' }
      }
    ];

    const result = transformItemsToActivities(items);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      type: ActivityType.ITEM_UPDATED,
      timestamp: '2024-12-15T10:00:00Z',
      item: {
        id: 'PVTI_123',
        title: 'Fix bug',
        number: 42,
        url: 'https://github.com/org/repo/issues/42',
        state: 'OPEN',
        assignees: ['alice', 'bob']
      },
      fieldValues: { Status: 'In Progress' },
      actor: null
    });
  });

  it('handles items without content', () => {
    const items = [
      {
        id: 'PVTI_123',
        updatedAt: '2024-12-15T10:00:00Z',
        content: null,
        fieldValues: {}
      }
    ];

    const result = transformItemsToActivities(items);
    expect(result[0].item.title).toBeUndefined();
  });
});

describe('transformAuditToActivities', () => {
  it('transforms audit events to activity events', () => {
    const auditEvents = [
      {
        action: 'project_field.create',
        timestamp: '2024-12-15T10:00:00Z',
        actor: 'admin',
        details: { fieldName: 'Sprint' }
      }
    ];

    const result = transformAuditToActivities(auditEvents);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      type: ActivityType.FIELD_CREATED,
      timestamp: '2024-12-15T10:00:00Z',
      actor: 'admin',
      details: { fieldName: 'Sprint' }
    });
  });

  it('maps all audit action types', () => {
    const actions = [
      ['project.create', ActivityType.PROJECT_CREATED],
      ['project.update', ActivityType.PROJECT_UPDATED],
      ['project.delete', ActivityType.PROJECT_DELETED],
      ['project_field.create', ActivityType.FIELD_CREATED],
      ['project_field.update', ActivityType.FIELD_UPDATED],
      ['project_field.destroy', ActivityType.FIELD_DELETED],
      ['project_view.create', ActivityType.VIEW_CREATED],
      ['project_view.update', ActivityType.VIEW_UPDATED],
      ['project_view.destroy', ActivityType.VIEW_DELETED],
      ['project_collaborator.create', ActivityType.COLLABORATOR_ADDED],
      ['project_collaborator.update', ActivityType.COLLABORATOR_UPDATED],
      ['project_collaborator.destroy', ActivityType.COLLABORATOR_REMOVED]
    ];

    for (const [action, expectedType] of actions) {
      const result = transformAuditToActivities([
        { action, timestamp: '2024-12-15T10:00:00Z', actor: 'admin', details: {} }
      ]);
      expect(result[0].type).toBe(expectedType);
    }
  });
});

describe('mergeActivities', () => {
  it('merges and sorts activities by timestamp (newest first)', () => {
    const itemActivities = [
      { type: 'item_updated', timestamp: '2024-12-14T10:00:00Z' }
    ];
    const auditActivities = [
      { type: 'field_created', timestamp: '2024-12-15T10:00:00Z' },
      { type: 'project_updated', timestamp: '2024-12-13T10:00:00Z' }
    ];

    const result = mergeActivities(itemActivities, auditActivities);
    expect(result).toHaveLength(3);
    expect(result[0].timestamp).toBe('2024-12-15T10:00:00Z');
    expect(result[1].timestamp).toBe('2024-12-14T10:00:00Z');
    expect(result[2].timestamp).toBe('2024-12-13T10:00:00Z');
  });

  it('handles empty arrays', () => {
    expect(mergeActivities([], [])).toEqual([]);
    expect(mergeActivities([{ type: 'a', timestamp: '2024-12-15T10:00:00Z' }], [])).toHaveLength(1);
  });
});

describe('deduplicateActivities', () => {
  it('removes duplicate activities', () => {
    const activities = [
      { type: 'item_updated', timestamp: '2024-12-15T10:00:00Z', item: { id: '123' }, actor: null, details: {} },
      { type: 'item_updated', timestamp: '2024-12-15T10:00:00Z', item: { id: '123' }, actor: null, details: {} }
    ];

    const result = deduplicateActivities(activities);
    expect(result).toHaveLength(1);
  });

  it('keeps activities with different timestamps', () => {
    const activities = [
      { type: 'item_updated', timestamp: '2024-12-15T10:00:00Z', item: { id: '123' } },
      { type: 'item_updated', timestamp: '2024-12-15T11:00:00Z', item: { id: '123' } }
    ];

    const result = deduplicateActivities(activities);
    expect(result).toHaveLength(2);
  });

  it('keeps activities with different items', () => {
    const activities = [
      { type: 'item_updated', timestamp: '2024-12-15T10:00:00Z', item: { id: '123' } },
      { type: 'item_updated', timestamp: '2024-12-15T10:00:00Z', item: { id: '456' } }
    ];

    const result = deduplicateActivities(activities);
    expect(result).toHaveLength(2);
  });
});

describe('buildActivityReport', () => {
  it('builds complete report structure', () => {
    const project = {
      id: 'PVT_123',
      title: 'My Project',
      owner: 'myorg',
      number: 5,
      url: 'https://github.com/orgs/myorg/projects/5'
    };
    const queryRange = {
      since: '2024-12-09T00:00:00Z',
      until: '2024-12-16T23:59:59Z'
    };
    const activities = [
      { type: 'item_updated', timestamp: '2024-12-15T10:00:00Z' }
    ];

    const result = buildActivityReport(project, queryRange, activities);
    expect(result).toEqual({
      project: {
        id: 'PVT_123',
        title: 'My Project',
        owner: 'myorg',
        number: 5,
        url: 'https://github.com/orgs/myorg/projects/5'
      },
      queryRange: {
        since: '2024-12-09T00:00:00Z',
        until: '2024-12-16T23:59:59Z'
      },
      activity: activities
    });
  });
});
