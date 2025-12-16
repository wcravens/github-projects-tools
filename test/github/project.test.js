import { describe, it, expect, vi } from 'vitest';
import { parseProjectUrl, parseProjectOptions, fetchProject } from '../../src/github/project.js';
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
