import { execSync, spawnSync } from 'child_process';

const GITHUB_GRAPHQL_URL = 'https://api.github.com/graphql';
const GITHUB_REST_URL = 'https://api.github.com';

let cachedToken = null;

/**
 * Get GitHub token from gh CLI or environment variable
 * @returns {string|null} - GitHub token or null if not available
 */
export function getToken() {
  if (cachedToken) {
    return cachedToken;
  }

  // Try environment variable first
  if (process.env.GITHUB_TOKEN) {
    cachedToken = process.env.GITHUB_TOKEN;
    return cachedToken;
  }

  // Fall back to gh auth token
  try {
    cachedToken = execSync('gh auth token', {
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'pipe']
    }).trim();
    return cachedToken;
  } catch {
    return null;
  }
}

/**
 * Check if authenticated with GitHub
 * @returns {boolean} - True if authenticated
 */
export function isAuthenticated() {
  return getToken() !== null;
}

/**
 * Execute a GraphQL query against GitHub API
 * @param {string} query - GraphQL query string
 * @param {Object} variables - Query variables
 * @returns {Object} - Parsed JSON response
 */
export function graphql(query, variables = {}) {
  const token = getToken();
  if (!token) {
    throw new Error('Not authenticated. Run `gh auth login` or set GITHUB_TOKEN.');
  }

  const response = fetchSync(GITHUB_GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'gh-project-report'
    },
    body: JSON.stringify({ query, variables })
  });

  if (response.errors) {
    const messages = response.errors.map(e => e.message).join(', ');
    throw new Error(`GraphQL error: ${messages}`);
  }

  return response;
}

/**
 * Execute a REST API call against GitHub API
 * @param {string} endpoint - API endpoint (e.g., '/orgs/{org}/audit-log')
 * @param {Object} options - Request options
 * @returns {Object} - Parsed JSON response
 */
export function rest(endpoint, options = {}) {
  const token = getToken();
  if (!token) {
    throw new Error('Not authenticated. Run `gh auth login` or set GITHUB_TOKEN.');
  }

  let url = `${GITHUB_REST_URL}${endpoint}`;

  // Add query parameters
  if (options.params) {
    const searchParams = new URLSearchParams(options.params);
    url += `?${searchParams.toString()}`;
  }

  const response = fetchSync(url, {
    method: options.method || 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/vnd.github+json',
      'User-Agent': 'gh-project-report',
      'X-GitHub-Api-Version': '2022-11-28'
    }
  });

  return response;
}

/**
 * Synchronous fetch wrapper using curl
 * Node.js fetch is async, so we use curl for sync HTTP requests
 * @param {string} url - URL to fetch
 * @param {Object} options - Fetch options
 * @returns {Object} - Parsed JSON response
 */
function fetchSync(url, options = {}) {
  const args = ['-s', '-X', options.method || 'GET'];

  // Add headers
  if (options.headers) {
    for (const [key, value] of Object.entries(options.headers)) {
      args.push('-H', `${key}: ${value}`);
    }
  }

  // Add body
  if (options.body) {
    args.push('-d', options.body);
  }

  args.push(url);

  const result = spawnSync('curl', args, {
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024 // 10MB buffer for large responses
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(`curl failed: ${result.stderr}`);
  }

  try {
    return JSON.parse(result.stdout);
  } catch {
    throw new Error(`Invalid JSON response: ${result.stdout.substring(0, 200)}`);
  }
}
