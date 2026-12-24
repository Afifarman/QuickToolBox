import { NextResponse } from 'next/server';
import { SUPABASE_URL } from '../../../../lib/supabase/config';
import { createClient } from '../../../../lib/supabase/server';
import { fingerprintJarvisAction, normalizeJarvisAction, verifyJarvisApproval, getJarvisServiceRoleKey } from '../../../../lib/jarvis-permissions';

export const runtime = 'nodejs';

function fail(message, status) {
  return NextResponse.json({ ok:false, error:message }, { status, headers:{ 'Cache-Control':'no-store' } });
}

function serviceHeaders() {
  const key = getJarvisServiceRoleKey();
  return key ? { apikey:key, Authorization:`Bearer ${key}`, 'Content-Type':'application/json' } : null;
}

async function consumeTicket(id, userId, headers) {
  const now = new Date().toISOString();
  const params = new URLSearchParams({ id:`eq.${id}`, user_id:`eq.${userId}`, consumed_at:'is.null', expires_at:`gt.${now}` });
  const response = await fetch(`${SUPABASE_URL}/rest/v1/jarvis_approval_tickets?${params}`, {
    method:'PATCH', headers:{ ...headers, Prefer:'return=representation' },
    body:JSON.stringify({ consumed_at:now }), cache:'no-store',
  });
  if (!response.ok) return false;
  const rows = await response.json().catch(()=>[]);
  return Array.isArray(rows) && rows.length === 1;
}

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (!origin) return fail('Origin header required.', 403);
  try { if (new URL(origin).origin !== request.nextUrl.origin) return fail('Cross-origin request blocked.', 403); }
  catch { return fail('Invalid origin.', 403); }

  const supabase = await createClient().catch(()=>null);
  if (!supabase) return fail('Authentication service unavailable.', 503);
  const { data:{ user }, error:userError } = await supabase.auth.getUser();
  if (userError || !user) return fail('Sign in is required.', 401);

  const secret = process.env.JARVIS_APPROVAL_SECRET;
  const headers = serviceHeaders();
  if (!secret || secret.length < 32 || !headers) return fail('Executor is not configured. Action denied.', 503);

  const body = await request.json().catch(()=>null);
  if (!body || typeof body.ticket !== 'string') return fail('Approval ticket required.', 400);
  const normalized = normalizeJarvisAction(body.action);
  if (!normalized.allowed || !['update','delete'].includes(normalized.action.type)) return fail('Action is not permitted.', 403);
  const action = normalized.action;
  const payload = verifyJarvisApproval(body.ticket, secret);
  if (!payload || payload.sub !== user.id || payload.fp !== fingerprintJarvisAction(action)) return fail('Ticket is invalid, expired, or bound to another action.', 403);

  // Consume before the side effect. Any failure after this point requires a fresh approval.
  const consumed = await consumeTicket(payload.id, user.id, headers).catch(()=>false);
  if (!consumed) return fail('Ticket was already used or expired.', 409);

  if (action.type === 'update' && action.resource === 'profile') {
    const metadata = {};
    if (Object.hasOwn(action.changes, 'displayName')) metadata.full_name = String(action.changes.displayName).slice(0, 120);
    if (Object.hasOwn(action.changes, 'bio')) metadata.bio = String(action.changes.bio).slice(0, 500);
    const { data, error } = await supabase.auth.updateUser({ data:metadata });
    if (error || !data?.user) return fail('Profile update failed. Ticket consumed; request a new approval before retrying.', 502);
    return NextResponse.json({ ok:true, executed:true, actionType:'update', resource:'profile', updatedFields:Object.keys(metadata) }, { headers:{ 'Cache-Control':'no-store' } });
  }

  if (action.type === 'delete' && ['favorite','saved_item','history'].includes(action.resource)) {
    // These three collections are browser-local in the current app, not database tables.
    // The client performs the exact-ID removal from its own localStorage after this authorization.
    return NextResponse.json({
      ok:true, authorized:true, executed:false, actionType:'delete',
      resource:action.resource, recordId:action.recordId, executor:'browser_local_storage',
      ticketConsumed:true,
    }, { headers:{ 'Cache-Control':'no-store' } });
  }

  return fail('No executor is registered for this resource.', 403);
}
