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
        const error = new Error(result.error || 'Analytics could not be loaded.');
        error.code = result.code || (response.status === 401 ? 'LOGIN_REQUIRED' : response.status === 403 ? 'ADMIN_REQUIRED' : '');
        throw error;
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

  const maxVisitors = Math.max(1, ...(data?.daily || []).map((item) => item.visitors));
  const maxTools = Math.max(1, ...(data?.popularTools || []).map((item) => item.opens));
  const accessMessage = errorCode === 'LOGIN_REQUIRED'
    ? (isBn ? 'Visitor Analytics দেখতে Admin অ্যাকাউন্টে লগইন করুন।' : 'Sign in with the administrator account to view visitor analytics.')
    : errorCode === 'ADMIN_REQUIRED'
      ? (isBn ? 'এই Analytics শুধু অনুমোদিত QuickToolBox Admin দেখতে পারবেন।' : 'Visitor analytics is available only to an approved QuickToolBox admin.')
      : errorCode === 'GA4_NOT_CONFIGURED'
        ? (isBn ? 'GA4 সংযোগ এখনো সম্পূর্ণ হয়নি। Preview Environment-এ প্রয়োজনীয় সেটআপ করুন।' : 'GA4 is not configured yet. Complete the Preview environment setup.')
        : error;

  return (
    <section className="jarvis-analytics" aria-labelledby="jarvis-analytics-title">
      <div className="jarvis-analytics-heading">
        <div>
          <span className="jarvis-eyebrow">REAL VISITOR DATA · GOOGLE ANALYTICS 4</span>
          <h2 id="jarvis-analytics-title">{isBn ? 'Visitor Analytics' : 'Visitor Analytics'}</h2>
          <p>{isBn ? 'প্রকৃত Visitor, দৈনিক ট্রেন্ড এবং জনপ্রিয় Tool-এর ব্যবহার।' : 'Actual visitors, daily trends, and your most-used tools.'}</p>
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
            <article><strong>{number(data.totals.visitors)}</strong><span>{isBn ? 'মোট Visitor' : 'Active visitors'}</span></article>
            <article><strong>{number(data.totals.pageViews)}</strong><span>{isBn ? 'Page Views' : 'Page views'}</span></article>
            <article><strong>{number(data.totals.sessions)}</strong><span>{isBn ? 'Sessions' : 'Sessions'}</span></article>
            <article><strong>{number(data.totals.toolOpens)}</strong><span>{isBn ? 'Tool Opens' : 'Tool opens'}</span></article>
          </div>

          <div className="jarvis-analytics-grid">
            <div className="jarvis-analytics-card">
              <div className="jarvis-analytics-card-head"><h3>{isBn ? 'প্রতিদিনের Visitor' : 'Daily visitors'}</h3><span>{isBn ? 'Active users' : 'Active users'}</span></div>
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
              <div className="jarvis-analytics-card-head"><h3>{isBn ? 'সবচেয়ে বেশি ব্যবহৃত Tool' : 'Most-used tools'}</h3><span>{isBn ? 'Tool Opens' : 'Tool opens'}</span></div>
              <div className="jarvis-analytics-tools">
                {data.popularTools.length ? data.popularTools.map((item) => (
                  <div className="jarvis-analytics-tool" key={item.path}>
                    <div><code>{item.path}</code><b>{number(item.opens)}</b></div>
                    <span><i style={{ width: Math.max(2, item.opens / maxTools * 100) + '%' }} /></span>
                  </div>
                )) : <p className="jarvis-analytics-muted">{isBn ? 'এখনো Tool Usage Data নেই।' : 'No tool usage data yet.'}</p>}
              </div>
            </div>
          </div>
          <p className="jarvis-analytics-foot">{isBn ? 'সময় অঞ্চল: GA4 Property Time Zone। কেবল Analytics Consent দেওয়া Visitor গণনায় অন্তর্ভুক্ত।' : 'Timezone: GA4 property timezone. Only visitors who consent to analytics are included.'}</p>
        </>
      )}
      {!data && !loading && !error && <p className="jarvis-analytics-muted">{isBn ? 'Analytics সেটআপ প্রয়োজন।' : 'Analytics setup is required.'}</p>}
    </section>
  );
}
