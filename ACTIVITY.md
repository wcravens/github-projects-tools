# Activity Log

## 2024-12-16

### Phase 1: Project Setup & Core Infrastructure (branch: phase1-core-infrastructure)

- [x] Initialize Node.js project (package.json)
- [x] Set up project directory structure
- [x] Create CLI entry point with commander
- [x] Implement `gh` CLI wrapper (client.js)
- [x] Add authentication check (`gh auth status`)

### Phase 2: Project Resolution (branch: phase2-project-resolution)

- [x] Parse project URL format (org/user projects)
- [x] Parse owner + project number format
- [x] Implement GraphQL query to resolve project by owner/number
- [x] Return normalized project metadata (id, title, url, owner)
- [x] Handle project not found / access denied errors

### Phase 3: Item Fetching (branch: phase3-item-fetching)

- [x] Implement GraphQL query for project items
- [x] Handle pagination (100 items per page)
- [x] Filter items by `updatedAt` within date range
- [x] Extract field values (status, custom fields)
- [x] Handle linked issue/PR content

### Phase 4: Audit Log Integration (branch: phase4-audit-log)

- [x] Implement REST API call to org audit log
- [x] Filter by project-related events
- [x] Filter by date range
- [x] Handle permission errors gracefully (skip if no access)
- [x] Normalize audit events to internal activity format

### Phase 5: Activity Normalization (branch: phase5-activity-normalization)

- [x] Define internal activity data structure
- [x] Transform item data into activity events
- [x] Transform audit log into activity events
- [x] Merge and sort all activity by timestamp
- [x] Deduplicate overlapping events

### Phase 6: Console Formatter (branch: phase6-console-formatter)

- [x] Implement console output formatter
- [x] Group activities by type (items vs project changes)
- [x] Format timestamps and actor names
- [x] Show summary counts
- [x] Handle empty results gracefully

### Phase 7: JSON Formatter (branch: phase7-json-formatter)

- [x] Implement JSON output formatter
- [x] Output complete internal data structure
- [x] Ensure valid JSON output to stdout

### Phase 8: HTML Formatter (branch: phase8-html-formatter)

- [x] Create HTML template structure
- [x] Implement inline CSS styling
- [x] Add collapsible sections for activity types
- [x] Generate clickable links to GitHub
- [x] Test standalone file rendering

### Phase 9: Full Mode (branch: phase9-full-mode)

- [x] Implement timeline event fetching for linked issues/PRs
- [x] Extract comments from timeline
- [x] Extract assignment changes from timeline
- [x] Extract label changes from timeline
- [x] Integrate into activity stream

### Phase 10: Polish & Edge Cases (branch: phase10-polish)

- [x] Add --limit flag for large projects
- [x] Add progress indicator for long operations
- [x] Improve error messages
- [x] Test with various project sizes
- [x] Add --help documentation

### Phase 11: Direct GitHub API Client (branch: phase11-direct-api)

- [x] Create new API client using Node.js fetch/https
- [x] Implement token retrieval (from `gh auth token` or environment variable)
- [x] Implement GraphQL endpoint calls with proper headers
- [x] Implement REST endpoint calls for audit log
- [x] Update authentication check to validate token
- [x] Update all existing tests to work with new client
- [x] Test with real GitHub project

### Phase 12: Assignee Information (branch: phase12-assignee-info)

- [x] Update GraphQL query to fetch assignees for Issues, PRs, and DraftIssues
- [x] Add assignees to normalized item data structure
- [x] Update activity normalizer to include assignees in activity events
- [x] Update console formatter to display assignees
- [x] Update HTML formatter to display assignees
- [x] Update JSON output to include assignees
- [x] Add tests for assignee handling
- [x] Test with real project containing assigned items
