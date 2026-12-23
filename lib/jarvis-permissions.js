/**
 * JARVIS permission policy.
 *
 * Fail-closed rules:
 * - Unknown/missing action types are denied.
 * - Every state-changing action requires an explicit confirmation.
 * - Delete requires a separate typed confirmation in the UI.
 * - Approval is scoped to the exact action fingerprint and expires quickly.
 * - Never treat a chat message such as "yes" as blanket or reusable permission.
 */

const ACTION_TYPES = new Set(['tool', 'update', 'delete']);
const APPROVAL_TTL_MS = 60_000;

export function classifyJarvisAction(action) {
  if (!action || typeof action !== 'object' || !ACTION_TYPES.has(action.type)) {
    return { allowed: false, reason: 'unknown_action' };
  }
  if (!String(action.target || '').trim() || !String(action.summary || '').trim()) {
    return { allowed: false, reason: 'missing_action_description' };
  }
  return {
    allowed: true,
    requiresConfirmation: true,
    requiresTypedConfirmation: action.type === 'delete',
    risk: action.type === 'delete' ? 'high' : action.type === 'update' ? 'medium' : 'low',
  };
}

function fingerprint(action) {
  return JSON.stringify({
    type: action.type,
    target: String(action.target).trim(),
    summary: String(action.summary).trim(),
    details: String(action.details || '').trim(),
  });
}

export function issueJarvisApproval(action, now = Date.now()) {
  const policy = classifyJarvisAction(action);
  if (!policy.allowed) return null;
  return Object.freeze({
    fingerprint: fingerprint(action),
    issuedAt: now,
    expiresAt: now + APPROVAL_TTL_MS,
    nonce: `${now}-${Math.random().toString(36).slice(2)}`,
  });
}

/**
 * Validate immediately before the side effect. The caller must discard the
 * ticket after one use; do not persist it or accept it from an AI response.
 */
export function validateJarvisApproval(action, ticket, now = Date.now()) {
  const policy = classifyJarvisAction(action);
  if (!policy.allowed || !ticket) return false;
  if (now > ticket.expiresAt || ticket.issuedAt > now) return false;
  return ticket.fingerprint === fingerprint(action);
}

export function jarvisActionNeedsConfirmation(action) {
  return classifyJarvisAction(action).allowed;
}
