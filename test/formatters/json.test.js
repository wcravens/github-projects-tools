import { describe, it, expect } from 'vitest';
import { formatJson } from '../../src/formatters/json.js';

describe('formatJson', () => {
  it('exports formatJson function', () => {
    expect(typeof formatJson).toBe('function');
  });

  it('outputs valid JSON', () => {
    const report = {
      project: { id: 'PVT_123', title: 'Test' },
      queryRange: { since: '2024-12-09', until: '2024-12-16' },
      activity: []
    };

    const output = formatJson(report);
    expect(() => JSON.parse(output)).not.toThrow();
  });

  it('preserves complete data structure', () => {
    const report = {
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
      activity: [
        {
          type: 'item_updated',
          timestamp: '2024-12-15T10:00:00Z',
          item: { id: 'PVTI_123', title: 'Fix bug' },
          fieldValues: { Status: 'Done' }
        }
      ]
    };

    const output = formatJson(report);
    const parsed = JSON.parse(output);

    expect(parsed).toEqual(report);
  });

  it('outputs formatted JSON with indentation', () => {
    const report = { project: { id: 'test' } };
    const output = formatJson(report);

    expect(output).toContain('\n');
    expect(output).toContain('  ');
  });
});
