import { graphql } from './client.js';

/**
 * Fetch timeline events for an issue or PR
 * @param {string} owner - Repository owner
 * @param {string} repo - Repository name
 * @param {number} number - Issue/PR number
 * @param {Object} options - { since, until } date filters
 * @returns {Array} - Array of timeline events
 */
export function fetchTimeline(owner, repo, number, options = {}) {
  const { since, until } = options;
  const events = [];
  let cursor = null;
  let hasNextPage = true;

  while (hasNextPage) {
    const query = `query($owner: String!, $repo: String!, $number: Int!, $cursor: String) {
      repository(owner: $owner, name: $repo) {
        issueOrPullRequest(number: $number) {
          ... on Issue {
            timelineItems(first: 100, after: $cursor) {
              pageInfo { hasNextPage endCursor }
              nodes {
                __typename
                ... on IssueComment {
                  createdAt
                  author { login }
                  body
                }
                ... on AssignedEvent {
                  createdAt
                  actor { login }
                  assignee { ... on User { login } }
                }
                ... on UnassignedEvent {
                  createdAt
                  actor { login }
                  assignee { ... on User { login } }
                }
                ... on LabeledEvent {
                  createdAt
                  actor { login }
                  label { name color }
                }
                ... on UnlabeledEvent {
                  createdAt
                  actor { login }
                  label { name color }
                }
              }
            }
          }
          ... on PullRequest {
            timelineItems(first: 100, after: $cursor) {
              pageInfo { hasNextPage endCursor }
              nodes {
                __typename
                ... on IssueComment {
                  createdAt
                  author { login }
                  body
                }
                ... on AssignedEvent {
                  createdAt
                  actor { login }
                  assignee { ... on User { login } }
                }
                ... on UnassignedEvent {
                  createdAt
                  actor { login }
                  assignee { ... on User { login } }
                }
                ... on LabeledEvent {
                  createdAt
                  actor { login }
                  label { name color }
                }
                ... on UnlabeledEvent {
                  createdAt
                  actor { login }
                  label { name color }
                }
              }
            }
          }
        }
      }
    }`;

    const variables = { owner, repo, number };
    if (cursor) {
      variables.cursor = cursor;
    }

    const response = graphql(query, variables);
    const issueOrPr = response.data?.repository?.issueOrPullRequest;

    if (!issueOrPr) {
      break;
    }

    const timeline = issueOrPr.timelineItems;
    if (!timeline) {
      break;
    }

    for (const node of timeline.nodes) {
      if (!node || !node.__typename) continue;

      const timestamp = node.createdAt;
      const eventDate = new Date(timestamp);

      // Filter by date range
      if (since && eventDate < new Date(since)) continue;
      if (until && eventDate > new Date(until)) continue;

      const event = normalizeTimelineEvent(node);
      if (event) {
        events.push(event);
      }
    }

    hasNextPage = timeline.pageInfo.hasNextPage;
    cursor = timeline.pageInfo.endCursor;
  }

  return events;
}

/**
 * Normalize a timeline event to internal format
 * @param {Object} node - Raw timeline node
 * @returns {Object|null} - Normalized event or null if not relevant
 */
function normalizeTimelineEvent(node) {
  switch (node.__typename) {
    case 'IssueComment':
      return {
        type: 'comment',
        timestamp: node.createdAt,
        actor: node.author?.login || null,
        details: {
          body: node.body
        }
      };

    case 'AssignedEvent':
      return {
        type: 'assigned',
        timestamp: node.createdAt,
        actor: node.actor?.login || null,
        details: {
          assignee: node.assignee?.login || null
        }
      };

    case 'UnassignedEvent':
      return {
        type: 'unassigned',
        timestamp: node.createdAt,
        actor: node.actor?.login || null,
        details: {
          assignee: node.assignee?.login || null
        }
      };

    case 'LabeledEvent':
      return {
        type: 'labeled',
        timestamp: node.createdAt,
        actor: node.actor?.login || null,
        details: {
          label: node.label?.name || null,
          color: node.label?.color || null
        }
      };

    case 'UnlabeledEvent':
      return {
        type: 'unlabeled',
        timestamp: node.createdAt,
        actor: node.actor?.login || null,
        details: {
          label: node.label?.name || null,
          color: node.label?.color || null
        }
      };

    default:
      return null;
  }
}

/**
 * Extract owner and repo from a GitHub issue/PR URL
 * @param {string} url - GitHub URL
 * @returns {Object|null} - { owner, repo, number } or null
 */
export function parseIssueUrl(url) {
  if (!url) return null;

  const pattern = /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/(issues|pull)\/(\d+)/;
  const match = url.match(pattern);

  if (!match) return null;

  return {
    owner: match[1],
    repo: match[2],
    number: parseInt(match[4], 10)
  };
}

/**
 * Fetch timeline events for all linked issues/PRs in project items
 * @param {Array} items - Project items with content.url
 * @param {Object} options - { since, until } date filters
 * @returns {Array} - All timeline events with item context
 */
export function fetchAllTimelines(items, options = {}) {
  const allEvents = [];

  for (const item of items) {
    const url = item.content?.url;
    if (!url) continue;

    const parsed = parseIssueUrl(url);
    if (!parsed) continue;

    try {
      const events = fetchTimeline(parsed.owner, parsed.repo, parsed.number, options);

      for (const event of events) {
        allEvents.push({
          ...event,
          item: {
            id: item.id,
            title: item.content?.title,
            number: item.content?.number,
            url: item.content?.url
          }
        });
      }
    } catch {
      // Skip items we can't fetch timeline for
      continue;
    }
  }

  return allEvents;
}
