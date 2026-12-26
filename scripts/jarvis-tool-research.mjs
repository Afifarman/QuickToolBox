import { mkdir, writeFile } from 'node:fs/promises';

const searches = [
  { category: 'PDF & Documents', query: 'pdf tools stars:>100', npm: 'pdf tools', tag: 'pdf' },
  { category: 'Image & Media', query: 'image compression OR image converter stars:>100', npm: 'image compression image converter', tag: 'image-processing' },
  { category: 'SEO & Web', query: 'seo tools OR sitemap generator stars:>100', npm: 'seo sitemap', tag: 'seo' },
  { category: 'Developer Utilities', query: 'developer tools OR json formatter stars:>100', npm: 'json formatter developer tools', tag: 'json' },
  { category: 'Education', query: 'education tools OR calculator tools stars:>50', npm: 'calculator math education', tag: 'math' },
];
const headers = { 'User-Agent': 'QuickToolBox-JARVIS-Research/1.0', Accept: 'application/json' };
async function getJson(url) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}
const github = repo => {
  const days = Math.max(0, (Date.now() - new Date(repo.pushed_at || repo.updated_at).getTime()) / 86400000);
  const stars = Number(repo.stargazers_count || 0), forks = Number(repo.forks_count || 0);
  return { total: Math.min(45, Math.round(Math.log10(stars + 1) * 10)) + Math.min(20, Math.round(Math.log10(forks + 1) * 8)) + (days < 30 ? 20 : days < 180 ? 14 : days < 365 ? 7 : 0) + (repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? 10 : 0) + (repo.archived ? 0 : 5), stars, forks, updatedDays: Math.round(days), license: repo.license?.spdx_id || 'Not declared' };
};
const results = await Promise.all(searches.map(async group => {
  const query = new URL('https://api.github.com/search/repositories');
  query.searchParams.set('q', group.query); query.searchParams.set('sort', 'stars'); query.searchParams.set('order', 'desc'); query.searchParams.set('per_page', '8');
  const npmQuery = new URL('https://registry.npmjs.org/-/v1/search');
  npmQuery.searchParams.set('text', group.npm); npmQuery.searchParams.set('size', '3'); npmQuery.searchParams.set('popularity', '0.8');
  const tagQuery = new URL('https://api.stackexchange.com/2.3/tags');
  tagQuery.searchParams.set('order', 'desc'); tagQuery.searchParams.set('sort', 'popular'); tagQuery.searchParams.set('inname', group.tag); tagQuery.searchParams.set('site', 'stackoverflow'); tagQuery.searchParams.set('pagesize', '5');
  const [gh, npm, demand] = await Promise.allSettled([getJson(query), getJson(npmQuery), getJson(tagQuery)]);
  const repositories = gh.status === 'fulfilled' ? (gh.value.items || []).filter(repo => !repo.archived).map(repo => ({ name: repo.full_name, description: repo.description || '', url: repo.html_url, score: github(repo) })).sort((a,b) => b.score.total - a.score.total) : [];
  const packages = npm.status === 'fulfilled' ? await Promise.all((npm.value.objects || []).map(async entry => {
    const name = entry.package?.name; if (!name) return null;
    try { const data = await getJson('https://api.npmjs.org/downloads/point/last-month/' + encodeURIComponent(name)); return { name, version: entry.package.version, description: entry.package.description || '', url: entry.package.links?.npm || 'https://www.npmjs.com/package/' + encodeURIComponent(name), monthlyDownloads: data.downloads ?? null }; }
    catch { return { name, version: entry.package.version, description: entry.package.description || '', url: entry.package.links?.npm || 'https://www.npmjs.com/package/' + encodeURIComponent(name), monthlyDownloads: null }; }
  })) : [];
  const tags = demand.status === 'fulfilled' ? (demand.value.items || []).map(tag => ({ name: tag.name, questionCount: tag.count, url: 'https://stackoverflow.com/questions/tagged/' + encodeURIComponent(tag.name) })) : [];
  return { category: group.category, github: { status: gh.status, items: repositories }, npm: { status: npm.status, items: packages.filter(Boolean) }, developerDemand: { status: demand.status, items: tags } };
}));
let trends = { status: 'unavailable', region: 'BD', items: [] };
try {
  const response = await fetch('https://trends.google.com/trending/rss?geo=BD', { headers: { 'User-Agent': headers['User-Agent'], Accept: 'application/rss+xml, application/xml' }, signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const xml = await response.text();
  const decode = value => value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
  trends = { status: 'fulfilled', region: 'BD', items: [...xml.matchAll(/<item>([\\s\\S]*?)<\\/item>/g)].slice(0,15).map(match => { const read = tag => decode(match[1].match(new RegExp('<' + tag + '>([\\s\\S]*?)<\\/' + tag + '>'))?.[1] || ''); return { title: read('title'), traffic: read('ht:approx_traffic'), link: read('link') }; }).filter(item => item.title), note: 'Current trending topics only; not historical keyword volume or tool-specific demand.' };
} catch (error) { trends.error = error.message; }
const generatedAt = new Date().toISOString();
const report = { generatedAt, region: 'BD', sources: ['GitHub public repository search', 'npm Registry + npm Downloads API last-month counts', 'Stack Exchange public API / Stack Overflow tag counts', 'Google Trends public Trending RSS'], googleTrendsApiNote: 'The official Google Trends API is alpha access for a limited set of testers; this report uses only the public Trending RSS feed.', methodology: 'Do not equate package downloads, developer questions, GitHub stars or general trending searches with consumer traffic or direct tool demand.', results, trends };
await mkdir('artifacts', { recursive: true });
await writeFile('artifacts/jarvis-tool-research.json', JSON.stringify(report, null, 2));
const lines = ['# JARVIS Weekly Tool Research', '', 'Generated: ' + generatedAt, 'Region: Bangladesh', '', '> Evidence is multi-source but not direct QuickToolBox visitor analytics. Validate exact keyword interest, product fit, privacy, license and security before proposing a build.', ''];
for (const group of results) {
  lines.push('## ' + group.category, '', '### GitHub projects', '');
  for (const item of group.github.items) lines.push('- [' + item.name + '](' + item.url + ') — score ' + item.score.total + '/100; stars ' + item.score.stars + '; forks ' + item.score.forks + '; license ' + item.score.license + '; updated ' + item.score.updatedDays + ' days ago.');
  lines.push('', '### npm packages (last-month downloads)', '');
  for (const item of group.npm.items) lines.push('- [' + item.name + '](' + item.url + ') — ' + (item.monthlyDownloads == null ? 'download count unavailable' : item.monthlyDownloads.toLocaleString() + ' downloads') + '; ' + item.description);
  lines.push('', '### Stack Overflow tags', '');
  for (const item of group.developerDemand.items) lines.push('- [' + item.name + '](' + item.url + ') — ' + item.questionCount.toLocaleString() + ' tagged questions');
  lines.push('');
}
lines.push('## Google Trends Bangladesh', '', trends.status === 'fulfilled' ? trends.items.map(item => '- ' + item.title + (item.traffic ? ' — ' + item.traffic : '') + (item.link ? ' (' + item.link + ')' : '')).join('\n') : 'Feed unavailable: ' + (trends.error || 'unknown'), '', 'This is a current-trending RSS snapshot, not keyword history or proof that a specific tool is in demand.', '', '## Approval boundary', '', 'Research only. No tool installation, repository writes, dependency changes, database writes, or Production deployment. Owner approval is required before implementation.');
await writeFile('artifacts/jarvis-tool-research.md', lines.join('\n'));
console.log(JSON.stringify({ generatedAt, categories: results.length, githubProjects: results.reduce((sum,g)=>sum+g.github.items.length,0), npmPackages: results.reduce((sum,g)=>sum+g.npm.items.length,0), demandTags: results.reduce((sum,g)=>sum+g.developerDemand.items.length,0), trends: trends.items?.length || 0 }));
