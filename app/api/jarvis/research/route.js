import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SEARCHES = [
  { category: 'PDF & Documents', q: 'pdf tools stars:>100', npmQuery: 'pdf tools', tag: 'pdf', allowedTags: ['pdf', 'pdf-generation', 'pdf-conversion'] },
  { category: 'Image & Media', q: 'image compression OR image converter stars:>100', npmQuery: 'image compression', tag: 'image-processing', allowedTags: ['image-processing'] },
  { category: 'SEO & Web', q: 'seo tools OR sitemap generator stars:>100', npmQuery: 'seo sitemap', tag: 'seo', allowedTags: ['seo'] },
  { category: 'Developer Utilities', q: 'developer tools OR json formatter stars:>100', npmQuery: 'json formatter', tag: 'json', allowedTags: ['json'] },
  { category: 'Education', q: 'education tools OR calculator tools stars:>50', npmQuery: 'math calculator', tag: 'math', allowedTags: ['math', 'mathematics'] },
];
const headers = { 'User-Agent': 'QuickToolBox-JARVIS-Research/1.0', Accept: 'application/json' };
async function fetchJson(url) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(9000), cache: 'no-store' });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}
function score(repo) {
  const stars = Number(repo.stargazers_count || 0), forks = Number(repo.forks_count || 0);
  const updatedDays = Math.max(0, (Date.now() - new Date(repo.pushed_at || repo.updated_at).getTime()) / 86400000);
  const popularity = Math.min(45, Math.round(Math.log10(stars + 1) * 10));
  const community = Math.min(20, Math.round(Math.log10(forks + 1) * 8));
  const freshness = updatedDays < 30 ? 20 : updatedDays < 180 ? 14 : updatedDays < 365 ? 7 : 0;
  const license = repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? 10 : 0;
  const maintained = repo.archived ? 0 : 5;
  return { total: popularity + community + freshness + license + maintained, popularity, community, freshness, license, maintained, updatedDays: Math.round(updatedDays) };
}
async function researchGithub(item) {
  const url = new URL('https://api.github.com/search/repositories');
  url.searchParams.set('q', item.q); url.searchParams.set('sort', 'stars'); url.searchParams.set('order', 'desc'); url.searchParams.set('per_page', '6');
  try {
    const payload = await fetchJson(url);
    return { category: item.category, status: 'ok', items: (payload.items || []).filter(repo => !repo.archived).map(repo => ({ name: repo.full_name, description: (repo.description || '').slice(0, 220), url: repo.html_url, stars: repo.stargazers_count, forks: repo.forks_count, license: repo.license?.spdx_id || 'Not declared', language: repo.language || 'Mixed', pushedAt: repo.pushed_at, score: score(repo) })) };
  } catch (error) { return { category: item.category, status: 'unavailable', error: error.message, items: [] }; }
}
async function researchNpm(item) {
  try {
    const searchUrl = new URL('https://registry.npmjs.org/-/v1/search');
    searchUrl.searchParams.set('text', item.npmQuery);
    searchUrl.searchParams.set('size', '6');
    const search = await fetchJson(searchUrl);
    const packages = (search.objects || []).map(entry => entry.package).filter(pkg => pkg?.name);
    const items = await Promise.all(packages.map(async pkg => {
      let monthlyDownloads = null;
      try {
        const downloads = await fetchJson('https://api.npmjs.org/downloads/point/last-month/' + encodeURIComponent(pkg.name));
        monthlyDownloads = downloads.downloads ?? null;
      } catch {}
      return { name: pkg.name, description: (pkg.description || '').slice(0, 220), version: pkg.version || '', url: pkg.links?.npm || 'https://www.npmjs.com/package/' + encodeURIComponent(pkg.name), monthlyDownloads };
    }));
    return { category: item.category, status: items.length ? 'ok' : 'empty', query: item.npmQuery, items };
  } catch (error) {
    return { category: item.category, status: 'unavailable', query: item.npmQuery, error: error.message, items: [] };
  }
}
async function researchDemand(item) {
  try {
    const url = new URL('https://api.stackexchange.com/2.3/tags');
    url.searchParams.set('order', 'desc'); url.searchParams.set('sort', 'popular'); url.searchParams.set('inname', item.tag); url.searchParams.set('site', 'stackoverflow'); url.searchParams.set('pagesize', '100');
    const payload = await fetchJson(url);
    const items = (payload.items || []).filter(tag => item.allowedTags.includes(tag.name)).map(tag => ({ name: tag.name, questionCount: tag.count, url: 'https://stackoverflow.com/questions/tagged/' + encodeURIComponent(tag.name) }));
    return { category: item.category, status: items.length ? 'ok' : 'empty', items };
  } catch (error) { return { category: item.category, status: 'unavailable', error: error.message, items: [] }; }
}
function decodeXml(value = '') { return value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'"); }
async function researchTrends() {
  try {
    const response = await fetch('https://trends.google.com/trending/rss?geo=BD', { headers: { 'User-Agent': headers['User-Agent'], Accept: 'application/rss+xml, application/xml, text/xml' }, signal: AbortSignal.timeout(9000), cache: 'no-store' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const xml = await response.text();
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 15).map(match => {
      const block = match[1]; const read = tag => decodeXml(block.match(new RegExp('<' + tag + '>([\s\S]*?)<\/' + tag + '>'))?.[1] || '');
      return { title: read('title'), traffic: read('ht:approx_traffic'), pubDate: read('pubDate'), link: read('link') };
    }).filter(item => item.title);
    return { status: 'ok', region: 'BD', items, note: 'Current trending searches only; not historical keyword volume or proof of demand for a specific tool.' };
  } catch (error) { return { status: 'unavailable', region: 'BD', error: error.message, items: [] }; }
}
export async function GET(request) {
  const { searchParams } = new URL(request.url); const selected = searchParams.get('category');
  const searches = selected ? SEARCHES.filter(item => item.category === selected) : SEARCHES;
  if (!searches.length) return NextResponse.json({ ok: false, error: 'Unknown category' }, { status: 400 });
  const [github, npm, demand, trends] = await Promise.all([
    Promise.all(searches.map(researchGithub)), Promise.all(searches.map(researchNpm)),
    Promise.all(searches.map(researchDemand)), researchTrends(),
  ]);
  const ok = github.some(x => x.status === 'ok') || npm.some(x => x.status === 'ok') || demand.some(x => x.status === 'ok') || trends.status === 'ok';
  return NextResponse.json({ ok, generatedAt: new Date().toISOString(), region: 'BD', sources: { github: 'GitHub public repository search', npm: 'npm Registry search plus npm Downloads API (last month)', demand: 'Stack Exchange public API (exact Stack Overflow tag question counts)', googleTrends: 'Google Trends public Trending RSS for Bangladesh; official Trends API is alpha / restricted access' }, methodology: 'Signals are separate and must not be conflated: npm Registry search discovers relevant packages and npm downloads measure package downloads, Stack Overflow tag counts measure developer Q&A activity, GitHub stars/forks are community proxies, and Google Trends RSS shows currently trending general searches. None alone proves end-user demand for a particular web tool.', results: { github, npm, demand, trends } }, { headers: { 'Cache-Control': 'no-store' } });
}
