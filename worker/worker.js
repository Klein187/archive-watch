// Archive Watch worker: fetches archive.org data for the page, and stores
// watched marks + resume spots per sync code in KV (binding: SYNC).
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,PUT,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const json = (body, status = 200, extra = {}) =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS, ...extra },
  });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });

    // /ia?u=<archive.org URL>  — read-only proxy, archive.org only
    if (url.pathname === '/ia' && req.method === 'GET') {
      let target;
      try { target = new URL(url.searchParams.get('u') || ''); } catch { return json({ error: 'bad url' }, 400); }
      if (target.protocol !== 'https:' || target.hostname !== 'archive.org') return json({ error: 'archive.org only' }, 400);
      const r = await fetch(target.toString(), {
        headers: { 'User-Agent': 'archive-watch/1.0', Accept: 'application/json' },
        cf: { cacheTtl: 600, cacheEverything: true },
      });
      return new Response(r.body, {
        status: r.status,
        headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/json', ...CORS },
      });
    }

    // /sync/<code>  — GET returns saved state, PUT replaces it
    const m = url.pathname.match(/^\/sync\/([a-z0-9-]{6,64})$/);
    if (m) {
      if (!env.SYNC) return json({ error: 'KV binding SYNC not set up' }, 501);
      const key = 'state:' + m[1];
      if (req.method === 'GET') return json((await env.SYNC.get(key)) || '{}', 200, { 'Cache-Control': 'no-store' });
      if (req.method === 'PUT') {
        const body = await req.text();
        if (body.length > 1_000_000) return json({ error: 'too large' }, 413);
        try { JSON.parse(body); } catch { return json({ error: 'not json' }, 400); }
        await env.SYNC.put(key, body);
        return json({ ok: true });
      }
    }
    return json({ error: 'not found' }, 404);
  },
};
