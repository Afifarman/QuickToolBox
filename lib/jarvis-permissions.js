import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const JARVIS_APPROVAL_TTL_MS = 60_000;
export const ALLOWED_JARVIS_TOOLS = new Set([
  '/student-tools','/ai-agent','/ai-photo-editor','/ai-platform','/ai-prompts',
  '/cv-maker','/dashboard','/favorites','/file-converter','/history',
  '/json-formatter','/password-generator','/photo-studio','/qr-code','/unit-converter',
  '/profile','/settings','/saved','/login','/reset-password',
]);
const RESOURCE_FIELDS = {
  profile: new Set(['displayName','bio']),
  favorite: new Set(['label','notes']),
  saved_item: new Set(['title','notes']),
  history: new Set([]),
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function cleanText(value, max = 300) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export function normalizeJarvisAction(action) {
  if (!action || typeof action !== 'object' || Array.isArray(action)) return { allowed:false, reason:'invalid_action' };
  const type = action.type;
  const summary = cleanText(action.summary, 240);
  const details = cleanText(action.details, 1000);
  if (!summary) return { allowed:false, reason:'missing_summary' };

  if (type === 'tool') {
    const target = cleanText(action.target, 120);
    if (!ALLOWED_JARVIS_TOOLS.has(target)) return { allowed:false, reason:'tool_not_allowed' };
    return { allowed:true, action:{ type, target, summary, details } };
  }

  if (type !== 'update' && type !== 'delete') return { allowed:false, reason:'unknown_action' };
  const resource = cleanText(action.resource, 40);
  const recordId = cleanText(action.recordId, 64);
  if (!Object.hasOwn(RESOURCE_FIELDS, resource)) return { allowed:false, reason:'resource_not_allowed' };
  const validRecordId = resource === 'profile'
    ? recordId === 'self'
    : resource === 'saved_item'
      ? UUID.test(recordId)
      : recordId !== 'self' && /^[a-z0-9][a-z0-9_-]{0,79}$/i.test(recordId);
  if (!validRecordId) return { allowed:false, reason:'invalid_record_id' };

  let changes;
  if (type === 'update') {
    if (resource !== 'profile') return { allowed:false, reason:'resource_not_updatable' };
    if (!action.changes || typeof action.changes !== 'object' || Array.isArray(action.changes)) return { allowed:false, reason:'missing_changes' };
    const entries = Object.entries(action.changes);
    if (!entries.length || entries.length > 8) return { allowed:false, reason:'invalid_changes' };
    changes = {};
    for (const [key, value] of entries) {
      if (!RESOURCE_FIELDS[resource].has(key) || !['string','number','boolean'].includes(typeof value)) return { allowed:false, reason:'change_field_not_allowed' };
      if (typeof value === 'string' && value.length > 1000) return { allowed:false, reason:'change_value_too_long' };
      changes[key] = value;
    }
  } else if (action.changes !== undefined) {
    return { allowed:false, reason:'delete_cannot_include_changes' };
  }

  return {
    allowed:true,
    action:{ type, resource, recordId, target:`${resource}:${recordId}`, summary, details, ...(changes ? { changes } : {}) },
  };
}

export function fingerprintJarvisAction(action) {
  const normalized = normalizeJarvisAction(action);
  if (!normalized.allowed) return null;
  return createHash('sha256').update(JSON.stringify(normalized.action)).digest('hex');
}

export function signJarvisApproval(payload, secret) {
  if (typeof secret !== 'string' || secret.length < 32) throw new Error('JARVIS_APPROVAL_SECRET must contain at least 32 characters.');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = createHmac('sha256', secret).update(body).digest('base64url');
  return body + '.' + signature;
}

export function verifyJarvisApproval(token, secret, now = Date.now()) {
  if (typeof token !== 'string' || typeof secret !== 'string' || secret.length < 32) return null;
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra) return null;
  const expected = createHmac('sha256', secret).update(body).digest();
  let supplied;
  try { supplied = Buffer.from(signature, 'base64url'); } catch { return null; }
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload || typeof payload !== 'object' || typeof payload.sub !== 'string' || typeof payload.fp !== 'string' || typeof payload.id !== 'string') return null;
    if (!Number.isFinite(payload.exp) || !Number.isFinite(payload.iat) || now > payload.exp || payload.iat > now) return null;
    return payload;
  } catch { return null; }
}

export function parseJarvisActionCommand(message) {
  const text = String(message || '').trim();
  const update = text.match(/^update profile\s+(\{[\s\S]+\})$/i);
  if (update) {
    try {
      const changes = JSON.parse(update[1]);
      return { type:'update', resource:'profile', recordId:'self', changes, summary:'Update your profile', details:JSON.stringify(changes) };
    } catch { return { error:'Profile update-এর পরিবর্তনগুলো সঠিক JSON আকারে দিন। উদাহরণ: update profile {"displayName":"New name"}' }; }
  }
  const deletion = text.match(/^delete\s+(favorite|saved item|history)\s+([a-z0-9_-]{1,80})$/i);
  if (deletion) {
    const resource = deletion[1].toLowerCase().replace(' ', '_');
    return { type:'delete', resource, recordId:deletion[2], summary:`Delete this ${resource.replace('_',' ')}`, details:`Record ID: ${deletion[2]}` };
  }
  if (/^delete\s+(favorite|saved item|history)\b/i.test(text)) return { error:'Delete করার আগে সঠিক record ID দিতে হবে।' };
  if (/^update profile\b/i.test(text)) return { error:'Profile পরিবর্তনের তথ্য JSON আকারে দিন। উদাহরণ: update profile {"displayName":"New name"}' };
  return null;
}

// Resolve only server-side Supabase service-role variables; never accept public keys.
export function getJarvisServiceRoleKey(env = process.env) {
  const primary = env.SUPABASE_SERVICE_ROLE_KEY;
  const prefixed = env.SUPABASE_TEAL_PRISM_SUPABASE_SERVICE_ROLE_KEY;
  const key = typeof primary === 'string' && primary.trim() ? primary.trim() : prefixed;
  return typeof key === 'string' && key.trim().length >= 20 ? key.trim() : null;
}
