import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { SUPABASE_URL } from '../../../../lib/supabase/config';
import { getAuthenticatedUser } from '../../../../lib/security/auth';
import { fingerprintJarvisAction, normalizeJarvisAction, signJarvisApproval, verifyJarvisApproval, JARVIS_APPROVAL_TTL_MS } from '../../../../lib/jarvis-permissions';

export const runtime = 'nodejs';

function jsonError(message, status) {
  return NextResponse.json({ ok:false, error:message }, { status, headers:{ 'Cache-Control':'no-store' } });
}

function hasSameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try { return new URL(origin).origin === request.nextUrl.origin; } catch { return false; }
}

function serviceHeaders() {
  // Vercel's Supabase integration can expose the service key under its
  // generated, project-prefixed name. Accept that server-only variable too.
  // Never read a NEXT_PUBLIC_* key for privileged database access.
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_TEAL_PRISM_SUPABASE_SERVICE_ROLE_KEY;
  if (!key || key.length < 20) return null;
  return { apikey:key, Authorization:`Bearer ${key}`, 'Content-Type':'application/json' };
}

async function saveTicket(row, headers) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/jarvis_approval_tickets`, {
    method:'POST', headers:{ ...headers, Prefer:'return=minimal' }, body:JSON.stringify(row), cache:'no-store',
  });
  return response.ok;
}

async function consumeTicket(id, userId, headers) {
  const params = new URLSearchParams({
    id:`eq.${id}`, user_id:`eq.${userId}`, consumed_at:'is.null',
    expires_at:`gt.${new Date().toISOString()}`,
  });
  const response = await fetch(`${SUPABASE_URL}/rest/v1/jarvis_approval_tickets?${params}`, {
    method:'PATCH', headers:{ ...headers, Prefer:'return=representation' },
    body:JSON.stringify({ consumed_at:new Date().toISOString() }), cache:'no-store',
  });
  if (!response.ok) return false;
  const rows = await response.json().catch(()=>[]);
  return Array.isArray(rows) && rows.length === 1;
}

export async function POST(request) {
  if (!hasSameOrigin(request)) return jsonError('Cross-origin request blocked.', 403);
  const { user } = await getAuthenticatedUser();
  if (!user) return jsonError('Sign in is required for JARVIS data permissions.', 401);
  const secret = process.env.JARVIS_APPROVAL_SECRET;
  const headers = serviceHeaders();
  if (!secret || secret.length < 32 || !headers) return jsonError('Approval ticket service is not configured. Action denied.', 503);

  const body = await request.json().catch(()=>null);
  if (!body || !['issue','consume'].includes(body.operation)) return jsonError('Invalid approval operation.', 400);
  const normalized = normalizeJarvisAction(body.action);
  if (!normalized.allowed) return jsonError('This action is not permitted by the JARVIS policy.', 403);
  const action = normalized.action;
  const fingerprint = fingerprintJarvisAction(action);

  if (body.operation === 'issue') {
    const now = Date.now();
    const id = randomUUID();
    const expiresAt = new Date(now + JARVIS_APPROVAL_TTL_MS).toISOString();
    const payload = { id, sub:user.id, fp:fingerprint, iat:now, exp:now + JARVIS_APPROVAL_TTL_MS };
    const token = signJarvisApproval(payload, secret);
    const stored = await saveTicket({
      id, user_id:user.id, action_fingerprint:fingerprint, action_type:action.type,
      target:action.target, expires_at:expiresAt,
    }, headers).catch(()=>false);
    if (!stored) return jsonError('Could not securely store the approval ticket. Action denied.', 503);
    return NextResponse.json({ ok:true, ticket:token, expiresAt, singleUse:true }, { headers:{ 'Cache-Control':'no-store' } });
  }

  const payload = verifyJarvisApproval(body.ticket, secret);
  if (!payload || payload.sub !== user.id || payload.fp !== fingerprint) return jsonError('Approval ticket is invalid, expired, or for a different action.', 403);
  const consumed = await consumeTicket(payload.id, user.id, headers).catch(()=>false);
  if (!consumed) return jsonError('Approval ticket has already been used or expired.', 409);

  return NextResponse.json({ ok:true, authorized:true, actionType:action.type, target:action.target, ticketConsumed:true, executor:'not_configured' }, { headers:{ 'Cache-Control':'no-store' } });
}
