import { describe, it, expect } from 'vitest';
import * as client from '../../src/github/client.js';

describe('github/client', () => {
  it('exports graphql function', () => {
    expect(typeof client.graphql).toBe('function');
  });

  it('exports rest function', () => {
    expect(typeof client.rest).toBe('function');
  });

  it('exports isAuthenticated function', () => {
    expect(typeof client.isAuthenticated).toBe('function');
  });

  it('isAuthenticated returns a boolean', () => {
    const result = client.isAuthenticated();
    expect(typeof result).toBe('boolean');
  });
});
