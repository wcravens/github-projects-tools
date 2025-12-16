# gh-project-report Design

A CLI tool to query GitHub Projects (v2) and generate reports of recent activity.

## Overview

- **Language:** Node.js
- **API Access:** Via `gh` CLI (leverages existing authentication)
- **Output Formats:** Console (default), JSON, HTML

## CLI Interface

```bash
# By URL
gh-project-report https://github.com/orgs/myorg/projects/5

# By owner + number
gh-project-report --org myorg --project 5
gh-project-report --user someuser --project 3

# Output formats
gh-project-report <project> --format console  # default
gh-project-report <project> --format json
gh-project-report <project> --format html > report.html

# Time range
gh-project-report <project>                    # default: last 7 days
gh-project-report <project> --since 2024-12-01
gh-project-report <project> --since 2024-12-01 --until 2024-12-15

# Activity scope
gh-project-report <project>        # default: item changes only
gh-project-report <project> --full # includes comments, assignments
```

## Data Model

### Activity Types

**Default (item changes):**
- Items added to project
- Items removed/archived
- Status field changes
- Custom field updates
- Item title/body edits

**Full mode (--full):**
- All of the above, plus:
- Comments added to items
- Assignment changes
- Labels added/removed
- Linked PRs/issues state changes

### Internal Structure

```javascript
{
  project: {
    id: "PVT_...",
    title: "Project Name",
    owner: "myorg",
    number: 5,
    url: "https://github.com/orgs/myorg/projects/5"
  },
  queryRange: {
    since: "2024-12-09T00:00:00Z",
    until: "2024-12-16T23:59:59Z"
  },
  activity: [
    {
      type: "status_change",
      item: { title: "Fix login bug", number: 42, url: "..." },
      timestamp: "2024-12-15T14:30:00Z",
      actor: "username",
      details: { from: "Todo", to: "In Progress" }
    }
  ]
}
```

## GitHub API Interaction

### Hybrid Approach

| Activity Type | Source |
|--------------|--------|
| Item state (current items, field values) | GraphQL ProjectV2 API |
| Items updated recently | Filter by `updatedAt` |
| Project structure changes | Org Audit Log REST API |
| Comments, assignments (--full) | Issue/PR timeline events |

### Query Flow

1. Resolve project (URL or owner+number) → GraphQL
2. Fetch items with `updatedAt` in date range → GraphQL
3. Fetch project audit events → REST audit log (`/orgs/{org}/audit-log?phrase=project`)
4. For `--full`: fetch timeline on linked issues/PRs → GraphQL

### Audit Log Events

Available project-related events:
- `project.create`, `project.delete`, `project.update`
- `project_collaborator.create/destroy/update`
- `project_field.create/destroy/update`
- `project_view.create/destroy/update`

### Limitations

- Audit log tracks project structure changes, not item-level field value history
- Item-level changes inferred from `updatedAt` timestamps
- Detailed "changed from X to Y" may be limited for some fields

## Output Formats

### Console (default)

```
📋 Project: My Project Board
📅 Activity: Dec 9 - Dec 16, 2024

ITEM CHANGES
────────────────────────────────────────
Dec 15  @alice   Status: Todo → In Progress
                 Fix login bug (#42)

Dec 14  @bob     Added to project
                 Add dark mode support (#87)

Dec 13  @alice   Priority: High → Critical
                 Database migration (#31)

PROJECT CHANGES (from audit log)
────────────────────────────────────────
Dec 12  @admin   Field created: "Sprint"
Dec 10  @admin   View created: "Backend Team"

3 item changes, 2 project changes
```

### JSON

Raw internal data structure - suitable for piping to `jq` or other tools.

### HTML

Single standalone file with:
- Inline CSS (no external dependencies)
- Collapsible sections for different activity types
- Links to items/issues on GitHub
- Printable/shareable format

## Project Structure

```
gh-project-report/
├── package.json
├── bin/
│   └── gh-project-report.js    # CLI entry point (#!/usr/bin/env node)
├── src/
│   ├── cli.js                  # Argument parsing (commander)
│   ├── github/
│   │   ├── client.js           # Wrapper around `gh api` calls
│   │   ├── project.js          # Project lookup & item fetching
│   │   └── audit.js            # Org audit log queries
│   ├── activity/
│   │   ├── collector.js        # Orchestrates data gathering
│   │   └── normalizer.js       # Transforms API responses → internal model
│   └── formatters/
│       ├── console.js          # Terminal output
│       ├── json.js             # JSON output
│       └── html.js             # Standalone HTML report
├── templates/
│   └── report.html             # HTML template
└── test/
    └── ...
```

