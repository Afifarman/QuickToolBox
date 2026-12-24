import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const MONITORED_PATHS = [
  '/',
  '/jarvis',
  '/student-tools',
  '/ai-platform',
  '/json-formatter',
  '/file-converter',
  '/qr-code',
  '/unit-converter',
];

function getSiteOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL;
  if (configured) return new URL(configured).origin;
  if (process.env.VERCEL_URL) return new URL('https://' + process.env.VERCEL_URL).origin;
  return 'https://quicktoolbox-bd.vercel.app';
}

export async function GET() {
  const origin = getSiteOrigin();
  const checkedAt = new Date().toISOString();
  const results = await Promise.all(MONITORED_PATHS.map(async (path) => {
    const started = Date.now();
    try {
      const response = await fetch(new URL(path, origin), {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
        headers: { Accept: 'text/html,application/xhtml+xml' },
      });
      return {
        path,
        status: response.status,
        ok: response.ok,
        latencyMs: Date.now() - started,
      };
    } catch {
      return { path, status: 0, ok: false, latencyMs: Date.now() - started, error: 'Request failed or timed out' };
    }
  }));

  const failed = results.filter((item) => !item.ok).length;
  const averageLatencyMs = Math.round(results.reduce((sum, item) => sum + item.latencyMs, 0) / results.length);

  return NextResponse.json({
    ok: failed === 0,
    status: failed === 0 ? 'healthy' : 'degraded',
    checkedAt,
    site: origin,
    summary: { total: results.length, healthy: results.length - failed, failed, averageLatencyMs },
    checks: results,
    policy: 'Read-only monitoring. No code, content, settings, or user data is changed.',
  }, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}
