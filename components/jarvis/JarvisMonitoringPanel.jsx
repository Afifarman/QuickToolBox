'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  abortActiveMonitoringRequest,
  releaseMonitoringRequest,
} from '../../lib/jarvis-monitoring.js';

export default function JarvisMonitoringPanel({ language = 'bn' }) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const requestRef = useRef(null);
  const isBn = language === 'bn';

  const refresh = useCallback(async () => {
    if (requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    setRefreshing(true);
    try {
      const response = await fetch('/api/jarvis/monitor', {
        cache: 'no-store',
        signal: controller.signal,
      });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) throw new Error(data.error || 'Monitoring request failed');
      setReport(data);
      setError('');
    } catch (err) {
      if (!controller.signal.aborted && err?.name !== 'AbortError') {
        setError(err?.message || 'Monitoring is temporarily unavailable.');
      }
    } finally {
      // An older aborted request must never clear a newer request's lock.
      if (releaseMonitoringRequest(requestRef, controller)) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = window.setInterval(refresh, 60000);
    return () => {
      window.clearInterval(interval);
      // Clear the lock synchronously before aborting. React Strict Mode runs the
      // next effect setup immediately and it must not inherit the old request.
      abortActiveMonitoringRequest(requestRef);
    };
  }, [refresh]);

  const statusText = loading
    ? (isBn ? 'পরীক্ষা চলছে' : 'Checking')
    : error && !report
      ? (isBn ? 'Monitoring পাওয়া যাচ্ছে না' : 'Monitoring unavailable')
      : report?.status === 'healthy'
        ? (isBn ? 'সব ঠিক আছে' : 'All systems operational')
        : (isBn ? 'সমস্যা পাওয়া গেছে' : 'Issues detected');

  return (
    <section className="jarvis-monitor" aria-labelledby="jarvis-monitor-title">
      <div className="jarvis-monitor-heading">
        <div>
          <span className="jarvis-eyebrow">AUTOMATED WEBSITE MONITOR</span>
          <h2 id="jarvis-monitor-title">Website Health Monitoring</h2>
          <p>{isBn ? 'এই Preview বা Production deployment-এর গুরুত্বপূর্ণ পেজগুলো প্রতি ৬০ সেকেন্ডে পরীক্ষা হয়।' : 'Key pages on this deployment are checked every 60 seconds while this dashboard is open.'}</p>
        </div>
        <button type="button" onClick={refresh} disabled={refreshing} className="jarvis-monitor-refresh">
          ↻ {refreshing ? (isBn ? 'পরীক্ষা চলছে' : 'Checking') : (isBn ? 'এখনই পরীক্ষা' : 'Check now')}
        </button>
      </div>

      <div className="jarvis-monitor-summary">
        <div className="jarvis-monitor-state">
          <span className={report?.status === 'healthy' ? 'jarvis-monitor-dot healthy' : 'jarvis-monitor-dot'} />
          <strong>{statusText}</strong>
          {report && <small>{report.summary.healthy}/{report.summary.total} {isBn ? 'পেজ সচল' : 'pages healthy'}</small>}
        </div>
        <div className="jarvis-monitor-metric"><b>{report?.summary.averageLatencyMs ?? '—'}<small> ms</small></b><span>{isBn ? 'গড় Response' : 'Average response'}</span></div>
        <div className="jarvis-monitor-metric"><b>{report?.summary.failed ?? '—'}</b><span>{isBn ? 'সমস্যাযুক্ত পেজ' : 'Failed pages'}</span></div>
      </div>

      {error && <p className="jarvis-monitor-error" role="alert">{isBn ? 'Monitoring ডেটা পাওয়া যায়নি:' : 'Could not load monitoring data:'} {error}</p>}
      <div className="jarvis-monitor-list">
        {(report?.checks || []).map((check) => (
          <div className="jarvis-monitor-row" key={check.path}>
            <span className={check.ok ? 'jarvis-monitor-dot healthy' : 'jarvis-monitor-dot'} />
            <code>{check.path}</code>
            <span className="jarvis-monitor-code">{check.status || 'ERR'}</span>
            <span className="jarvis-monitor-latency">{check.latencyMs} ms</span>
            <b className={check.ok ? 'is-healthy' : 'is-failed'}>{check.ok ? (isBn ? 'সচল' : 'Healthy') : (isBn ? 'সমস্যা' : 'Issue')}</b>
          </div>
        ))}
        {!report && !loading && !error && <p className="jarvis-monitor-empty">{isBn ? 'এখনো কোনো রিপোর্ট নেই।' : 'No report available yet.'}</p>}
      </div>
      <footer className="jarvis-monitor-footer">
        <span>{report?.checkedAt ? (isBn ? 'সর্বশেষ পরীক্ষা: ' : 'Last checked: ') + new Date(report.checkedAt).toLocaleString(isBn ? 'bn-BD' : 'en-US') : (isBn ? 'প্রথম পরীক্ষা চলছে…' : 'First check running…')}</span>
        <span>{isBn ? 'Read-only • কোনো পরিবর্তন করা হয় না' : 'Read-only • no changes are made'}</span>
      </footer>
    </section>
  );
}
