import { execSync, spawnSync } from 'child_process';

/**
 * Execute a GraphQL query via the gh CLI
 * @param {string} query - GraphQL query string
 * @param {Object} variables - Query variables
 * @returns {Object} - Parsed JSON response
 */
export function graphql(query, variables = {}) {
  const args = ['api', 'graphql', '-f', `query=${query}`];

  for (const [key, value] of Object.entries(variables)) {
    // Use -F for numbers/booleans (type inference), -f for strings
    // Variables are passed directly, not as variables[key]
    const flag = typeof value === 'string' ? '-f' : '-F';
    args.push(flag, `${key}=${value}`);
  }

  const result = spawnSync('gh', args, {
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe']
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(result.stderr || `gh command failed with status ${result.status}`);
  }

  return JSON.parse(result.stdout);
}

/**
 * Execute a REST API call via the gh CLI
 * @param {string} endpoint - API endpoint (e.g., '/orgs/{org}/audit-log')
 * @param {Object} options - Request options
 * @returns {Object} - Parsed JSON response
 */
export function rest(endpoint, options = {}) {
  const args = ['api', endpoint];

  if (options.method) {
    args.push('-X', options.method);
  }

  if (options.params) {
    for (const [key, value] of Object.entries(options.params)) {
      args.push('-f', `${key}=${value}`);
    }
  }

  const result = spawnSync('gh', args, {
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe']
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(result.stderr || `gh command failed with status ${result.status}`);
  }

  return JSON.parse(result.stdout);
}

/**
 * Check if gh CLI is authenticated
 * @returns {boolean} - True if authenticated
 */
export function isAuthenticated() {
  try {
    execSync('gh auth status', {
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe']
    });
    return true;
  } catch {
    return false;
  }
}