## Error Handling

**Authentication:**
- Check `gh auth status` before making calls
- Error: "Run `gh auth login` first"

**Project not found:**
- Invalid URL → show expected formats
- No access → "Project not found or you don't have access"

**Rate limiting:**
- Paginate requests, respect GitHub limits
- Show progress indicator for long operations

**Empty results:**
- No activity → "No activity found between X and Y"
- No items → Show project info, note "0 items"

**Audit log access:**
- Requires org owner/admin permissions
- Graceful degradation: skip audit log, show item changes only

**Large projects:**
- Paginate GraphQL queries (100 items/page)
- Optional `--limit` flag to cap results

## Dependencies

- `commander` - CLI argument parsing
- `gh` CLI - Used only for token retrieval (`gh auth token`); API calls made directly via fetch

## Development Roadmap

Complete each phase before moving to the next.

### Phase 1: Project Setup & Core Infrastructure
- [x] Initialize Node.js project (package.json)
- [x] Set up project directory structure
- [x] Create CLI entry point with commander
- [x] Implement `gh` CLI wrapper (client.js)
- [x] Add authentication check (`gh auth status`)

### Phase 2: Project Resolution
- [x] Parse project URL format (org/user projects)
- [x] Parse owner + project number format
- [x] Implement GraphQL query to resolve project by owner/number
- [x] Return normalized project metadata (id, title, url, owner)
- [x] Handle project not found / access denied errors

### Phase 3: Item Fetching
- [x] Implement GraphQL query for project items
- [x] Handle pagination (100 items per page)
- [x] Filter items by `updatedAt` within date range
- [x] Extract field values (status, custom fields)
- [x] Handle linked issue/PR content

### Phase 4: Audit Log Integration
- [x] Implement REST API call to org audit log
- [x] Filter by project-related events
- [x] Filter by date range
- [x] Handle permission errors gracefully (skip if no access)
- [x] Normalize audit events to internal activity format

### Phase 5: Activity Normalization
- [x] Define internal activity data structure
- [x] Transform item data into activity events
- [x] Transform audit log into activity events
- [x] Merge and sort all activity by timestamp
- [x] Deduplicate overlapping events

### Phase 6: Console Formatter
- [x] Implement console output formatter
- [x] Group activities by type (items vs project changes)
- [x] Format timestamps and actor names
- [x] Show summary counts
- [x] Handle empty results gracefully

### Phase 7: JSON Formatter
- [x] Implement JSON output formatter
- [x] Output complete internal data structure
- [x] Ensure valid JSON output to stdout

### Phase 8: HTML Formatter
- [x] Create HTML template structure
- [x] Implement inline CSS styling
- [x] Add collapsible sections for activity types
- [x] Generate clickable links to GitHub
- [x] Test standalone file rendering

### Phase 9: Full Mode (--full)
- [x] Implement timeline event fetching for linked issues/PRs
- [x] Extract comments from timeline
- [x] Extract assignment changes from timeline
- [x] Extract label changes from timeline
- [x] Integrate into activity stream

### Phase 10: Polish & Edge Cases
- [x] Add --limit flag for large projects
- [x] Add progress indicator for long operations
- [x] Improve error messages
- [x] Test with various project sizes
- [x] Add --help documentation

### Phase 11: Direct GitHub API Client
Replace `gh` CLI wrapper with direct HTTP calls to GitHub API to avoid shell escaping issues.

- [x] Create new API client using Node.js fetch/https
- [x] Implement token retrieval (from `gh auth token` or environment variable)
- [x] Implement GraphQL endpoint calls with proper headers
- [x] Implement REST endpoint calls for audit log
- [x] Update authentication check to validate token
- [x] Update all existing tests to work with new client
- [x] Test with real GitHub project

### Phase 12: Assignee Information
Add assignee information to report log entries for issues, pull requests, and draft items.

- [ ] Update GraphQL query to fetch assignees for Issues, PRs, and DraftIssues
- [ ] Add assignees to normalized item data structure
- [ ] Update activity normalizer to include assignees in activity events
- [ ] Update console formatter to display assignees
- [ ] Update HTML formatter to display assignees
- [ ] Update JSON output to include assignees
- [ ] Add tests for assignee handling
- [ ] Test with real project containing assigned items
