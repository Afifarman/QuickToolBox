import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SEARCHES = [
  { category: 'PDF & Documents', q: 'pdf tools stars:>100' },
  { category: 'Image & Media', q: 'image compression OR image converter stars:>100' },
  { category: 'SEO & Web', q: 'seo tools OR sitemap generator stars:>100' },
  { category: 'Developer Utilities', q: 'developer tools OR json formatter stars:>100' },
  { category: 'Education', q: 'education tools OR calculator tools stars:>50' },
];

function score(repo) {
  const stars = Number(repo.stargazers_count || 0);
  const forks = Number(repo.forks_count || 0);
  const updatedDays = Math.max(0, (Date.now() - new Date(repo.pushed_at || repo.updated_at).getTime()) / 86400000);
  const popularity = Math.min(45, Math.round(Math.log10(stars + 1) * 10));
  const community = Math.min(20, Math.round(Math.log10(forks + 1) * 8));
  const freshness = updatedDays < 30 ? 20 : updatedDays < 180 ? 14 : updatedDays < 365 ? 7 : 0;
  const license = repo.license?.spdx_id && repo.license.spdx_id !== 'NOASSERTION' ? 10 : 0;
  const maintained = repo.archived ? 0 : 5;
  return { total: popularity + community + freshness + license + maintained, popularity, community, freshness, license, maintained, updatedDays: Math.round(updatedDays) };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const selected = searchParams.get('category');
  const searches = selected ? SEARCHES.filter(item => item.category === selected) : SEARCHES;
  if (!searches.length) return NextResponse.json({ ok: false, error: 'Unknown category' }, { status: 400 });
  const results = await Promise.all(searches.map(async item => {
    const url = new URL('https://api.github.com/search/repositories');
    url.searchParams.set('q', item.q);
    url.searchParams.set('sort', 'stars');
    url.searchParams.set('order', 'desc');
    url.searchParams.set('per_page', '6');
    try {
      const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'QuickToolBox-JARVIS-Research' }, signal: AbortSignal.timeout(9000), next: { revalidate: 3600 } });
      if (!response.ok) return { category: item.category, status: response.status === 403 || response.status === 429 ? 'rate_limited' : 'unavailable', items: [] };
      const payload = await response.json();
      return { category: item.category, status: 'ok', items: (payload.items || []).filter(repo => !repo.archived).map(repo => ({ name: repo.full_name, description: (repo.description || '').slice(0, 220), url: repo.html_url, stars: repo.stargazers_count, forks: repo.forks_count, license: repo.license?.spdx_id || 'Not declared', language: repo.language || 'Mixed', pushedAt: repo.pushed_at, score: score(repo) })) };
    } catch {
      return { category: item.category, status: 'unavailable', items: [] };
    }
  }));
  const ok = results.some(group => group.status === 'ok');
  return NextResponse.json({ ok, generatedAt: new Date().toISOString(), source: 'GitHub public repository search API', methodology: 'Popularity proxy: stars, forks, recent activity and declared license. This is not website traffic or proof of end-user demand.', results }, { headers: { 'Cache-Control': 'no-store' } });
}
