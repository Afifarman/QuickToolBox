import { NextResponse } from 'next/server';
import { buildMonitorReport, checkMonitorRoutes, resolveMonitorOrigin } from '../../../../lib/jarvis-monitoring.js';

export const dynamic = 'force-dynamic';

export async function GET() {
  let origin;
  try {
    // VERCEL_URL is deployment-specific, so Preview checks itself rather than Production.
    origin = resolveMonitorOrigin({
      vercelUrl: process.env.VERCEL_URL,
      siteUrl: process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Monitoring target is not configured with a valid HTTP(S) URL.' },
      { status: 500, headers: { 'Cache-Control': 'no-store, max-age=0' } },
    );
  }

  const checks = await checkMonitorRoutes(origin);
  const report = buildMonitorReport(origin, checks);
  return NextResponse.json(
    { ok: report.summary.failed === 0, ...report },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } },
  );
}
