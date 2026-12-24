export async function consumeJarvisApprovalTicket({
  id,
  userId,
  headers,
  supabaseUrl,
  fetchImpl = fetch,
  now = new Date(),
}) {
  if (!id || !userId || !headers || !supabaseUrl || !(now instanceof Date) || !Number.isFinite(now.getTime())) return false;
  const timestamp = now.toISOString();
  const params = new URLSearchParams({
    id: `eq.${id}`,
    user_id: `eq.${userId}`,
    consumed_at: 'is.null',
    expires_at: `gt.${timestamp}`,
  });
  const response = await fetchImpl(`${supabaseUrl}/rest/v1/jarvis_approval_tickets?${params}`, {
    method: 'PATCH',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify({ consumed_at: timestamp }),
    cache: 'no-store',
  });
  if (!response.ok) return false;
  const rows = await response.json().catch(() => []);
  return Array.isArray(rows) && rows.length === 1;
}
