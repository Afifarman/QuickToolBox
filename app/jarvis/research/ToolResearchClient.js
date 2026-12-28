'use client';

import { useState } from 'react';

const categories = ['All categories','PDF & Documents','Image & Media','SEO & Web','Developer Utilities','Education'];
const number = value => value == null ? 'Unavailable' : Number(value).toLocaleString();
function Group({ title, subtitle, groups, field, renderItem }) {
  return <section className="jarvis-research-source"><div className="jarvis-research-source-head"><h2>{title}</h2><p>{subtitle}</p></div>{groups.map(group=><div className="jarvis-research-group" key={group.category}><h3>{group.category} <small>{group.status === 'ok' ? group.items.length + ' signals' : 'Source unavailable'}</small></h3>{group.items.length ? <div className="jarvis-research-list">{group.items.map((item,index)=>renderItem(item,index,group.category))}</div> : <p className="jarvis-research-empty">No data returned from this source.</p>}</div>)}</section>;
}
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
      if (!response.ok || !result.ok) throw new Error(result.error || 'Research sources are temporarily unavailable.');
      setData(result);
    } catch (e) { setError(e.message || 'Research failed.'); }
    finally { setLoading(false); }
  }
  const trend = data?.results?.trends;
  return <>
    <section className="jarvis-research-controls">
      <label htmlFor="jarvis-research-category">Research category</label>
      <div className="jarvis-research-actions">
        <select id="jarvis-research-category" value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(item=><option key={item}>{item}</option>)}</select>
        <button type="button" onClick={research} disabled={loading}>{loading ? 'Researching…' : '⌕ Run Multi-source Research'}</button>
      </div>
      <p>Free public sources · no API key · no paid service · read-only research · region: Bangladesh</p>
      {error && <p role="alert" className="jarvis-research-error">{error}</p>}
    </section>
    {data && <section className="jarvis-research-results" aria-live="polite">
      <div className="jarvis-research-result-head"><div><span className="jarvis-eyebrow">LIVE PUBLIC SIGNALS</span><h2>Research results</h2></div><small>Updated {new Date(data.generatedAt).toLocaleString()}</small></div>
      <p className="jarvis-research-method">These signals are different measures. npm downloads = package installs/downloads; Stack Overflow = developer Q&A activity; GitHub = open-source community activity; Google Trends RSS = current general trending searches. Do not interpret any one signal as exact demand for a QuickToolBox web tool.</p>
      <Group title="npm Package Downloads" subtitle="Last-month download counts for packages discovered in npm Registry search." groups={data.results.npm} renderItem={(item,index)=><article className="jarvis-research-item" key={item.name}><div><a href={item.url} target="_blank" rel="noreferrer">{item.name} ↗</a><p>{item.description}</p><small>Version {item.version || 'n/a'} · npm last-month downloads</small></div><div className="jarvis-research-score"><b>{number(item.monthlyDownloads)}</b><small>downloads / month</small></div></article>} />
      <Group title="Developer Demand Signals" subtitle="Stack Overflow tag question counts; indicates developer questions, not consumer usage." groups={data.results.demand} renderItem={item=><article className="jarvis-research-item" key={item.name}><div><a href={item.url} target="_blank" rel="noreferrer">{item.name} questions ↗</a><p>Public questions tagged with this topic.</p></div><div className="jarvis-research-score"><b>{number(item.questionCount)}</b><small>questions</small></div></article>} />
      <Group title="Open-source Popularity" subtitle="GitHub stars, forks, recency and license. Popularity proxy only." groups={data.results.github} renderItem={item=><article className="jarvis-research-item" key={item.name}><div><a href={item.url} target="_blank" rel="noreferrer">{item.name} ↗</a><p>{item.description || 'No project description provided.'}</p><small>{item.language} · {item.license} · Updated {item.score.updatedDays} days ago · forks {number(item.forks)}</small></div><div className="jarvis-research-score"><b>{item.score.total}</b><small>score / 100</small><small>★ {number(item.stars)}</small></div></article>} />
      <section className="jarvis-research-source"><div className="jarvis-research-source-head"><h2>Google Trends — Bangladesh</h2><p>Public Trending RSS feed, not historical search-volume data.</p></div>
        {trend?.status === 'ok' && trend.items.length ? <div className="jarvis-research-list">{trend.items.map((item,index)=><article className="jarvis-research-item" key={item.title + index}><div><a href={item.link || 'https://trends.google.com/trending?geo=BD'} target="_blank" rel="noreferrer">{item.title} ↗</a><p>{item.traffic ? 'Approx. search traffic bucket: ' + item.traffic : 'Currently trending search topic'}</p><small>{item.pubDate || 'Current feed item'}</small></div><div className="jarvis-research-score"><b>BD</b><small>region</small></div></article>)}</div> : <p className="jarvis-research-empty">Google Trends RSS is unavailable right now. Use the manual Trends link below.</p>}
        <p className="jarvis-research-method">{trend?.note || 'The feed is a snapshot of trending topics and does not measure a particular tool keyword over time.'}</p>
        <a className="jarvis-research-trends-link" href="https://trends.google.com/trending?geo=BD" target="_blank" rel="noreferrer">Open Google Trends for Bangladesh ↗</a>
      </section>
    </section>}
    <section className="jarvis-research-rubric"><h2>JARVIS demand validation rules</h2><div className="jarvis-research-rubric-grid"><article><b>1. Search interest</b><p>Google Trends: manually compare exact tool keywords; RSS is only a current-trend discovery feed.</p></article><article><b>2. Real usage proxy</b><p>npm downloads: package adoption, not web-app visitors; check monthly trends before recommending.</p></article><article><b>3. User pain</b><p>Stack Overflow: recurring question counts reveal developer problems, not all consumer demand.</p></article><article><b>4. Build decision</b><p>Combine evidence, QuickToolBox fit, free-first feasibility, license, privacy and mobile safety.</p></article></div></section>
  </>;
}
