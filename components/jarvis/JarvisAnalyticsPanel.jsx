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
  const accessMessage = errorCode === 'LOGIN_REQUIRED'
    ? (isBn ? 'Visitor Analytics দেখতে Admin অ্যাকাউন্টে লগইন করুন।' : 'Sign in with the administrator account to view visitor analytics.')
    : errorCode === 'ADMIN_REQUIRED'
      ? (isBn ? 'এই Analytics শুধু অনুমোদিত QuickToolBox Admin দেখতে পারবেন।' : 'Visitor analytics is available only to an approved QuickToolBox admin.')
      : errorCode === 'VERCEL_ANALYTICS_NOT_CONFIGURED'
        ? (isBn ? 'Vercel Analytics চালু আছে। JARVIS-এর সঙ্গে নিরাপদ সংযোগ করতে Preview Environment-এ VERCEL_API_TOKEN যোগ করতে হবে।' : 'Vercel Analytics is enabled. Add VERCEL_API_TOKEN to the Preview environment to connect it securely to JARVIS.')
        : error;

  return (
    <section className="jarvis-analytics" aria-labelledby="jarvis-analytics-title">
      <div className="jarvis-analytics-heading">
        <div>
          <span className="jarvis-eyebrow">LIVE VISITOR DATA · VERCEL WEB ANALYTICS</span>
          <h2 id="jarvis-analytics-title">Visitor Analytics</h2>
          <p>{isBn ? 'প্রকৃত Unique Visitor ও Page View-এর পরিসংখ্যান।' : 'Verified unique visitors and page-view statistics.'}</p>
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
            <article><strong>{number(data.totals.visitors)}</strong><span>{isBn ? 'Unique Visitor' : 'Unique visitors'}</span></article>
            <article><strong>{number(data.totals.pageViews)}</strong><span>{isBn ? 'Page Views' : 'Page views'}</span></article>
          </div>
          <div className="jarvis-analytics-grid">
            <div className="jarvis-analytics-card">
              <div className="jarvis-analytics-card-head"><h3>{isBn ? 'প্রতিদিনের Page View' : 'Daily page views'}</h3><span>{isBn ? 'Vercel Analytics' : 'Vercel Analytics'}</span></div>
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
          <p className="jarvis-analytics-foot">{isBn ? 'Unique Visitor = নির্বাচিত সময়ের মধ্যে আলাদা visitor_id। Page View আলাদা গণনা।' : 'Unique visitors are distinct visitor_id values within the selected date range. Page views are counted separately.'}</p>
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
