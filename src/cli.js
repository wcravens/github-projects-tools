import { program } from 'commander';
import { isAuthenticated } from './github/client.js';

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

      console.log('gh-project-report');
      console.log('URL:', url);
      console.log('Options:', options);
    });

  program.parse();
}
