'use client';

import { useState } from 'react';

const isSafeInternalPath = (value) =>
  typeof value === 'string' &&
  /^\/(?!\/)[A-Za-z0-9/_-]*$/.test(value);

function normalizeToolAction(action) {
  if (!action || typeof action !== 'object') return null;
  if (action.type !== 'tool') return null;

  const target = typeof action.target === 'string' ? action.target.trim() : '';
  const summary = typeof action.summary === 'string' ? action.summary.trim() : '';
  const details = typeof action.details === 'string' ? action.details.trim() : '';

  if (!isSafeInternalPath(target) || !summary) return null;

  return { type: 'tool', target, summary, details };
}

export default function JarvisPermissionGate({ action, onApprove, onCancel }) {
  const [busy, setBusy] = useState(false);
  const safeAction = normalizeToolAction(action);

  if (!action) return null;

  const invalid = !safeAction;

  async function approve() {
    if (invalid || busy || typeof onApprove !== 'function') return;

    setBusy(true);
    try {
      await onApprove({
        ...safeAction,
        confirmedAt: new Date().toISOString(),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="jarvis-permission-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel?.();
      }}
    >
      <section
        className="jarvis-permission-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="jarvis-permission-title"
        aria-describedby="jarvis-permission-description"
      >
        <div className="jarvis-permission-icon" aria-hidden="true">
          {invalid ? '⚠' : '🔐'}
        </div>
        <p className="jarvis-permission-level">
          {invalid ? 'অনুমতি প্রত্যাখ্যাত' : 'সাধারণ অনুমতি'}
        </p>
        <h2 id="jarvis-permission-title">
          {invalid ? 'অনিরাপদ বা অসমর্থিত Action' : 'Tool খোলার অনুমতি'}
        </h2>

        {invalid ? (
          <p id="jarvis-permission-description">
            এই অনুরোধটি বৈধ অভ্যন্তরীণ Tool route নয়। নিরাপত্তার জন্য এটি চালানো হবে না।
          </p>
        ) : (
          <>
            <p id="jarvis-permission-description">
              JARVIS নিচের নির্দিষ্ট পেজটি খুলতে চায়। যাচাই করে অনুমতি দিন।
            </p>
            <dl className="jarvis-permission-summary">
              <div>
                <dt>কাজের লক্ষ্য</dt>
                <dd>{safeAction.target}</dd>
              </div>
              <div>
                <dt>কী হবে</dt>
                <dd>{safeAction.summary}</dd>
              </div>
              {safeAction.details ? (
                <div>
                  <dt>বিস্তারিত</dt>
                  <dd>{safeAction.details}</dd>
                </div>
              ) : null}
            </dl>
          </>
        )}

        <div className="jarvis-permission-actions">
          <button
            type="button"
            className="jarvis-permission-cancel"
            onClick={() => onCancel?.()}
            disabled={busy}
          >
            বাতিল
          </button>
          <button
            type="button"
            className="jarvis-permission-approve"
            onClick={approve}
            disabled={invalid || busy || typeof onApprove !== 'function'}
          >
            {busy ? 'অপেক্ষা করুন…' : 'আমি অনুমতি দিচ্ছি'}
          </button>
        </div>
        <p className="jarvis-permission-footnote">
          অনুমতি শুধু উপরে দেখানো এই পেজটি খোলার জন্য। ডেটা পরিবর্তন, Delete বা বাইরের
          Website-এ যাওয়ার অনুমতি এতে অন্তর্ভুক্ত নয়।
        </p>
      </section>

      <style jsx>{`
        .jarvis-permission-backdrop {
          position: fixed;
          inset: 0;
          z-index: 10000;
          display: grid;
          place-items: center;
          padding: 18px;
          background: rgba(2, 8, 20, .78);
          backdrop-filter: blur(8px);
        }
        .jarvis-permission-dialog {
          width: min(100%, 480px);
          max-height: min(90vh, 760px);
          overflow: auto;
          padding: 25px;
          border: 1px solid rgba(120, 170, 220, .28);
          border-radius: 20px;
          background: #0c1729;
          color: #edf5ff;
          box-shadow: 0 24px 90px #0009;
        }
        .jarvis-permission-icon {
          width: 44px;
          height: 44px;
          display: grid;
          place-items: center;
          border-radius: 14px;
          background: #203b5b;
          font-size: 21px;
        }
        .jarvis-permission-level {
          margin: 16px 0 5px;
          color: #77d8ee;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .04em;
        }
        .jarvis-permission-dialog h2 { margin: 0; font-size: 22px; }
        .jarvis-permission-dialog > p:not(.jarvis-permission-level):not(.jarvis-permission-footnote) {
          color: #aebfd5;
          font-size: 13px;
          line-height: 1.6;
        }
        .jarvis-permission-summary {
          display: grid;
          gap: 10px;
          margin: 18px 0;
          padding: 14px;
          border: 1px solid #263b58;
          border-radius: 13px;
          background: #081322;
        }
        .jarvis-permission-summary div { display: grid; gap: 4px; }
        .jarvis-permission-summary dt { color: #7f9ab9; font-size: 10px; }
        .jarvis-permission-summary dd {
          margin: 0;
          overflow-wrap: anywhere;
          color: #f1f6ff;
          font-size: 13px;
        }
        .jarvis-permission-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 20px;
        }
        .jarvis-permission-actions button {
          border: 0;
          border-radius: 10px;
          padding: 11px 15px;
          font: inherit;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }
        .jarvis-permission-actions button:disabled { opacity: .45; cursor: not-allowed; }
        .jarvis-permission-cancel { background: #26364d; color: #e6efff; }
        .jarvis-permission-approve {
          background: linear-gradient(110deg, #3479ed, #7658e8);
          color: white;
        }
        .jarvis-permission-footnote {
          margin: 14px 0 0;
          color: #8298b5;
          font-size: 10px;
          line-height: 1.5;
        }
        @media (prefers-reduced-motion: reduce) {
          .jarvis-permission-backdrop { backdrop-filter: none; }
        }
      `}</style>
    </div>
  );
}
