import { writeFile } from 'node:fs/promises';

const site = (process.env.SITE_URL || 'https://quicktoolbox-bd.vercel.app').replace(/\/$/, '');
const paths = [
  '/',
  '/jarvis',
  '/student-tools',
  '/ai-platform',
  '/json-formatter',
  '/file-converter',
  '/qr-code',
  '/unit-converter',
];

const checks = await Promise.all(paths.map(async (path) => {
  const started = Date.now();
  try {
    const response = await fetch(new URL(path, site), {
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
      headers: { Accept: 'text/html,application/xhtml+xml' },
    });
    return { path, status: response.status, ok: response.ok, latencyMs: Date.now() - started };
  } catch (error) {
    return {
      path,
      status: 0,
      ok: false,
      latencyMs: Date.now() - started,
      error: error instanceof Error ? error.message.slice(0, 180) : 'Request failed',
    };
  }
}));

const failed = checks.filter((item) => !item.ok);
const report = {
  site,
  checkedAt: new Date().toISOString(),
  status: failed.length ? 'degraded' : 'healthy',
  summary: { total: checks.length, healthy: checks.length - failed.length, failed: failed.length },
  checks,
  policy: 'Read-only. This workflow never changes application code or production data.',
};

await writeFile('jarvis-monitor-report.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
if (failed.length) {
  console.error('Website monitoring detected failed routes:', failed.map((item) => item.path).join(', '));
  process.exitCode = 1;
}
