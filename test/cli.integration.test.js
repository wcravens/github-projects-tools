import { describe, it, expect } from 'vitest';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CLI_PATH = join(__dirname, '../bin/gh-project-report.js');

describe('CLI integration', () => {
  it('shows help with --help', () => {
    const output = execSync(`node ${CLI_PATH} --help`, { encoding: 'utf8' });
    expect(output).toContain('gh-project-report');
    expect(output).toContain('GitHub Projects');
    expect(output).toContain('--format');
    expect(output).toContain('--since');
    expect(output).toContain('--until');
    expect(output).toContain('--full');
  });

  it('shows version with --version', () => {
    const output = execSync(`node ${CLI_PATH} --version`, { encoding: 'utf8' });
    expect(output.trim()).toBe('1.0.0');
  });

  it('accepts a URL argument', () => {
    const output = execSync(`node ${CLI_PATH} https://github.com/orgs/test/projects/1`, { encoding: 'utf8' });
    expect(output).toContain('https://github.com/orgs/test/projects/1');
  });

  it('accepts --format option', () => {
    const output = execSync(`node ${CLI_PATH} --format json`, { encoding: 'utf8' });
    expect(output).toContain('json');
  });

  it('accepts --org and --project options', () => {
    const output = execSync(`node ${CLI_PATH} --org myorg --project 5`, { encoding: 'utf8' });
    expect(output).toContain('myorg');
  });
});
