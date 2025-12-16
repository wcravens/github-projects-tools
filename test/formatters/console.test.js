import { describe, it, expect } from 'vitest';
import { formatConsole } from '../../src/formatters/console.js';
import { ActivityType } from '../../src/activity/normalizer.js';

describe('formatConsole', () => {
  const baseReport = {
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
    activity: []
  };

  it('formats report header', () => {
    const output = formatConsole(baseReport);
    expect(output).toContain('# My Project');
    expect(output).toContain('**Activity:**');
    expect(output).toContain('2024');
  });

  it('handles empty results', () => {
    const output = formatConsole(baseReport);
    expect(output).toContain('No activity found in the specified date range.');
  });

  it('formats item changes', () => {
    const report = {
      ...baseReport,
      activity: [
        {
          type: ActivityType.ITEM_UPDATED,
          timestamp: '2024-12-15T10:00:00Z',
          actor: null,
          item: {
            title: 'Fix bug',
            number: 42,
            url: 'https://github.com/org/repo/issues/42'
          },
          fieldValues: { Status: 'In Progress' }
        }
      ]
    };

    const output = formatConsole(report);
    expect(output).toContain('## Item Changes');
    expect(output).toContain('Dec 15');
    expect(output).toContain('**Status:** In Progress');
    expect(output).toContain('Fix bug');
    expect(output).toContain('(#42)');
  });

  it('formats project changes', () => {
    const report = {
      ...baseReport,
      activity: [
        {
          type: ActivityType.FIELD_CREATED,
          timestamp: '2024-12-12T10:00:00Z',
          actor: 'admin',
          details: { fieldName: 'Sprint' }
        }
      ]
    };

    const output = formatConsole(report);
    expect(output).toContain('## Project Changes');
    expect(output).toContain('Dec 12');
    expect(output).toContain('@admin');
    expect(output).toContain('Field created: "Sprint"');
  });

  it('shows summary counts', () => {
    const report = {
      ...baseReport,
      activity: [
        {
          type: ActivityType.ITEM_UPDATED,
          timestamp: '2024-12-15T10:00:00Z',
          item: { title: 'Item 1' },
          fieldValues: {}
        },
        {
          type: ActivityType.ITEM_UPDATED,
          timestamp: '2024-12-14T10:00:00Z',
          item: { title: 'Item 2' },
          fieldValues: {}
        },
        {
          type: ActivityType.FIELD_CREATED,
          timestamp: '2024-12-13T10:00:00Z',
          actor: 'admin',
          details: {}
        }
      ]
    };

    const output = formatConsole(report);
    expect(output).toContain('2 item changes');
    expect(output).toContain('1 project change');
  });

  it('handles singular counts', () => {
    const report = {
      ...baseReport,
      activity: [
        {
          type: ActivityType.ITEM_UPDATED,
          timestamp: '2024-12-15T10:00:00Z',
          item: { title: 'Item' },
          fieldValues: {}
        }
      ]
    };

    const output = formatConsole(report);
    expect(output).toContain('1 item change');
    expect(output).not.toContain('1 item changes');
  });

  it('formats all project change types', () => {
    const types = [
      [ActivityType.PROJECT_CREATED, 'Project created'],
      [ActivityType.PROJECT_UPDATED, 'Project updated'],
      [ActivityType.PROJECT_DELETED, 'Project deleted'],
      [ActivityType.FIELD_CREATED, 'Field created:'],
      [ActivityType.FIELD_UPDATED, 'Field updated:'],
      [ActivityType.FIELD_DELETED, 'Field deleted:'],
      [ActivityType.VIEW_CREATED, 'View created:'],
      [ActivityType.VIEW_UPDATED, 'View updated:'],
      [ActivityType.VIEW_DELETED, 'View deleted:'],
      [ActivityType.COLLABORATOR_ADDED, 'Collaborator added:'],
      [ActivityType.COLLABORATOR_UPDATED, 'Collaborator updated:'],
      [ActivityType.COLLABORATOR_REMOVED, 'Collaborator removed:']
    ];

    for (const [type, expected] of types) {
      const report = {
        ...baseReport,
        activity: [
          {
            type,
            timestamp: '2024-12-15T10:00:00Z',
            actor: 'admin',
            details: {}
          }
        ]
      };

      const output = formatConsole(report);
      expect(output).toContain(expected);
    }
  });

  it('handles missing actor in project changes', () => {
    const report = {
      ...baseReport,
      activity: [
        {
          type: ActivityType.FIELD_CREATED,
          timestamp: '2024-12-15T10:00:00Z',
          actor: null,
          details: { fieldName: 'Priority' }
        }
      ]
    };

    const output = formatConsole(report);
    expect(output).toContain('Field created: "Priority"');
    expect(output).not.toContain('by @');
  });

  it('handles item without number', () => {
    const report = {
      ...baseReport,
      activity: [
        {
          type: ActivityType.ITEM_UPDATED,
          timestamp: '2024-12-15T10:00:00Z',
          item: { title: 'Draft item' },
          fieldValues: {}
        }
      ]
    };

    const output = formatConsole(report);
    expect(output).toContain('Draft item');
    expect(output).not.toContain('(#');
  });
});
