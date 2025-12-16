import { describe, it, expect, vi } from 'vitest';
import { parseProjectUrl, parseProjectOptions, fetchProject, fetchProjectItems } from '../../src/github/project.js';
import * as client from '../../src/github/client.js';

vi.mock('../../src/github/client.js', () => ({
  graphql: vi.fn()
}));

describe('parseProjectUrl', () => {
  it('parses org project URL', () => {
    const result = parseProjectUrl('https://github.com/orgs/myorg/projects/5');
    expect(result).toEqual({
      type: 'org',
      owner: 'myorg',
      number: 5
    });
  });

  it('parses user project URL', () => {
    const result = parseProjectUrl('https://github.com/users/someuser/projects/3');
    expect(result).toEqual({
      type: 'user',
      owner: 'someuser',
      number: 3
    });
  });

  it('handles trailing slash', () => {
    const result = parseProjectUrl('https://github.com/orgs/myorg/projects/5/');
    expect(result).toEqual({
      type: 'org',
      owner: 'myorg',
      number: 5
    });
  });

  it('handles http URLs', () => {
    const result = parseProjectUrl('http://github.com/orgs/myorg/projects/5');
    expect(result).toEqual({
      type: 'org',
      owner: 'myorg',
      number: 5
    });
  });

  it('returns null for invalid URL', () => {
    expect(parseProjectUrl('https://github.com/myorg/myrepo')).toBeNull();
  });

  it('returns null for null input', () => {
    expect(parseProjectUrl(null)).toBeNull();
  });

  it('returns null for undefined input', () => {
    expect(parseProjectUrl(undefined)).toBeNull();
  });

  it('returns null for empty string', () => {
    expect(parseProjectUrl('')).toBeNull();
  });
});

describe('parseProjectOptions', () => {
  it('parses org + project options', () => {
    const result = parseProjectOptions({ org: 'myorg', project: '5' });
    expect(result).toEqual({
      type: 'org',
      owner: 'myorg',
      number: 5
    });
  });

  it('parses user + project options', () => {
    const result = parseProjectOptions({ user: 'someuser', project: '3' });
    expect(result).toEqual({
      type: 'user',
      owner: 'someuser',
      number: 3
    });
  });

  it('handles numeric project number', () => {
    const result = parseProjectOptions({ org: 'myorg', project: 5 });
    expect(result).toEqual({
      type: 'org',
      owner: 'myorg',
      number: 5
    });
  });

  it('returns null when project is missing', () => {
    expect(parseProjectOptions({ org: 'myorg' })).toBeNull();
  });

  it('returns null when owner is missing', () => {
    expect(parseProjectOptions({ project: '5' })).toBeNull();
  });

  it('returns null for null input', () => {
    expect(parseProjectOptions(null)).toBeNull();
  });

  it('returns null for undefined input', () => {
    expect(parseProjectOptions(undefined)).toBeNull();
  });

  it('returns null for invalid project number', () => {
    expect(parseProjectOptions({ org: 'myorg', project: 'abc' })).toBeNull();
  });
});

describe('fetchProject', () => {
  it('fetches org project', () => {
    client.graphql.mockReturnValue({
      data: {
        organization: {
          projectV2: {
            id: 'PVT_123',
            title: 'My Project',
            url: 'https://github.com/orgs/myorg/projects/5'
          }
        }
      }
    });

    const result = fetchProject({ type: 'org', owner: 'myorg', number: 5 });
    expect(result).toEqual({
      id: 'PVT_123',
      title: 'My Project',
      url: 'https://github.com/orgs/myorg/projects/5',
      owner: 'myorg',
      number: 5,
      type: 'org'
    });
  });

  it('fetches user project', () => {
    client.graphql.mockReturnValue({
      data: {
        user: {
          projectV2: {
            id: 'PVT_456',
            title: 'User Project',
            url: 'https://github.com/users/someuser/projects/3'
          }
        }
      }
    });

    const result = fetchProject({ type: 'user', owner: 'someuser', number: 3 });
    expect(result).toEqual({
      id: 'PVT_456',
      title: 'User Project',
      url: 'https://github.com/users/someuser/projects/3',
      owner: 'someuser',
      number: 3,
      type: 'user'
    });
  });

  it('throws error when project not found', () => {
    client.graphql.mockReturnValue({
      data: {
        organization: {
          projectV2: null
        }
      }
    });

    expect(() => fetchProject({ type: 'org', owner: 'myorg', number: 999 }))
      .toThrow("Project not found or you don't have access");
  });
});

