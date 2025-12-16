# gh-project-report

A CLI tool to query GitHub Projects (v2) and generate reports of recent activity.

## Prerequisites

- Node.js 18+
- [GitHub CLI](https://cli.github.com/) (`gh`) installed and authenticated

## Installation

```bash
npm install
npm link  # Makes gh-project-report available globally
```

## Usage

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

# Full mode (includes comments, assignments, labels)
gh-project-report <project> --full

# Limit items for large projects
gh-project-report <project> --limit 50
```

## Options

| Option | Description |
|--------|-------------|
| `--org <org>` | Organization name (use with --project) |
| `--user <user>` | User name (use with --project) |
| `--project <number>` | Project number (use with --org or --user) |
| `--format <format>` | Output format: console, json, html (default: console) |
| `--since <date>` | Start date for activity range (YYYY-MM-DD, default: 7 days ago) |
| `--until <date>` | End date for activity range (YYYY-MM-DD, default: today) |
| `--full` | Include comments, assignments, and label changes from linked issues/PRs |
| `--limit <count>` | Maximum number of items to process (for large projects) |

## Activity Types

**Default mode tracks:**
- Items added to project
- Items removed/archived
- Status field changes
- Custom field updates
- Item title/body edits

**Full mode (--full) adds:**
- Comments added to items
- Assignment changes
- Labels added/removed

## Output Formats

### Console (default)

```
Project: My Project Board
Activity: Dec 9 - Dec 16, 2024

ITEM CHANGES
----------------------------------------
Dec 15  @alice   Status: Todo -> In Progress
                 Fix login bug (#42)

Dec 14  @bob     Added to project
                 Add dark mode support (#87)

PROJECT CHANGES (from audit log)
----------------------------------------
Dec 12  @admin   Field created: "Sprint"

3 item changes, 1 project change
```

### JSON

Outputs the complete data structure for piping to `jq` or other tools.

### HTML

Generates a standalone HTML file with inline CSS, collapsible sections, and clickable links to GitHub.

## Development

```bash
# Run tests
npm test

# Run CLI locally
node bin/gh-project-report.js --help
```

## License

MIT
