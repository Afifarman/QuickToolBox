export const MONITORED_PATHS = [
  '/',
  '/jarvis',
  '/student-tools',
  '/ai-platform',
  '/json-formatter',
  '/file-converter',
  '/qr-code',
  '/unit-converter',
];

export function resolveMonitorOrigin({
  vercelUrl,
  siteUrl,
  fallbackUrl = 'https://quicktoolbox-bd.vercel.app',
} = {}) {
  const deploymentUrl = vercelUrl
    ? (/^https?:\/\//i.test(vercelUrl) ? vercelUrl : `https://${vercelUrl}`)
    : null;
  const candidate = deploymentUrl || siteUrl || fallbackUrl;
  const parsed = new URL(candidate);
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new Error('Monitoring target must be a valid HTTP(S) URL without credentials.');
  }
  return parsed.origin;
}

export async function checkMonitorRoutes(origin, {
  fetchImpl = fetch,
  timeoutMs = 10000,
  paths = MONITORED_PATHS,
} = {}) {
  return Promise.all(paths.map(async (path) => {
    const started = Date.now();
    try {
      const response = await fetchImpl(new URL(path, origin), {
        method: 'GET',
        redirect: 'follow',
        cache: 'no-store',
        signal: AbortSignal.timeout(timeoutMs),
        headers: { Accept: 'text/html,application/xhtml+xml' },
      });
      return { path, status: response.status, ok: response.ok, latencyMs: Date.now() - started };
    } catch (error) {
      return {
        path,
        status: 0,
        ok: false,
        latencyMs: Date.now() - started,
        error: error instanceof Error ? error.message.slice(0, 180) : 'Request failed',
      };
    }
  }));
}

export function abortActiveMonitoringRequest(requestRef) {
  const activeController = requestRef.current;
  if (!activeController) return;
  // Release the slot synchronously: React Strict Mode immediately re-runs effects
  // after cleanup, so the replacement effect must be able to start a fresh request.
  requestRef.current = null;
  activeController.abort();
}

export function releaseMonitoringRequest(requestRef, controller) {
  if (requestRef.current !== controller) return false;
  requestRef.current = null;
  return true;
}

export function buildMonitorReport(site, checks, checkedAt = new Date().toISOString()) {
  const failed = checks.filter((item) => !item.ok).length;
  const totalLatency = checks.reduce((sum, item) => sum + item.latencyMs, 0);
  return {
    site,
    checkedAt,
    status: failed ? 'degraded' : 'healthy',
    summary: {
      total: checks.length,
      healthy: checks.length - failed,
      failed,
      averageLatencyMs: checks.length ? Math.round(totalLatency / checks.length) : 0,
    },
    checks,
    policy: 'Read-only monitoring. No code, content, settings, or user data is changed.',
  };
}
