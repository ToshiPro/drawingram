// Saves of the games, shared between the owner's devices. Cloudflare Worker "games-sync": D1 (DB: small documents with a revision) + KV (PACKS: blocks of a Golden Pixel map, never changed once written).
// Every call is a POST (the service worker of the games keeps GETs) with the code of the family in X-Key; only its hash is known here, in the table spaces. Deployed by API, see README
const OK = /^(https:\/\/toshipro\.github\.io|http:\/\/localhost:\d+)$/, KEY = /^[\w.~-]{1,80}$/, ID = /^[0-9a-f]{32}$/;
const hex = b => [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join('');
export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '', cors = OK.test(o) ? { 'Access-Control-Allow-Origin': o, 'Vary': 'Origin', 'Access-Control-Allow-Headers': 'X-Key,X-Meta,Content-Type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' } : {};
    const js = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return js({ e: 'method' }, 405);
    try {
      const code = req.headers.get('X-Key') || ''; if (!/^[0-9A-Z]{8,32}$/.test(code)) return js({ e: 'code' }, 401);
      const sp = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('games-sync:' + code)));
      if (!await env.DB.prepare('SELECT 1 FROM spaces WHERE id = ?').bind(sp).first()) return js({ e: 'code' }, 401);
      const u = new URL(req.url), id = u.searchParams.get('id') || '', pk = i => sp.slice(0, 16) + ':' + i;
      switch (u.pathname) {
        case '/list': return js((await env.DB.prepare('SELECT k, rev, t, dev FROM docs WHERE sp = ?').bind(sp).all()).results);
        case '/get': { const { k } = await req.json(); return js(await env.DB.prepare('SELECT k, rev, t, dev, app, v FROM docs WHERE sp = ? AND k = ?').bind(sp, k).first()); }
        // written only over the revision that the device knows; else 409 with nothing changed. keep: the version replaced stays as k~old. drop: blocks that nothing refers to any more
        case '/put': { const m = JSON.parse(req.headers.get('X-Meta') || '{}'), v = await req.text(); if (!KEY.test(m.k || '') || !(m.base >= 0) || v.length > 1.9e6) return js({ e: 'input' }, 400); const now = Math.min(Date.now(), +m.t || Infinity), dev = String(m.dev || '').slice(0, 40), app = String(m.app || '').slice(0, 12);
          const put = m.base === 0 ? env.DB.prepare('INSERT INTO docs (sp, k, rev, t, dev, app, v) VALUES (?1, ?2, 1, ?3, ?4, ?5, ?6) ON CONFLICT DO NOTHING').bind(sp, m.k, now, dev, app, v) : env.DB.prepare('UPDATE docs SET rev = rev + 1, t = ?3, dev = ?4, app = ?5, v = ?6 WHERE sp = ?1 AND k = ?2 AND rev = ?7').bind(sp, m.k, now, dev, app, v, m.base);
          const old = m.keep ? [env.DB.prepare("INSERT INTO docs (sp, k, rev, t, dev, app, v) SELECT sp, k || '~old', 1, t, dev, app, v FROM docs WHERE sp = ?1 AND k = ?2 AND rev = ?3 ON CONFLICT (sp, k) DO UPDATE SET rev = rev + 1, t = excluded.t, dev = excluded.dev, app = excluded.app, v = excluded.v").bind(sp, m.k, m.base)] : [];
          const r = await env.DB.batch([...old, put]); if (!r[r.length - 1].meta.changes) return js({ e: 'conflict' }, 409);
          const drop = (m.drop || []).filter(i => ID.test(i)).slice(0, 40); await Promise.allSettled(drop.map(i => env.PACKS.delete(pk(i)))); return js({ rev: m.base + 1, t: now }); }
        case '/pack': { if (!ID.test(id)) return js({ e: 'input' }, 400); const n = +req.headers.get('Content-Length') || 0; if (!n || n > 24e6) return js({ e: 'size' }, 413); await env.PACKS.put(pk(id), req.body); return js({ ok: 1 }); }
        case '/unpack': { if (!ID.test(id)) return js({ e: 'input' }, 400); const b = await env.PACKS.get(pk(id), { type: 'stream' }); return b ? new Response(b, { headers: { ...cors, 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' } }) : js({ e: 'none' }, 404); }
        case '/drop': { const { ids } = await req.json(); await Promise.allSettled((ids || []).filter(i => ID.test(i)).slice(0, 40).map(i => env.PACKS.delete(pk(i)))); return js({ ok: 1 }); }
      }
      return js({ e: 'path' }, 404);
    } catch (e) { console.error(e); return js({ e: 'server', m: String(e && e.message || e).slice(0, 200) }, 500); }
  }
};
