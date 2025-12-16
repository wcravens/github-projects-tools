import { graphql } from './client.js';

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

/**
 * Fetch project metadata from GitHub via GraphQL
 * @param {Object} projectId - { type: 'org'|'user', owner: string, number: number }
 * @returns {Object} - Project metadata { id, title, url, owner, number, type }
 * @throws {Error} - If project not found or access denied
 */
export function fetchProject(projectId) {
  const { type, owner, number } = projectId;

  const query = type === 'org'
    ? `query($owner: String!, $number: Int!) {
        organization(login: $owner) {
          projectV2(number: $number) {
            id
            title
            url
          }
        }
      }`
    : `query($owner: String!, $number: Int!) {
        user(login: $owner) {
          projectV2(number: $number) {
            id
            title
            url
          }
        }
      }`;

  const response = graphql(query, { owner, number });

  const projectData = type === 'org'
    ? response.data?.organization?.projectV2
    : response.data?.user?.projectV2;

  if (!projectData) {
    throw new Error(`Project not found or you don't have access`);
  }

  return {
    id: projectData.id,
    title: projectData.title,
    url: projectData.url,
    owner,
    number,
    type
  };
}

/**
 * Fetch project items from GitHub via GraphQL
 * @param {string} projectId - The project node ID (e.g., PVT_...)
 * @param {Object} options - { since, until } date filters (ISO strings)
 * @returns {Array} - Array of project items with field values
 */
export function fetchProjectItems(projectId, options = {}) {
  const { since, until } = options;
  const items = [];
  let cursor = null;
  let hasNextPage = true;

  while (hasNextPage) {
    const query = `query($projectId: ID!, $cursor: String) {
      node(id: $projectId) {
        ... on ProjectV2 {
          items(first: 100, after: $cursor) {
            pageInfo {
              hasNextPage
              endCursor
            }
            nodes {
              id
              updatedAt
              content {
                ... on Issue {
                  title
                  number
                  url
                  state
                  assignees(first: 10) {
                    nodes { login }
                  }
                }
                ... on PullRequest {
                  title
                  number
                  url
                  state
                  assignees(first: 10) {
                    nodes { login }
                  }
                }
                ... on DraftIssue {
                  title
                  assignees(first: 10) {
                    nodes { login }
                  }
                }
              }
              fieldValues(first: 20) {
                nodes {
                  ... on ProjectV2ItemFieldTextValue {
                    text
                    field { ... on ProjectV2Field { name } }
                  }
                  ... on ProjectV2ItemFieldNumberValue {
                    number
                    field { ... on ProjectV2Field { name } }
                  }
                  ... on ProjectV2ItemFieldDateValue {
                    date
                    field { ... on ProjectV2Field { name } }
                  }
                  ... on ProjectV2ItemFieldSingleSelectValue {
                    name
                    field { ... on ProjectV2SingleSelectField { name } }
                  }
                  ... on ProjectV2ItemFieldIterationValue {
                    title
                    field { ... on ProjectV2IterationField { name } }
                  }
                }
              }
            }
          }
        }
      }
    }`;

    const variables = { projectId };
    if (cursor) {
      variables.cursor = cursor;
    }

    const response = graphql(query, variables);
    const itemsData = response.data?.node?.items;

    if (!itemsData) {
      break;
    }

    for (const node of itemsData.nodes) {
      const updatedAt = new Date(node.updatedAt);

      // Filter by date range
      if (since && updatedAt < new Date(since)) {
        continue;
      }
      if (until && updatedAt > new Date(until)) {
        continue;
      }

      const item = {
        id: node.id,
        updatedAt: node.updatedAt,
        content: {
          ...node.content,
          assignees: node.content?.assignees?.nodes?.map(a => a.login) || []
        },
        fieldValues: normalizeFieldValues(node.fieldValues?.nodes || [])
      };

      items.push(item);
    }

    hasNextPage = itemsData.pageInfo.hasNextPage;
    cursor = itemsData.pageInfo.endCursor;
  }

  return items;
}

/**
 * Normalize field values from GraphQL response
 * @param {Array} fieldNodes - Raw field value nodes
 * @returns {Object} - Object mapping field names to values
 */
function normalizeFieldValues(fieldNodes) {
  const fields = {};

  for (const node of fieldNodes) {
    if (!node.field?.name) continue;

    const fieldName = node.field.name;

    if ('text' in node) {
      fields[fieldName] = node.text;
    } else if ('number' in node) {
      fields[fieldName] = node.number;
    } else if ('date' in node) {
      fields[fieldName] = node.date;
    } else if ('name' in node) {
      fields[fieldName] = node.name;
    } else if ('title' in node) {
      fields[fieldName] = node.title;
    }
  }

  return fields;
}
