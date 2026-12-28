/**
 * Free-first provider selection policy. This module only reports a route;
 * provider calls remain in their existing server-side adapters.
 *
 * No paid gateway is selected here. Local inference is opt-in and requires an
 * explicitly configured private endpoint. Gemini is opt-in and may have
 * provider quotas/terms; availability does not imply zero cost.
 */
export function selectJarvisModelRoute(env = process.env) {
  const preference = String(env.JARVIS_MODEL_PROVIDER || 'none').trim().toLowerCase();
  if (preference === 'local') {
    const endpoint = String(env.JARVIS_LOCAL_MODEL_URL || '').trim();
    if (!endpoint) return { provider: null, available: false, reason: 'local_endpoint_not_configured' };
    try {
      const parsed = new URL(endpoint);
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
        return { provider: null, available: false, reason: 'invalid_local_endpoint' };
      }
      return { provider: 'local', available: true, endpoint: parsed.origin, cost: 'owner_hosted_compute' };
    } catch {
      return { provider: null, available: false, reason: 'invalid_local_endpoint' };
    }
  }
  if (preference === 'gemini') {
    const configured = Boolean(
      env.GEMINI_API_KEY || env.GOOGLE_GENERATIVE_AI_API_KEY || env.GOOGLE_API_KEY
    );
    return configured
      ? { provider: 'gemini', available: true, cost: 'provider_free_tier_or_paid_quota_check_required' }
      : { provider: null, available: false, reason: 'gemini_key_not_configured' };
  }
  return { provider: null, available: false, reason: 'no_provider_opted_in' };
}
