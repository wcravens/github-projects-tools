import { describe, it, expect, vi } from 'vitest';
import { fetchAuditLog } from '../../src/github/audit.js';
import * as client from '../../src/github/client.js';

vi.mock('../../src/github/client.js', () => ({
  rest: vi.fn()
}));

describe('fetchAuditLog', () => {
  it('fetches and normalizes audit events', () => {
    client.rest.mockReturnValue([
      {
        action: 'project_field.create',
        '@timestamp': '2024-12-15T10:00:00Z',
        actor: 'admin',
        project_name: 'My Project',
        field_name: 'Sprint'
      }
    ]);

    const result = fetchAuditLog('myorg');
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      type: 'audit',
      action: 'project_field.create',
      category: 'project_field',
      actionType: 'create',
      timestamp: '2024-12-15T10:00:00Z',
      actor: 'admin',
      details: {
        projectName: 'My Project',
        fieldName: 'Sprint',
        viewName: undefined,
        collaborator: undefined,
        permission: undefined
      }
    });
  });

  it('filters by project-related events only', () => {
    client.rest.mockReturnValue([
      {
        action: 'project_field.create',
        '@timestamp': '2024-12-15T10:00:00Z',
        actor: 'admin'
      },
      {
        action: 'repo.create',
        '@timestamp': '2024-12-15T10:00:00Z',
        actor: 'admin'
      }
    ]);

    const result = fetchAuditLog('myorg');
    expect(result).toHaveLength(1);
    expect(result[0].action).toBe('project_field.create');
  });

  it('filters by since date', () => {
    client.rest.mockReturnValue([
      {
        action: 'project.create',
        '@timestamp': '2024-12-10T10:00:00Z',
        actor: 'admin'
      },
      {
        action: 'project.update',
        '@timestamp': '2024-12-15T10:00:00Z',
        actor: 'admin'
      }
    ]);

    const result = fetchAuditLog('myorg', { since: '2024-12-12T00:00:00Z' });
    expect(result).toHaveLength(1);
    expect(result[0].action).toBe('project.update');
  });

  it('filters by until date', () => {
    client.rest.mockReturnValue([
      {
        action: 'project.create',
        '@timestamp': '2024-12-10T10:00:00Z',
        actor: 'admin'
      },
      {
        action: 'project.update',
        '@timestamp': '2024-12-15T10:00:00Z',
        actor: 'admin'
      }
    ]);

    const result = fetchAuditLog('myorg', { until: '2024-12-12T00:00:00Z' });
    expect(result).toHaveLength(1);
    expect(result[0].action).toBe('project.create');
  });

  it('returns empty array on 403 permission error', () => {
    client.rest.mockImplementation(() => {
      throw new Error('403 Forbidden');
    });

    const result = fetchAuditLog('myorg');
    expect(result).toEqual([]);
  });

  it('returns empty array on admin rights error', () => {
    client.rest.mockImplementation(() => {
      throw new Error('Must have admin rights to access audit log');
    });

    const result = fetchAuditLog('myorg');
    expect(result).toEqual([]);
  });

  it('rethrows other errors', () => {
    client.rest.mockImplementation(() => {
      throw new Error('Network error');
    });

    expect(() => fetchAuditLog('myorg')).toThrow('Network error');
  });

  it('returns empty array when response is not an array', () => {
    client.rest.mockReturnValue({ error: 'something' });

    const result = fetchAuditLog('myorg');
    expect(result).toEqual([]);
  });

  it('handles all project event types', () => {
    const projectEvents = [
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

    client.rest.mockReturnValue(
      projectEvents.map(action => ({
        action,
        '@timestamp': '2024-12-15T10:00:00Z',
        actor: 'admin'
      }))
    );

    const result = fetchAuditLog('myorg');
    expect(result).toHaveLength(projectEvents.length);
  });
});
