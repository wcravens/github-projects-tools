import { program } from 'commander';
import { isAuthenticated } from './github/client.js';
import { parseProjectUrl, parseProjectOptions, fetchProject, fetchProjectItems } from './github/project.js';
import { fetchAuditLog } from './github/audit.js';
import { fetchAllTimelines } from './github/timeline.js';
import {
  transformItemsToActivities,
  transformAuditToActivities,
  mergeActivities,
  deduplicateActivities,
  buildActivityReport
} from './activity/normalizer.js';
import { formatConsole } from './formatters/console.js';
import { formatJson } from './formatters/json.js';
import { formatHtml } from './formatters/html.js';

export function run() {
  program
    .name('gh-project-report')
    .description('CLI tool to query GitHub Projects (v2) and generate reports of recent activity.\n\nExamples:\n  gh-project-report https://github.com/orgs/myorg/projects/5\n  gh-project-report --org myorg --project 5\n  gh-project-report --org myorg --project 5 --format json\n  gh-project-report --org myorg --project 5 --since 2024-12-01 --until 2024-12-15')
    .version('1.0.0')
    .argument('[url]', 'GitHub Project URL (e.g., https://github.com/orgs/myorg/projects/5)')
    .option('--org <org>', 'Organization name (use with --project)')
    .option('--user <user>', 'User name (use with --project)')
    .option('--project <number>', 'Project number (use with --org or --user)')
    .option('--format <format>', 'Output format: console, json, html (default: console)', 'console')
    .option('--since <date>', 'Start date for activity range (YYYY-MM-DD, default: 7 days ago)')
    .option('--until <date>', 'End date for activity range (YYYY-MM-DD, default: today)')
    .option('--full', 'Include comments, assignments, and label changes from linked issues/PRs')
    .option('--limit <count>', 'Maximum number of items to process (for large projects)', parseInt)
    .action((url, options) => {
      if (!isAuthenticated()) {
        console.error('Error: Not authenticated with GitHub CLI.');
        console.error('Run `gh auth login` first.');
        process.exit(1);
      }

      // Validate options
      if (!url && !options.org && !options.user) {
        console.error('Error: Please provide a project URL or use --org/--user with --project.');
        console.error('Run `gh-project-report --help` for usage information.');
        process.exit(1);
      }

      if ((options.org || options.user) && !options.project) {
        console.error('Error: --project is required when using --org or --user.');
        process.exit(1);
      }

      if (options.format && !['console', 'json', 'html'].includes(options.format)) {
        console.error(`Error: Invalid format "${options.format}". Use: console, json, or html.`);
        process.exit(1);
      }

      // Parse project identifier
      let projectId = url ? parseProjectUrl(url) : parseProjectOptions(options);
      if (!projectId) {
        console.error('Error: Invalid project URL or options.');
        console.error('Expected URL format: https://github.com/orgs/{org}/projects/{number}');
        console.error('                  or: https://github.com/users/{user}/projects/{number}');
        process.exit(1);
      }

      // Compute date range
      const now = new Date();
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const since = options.since ? new Date(options.since).toISOString() : sevenDaysAgo.toISOString();
      const until = options.until ? new Date(options.until + 'T23:59:59').toISOString() : now.toISOString();
      const dateRange = { since, until };

      try {
        // Fetch project metadata
        const project = fetchProject(projectId);

        // Fetch project items
        let items = fetchProjectItems(project.id, dateRange);

        // Apply limit if specified
        if (options.limit && items.length > options.limit) {
          items = items.slice(0, options.limit);
        }

        // Fetch audit log for org projects
        let auditEvents = [];
        if (projectId.type === 'org') {
          auditEvents = fetchAuditLog(projectId.owner, dateRange);
        }

        // Transform to activities
        let itemActivities = transformItemsToActivities(items);
        let auditActivities = transformAuditToActivities(auditEvents);

        // Fetch timeline events for --full mode
        if (options.full) {
          const timelineEvents = fetchAllTimelines(items, dateRange);
          itemActivities = [...itemActivities, ...timelineEvents];
        }

        // Merge, deduplicate, and build report
        const merged = mergeActivities(itemActivities, auditActivities);
        const activities = deduplicateActivities(merged);
        const report = buildActivityReport(project, dateRange, activities);

        // Format and output
        let output;
        switch (options.format) {
          case 'json':
            output = formatJson(report);
            break;
          case 'html':
            output = formatHtml(report);
            break;
          default:
            output = formatConsole(report);
        }

        console.log(output);
      } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
      }
    });

  program.parse();
}
