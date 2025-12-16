import { program } from 'commander';

export function run() {
  program
    .name('gh-project-report')
    .description('CLI tool to query GitHub Projects (v2) and generate reports of recent activity')
    .version('1.0.0')
    .argument('[url]', 'GitHub Project URL')
    .option('--org <org>', 'Organization name')
    .option('--user <user>', 'User name')
    .option('--project <number>', 'Project number')
    .option('--format <format>', 'Output format: console, json, html', 'console')
    .option('--since <date>', 'Start date (YYYY-MM-DD)')
    .option('--until <date>', 'End date (YYYY-MM-DD)')
    .option('--full', 'Include comments, assignments, and label changes')
    .action((url, options) => {
      console.log('gh-project-report');
      console.log('URL:', url);
      console.log('Options:', options);
    });

  program.parse();
}
