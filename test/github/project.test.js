import { describe, it, expect } from 'vitest';
import { parseProjectUrl, parseProjectOptions } from '../../src/github/project.js';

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
