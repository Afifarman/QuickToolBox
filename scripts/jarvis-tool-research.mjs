import { mkdir, writeFile } from 'node:fs/promises';

const groups = [
  { category: 'PDF & Documents', query: 'pdf tools stars:>100', npmQuery: 'pdf tools', tag: 'pdf', allowed: ['pdf','pdf-generation','pdf-conversion'] },
  { category: 'Image & Media', query: 'image compression OR image converter stars:>100', npmQuery: 'image compression', tag: 'image-processing', allowed: ['image-processing'] },
  { category: 'SEO & Web', query: 'seo tools OR sitemap generator stars:>100', npmQuery: 'seo sitemap', tag: 'seo', allowed: ['seo'] },
  { category: 'Developer Utilities', query: 'developer tools OR json formatter stars:>100', npmQuery: 'json formatter', tag: 'json', allowed: ['json'] },
  { category: 'Education', query: 'education tools OR calculator tools stars:>50', npmQuery: 'math calculator', tag: 'math', allowed: ['math','mathematics'] },
];
const headers = { 'User-Agent': 'QuickToolBox-JARVIS-Research/1.0', Accept: 'application/json' };
async function getJson(url) { const response = await fetch(url, { headers, signal: AbortSignal.timeout(10000) }); if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); }
const githubScore = repo => {
  const days = Math.max(0, (Date.now() - new Date(repo.pushed_at || repo.updated_at).getTime()) / 86400000);
  const stars = Number(repo.stargazers_count || 0), forks = Number(repo.forks_count || 0);
  return { total: Math.min(45, Math.round(Math.log10(stars + 1) * 10)) + Math.min(20, Math.round(Math.log10(forks + 1) * 8)) + (days < 30 ? 20 : days < 180 ? 14 : days < 365 ? 7 : 0) + (repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? 10 : 0) + (repo.archived ? 0 : 5), stars, forks, updatedDays: Math.round(days), license: repo.license?.spdx_id || 'Not declared' };
};
const results = await Promise.all(groups.map(async group => {
  const ghUrl = new URL('https://api.github.com/search/repositories');
  ghUrl.searchParams.set('q', group.query); ghUrl.searchParams.set('sort', 'stars'); ghUrl.searchParams.set('order', 'desc'); ghUrl.searchParams.set('per_page', '8');
  const tagUrl = new URL('https://api.stackexchange.com/2.3/tags');
  tagUrl.searchParams.set('order', 'desc'); tagUrl.searchParams.set('sort', 'popular'); tagUrl.searchParams.set('inname', group.tag); tagUrl.searchParams.set('site', 'stackoverflow'); tagUrl.searchParams.set('pagesize', '100');
  const [gh, tags] = await Promise.allSettled([getJson(ghUrl), getJson(tagUrl)]);
  const repositories = gh.status === 'fulfilled' ? (gh.value.items || []).filter(repo => !repo.archived).map(repo => ({ name: repo.full_name, description: repo.description || '', url: repo.html_url, score: githubScore(repo) })).sort((a,b) => b.score.total - a.score.total) : [];
  let packages = [];
  try {
    const npmSearch = new URL('https://registry.npmjs.org/-/v1/search');
    npmSearch.searchParams.set('text', group.npmQuery); npmSearch.searchParams.set('size', '8');
    const npmResults = await getJson(npmSearch);
    packages = await Promise.all((npmResults.objects || []).map(async entry => {
      const pkg = entry.package; if (!pkg?.name) return null;
      let monthlyDownloads = null;
      try { const data = await getJson('https://api.npmjs.org/downloads/point/last-month/' + encodeURIComponent(pkg.name)); monthlyDownloads = data.downloads ?? null; } catch {}
      return { name: pkg.name, description: pkg.description || '', version: pkg.version || '', url: pkg.links?.npm || 'https://www.npmjs.com/package/' + encodeURIComponent(pkg.name), monthlyDownloads };
    }));
    packages = packages.filter(Boolean);
  } catch { packages = []; }
  const developerDemand = tags.status === 'fulfilled' ? (tags.value.items || []).filter(tag => group.allowed.includes(tag.name)).map(tag => ({ name: tag.name, questionCount: tag.count, url: 'https://stackoverflow.com/questions/tagged/' + encodeURIComponent(tag.name) })) : [];
  return { category: group.category, github: { status: gh.status, items: repositories }, npm: { status: packages.length ? 'ok' : 'unavailable', query: group.npmQuery, items: packages }, developerDemand: { status: tags.status, items: developerDemand } };
}));
let trends = { status: 'unavailable', region: 'BD', items: [] };
try {
  const response = await fetch('https://trends.google.com/trending/rss?geo=BD', { headers: { 'User-Agent': headers['User-Agent'], Accept: 'application/rss+xml, application/xml' }, signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const xml = await response.text(), decode = value => value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
  trends = { status: 'ok', region: 'BD', items: [...xml.matchAll(/<item>([\\s\\S]*?)<\\/item>/g)].slice(0,15).map(match => { const read = tag => decode(match[1].match(new RegExp('<' + tag + '>([\\s\\S]*?)<\\/' + tag + '>'))?.[1] || ''); return { title: read('title'), traffic: read('ht:approx_traffic'), link: read('link') }; }).filter(item => item.title), note: 'Current trending topics only; not historical keyword volume or tool-specific demand.' };
} catch (error) { trends.error = error.message; }
const generatedAt = new Date().toISOString();
const report = { generatedAt, region: 'BD', sources: ['GitHub public repository search', 'npm Registry category search plus npm Downloads API last-month counts for returned packages', 'Stack Exchange API exact Stack Overflow tag counts', 'Google Trends public Trending RSS'], googleTrendsApiNote: 'Official Google Trends API remains alpha/limited access; this report uses the public trending RSS feed only.', methodology: 'Do not equate package downloads, developer questions, GitHub stars or general trending searches with consumer traffic or direct tool demand.', results, trends };
await mkdir('artifacts', { recursive: true });
await writeFile('artifacts/jarvis-tool-research.json', JSON.stringify(report, null, 2));
const lines = ['# JARVIS Weekly Tool Research', '', 'Generated: ' + generatedAt, 'Region: Bangladesh', '', '> Multi-source evidence, not direct QuickToolBox visitor analytics. npm counts are package downloads, Stack Overflow counts are developer Q&A, GitHub metrics are community proxies, and Trends RSS is current-topic discovery.', ''];
for (const group of results) {
  lines.push('## ' + group.category, '', '### GitHub projects', '');
  for (const item of group.github.items) lines.push('- [' + item.name + '](' + item.url + ') — score ' + item.score.total + '/100; stars ' + item.score.stars + '; forks ' + item.score.forks + '; license ' + item.score.license + '; updated ' + item.score.updatedDays + ' days ago.');
  lines.push('', '### npm Registry search results (last-month downloads)', '');
  for (const item of group.npm.items) lines.push('- [' + item.name + '](' + item.url + ') — ' + (item.monthlyDownloads == null ? 'download count unavailable' : item.monthlyDownloads.toLocaleString() + ' downloads') + '.');
  lines.push('', '### Stack Overflow tags', '');
  for (const item of group.developerDemand.items) lines.push('- [' + item.name + '](' + item.url + ') — ' + item.questionCount.toLocaleString() + ' tagged questions.');
  lines.push('');
}
lines.push('## Google Trends Bangladesh', '', trends.items.length ? trends.items.map(item => '- ' + item.title + (item.traffic ? ' — ' + item.traffic : '')).join('\n') : 'No current RSS items were returned; use Google Trends Explore for exact keyword comparisons.', '', 'This is a current-trending RSS snapshot, not keyword history or proof that a specific tool is in demand.', '', '## Approval boundary', '', 'Research only. No tool installation, repository writes, dependency changes, database writes, or Production deployment. Owner approval is required before implementation.');
await writeFile('artifacts/jarvis-tool-research.md', lines.join('\n'));
console.log(JSON.stringify({ generatedAt, categories: results.length, githubProjects: results.reduce((sum,g)=>sum+g.github.items.length,0), npmPackages: results.reduce((sum,g)=>sum+g.npm.items.length,0), developerDemandTags: results.reduce((sum,g)=>sum+g.developerDemand.items.length,0), googleTrendsItems: trends.items.length }));
