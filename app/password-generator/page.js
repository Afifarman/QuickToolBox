'use client';

import Link from 'next/link';
import { useState } from 'react';
import { generatePassword } from '../../lib/password-generator.js';

export default function PasswordGenerator() {
  const [length, setLength] = useState(16);
  const [opts, setOpts] = useState({ lower: true, upper: true, numbers: true, symbols: true });
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  function toggle(key) {
    setOpts((prev) => ({ ...prev, [key]: !prev[key] }));
    setError('');
  }

  function make() {
    try {
      setPassword(generatePassword(Number(length), opts));
      setError('');
      setCopied(false);
    } catch (err) {
      setPassword('');
      setError(err?.message || 'Could not generate a password.');
    }
  }

  async function copy() {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError('Clipboard access is unavailable. Select and copy the password manually.');
    }
  }

  return (
    <>
      <header>
        <Link className="brand" href="/"><b>Q</b> QuickToolBox</Link>
        <nav><Link href="/">← All tools</Link></nav>
      </header>
      <main className="ai-page">
        <small>🔐 PASSWORD GENERATOR</small>
        <h1>Password Generator</h1>
        <p>Generate strong, random passwords locally in your browser.</p>
        <section className="result">
          <label><b>Length: {length}</b></label>
          <input type="range" min={4} max={64} value={length} onChange={(e) => setLength(e.target.value)} style={{ width: '100%', marginTop: 8 }} />
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            {[
              ['lower', 'Lowercase (a-z)'],
              ['upper', 'Uppercase (A-Z)'],
              ['numbers', 'Numbers (0-9)'],
              ['symbols', 'Symbols (!@#…)'],
            ].map(([key, label]) => (
              <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={opts[key]} onChange={() => toggle(key)} />
                {label}
              </label>
            ))}
          </div>
          <button className="btn" type="button" onClick={make} style={{ marginTop: 12 }}>Generate</button>
          {error && <p role="alert" style={{ color: '#b42318', marginTop: 8 }}>{error}</p>}
        </section>
        {password && (
          <section className="result" style={{ marginTop: 16 }}>
            <div className="ai-result-bar">
              <strong>Password</strong>
              <button className="btn light" onClick={copy}>{copied ? 'Copied!' : 'Copy'}</button>
            </div>
            <div className="ai-result-body" style={{ wordBreak: 'break-all', fontFamily: 'monospace' }}>{password}</div>
          </section>
        )}
      </main>
      <footer>© 2026 QuickToolBox <span>Utility + AI/CV + Student tools.</span></footer>
    </>
  );
}
