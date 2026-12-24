import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MONITORED_PATHS,
  abortActiveMonitoringRequest,
  buildMonitorReport,
  checkMonitorRoutes,
  releaseMonitoringRequest,
  resolveMonitorOrigin,
} from '../lib/jarvis-monitoring.js';

test('Preview deployment URL takes precedence over configured production URL', () => {
  assert.equal(
    resolveMonitorOrigin({
      vercelUrl: 'quick-tool-preview.vercel.app',
      siteUrl: 'https://quicktoolbox-bd.vercel.app',
    }),
    'https://quick-tool-preview.vercel.app',
  );
});

test('monitor target rejects non-HTTP protocols and embedded credentials', () => {
  assert.throws(() => resolveMonitorOrigin({ siteUrl: 'javascript:alert(1)' }));
  assert.throws(() => resolveMonitorOrigin({ siteUrl: 'https://user:pass@example.com' }));
});

test('route checks classify HTTP errors and network failures', async () => {
  const results = await checkMonitorRoutes('https://preview.example', {
    paths: ['/ok', '/missing', '/offline'],
    fetchImpl: async (url) => {
      if (url.pathname === '/offline') throw new Error('network down');
      return { status: url.pathname === '/ok' ? 200 : 503, ok: url.pathname === '/ok' };
    },
  });
  assert.deepEqual(results.map((item) => item.ok), [true, false, false]);
  assert.equal(results[2].status, 0);
});

test('report summary handles healthy, degraded, and empty results', () => {
  const healthy = buildMonitorReport('https://preview.example', [
    { path: '/', ok: true, latencyMs: 10 },
    { path: '/jarvis', ok: true, latencyMs: 30 },
  ], '2026-12-24T00:00:00.000Z');
  assert.equal(healthy.status, 'healthy');
  assert.deepEqual(healthy.summary, { total: 2, healthy: 2, failed: 0, averageLatencyMs: 20 });

  const degraded = buildMonitorReport('https://preview.example', [
    { path: '/', ok: false, latencyMs: 12 },
  ]);
  assert.equal(degraded.status, 'degraded');
  assert.equal(degraded.summary.failed, 1);
  assert.equal(buildMonitorReport('https://preview.example', []).summary.averageLatencyMs, 0);
});

test('monitoring effect cleanup aborts and releases the request slot synchronously', () => {
  const controller = new AbortController();
  const requestRef = { current: controller };

  abortActiveMonitoringRequest(requestRef);

  assert.equal(controller.signal.aborted, true);
  assert.equal(requestRef.current, null);
});

test('a stale Strict Mode request cannot clear the replacement request lock', () => {
  const requestRef = { current: new AbortController() };
  const staleController = requestRef.current;
  abortActiveMonitoringRequest(requestRef);

  const replacementController = new AbortController();
  requestRef.current = replacementController;

  assert.equal(releaseMonitoringRequest(requestRef, staleController), false);
  assert.equal(requestRef.current, replacementController);
  assert.equal(releaseMonitoringRequest(requestRef, replacementController), true);
  assert.equal(requestRef.current, null);
});

test('monitoring route list remains non-empty', () => {
  assert.ok(MONITORED_PATHS.length > 0);
});
