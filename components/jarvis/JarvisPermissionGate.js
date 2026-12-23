'use client';

import { useEffect, useRef, useState } from 'react';

const LABELS = {
  tool: { title:'Tool খোলার অনুমতি', level:'সাধারণ অনুমতি' },
  update: { title:'ডেটা পরিবর্তনের অনুমতি', level:'পরিবর্তনের অনুমতি' },
  delete: { title:'ডেটা Delete করার অনুমতি', level:'উচ্চ ঝুঁকি' },
};

export default function JarvisPermissionGate({ action, onApprove, onCancel }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const previousFocus = useRef(null);
  const valid = Boolean(action && LABELS[action.type] && action.summary && (action.type === 'tool' ? action.target : action.resource && action.recordId));
  const isDelete = action?.type === 'delete';
  const canApprove = valid && !busy && (!isDelete || typed === 'DELETE');

  useEffect(() => {
    if (!action) return undefined;
    previousFocus.current = document.activeElement;
    cancelRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !busy) { event.preventDefault(); onCancel?.(); return; }
      if (event.key !== 'Tab') return;
      const nodes = dialogRef.current?.querySelectorAll('button:not(:disabled),input:not(:disabled)');
      if (!nodes?.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previousFocus.current?.focus?.();
    };
  }, [action, busy, onCancel]);

  useEffect(() => { setTyped(''); setBusy(false); }, [action]);

  if (!action) return null;

  async function approve() {
    if (!canApprove) return;
    setBusy(true);
    try { await onApprove?.(action); }
    finally { setBusy(false); }
  }

  return (
    <div className="jarvis-permission-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onCancel?.(); }}>
      <section ref={dialogRef} className="jarvis-permission-dialog" role="alertdialog" aria-modal="true" aria-labelledby="jarvis-permission-title" aria-describedby="jarvis-permission-description">
        <div className="jarvis-permission-icon" aria-hidden="true">{isDelete ? '⚠' : action.type === 'update' ? '✎' : '🔐'}</div>
        <p className="jarvis-permission-level">{valid ? LABELS[action.type].level : 'অনুমতি প্রত্যাখ্যাত'}</p>
        <h2 id="jarvis-permission-title">{valid ? LABELS[action.type].title : 'অনিরাপদ Action'}</h2>
        {valid ? <>
          <p id="jarvis-permission-description">নিচের নির্দিষ্ট কাজটি যাচাই করে অনুমতি দিন। এই অনুমতি অন্য কাজে ব্যবহার করা যাবে না।</p>
          <dl className="jarvis-permission-summary">
            <div><dt>কাজের লক্ষ্য</dt><dd>{action.target || `${action.resource} · ${action.recordId}`}</dd></div>
            <div><dt>কী হবে</dt><dd>{action.summary}</dd></div>
            {action.details && <div><dt>বিস্তারিত</dt><dd>{action.details}</dd></div>}
            {action.changes && <div><dt>পরিবর্তনের তথ্য</dt><dd><pre>{JSON.stringify(action.changes, null, 2)}</pre></dd></div>}
          </dl>
          {isDelete && <label className="jarvis-permission-delete-check">Delete নিশ্চিত করতে হুবহু <strong>DELETE</strong> লিখুন<input autoComplete="off" value={typed} onChange={event => setTyped(event.target.value)} placeholder="DELETE" aria-label="Type DELETE to confirm" /></label>}
        </> : <p id="jarvis-permission-description">Action অসম্পূর্ণ বা অনুমোদিত নয়। নিরাপত্তার জন্য এটি বন্ধ রাখা হয়েছে।</p>}
        <div className="jarvis-permission-actions">
          <button ref={cancelRef} type="button" className="jarvis-permission-cancel" onClick={() => onCancel?.()} disabled={busy}>Cancel / বাতিল</button>
          <button type="button" className="jarvis-permission-approve" onClick={approve} disabled={!canApprove}>{busy ? 'অপেক্ষা করুন…' : 'Approve / অনুমতি দিন'}</button>
        </div>
        <p className="jarvis-permission-footnote">Approval Ticket ৬০ সেকেন্ডে মেয়াদোত্তীর্ণ হবে এবং একবারই ব্যবহারযোগ্য। Cancel করলে pending action বাতিল হবে।</p>
      </section>
      <style jsx>{`
        .jarvis-permission-backdrop{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:18px;background:rgba(2,8,20,.78);backdrop-filter:blur(8px)}
        .jarvis-permission-dialog{width:min(100%,500px);max-height:min(90vh,780px);overflow:auto;padding:25px;border:1px solid rgba(120,170,220,.28);border-radius:20px;background:#0c1729;color:#edf5ff;box-shadow:0 24px 90px #0009}
        .jarvis-permission-icon{width:44px;height:44px;display:grid;place-items:center;border-radius:14px;background:#203b5b;font-size:21px}
        .jarvis-permission-level{margin:16px 0 5px;color:#77d8ee;font-size:11px;font-weight:800}.jarvis-permission-dialog h2{margin:0;font-size:22px}
        .jarvis-permission-dialog>p:not(.jarvis-permission-level):not(.jarvis-permission-footnote){color:#aebfd5;font-size:13px;line-height:1.6}
        .jarvis-permission-summary{display:grid;gap:10px;margin:18px 0;padding:14px;border:1px solid #263b58;border-radius:13px;background:#081322}
        .jarvis-permission-summary div{display:grid;gap:4px}.jarvis-permission-summary dt{color:#7f9ab9;font-size:10px}.jarvis-permission-summary dd{margin:0;overflow-wrap:anywhere;color:#f1f6ff;font-size:13px}
        .jarvis-permission-summary pre{white-space:pre-wrap;overflow-wrap:anywhere;margin:0;color:#d9eaff;font-size:12px}
        .jarvis-permission-delete-check{display:grid;gap:8px;margin:16px 0;color:#ffd5dc;font-size:12px}
        .jarvis-permission-delete-check input{width:100%;padding:11px;border:1px solid #9b4656;border-radius:9px;background:#190f1b;color:white;font:inherit}
        .jarvis-permission-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:20px}.jarvis-permission-actions button{border:0;border-radius:10px;padding:11px 15px;font:inherit;font-size:12px;font-weight:800;cursor:pointer}
        .jarvis-permission-actions button:disabled{opacity:.45;cursor:not-allowed}.jarvis-permission-cancel{background:#26364d;color:#e6efff}.jarvis-permission-approve{background:linear-gradient(110deg,#3479ed,#7658e8);color:white}
        .jarvis-permission-footnote{margin:14px 0 0;color:#8298b5;font-size:10px;line-height:1.5}
        @media(prefers-reduced-motion:reduce){.jarvis-permission-backdrop{backdrop-filter:none}}
      `}</style>
    </div>
  );
}
