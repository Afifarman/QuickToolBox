import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '../../../../lib/security/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VERCEL_ANALYTICS_URL = 'https://api.vercel.com/v1/query/web-analytics/visits/aggregate';
const REQUEST_TIMEOUT_MS = 8000;

function dateOnly(date) {
  return date.toISOString().slice(0, 10);
}

function buildAnalyticsUrl({ teamId, projectId, days }) {
  const end = new Date();
  const start = new Date(Date.UTC(
    end.getUTCFullYear(),
    end.getUTCMonth(),
    end.getUTCDate() - (days - 1),
  ));
  const url = new URL(VERCEL_ANALYTICS_URL);
  url.searchParams.set('teamId', teamId);
  url.searchParams.set('projectId', projectId);
  url.searchParams.set('since', dateOnly(start));
  url.searchParams.set('until', dateOnly(end));
  url.searchParams.set('by', 'day');
  return url;
}

function normalizeDailyRows(data) {
  if (!Array.isArray(data)) {
    throw new Error('Vercel Analytics returned an unexpected response.');
  }

  return data.map((row) => {
    const date = String(row.timestamp || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new Error('Vercel Analytics returned a row without a valid date.');
    }

    return {
      date,
      label: date.slice(5),
      visitors: Number.isFinite(Number(row.visitors)) ? Number(row.visitors) : 0,
      pageViews: Number.isFinite(Number(row.pageviews)) ? Number(row.pageviews) : 0,
    };
  }).sort((a, b) => a.date.localeCompare(b.date));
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

  const token = process.env.VERCEL_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_ORG_ID || process.env.VERCEL_TEAM_ID;
  if (!token || !projectId || !teamId) {
    return NextResponse.json({
      configured: false,
      source: 'vercel-web-analytics',
      code: 'VERCEL_ANALYTICS_NOT_CONFIGURED',
      error: 'Vercel Web Analytics is enabled, but its server-side read-only connection is not configured for this Preview environment.',
      requiredEnvironment: ['VERCEL_TOKEN'],
    }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }

  const requestedDays = Number(new URL(request.url).searchParams.get('days') || 30);
  const days = requestedDays === 7 ? 7 : 30;

  try {
    const response = await fetch(buildAnalyticsUrl({ teamId, projectId, days }), {
      method: 'GET',
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      const status = response.status;
      const code = status === 401 || status === 403
        ? 'VERCEL_TOKEN_PERMISSION_ERROR'
        : status === 402
          ? 'VERCEL_ANALYTICS_PLAN_LIMIT'
          : 'VERCEL_ANALYTICS_QUERY_FAILED';
      return NextResponse.json({
        error: status === 401 || status === 403
          ? 'The Vercel token is invalid or does not have permission to read this project’s Web Analytics.'
          : status === 402
            ? 'The requested Web Analytics reporting range is not available on the current Vercel plan.'
            : 'Vercel Web Analytics could not complete the report request.',
        code,
      }, { status: status === 401 || status === 403 ? 503 : 502, headers: { 'Cache-Control': 'no-store' } });
    }

    const daily = normalizeDailyRows(payload.data || []);
    const totals = daily.reduce((sum, row) => ({
      visitorDays: sum.visitorDays + row.visitors,
      pageViews: sum.pageViews + row.pageViews,
    }), { visitorDays: 0, pageViews: 0 });

    return NextResponse.json({
      configured: true,
      source: 'vercel-web-analytics',
      rangeDays: days,
      generatedAt: new Date().toISOString(),
      totals,
      daily,
      visitorMetric: 'daily unique visitors',
      note: 'Vercel visitor identifiers reset daily for privacy. Visitor-days is the sum of each day’s unique visitors, not deduplicated people across the full date range.',
    }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return NextResponse.json({
      error: timedOut
        ? 'Vercel Analytics did not respond in time. Please refresh and try again.'
        : 'Could not load the Vercel Web Analytics report. Check the Preview connection and try again.',
      code: timedOut ? 'VERCEL_ANALYTICS_TIMEOUT' : 'VERCEL_ANALYTICS_QUERY_FAILED',
    }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