describe('fetchProjectItems', () => {
  it('fetches project items', () => {
    client.graphql.mockReturnValue({
      data: {
        node: {
          items: {
            pageInfo: { hasNextPage: false, endCursor: null },
            nodes: [
              {
                id: 'PVTI_123',
                updatedAt: '2024-12-15T10:00:00Z',
                content: {
                  title: 'Fix bug',
                  number: 42,
                  url: 'https://github.com/myorg/repo/issues/42',
                  state: 'OPEN',
                  assignees: { nodes: [{ login: 'alice' }] }
                },
                fieldValues: {
                  nodes: [
                    {
                      name: 'In Progress',
                      field: { name: 'Status' }
                    }
                  ]
                }
              }
            ]
          }
        }
      }
    });

    const result = fetchProjectItems('PVT_123');
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      id: 'PVTI_123',
      updatedAt: '2024-12-15T10:00:00Z',
      content: {
        title: 'Fix bug',
        number: 42,
        url: 'https://github.com/myorg/repo/issues/42',
        state: 'OPEN',
        assignees: ['alice']
      },
      fieldValues: { Status: 'In Progress' }
    });
  });

  it('filters items by since date', () => {
    client.graphql.mockReturnValue({
      data: {
        node: {
          items: {
            pageInfo: { hasNextPage: false, endCursor: null },
            nodes: [
              {
                id: 'PVTI_1',
                updatedAt: '2024-12-10T10:00:00Z',
                content: { title: 'Old item' },
                fieldValues: { nodes: [] }
              },
              {
                id: 'PVTI_2',
                updatedAt: '2024-12-15T10:00:00Z',
                content: { title: 'New item' },
                fieldValues: { nodes: [] }
              }
            ]
          }
        }
      }
    });

    const result = fetchProjectItems('PVT_123', { since: '2024-12-12T00:00:00Z' });
    expect(result).toHaveLength(1);
    expect(result[0].content.title).toBe('New item');
  });

  it('filters items by until date', () => {
    client.graphql.mockReturnValue({
      data: {
        node: {
          items: {
            pageInfo: { hasNextPage: false, endCursor: null },
            nodes: [
              {
                id: 'PVTI_1',
                updatedAt: '2024-12-10T10:00:00Z',
                content: { title: 'Old item' },
                fieldValues: { nodes: [] }
              },
              {
                id: 'PVTI_2',
                updatedAt: '2024-12-15T10:00:00Z',
                content: { title: 'New item' },
                fieldValues: { nodes: [] }
              }
            ]
          }
        }
      }
    });

    const result = fetchProjectItems('PVT_123', { until: '2024-12-12T00:00:00Z' });
    expect(result).toHaveLength(1);
    expect(result[0].content.title).toBe('Old item');
  });

  it('handles pagination', () => {
    client.graphql
      .mockReturnValueOnce({
        data: {
          node: {
            items: {
              pageInfo: { hasNextPage: true, endCursor: 'cursor1' },
              nodes: [
                {
                  id: 'PVTI_1',
                  updatedAt: '2024-12-15T10:00:00Z',
                  content: { title: 'Item 1' },
                  fieldValues: { nodes: [] }
                }
              ]
            }
          }
        }
      })
      .mockReturnValueOnce({
        data: {
          node: {
            items: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                {
                  id: 'PVTI_2',
                  updatedAt: '2024-12-15T10:00:00Z',
                  content: { title: 'Item 2' },
                  fieldValues: { nodes: [] }
                }
              ]
            }
          }
        }
      });

    const result = fetchProjectItems('PVT_123');
    expect(result).toHaveLength(2);
    expect(result[0].content.title).toBe('Item 1');
    expect(result[1].content.title).toBe('Item 2');
  });

  it('normalizes different field value types', () => {
    client.graphql.mockReturnValue({
      data: {
        node: {
          items: {
            pageInfo: { hasNextPage: false, endCursor: null },
            nodes: [
              {
                id: 'PVTI_1',
                updatedAt: '2024-12-15T10:00:00Z',
                content: { title: 'Item' },
                fieldValues: {
                  nodes: [
                    { text: 'Some text', field: { name: 'Notes' } },
                    { number: 5, field: { name: 'Priority' } },
                    { date: '2024-12-20', field: { name: 'Due Date' } },
                    { name: 'Done', field: { name: 'Status' } },
                    { title: 'Sprint 1', field: { name: 'Iteration' } }
                  ]
                }
              }
            ]
          }
        }
      }
    });

    const result = fetchProjectItems('PVT_123');
    expect(result[0].fieldValues).toEqual({
      Notes: 'Some text',
      Priority: 5,
      'Due Date': '2024-12-20',
      Status: 'Done',
      Iteration: 'Sprint 1'
    });
  });

  it('returns empty array when no items', () => {
    client.graphql.mockReturnValue({
      data: {
        node: {
          items: {
            pageInfo: { hasNextPage: false, endCursor: null },
            nodes: []
          }
        }
      }
    });

    const result = fetchProjectItems('PVT_123');
    expect(result).toEqual([]);
  });
});
