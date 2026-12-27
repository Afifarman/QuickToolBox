import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../../lib/security/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VERCEL_QUERY_URL = 'https://api.vercel.com/v2/observability/query';
const METRIC = 'vercel.analytics_pageview.count';
const VISITOR_AGGREGATION = 'unique/visitor_id';
const REQUEST_TIMEOUT_MS = 8000;

function queryBody({ ownerId, projectId, startTime, endTime, aggregation, granularity }) {
  return {
    metric: METRIC,
    ...(aggregation ? { aggregation } : {}),
    scope: { type: 'project', ownerId, projectIds: [projectId] },
    startTime,
    endTime,
    ...(granularity ? { granularity } : {}),
    limit: 40,
  };
}

async function runVercelQuery({ token, teamId, body }) {
  const url = new URL(VERCEL_QUERY_URL);
  url.searchParams.set('teamId', teamId);
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload.error?.message || payload.message;
    throw new Error(message || 'Vercel Analytics query failed.');
  }
  return payload.result || payload;
}

function totalFrom(summary, key) {
  const row = Array.isArray(summary) ? summary[0] : summary;
  const value = row && Object.values(row)[0];
  return Number.isFinite(Number(value)) ? Number(value) : 0;
}

export async function GET(request) {
  const { user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Sign in is required to view website analytics.', code: 'LOGIN_REQUIRED' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const admins = String(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  if (!user.email || !admins.includes(user.email.toLowerCase())) {
    return NextResponse.json(
      { error: 'Only the configured QuickToolBox administrator can view visitor analytics.', code: 'ADMIN_REQUIRED' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const token = process.env.VERCEL_API_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_ORG_ID || process.env.VERCEL_TEAM_ID;
  if (!token || !projectId || !teamId) {
    return NextResponse.json({
      configured: false,
      source: 'vercel-web-analytics',
      code: 'VERCEL_ANALYTICS_NOT_CONFIGURED',
      error: 'Vercel Analytics is enabled, but the read-only Vercel API connection is not configured for this environment.',
      requiredEnvironment: ['VERCEL_API_TOKEN'],
    }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }

  const requestedDays = Number(new URL(request.url).searchParams.get('days') || 30);
  const days = requestedDays === 7 ? 7 : 30;
  const end = new Date();
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate() - (days - 1)));
  const startTime = start.toISOString();
  const endTime = end.toISOString();

  try {
    const common = { ownerId: teamId, projectId, startTime, endTime };
    const [dailyReport, visitorReport] = await Promise.all([
      runVercelQuery({
        token,
        teamId,
        body: queryBody({ ...common, granularity: { hours: 24 } }),
      }),
      runVercelQuery({
        token,
        teamId,
        body: queryBody({ ...common, aggregation: VISITOR_AGGREGATION }),
      }),
    ]);

    const daily = (dailyReport.data || []).map((row) => {
      const date = String(row.timestamp || '').slice(0, 10);
      const value = Object.entries(row).find(([key]) => key !== 'timestamp')?.[1];
      return {
        date,
        label: date.slice(5),
        pageViews: Number(value || 0),
      };
    });

    return NextResponse.json({
      configured: true,
      source: 'vercel-web-analytics',
      rangeDays: days,
      generatedAt: new Date().toISOString(),
      totals: {
        visitors: totalFrom(visitorReport.summary, 'visitors'),
        pageViews: totalFrom(dailyReport.summary, 'pageViews'),
      },
      daily,
      visitorMetric: 'unique visitor_id',
      note: 'Visitor count is the unique visitor_id aggregation from Vercel Web Analytics. Page views are a separate metric.',
    }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return NextResponse.json({
      error: timedOut
        ? 'Vercel Analytics did not respond in time. Please refresh and try again.'
        : (error instanceof Error ? error.message : 'Could not load Vercel Analytics reports.'),
      code: timedOut ? 'VERCEL_ANALYTICS_TIMEOUT' : 'VERCEL_ANALYTICS_QUERY_FAILED',
    }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
