'use client';

import { useCallback, useEffect, useState } from 'react';

const number = (value) => new Intl.NumberFormat('en-US').format(Number(value || 0));

export default function JarvisAnalyticsPanel({ language = 'bn' }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState(30);
  const isBn = language === 'bn';

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/jarvis/analytics?days=' + range, { cache: 'no-store' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const err = new Error(result.error || 'Analytics could not be loaded.');
        err.code = result.code || (response.status === 401 ? 'LOGIN_REQUIRED' : response.status === 403 ? 'ADMIN_REQUIRED' : '');
        throw err;
      }
      setData(result);
      setError('');
      setErrorCode('');
    } catch (err) {
      setError(err?.message || 'Analytics is unavailable.');
      setErrorCode(err?.code || '');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => { refresh(); }, [refresh]);

  const maxPageViews = Math.max(1, ...(data?.daily || []).map((item) => item.pageViews));
  const maxVisitors = Math.max(1, ...(data?.daily || []).map((item) => item.visitors));
  const accessMessage = errorCode === 'LOGIN_REQUIRED'
    ? (isBn ? 'Visitor Analytics দেখতে Admin অ্যাকাউন্টে লগইন করুন।' : 'Sign in with the administrator account to view visitor analytics.')
    : errorCode === 'ADMIN_REQUIRED'
      ? (isBn ? 'এই Analytics শুধু অনুমোদিত QuickToolBox Admin দেখতে পারবেন।' : 'Visitor analytics is available only to an approved QuickToolBox admin.')
      : errorCode === 'VERCEL_ANALYTICS_NOT_CONFIGURED'
        ? (isBn ? 'Vercel Web Analytics চালু আছে। JARVIS-এর সঙ্গে সংযোগ করতে Vercel-এর Preview Environment-এ Sensitive VERCEL_TOKEN যোগ করতে হবে।' : 'Vercel Web Analytics is enabled. Add a sensitive VERCEL_TOKEN to the Vercel Preview environment to connect JARVIS.')
        : errorCode === 'VERCEL_TOKEN_PERMISSION_ERROR'
          ? (isBn ? 'VERCEL_TOKEN যাচাই হয়নি অথবা Analytics পড়ার অনুমতি নেই। Token-এর read access ও Project access পরীক্ষা করুন।' : 'VERCEL_TOKEN is invalid or lacks permission to read this project’s Web Analytics.')
          : errorCode === 'VERCEL_ANALYTICS_PLAN_LIMIT'
            ? (isBn ? 'বর্তমান Vercel Plan-এ নির্বাচিত সময়ের Analytics পাওয়া যাচ্ছে না।' : 'The selected analytics range is not available on the current Vercel plan.')
            : error;

  return (
    <section className="jarvis-analytics" aria-labelledby="jarvis-analytics-title">
      <div className="jarvis-analytics-heading">
        <div>
          <span className="jarvis-eyebrow">LIVE VISITOR DATA · VERCEL WEB ANALYTICS</span>
          <h2 id="jarvis-analytics-title">Visitor Analytics</h2>
          <p>{isBn ? 'প্রতিদিনের Unique Visitor ও Page View-এর পরিসংখ্যান।' : 'Daily unique visitors and page-view statistics.'}</p>
        </div>
        <div className="jarvis-analytics-actions">
          <select aria-label={isBn ? 'তারিখের পরিসর' : 'Date range'} value={range} onChange={(event) => setRange(Number(event.target.value))}>
            <option value="7">{isBn ? 'গত ৭ দিন' : 'Last 7 days'}</option>
            <option value="30">{isBn ? 'গত ৩০ দিন' : 'Last 30 days'}</option>
          </select>
          <button type="button" onClick={refresh} disabled={loading}>{isBn ? 'Refresh' : 'Refresh'}</button>
        </div>
      </div>

      {error && <div className="jarvis-analytics-notice" role="status">{accessMessage}</div>}
      {loading && !data && <p className="jarvis-analytics-muted">{isBn ? 'Analytics লোড হচ্ছে…' : 'Loading analytics…'}</p>}
      {data && (
        <>
          <div className="jarvis-analytics-metrics">
            <article><strong>{number(data.totals.visitorDays)}</strong><span>{isBn ? 'Visitor-days (দৈনিক Unique Visitor-এর যোগফল)' : 'Visitor-days (sum of daily unique visitors)'}</span></article>
            <article><strong>{number(data.totals.pageViews)}</strong><span>{isBn ? 'মোট Page Views' : 'Total page views'}</span></article>
          </div>
          <div className="jarvis-analytics-grid">
            <div className="jarvis-analytics-card">
              <div className="jarvis-analytics-card-head"><h3>{isBn ? 'প্রতিদিনের Unique Visitor' : 'Daily unique visitors'}</h3><span>{isBn ? 'Vercel Analytics' : 'Vercel Analytics'}</span></div>
              <div className="jarvis-analytics-bars">
                {data.daily.map((item) => (
                  <div className="jarvis-analytics-bar-col" key={item.date} title={item.date + ': ' + item.visitors}>
                    <b>{item.visitors ? number(item.visitors) : ''}</b>
                    <div className="jarvis-analytics-bar-track"><i style={{ height: Math.max(3, item.visitors / maxVisitors * 100) + '%' }} /></div>
                    <small>{item.label}</small>
                  </div>
                ))}
              </div>
            </div>
            <div className="jarvis-analytics-card">
              <div className="jarvis-analytics-card-head"><h3>{isBn ? 'প্রতিদিনের Page Views' : 'Daily page views'}</h3><span>{isBn ? 'Vercel Analytics' : 'Vercel Analytics'}</span></div>
              <div className="jarvis-analytics-bars">
                {data.daily.map((item) => (
                  <div className="jarvis-analytics-bar-col" key={item.date} title={item.date + ': ' + item.pageViews}>
                    <b>{item.pageViews ? number(item.pageViews) : ''}</b>
                    <div className="jarvis-analytics-bar-track"><i style={{ height: Math.max(3, item.pageViews / maxPageViews * 100) + '%' }} /></div>
                    <small>{item.label}</small>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="jarvis-analytics-foot">{isBn ? 'গোপনীয়তার জন্য Vercel-এর visitor ID প্রতিদিন reset হয়। তাই Visitor-days হলো প্রতিদিনের Unique Visitor-এর যোগফল; পুরো সময়জুড়ে আলাদা ব্যক্তির সংখ্যা নয়।' : 'Vercel resets visitor identifiers daily for privacy. Visitor-days is the sum of daily unique visitors, not a cross-day count of distinct people.'}</p>
        </>
      )}
      {!data && !loading && !error && <p className="jarvis-analytics-muted">{isBn ? 'Analytics সংযোগ প্রয়োজন।' : 'Analytics connection required.'}</p>}
      <p className="jarvis-analytics-foot">
        <a href="https://vercel.com/armanarif852-2879s-projects/quick-tool-box/analytics" target="_blank" rel="noreferrer">
          {isBn ? 'Vercel Analytics Dashboard খুলুন' : 'Open Vercel Analytics dashboard'}
        </a>
      </p>
    </section>
  );
}
