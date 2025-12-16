import { describe, it, expect } from 'vitest';
import * as cli from '../src/cli.js';

describe('cli', () => {
  it('exports a run function', () => {
    expect(typeof cli.run).toBe('function');
  });
});
