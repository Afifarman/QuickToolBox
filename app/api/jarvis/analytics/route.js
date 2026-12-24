import { NextResponse } from 'next/server';
import { createSign } from 'node:crypto';
import { getAuthenticatedUser } from '../../../../lib/security/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const GA_SCOPE = 'https://www.googleapis.com/auth/analytics.readonly';
let cachedToken = null;

function base64url(value) {
  return Buffer.from(value).toString('base64url');
}

async function getAccessToken() {
  const email = process.env.GA4_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GA4_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, '\n');
  if (!email || !privateKey) throw new Error('GA4 service account credentials are not configured.');
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60000) return cachedToken.value;

  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64url(JSON.stringify({
    iss: email,
    scope: GA_SCOPE,
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = header + '.' + claim;
  const signer = createSign('RSA-SHA256');
  signer.update(unsigned);
  signer.end();
  const assertion = unsigned + '.' + signer.sign(privateKey).toString('base64url');

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
    cache: 'no-store',
  });
  const token = await response.json().catch(() => ({}));
  if (!response.ok || !token.access_token) throw new Error('Google Analytics authorization failed.');
  cachedToken = { value: token.access_token, expiresAt: Date.now() + Number(token.expires_in || 3600) * 1000 };
  return cachedToken.value;
}

async function runReport(propertyId, token, body) {
  const response = await fetch('https://analyticsdata.googleapis.com/v1beta/properties/' + encodeURIComponent(propertyId) + ':runReport', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error?.message || 'Google Analytics report request failed.');
  return result;
}

function metric(row, index) {
  return Number(row.metricValues?.[index]?.value || 0);
}

export async function GET(request) {
  const { user } = await getAuthenticatedUser();
  if (!user) return NextResponse.json({ error: 'Sign in is required to view website analytics.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });

  const admins = String(process.env.ADMIN_EMAILS || '').split(',').map((value) => value.trim().toLowerCase()).filter(Boolean);
  if (!user.email || !admins.includes(user.email.toLowerCase())) {
    return NextResponse.json({ error: 'Only the configured QuickToolBox administrator can view visitor analytics.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  const propertyId = String(process.env.GA4_PROPERTY_ID || '').replace(/^properties\//, '');
  if (!/^\d+$/.test(propertyId) || !process.env.GA4_SERVICE_ACCOUNT_EMAIL || !process.env.GA4_SERVICE_ACCOUNT_PRIVATE_KEY) {
    return NextResponse.json({
      configured: false,
      error: 'GA4 is not connected yet. Configure GA4_PROPERTY_ID, GA4_SERVICE_ACCOUNT_EMAIL and GA4_SERVICE_ACCOUNT_PRIVATE_KEY, and grant the service account Viewer access to the GA4 property.',
    }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }

  const requestedDays = Number(new URL(request.url).searchParams.get('days') || 30);
  const days = requestedDays === 7 ? 7 : 30;

  try {
    const token = await getAccessToken();
    const dateRange = [{ startDate: (days - 1) + 'daysAgo', endDate: 'today' }];
    const [dailyReport, totalsReport, toolsReport] = await Promise.all([
      runReport(propertyId, token, {
        dateRanges: dateRange,
        dimensions: [{ name: 'date' }],
        metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }, { name: 'sessions' }],
        orderBys: [{ dimension: { dimensionName: 'date' }, desc: false }],
        limit: 30,
      }),
      runReport(propertyId, token, {
        dateRanges: dateRange,
        metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }, { name: 'sessions' }],
      }),
      runReport(propertyId, token, {
        dateRanges: dateRange,
        dimensions: [{ name: 'pagePath' }],
        metrics: [{ name: 'eventCount' }],
        dimensionFilter: {
          filter: { fieldName: 'eventName', stringFilter: { matchType: 'EXACT', value: 'tool_open' } },
        },
        orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }],
        limit: 10,
      }),
    ]);

    const daily = (dailyReport.rows || []).map((row) => {
      const rawDate = row.dimensionValues?.[0]?.value || '';
      const date = rawDate.length === 8 ? rawDate.slice(0, 4) + '-' + rawDate.slice(4, 6) + '-' + rawDate.slice(6, 8) : rawDate;
      return {
        date,
        label: date.slice(5),
        visitors: metric(row, 0),
        pageViews: metric(row, 1),
        sessions: metric(row, 2),
      };
    });

    const totalRow = totalsReport.rows?.[0];
    const totals = {
      visitors: metric(totalRow || {}, 0),
      pageViews: metric(totalRow || {}, 1),
      sessions: metric(totalRow || {}, 2),
    };

    const popularTools = (toolsReport.rows || []).map((row) => ({
      path: row.dimensionValues?.[0]?.value || 'Unknown',
      opens: metric(row, 0),
    })).filter((row) => row.path && row.path !== '/' && !['/jarvis', '/login', '/dashboard'].includes(row.path));

    return NextResponse.json({
      configured: true,
      rangeDays: days,
      generatedAt: new Date().toISOString(),
      totals: { ...totals, toolOpens: popularTools.reduce((sum, item) => sum + item.opens, 0) },
      daily,
      popularTools,
    }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Could not load Google Analytics reports.',
    }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
