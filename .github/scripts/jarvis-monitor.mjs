import { writeFile } from 'node:fs/promises';
import { buildMonitorReport, checkMonitorRoutes, resolveMonitorOrigin } from '../../lib/jarvis-monitoring.js';

const site = resolveMonitorOrigin({ siteUrl: process.env.SITE_URL });
const checks = await checkMonitorRoutes(site);
const report = buildMonitorReport(site, checks);

await writeFile('jarvis-monitor-report.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));

if (report.summary.failed) {
  console.error('Website monitoring detected failed routes:', checks.filter((item) => !item.ok).map((item) => item.path).join(', '));
  process.exitCode = 1;
}
