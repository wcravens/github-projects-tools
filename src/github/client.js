import { execSync } from 'child_process';

/**
 * Execute a GraphQL query via the gh CLI
 * @param {string} query - GraphQL query string
 * @param {Object} variables - Query variables
 * @returns {Object} - Parsed JSON response
 */
export function graphql(query, variables = {}) {
  const args = ['gh', 'api', 'graphql'];
  args.push('-f', `query=${query}`);

  for (const [key, value] of Object.entries(variables)) {
    args.push('-f', `variables[${key}]=${value}`);
  }

  const result = execSync(args.join(' '), {
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe']
  });

  return JSON.parse(result);
}

/**
 * Execute a REST API call via the gh CLI
 * @param {string} endpoint - API endpoint (e.g., '/orgs/{org}/audit-log')
 * @param {Object} options - Request options
 * @returns {Object} - Parsed JSON response
 */
export function rest(endpoint, options = {}) {
  const args = ['gh', 'api', endpoint];

  if (options.method) {
    args.push('-X', options.method);
  }

  if (options.params) {
    for (const [key, value] of Object.entries(options.params)) {
      args.push('-f', `${key}=${value}`);
    }
  }

  const result = execSync(args.join(' '), {
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe']
  });

  return JSON.parse(result);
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
