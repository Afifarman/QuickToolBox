'use client';

import { useEffect, useMemo, useState } from 'react';

const LABELS = {
  tool: { title: 'Tool চালানোর অনুমতি', level: 'সাধারণ অনুমতি' },
  update: { title: 'ডেটা পরিবর্তনের অনুমতি', level: 'পরিবর্তনের অনুমতি' },
  delete: { title: 'ডেটা Delete করার অনুমতি', level: 'উচ্চ ঝুঁকি' },
};

const normalizeAction = (action) => {
  if (!action || typeof action !== 'object') throw new Error('A valid action is required.');
  const type = action.type;
  if (!Object.hasOwn(LABELS, type)) throw new Error('Unknown action type. Permission denied.');
  const target = String(action.target || '').trim();
  const summary = String(action.summary || '').trim();
  if (!target || !summary) throw new Error('Action target and summary are required.');
  return { type, target, summary, details: String(action.details || '').trim() };
};

/**
 * Render this gate at the JARVIS page root. The action is not executed here:
 * it is handed to onApprove only after an explicit user confirmation.
 * Callers must keep the pending action in memory and discard it on cancel,
 * timeout, navigation, or any change to the requested operation.
 */
export default function JarvisPermissionGate({ action, onApprove, onCancel }) {
  const [typedDeleteConfirmation, setTypedDeleteConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const safeAction = useMemo(() => {
    try { return normalizeAction(action); } catch { return null; }
  }, [action]);

  useEffect(() => {
    setTypedDeleteConfirmation('');
    setBusy(false);
  }, [action]);

  if (!action) return null;

  const invalid = !safeAction;
  const isDelete = safeAction?.type === 'delete';
  const canApprove = !invalid && !busy && (!isDelete || typedDeleteConfirmation.trim().toLowerCase() === 'delete');

  async function approve() {
    if (!canApprove) return;
    setBusy(true);
    try {
      await onApprove?.({ ...safeAction, confirmedAt: new Date().toISOString() });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="jarvis-permission-backdrop" role="presentation">
      <section className="jarvis-permission-dialog" role="alertdialog" aria-modal="true" aria-labelledby="jarvis-permission-title" aria-describedby="jarvis-permission-description">
        <div className="jarvis-permission-icon" aria-hidden="true">{isDelete ? '⚠' : safeAction?.type === 'update' ? '✎' : '🔐'}</div>
        <p className="jarvis-permission-level">{safeAction ? LABELS[safeAction.type].level : 'অনুমতি প্রত্যাখ্যাত'}</p>
        <h2 id="jarvis-permission-title">{safeAction ? LABELS[safeAction.type].title : 'অনিরাপদ Action'}</h2>
        {invalid ? (
          <p id="jarvis-permission-description">Action-এর ধরন, লক্ষ্য বা বিবরণ সঠিক নয়। নিরাপত্তার জন্য এটি চালানো হবে না।</p>
        ) : (
          <>
            <p id="jarvis-permission-description">JARVIS নিচের কাজটি করতে চায়। কাজটি বুঝে অনুমতি দিন।</p>
            <dl className="jarvis-permission-summary">
              <div><dt>কাজের লক্ষ্য</dt><dd>{safeAction.target}</dd></div>
              <div><dt>কী হবে</dt><dd>{safeAction.summary}</dd></div>
              {safeAction.details && <div><dt>বিস্তারিত</dt><dd>{safeAction.details}</dd></div>}
            </dl>
            {isDelete && (
              <label className="jarvis-permission-delete-check">
                Delete নিশ্চিত করতে নিচে <strong>DELETE</strong> লিখুন
                <input autoComplete="off" value={typedDeleteConfirmation} onChange={event => setTypedDeleteConfirmation(event.target.value)} placeholder="DELETE" aria-label="Type DELETE to confirm" />
              </label>
            )}
          </>
        )}
        <div className="jarvis-permission-actions">
          <button type="button" className="jarvis-permission-cancel" onClick={() => onCancel?.()} disabled={busy}>বাতিল</button>
          <button type="button" className="jarvis-permission-approve" onClick={approve} disabled={!canApprove}>{busy ? 'অপেক্ষা করুন…' : 'আমি অনুমতি দিচ্ছি'}</button>
        </div>
        <p className="jarvis-permission-footnote">অনুমতি শুধু এই নির্দিষ্ট কাজের জন্য। অন্য কাজের জন্য নতুন অনুমতি লাগবে।</p>
      </section>
      <style jsx>{`
        .jarvis-permission-backdrop{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:18px;background:rgba(2,8,20,.78);backdrop-filter:blur(8px)}
        .jarvis-permission-dialog{width:min(100%,480px);max-height:min(90vh,760px);overflow:auto;padding:25px;border:1px solid rgba(120,170,220,.28);border-radius:20px;background:#0c1729;color:#edf5ff;box-shadow:0 24px 90px #0009}
        .jarvis-permission-icon{width:44px;height:44px;display:grid;place-items:center;border-radius:14px;background:#203b5b;font-size:21px}
        .jarvis-permission-level{margin:16px 0 5px;color:#77d8ee;font-size:11px;font-weight:800;letter-spacing:.04em}
        h2{margin:0;font-size:22px}.jarvis-permission-dialog>p:not(.jarvis-permission-level):not(.jarvis-permission-footnote){color:#aebfd5;font-size:13px;line-height:1.6}
        .jarvis-permission-summary{display:grid;gap:10px;margin:18px 0;padding:14px;border:1px solid #263b58;border-radius:13px;background:#081322}
        .jarvis-permission-summary div{display:grid;gap:4px}.jarvis-permission-summary dt{color:#7f9ab9;font-size:10px}.jarvis-permission-summary dd{margin:0;overflow-wrap:anywhere;color:#f1f6ff;font-size:13px}
        .jarvis-permission-delete-check{display:grid;gap:8px;margin:16px 0;color:#ffd5dc;font-size:12px}
        .jarvis-permission-delete-check input{width:100%;padding:11px;border:1px solid #9b4656;border-radius:9px;background:#190f1b;color:white;font:inherit}
        .jarvis-permission-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:20px}
        .jarvis-permission-actions button{border:0;border-radius:10px;padding:11px 15px;font:inherit;font-size:12px;font-weight:800;cursor:pointer}
        .jarvis-permission-actions button:disabled{opacity:.45;cursor:not-allowed}
        .jarvis-permission-cancel{background:#26364d;color:#e6efff}.jarvis-permission-approve{background:linear-gradient(110deg,#3479ed,#7658e8);color:white}
        .jarvis-permission-footnote{margin:14px 0 0;color:#8298b5;font-size:10px;line-height:1.5}
        @media(prefers-reduced-motion:reduce){.jarvis-permission-backdrop{backdrop-filter:none}}
      `}</style>
    </div>
  );
}
