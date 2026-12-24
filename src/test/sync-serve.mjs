// the real service, in the real runtime, with a local database and block store; and the games on two ports would be two origins, so the devices are two browser contexts on one port
import { Miniflare } from 'miniflare'; import fs from 'fs'; import crypto from 'crypto';
const code = 'TESTFAMILY23', sp = crypto.createHash('sha256').update('games-sync:' + code).digest('hex');
const mf = new Miniflare({ modules: true, script: fs.readFileSync(new URL('../sync/worker.js', import.meta.url), 'utf8'), port: 8787, compatibilityDate: '2026-01-01', d1Databases: { DB: 'x' }, kvNamespaces: ['PACKS'] });
const db = await mf.getD1Database('DB');
await db.prepare('CREATE TABLE spaces (id TEXT PRIMARY KEY)').run(); await db.prepare('CREATE TABLE docs (sp TEXT NOT NULL, k TEXT NOT NULL, rev INTEGER NOT NULL, t INTEGER NOT NULL, dev TEXT, app TEXT, v TEXT NOT NULL, PRIMARY KEY (sp, k)) WITHOUT ROWID').run(); await db.prepare('INSERT INTO spaces VALUES (?)').bind(sp).run();
await mf.ready; console.log('up');
const kv = await mf.getKVNamespace('PACKS'); import('http').then(h => h.createServer(async (q, r) => { const d = (await db.prepare('SELECT k, rev, dev, length(v) n FROM docs').all()).results, l = (await kv.list()).keys; r.end(JSON.stringify({ d, packs: l.length })); }).listen(8788));
