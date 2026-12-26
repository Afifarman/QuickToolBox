import { mkdir, writeFile } from 'node:fs/promises';

const searches = [
  { category: 'PDF & Documents', query: 'pdf tools stars:>100' },
  { category: 'Image & Media', query: 'image compression OR image converter stars:>100' },
  { category: 'SEO & Web', query: 'seo tools OR sitemap generator stars:>100' },
  { category: 'Developer Utilities', query: 'developer tools OR json formatter stars:>100' },
  { category: 'Education', query: 'education tools OR calculator tools stars:>50' },
];
const score = repo => {
  const stars = Number(repo.stargazers_count || 0), forks = Number(repo.forks_count || 0);
  const days = Math.max(0, (Date.now() - new Date(repo.pushed_at || repo.updated_at).getTime()) / 86400000);
  return { total: Math.min(45, Math.round(Math.log10(stars + 1) * 10)) + Math.min(20, Math.round(Math.log10(forks + 1) * 8)) + (days < 30 ? 20 : days < 180 ? 14 : days < 365 ? 7 : 0) + (repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? 10 : 0) + (repo.archived ? 0 : 5), stars, forks, updatedDays: Math.round(days), license: repo.license?.spdx_id || 'Not declared' };
};
const results = await Promise.all(searches.map(async group => {
  const url = new URL('https://api.github.com/search/repositories');
  url.searchParams.set('q', group.query); url.searchParams.set('sort', 'stars'); url.searchParams.set('order', 'desc'); url.searchParams.set('per_page', '8');
  try {
    const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'QuickToolBox-JARVIS-Research' }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) return { category: group.category, status: response.status, items: [] };
    const data = await response.json();
    return { category: group.category, status: 200, items: (data.items || []).filter(repo => !repo.archived).map(repo => ({ name: repo.full_name, description: repo.description || '', url: repo.html_url, language: repo.language || 'Mixed', pushedAt: repo.pushed_at, score: score(repo) })).sort((a,b) => b.score.total - a.score.total) };
  } catch (error) { return { category: group.category, status: 'unavailable', error: error.message, items: [] }; }
}));
const generatedAt = new Date().toISOString();
const report = { generatedAt, source: 'GitHub public repository search API', methodology: 'Popularity proxy only: stars, forks, recent maintenance, declared license and archived status. Not website traffic, search volume or security certification.', results };
await mkdir('artifacts', { recursive: true });
await writeFile('artifacts/jarvis-tool-research.json', JSON.stringify(report, null, 2));
const lines = ['# JARVIS Weekly Tool Research', '', 'Generated: ' + generatedAt, '', '> Popularity score is a GitHub community proxy, not user traffic or search volume. Validate licenses, privacy, security, and QuickToolBox overlap before proposing implementation.', ''];
for (const group of results) { lines.push('## ' + group.category, ''); if (!group.items.length) lines.push('Source unavailable (HTTP ' + group.status + ').', ''); for (const item of group.items) lines.push('- [' + item.name + '](' + item.url + ') — score ' + item.score.total + '/100; ★ ' + item.score.stars + '; forks ' + item.score.forks + '; license ' + item.score.license + '; updated ' + item.score.updatedDays + ' days ago. ' + item.description, ''); }
lines.push('## Approval boundary', '', 'This report is research only. It does not install tools, change code, add dependencies, write application data, or deploy to Production. Owner approval is required before implementation.');
await writeFile('artifacts/jarvis-tool-research.md', lines.join('\\n'));
console.log(JSON.stringify({ generatedAt, groups: results.length, projects: results.reduce((sum, group) => sum + group.items.length, 0) }));
