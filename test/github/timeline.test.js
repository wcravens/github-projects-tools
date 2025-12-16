import { describe, it, expect, vi } from 'vitest';
import { fetchTimeline, parseIssueUrl, fetchAllTimelines } from '../../src/github/timeline.js';
import * as client from '../../src/github/client.js';

vi.mock('../../src/github/client.js', () => ({
  graphql: vi.fn()
}));

describe('parseIssueUrl', () => {
  it('parses issue URL', () => {
    const result = parseIssueUrl('https://github.com/owner/repo/issues/42');
    expect(result).toEqual({ owner: 'owner', repo: 'repo', number: 42 });
  });

  it('parses pull request URL', () => {
    const result = parseIssueUrl('https://github.com/owner/repo/pull/123');
    expect(result).toEqual({ owner: 'owner', repo: 'repo', number: 123 });
  });

  it('returns null for invalid URL', () => {
    expect(parseIssueUrl('https://github.com/owner/repo')).toBeNull();
    expect(parseIssueUrl('https://example.com')).toBeNull();
    expect(parseIssueUrl(null)).toBeNull();
  });
});

describe('fetchTimeline', () => {
  it('fetches and normalizes comment events', () => {
    client.graphql.mockReturnValue({
      data: {
        repository: {
          issueOrPullRequest: {
            timelineItems: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                {
                  __typename: 'IssueComment',
                  createdAt: '2024-12-15T10:00:00Z',
                  author: { login: 'alice' },
                  body: 'This is a comment'
                }
              ]
            }
          }
        }
      }
    });

    const result = fetchTimeline('owner', 'repo', 42);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      type: 'comment',
      timestamp: '2024-12-15T10:00:00Z',
      actor: 'alice',
      details: { body: 'This is a comment' }
    });
  });

  it('fetches and normalizes assigned events', () => {
    client.graphql.mockReturnValue({
      data: {
        repository: {
          issueOrPullRequest: {
            timelineItems: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                {
                  __typename: 'AssignedEvent',
                  createdAt: '2024-12-15T10:00:00Z',
                  actor: { login: 'bob' },
                  assignee: { login: 'alice' }
                }
              ]
            }
          }
        }
      }
    });

    const result = fetchTimeline('owner', 'repo', 42);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      type: 'assigned',
      timestamp: '2024-12-15T10:00:00Z',
      actor: 'bob',
      details: { assignee: 'alice' }
    });
  });

  it('fetches and normalizes label events', () => {
    client.graphql.mockReturnValue({
      data: {
        repository: {
          issueOrPullRequest: {
            timelineItems: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                {
                  __typename: 'LabeledEvent',
                  createdAt: '2024-12-15T10:00:00Z',
                  actor: { login: 'bob' },
                  label: { name: 'bug', color: 'ff0000' }
                }
              ]
            }
          }
        }
      }
    });

    const result = fetchTimeline('owner', 'repo', 42);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      type: 'labeled',
      timestamp: '2024-12-15T10:00:00Z',
      actor: 'bob',
      details: { label: 'bug', color: 'ff0000' }
    });
  });

  it('filters by date range', () => {
    client.graphql.mockReturnValue({
      data: {
        repository: {
          issueOrPullRequest: {
            timelineItems: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                {
                  __typename: 'IssueComment',
                  createdAt: '2024-12-10T10:00:00Z',
                  author: { login: 'alice' },
                  body: 'Old comment'
                },
                {
                  __typename: 'IssueComment',
                  createdAt: '2024-12-15T10:00:00Z',
                  author: { login: 'bob' },
                  body: 'New comment'
                }
              ]
            }
          }
        }
      }
    });

    const result = fetchTimeline('owner', 'repo', 42, { since: '2024-12-12T00:00:00Z' });
    expect(result).toHaveLength(1);
    expect(result[0].details.body).toBe('New comment');
  });

  it('handles pagination', () => {
    client.graphql
      .mockReturnValueOnce({
        data: {
          repository: {
            issueOrPullRequest: {
              timelineItems: {
                pageInfo: { hasNextPage: true, endCursor: 'cursor1' },
                nodes: [
                  {
                    __typename: 'IssueComment',
                    createdAt: '2024-12-15T10:00:00Z',
                    author: { login: 'alice' },
                    body: 'Comment 1'
                  }
                ]
              }
            }
          }
        }
      })
      .mockReturnValueOnce({
        data: {
          repository: {
            issueOrPullRequest: {
              timelineItems: {
                pageInfo: { hasNextPage: false, endCursor: null },
                nodes: [
                  {
                    __typename: 'IssueComment',
                    createdAt: '2024-12-15T11:00:00Z',
                    author: { login: 'bob' },
                    body: 'Comment 2'
                  }
                ]
              }
            }
          }
        }
      });

    const result = fetchTimeline('owner', 'repo', 42);
    expect(result).toHaveLength(2);
  });

  it('skips unknown event types', () => {
    client.graphql.mockReturnValue({
      data: {
        repository: {
          issueOrPullRequest: {
            timelineItems: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                {
                  __typename: 'ClosedEvent',
                  createdAt: '2024-12-15T10:00:00Z'
                }
              ]
            }
          }
        }
      }
    });

    const result = fetchTimeline('owner', 'repo', 42);
    expect(result).toHaveLength(0);
  });
});

describe('fetchAllTimelines', () => {
  it('fetches timelines for all items with URLs', () => {
    client.graphql.mockReturnValue({
      data: {
        repository: {
          issueOrPullRequest: {
            timelineItems: {
              pageInfo: { hasNextPage: false, endCursor: null },
              nodes: [
                {
                  __typename: 'IssueComment',
                  createdAt: '2024-12-15T10:00:00Z',
                  author: { login: 'alice' },
                  body: 'Comment'
                }
              ]
            }
          }
        }
      }
    });

    const items = [
      {
        id: 'PVTI_1',
        content: {
          title: 'Issue 1',
          number: 42,
          url: 'https://github.com/owner/repo/issues/42'
        }
      }
    ];

    const result = fetchAllTimelines(items);
    expect(result).toHaveLength(1);
    expect(result[0].item.title).toBe('Issue 1');
    expect(result[0].type).toBe('comment');
  });

  it('skips items without URLs', () => {
    const items = [
      { id: 'PVTI_1', content: { title: 'Draft' } }
    ];

    const result = fetchAllTimelines(items);
    expect(result).toHaveLength(0);
  });
});
