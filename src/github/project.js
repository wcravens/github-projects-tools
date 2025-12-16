/**
 * Parse a GitHub Project URL
 * Supports:
 *   https://github.com/orgs/{org}/projects/{number}
 *   https://github.com/users/{user}/projects/{number}
 *
 * @param {string} url - GitHub Project URL
 * @returns {Object|null} - { type: 'org'|'user', owner: string, number: number } or null if invalid
 */
export function parseProjectUrl(url) {
  if (!url) return null;

  const orgPattern = /^https?:\/\/github\.com\/orgs\/([^/]+)\/projects\/(\d+)\/?$/;
  const userPattern = /^https?:\/\/github\.com\/users\/([^/]+)\/projects\/(\d+)\/?$/;

  let match = url.match(orgPattern);
  if (match) {
    return {
      type: 'org',
      owner: match[1],
      number: parseInt(match[2], 10)
    };
  }

  match = url.match(userPattern);
  if (match) {
    return {
      type: 'user',
      owner: match[1],
      number: parseInt(match[2], 10)
    };
  }

  return null;
}

/**
 * Parse project identifier from CLI options
 * @param {Object} options - CLI options { org, user, project }
 * @returns {Object|null} - { type: 'org'|'user', owner: string, number: number } or null if invalid
 */
export function parseProjectOptions(options) {
  if (!options) return null;

  const { org, user, project } = options;

  if (!project) return null;

  const projectNumber = parseInt(project, 10);
  if (isNaN(projectNumber)) return null;

  if (org) {
    return {
      type: 'org',
      owner: org,
      number: projectNumber
    };
  }

  if (user) {
    return {
      type: 'user',
      owner: user,
      number: projectNumber
    };
  }

  return null;
}
