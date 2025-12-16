import { describe, it, expect } from 'vitest';
import { formatHtml } from '../../src/formatters/html.js';
import { ActivityType } from '../../src/activity/normalizer.js';

describe('formatHtml', () => {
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

  it('exports formatHtml function', () => {
    expect(typeof formatHtml).toBe('function');
  });

  it('generates valid HTML document', () => {
    const output = formatHtml(baseReport);
    expect(output).toContain('<!DOCTYPE html>');
    expect(output).toContain('<html');
    expect(output).toContain('</html>');
    expect(output).toContain('<head>');
    expect(output).toContain('<body>');
  });

  it('includes project title in header and title tag', () => {
    const output = formatHtml(baseReport);
    expect(output).toContain('<title>My Project - Activity Report</title>');
    expect(output).toContain('My Project');
  });

  it('includes project URL as clickable link', () => {
    const output = formatHtml(baseReport);
    expect(output).toContain('href="https://github.com/orgs/myorg/projects/5"');
    expect(output).toContain('target="_blank"');
  });

  it('includes inline CSS styles', () => {
    const output = formatHtml(baseReport);
    expect(output).toContain('<style>');
    expect(output).toContain('font-family');
    expect(output).toContain('.section');
  });

  it('includes collapsible section script', () => {
    const report = {
      ...baseReport,
      activity: [{
        type: ActivityType.ITEM_UPDATED,
        timestamp: '2024-12-15T10:00:00Z',
        item: { title: 'Test' },
        fieldValues: {}
      }]
    };
    const output = formatHtml(report);
    expect(output).toContain('<script>');
    expect(output).toContain('section-header');
    expect(output).toContain('collapsed');
  });

  it('handles empty results', () => {
    const output = formatHtml(baseReport);
    expect(output).toContain('No activity found');
  });

  it('renders item changes section', () => {
    const report = {
      ...baseReport,
      activity: [{
        type: ActivityType.ITEM_UPDATED,
        timestamp: '2024-12-15T10:00:00Z',
        actor: 'alice',
        item: {
          title: 'Fix bug',
          number: 42,
          url: 'https://github.com/org/repo/issues/42'
        },
        fieldValues: { Status: 'Done' }
      }]
    };

    const output = formatHtml(report);
    expect(output).toContain('Item Changes');
    expect(output).toContain('Fix bug');
    expect(output).toContain('#42');
    expect(output).toContain('@alice');
    expect(output).toContain('Status: Done');
    expect(output).toContain('href="https://github.com/org/repo/issues/42"');
  });

  it('renders project changes section', () => {
    const report = {
      ...baseReport,
      activity: [{
        type: ActivityType.FIELD_CREATED,
        timestamp: '2024-12-15T10:00:00Z',
        actor: 'admin',
        details: { fieldName: 'Sprint' }
      }]
    };

    const output = formatHtml(report);
    expect(output).toContain('Project Changes');
    expect(output).toContain('@admin');
    expect(output).toContain('Field created:');
    expect(output).toContain('Sprint');
  });

  it('shows summary counts', () => {
    const report = {
      ...baseReport,
      activity: [
        { type: ActivityType.ITEM_UPDATED, timestamp: '2024-12-15T10:00:00Z', item: {}, fieldValues: {} },
        { type: ActivityType.ITEM_UPDATED, timestamp: '2024-12-14T10:00:00Z', item: {}, fieldValues: {} },
        { type: ActivityType.FIELD_CREATED, timestamp: '2024-12-13T10:00:00Z', details: {} }
      ]
    };

    const output = formatHtml(report);
    expect(output).toContain('2 item changes');
    expect(output).toContain('1 project change');
  });

  it('escapes HTML in content', () => {
    const report = {
      ...baseReport,
      project: { ...baseReport.project, title: '<script>alert("xss")</script>' },
      activity: []
    };

    const output = formatHtml(report);
    expect(output).not.toContain('<script>alert');
    expect(output).toContain('&lt;script&gt;');
  });

  it('handles items without URLs', () => {
    const report = {
      ...baseReport,
      activity: [{
        type: ActivityType.ITEM_UPDATED,
        timestamp: '2024-12-15T10:00:00Z',
        item: { title: 'Draft item' },
        fieldValues: {}
      }]
    };

    const output = formatHtml(report);
    expect(output).toContain('Draft item');
    expect(output).not.toContain('href=""');
  });
});
