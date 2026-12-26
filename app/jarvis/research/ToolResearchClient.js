'use client';

import { useState } from 'react';

const categories = ['All categories','PDF & Documents','Image & Media','SEO & Web','Developer Utilities','Education'];

export default function ToolResearchClient() {
  const [category, setCategory] = useState(categories[0]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function research() {
    setLoading(true); setError('');
    try {
      const query = category === categories[0] ? '' : '?category=' + encodeURIComponent(category);
      const response = await fetch('/api/jarvis/research' + query, { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'Research source is temporarily unavailable.');
      setData(result);
    } catch (e) { setError(e.message || 'Research failed.'); }
    finally { setLoading(false); }
  }
  return <>
    <section className="jarvis-research-controls">
      <label htmlFor="jarvis-research-category">Research category</label>
      <div className="jarvis-research-actions">
        <select id="jarvis-research-category" value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(item=><option key={item}>{item}</option>)}</select>
        <button type="button" onClick={research} disabled={loading}>{loading ? 'Researching…' : '⌕ Run Tool Research'}</button>
      </div>
      <p>Public GitHub data only · no API key · no paid service · read-only research</p>
      {error && <p role="alert" className="jarvis-research-error">{error}</p>}
    </section>
    {data && <section className="jarvis-research-results" aria-live="polite">
      <div className="jarvis-research-result-head"><div><span className="jarvis-eyebrow">LIVE PUBLIC SIGNALS</span><h2>Research results</h2></div><small>Updated {new Date(data.generatedAt).toLocaleString()}</small></div>
      <p className="jarvis-research-method">Score = repository stars + forks + recent maintenance + declared license. It is a prioritization proxy, not traffic or search-volume data.</p>
      {data.results.map(group=><div className="jarvis-research-group" key={group.category}>
        <h3>{group.category} <small>{group.status === 'ok' ? group.items.length + ' projects' : group.status === 'rate_limited' ? 'Rate limited' : 'Source unavailable'}</small></h3>
        {group.items.length ? <div className="jarvis-research-list">{group.items.map(item=><article className="jarvis-research-item" key={item.name}>
          <div><a href={item.url} target="_blank" rel="noreferrer">{item.name} ↗</a><p>{item.description || 'No project description provided.'}</p><small>{item.language} · {item.license} · Updated {item.score.updatedDays} days ago</small></div>
          <div className="jarvis-research-score"><b>{item.score.total}</b><small>score</small><small>★ {item.stars.toLocaleString()}</small></div>
        </article>)}</div> : <p className="jarvis-research-empty">No results returned from this source.</p>}
      </div>)}
    </section>}
    <section className="jarvis-research-rubric"><h2>JARVIS recommendation rules</h2><div className="jarvis-research-rubric-grid"><article><b>1. Demand</b><p>Search interest and actual usage evidence when available; GitHub stars are only a proxy.</p></article><article><b>2. Fit</b><p>Fills a gap in QuickToolBox and helps students, creators or everyday users.</p></article><article><b>3. Free-first</b><p>Prefer browser-side or permissively licensed open-source solutions with no paid API dependency.</p></article><article><b>4. Safety</b><p>Check privacy, file handling, license, maintenance, security and mobile usability.</p></article></div></section>
  </>;
}
