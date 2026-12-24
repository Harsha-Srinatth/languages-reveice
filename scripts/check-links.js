// Confirms every learning link still opens. YouTube links are checked with its public
// oEmbed service, because YouTube returns a normal page even for deleted videos.
import { tracks } from '../server/content/index.js';

const links = tracks.flatMap((t) => t.resources.map((r) => ({ track: t.id, ...r })));
const get = (url) => fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'Mozilla/5.0 (link check)' } });

const results = await Promise.all(links.map(async (l) => {
  const yt = /youtube\.com\/(watch|playlist)/.test(l.url);
  try {
    const res = await get(yt ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(l.url)}` : l.url);
    const real = yt && res.ok ? await res.json() : null;
    return { ...l, status: res.status, real: real && `${real.title} (${real.author_name})` };
  } catch (err) { return { ...l, status: err.cause?.code ?? err.name }; }
}));
for (const r of results) {
  if (r.status !== 200) console.log(`✗ ${r.status}  ${r.track}: ${r.title}  ${r.url}`);
  else if (r.real) console.log(`✓ ${r.track}: "${r.title}" by ${r.by}  =  ${r.real}`);
}
console.log(`${results.filter((r) => r.status === 200).length} of ${results.length} links open.`);
