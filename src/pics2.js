// Converts sprites2.js into paintings_more.json (same record format as paintings.json).
// node pics2.js            -> repair all, write paintings_more.json
// node pics2.js --dry      -> no repair, write /tmp/sprites2_dry.json for previewing
// node pics2.js Name1,Name2 -> only those names (debug, writes /tmp/sprites2_sel.json)
const HC = require('./core.js'); const SP = require('./sprites2.js'); const fs = require('fs');
const dry = process.argv.includes('--dry');
const sel = process.argv.slice(2).find(a => !a.startsWith('--'));
const only = sel ? new Set(sel.split(',')) : null;

// Exhaustive greedy repair: at each step try every (stuck cell -> neighbor color) recolor, keep the one that
// lets line logic solve the most cells, minus lambda × visual cost (edits that punch holes inside a region cost more
// than edits that shift a boundary). Returns {grid, edits, rounds, cost} or null.
function smartRepair(grid, W, H, k, lambda, maxEdits, seed) {
  const rnd = HC.mulberry32(seed);
  let g = Int8Array.from(grid), res = HC.solve(HC.makeClues(g, W, H, k), {}), edits = 0, cost = 0;
  const nbrs = i => { const r = Math.floor(i / W), c = i % W, a = []; if (r > 0) a.push(i - W); if (r < H - 1) a.push(i + W); if (c > 0) a.push(i - 1); if (c < W - 1) a.push(i + 1); return a; };
  while (!res.solved) {
    if (edits >= maxEdits) return null;
    const un = []; for (let i = 0; i < g.length; i++) if (res.dom[i] & (res.dom[i] - 1)) un.push(i);
    let best = null, bestScore = -Infinity;
    for (const i of un) {
      const nb = nbrs(i), opts = new Set(nb.map(j => g[j])); opts.delete(g[i]);
      for (const nc of opts) {
        const g2 = Int8Array.from(g); g2[i] = nc;
        if (new Set(g2).size < k) continue;
        const c = nb.filter(j => g[j] === g[i]).length - nb.filter(j => g[j] === nc).length + 2;
        const r2 = HC.solve(HC.makeClues(g2, W, H, k), {});
        const sc = (r2.solved ? 1e6 : HC.countSolved(r2.dom)) - lambda * c + rnd() * 0.5;
        if (sc > bestScore) { bestScore = sc; best = { g2, r2, c }; }
      }
    }
    if (!best) return null;
    g = best.g2; res = best.r2; edits++; cost += best.c;
  }
  return { grid: Array.from(g), edits, rounds: res.stats.rounds, cost };
}
const visCost = (a, b, W, H) => { let c = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { const r = Math.floor(i / W), x = i % W; const nb = []; if (r > 0) nb.push(i - W); if (r < H - 1) nb.push(i + W); if (x > 0) nb.push(i - 1); if (x < W - 1) nb.push(i + 1); c += nb.filter(j => a[j] === a[i]).length - nb.filter(j => a[j] === b[i]).length + 2; } return c; };
const out = [], rejects = [];
const names = new Set();
for (const s of SP) {
  if (only && !only.has(s.name)) continue;
  if (names.has(s.name)) throw 'duplicate name ' + s.name; names.add(s.name);
  const H = s.rows.length, W = s.rows[0].length;
  const bad = s.rows.findIndex(r => r.length !== W); if (bad >= 0) { console.log('BAD ROW', s.name, bad, JSON.stringify(s.rows[bad]), s.rows[bad].length); rejects.push(s.name); continue; }
  if (!((W === 10 && H === 15) || (W === 15 && H === 20))) console.log('WARN size', s.name, W, H);
  const keys = Object.keys(s.pal);
  const grid = []; for (const r of s.rows) for (const ch of r) { const i = keys.indexOf(ch); if (i < 0) throw s.name + ' unknown ' + ch; grid.push(i); }
  const cc = HC.compactColors(grid, keys.map(k => s.pal[k]));
  if (cc.k > 6) { console.log('TOO MANY COLORS', s.name, cc.k); rejects.push(s.name); continue; }
  if (cc.k < keys.length) console.log('note: unused palette letters in', s.name);
  if (dry) { out.push({ name: s.name, W, H, k: cc.k, pal: cc.pal, g: cc.grid.join(''), orig: cc.grid.join('') }); continue; }
  const limit = Math.round(W * H * 0.05), t = Date.now();
  let best = null;
  const better = (r) => r && (!best || r.edits < best.edits || (r.edits === best.edits && r.cost < best.cost));
  for (let seed = 1; seed <= 10 && (!best || best.edits > 0); seed++) {
    const r = HC.repairPicture(cc.grid, W, H, cc.k, { seed, maxEdits: best ? best.edits - 1 : limit + 4, tries: 60 });
    if (r) r.cost = visCost(cc.grid, r.grid, W, H);
    if (better(r)) best = r;
  }
  for (const [lambda, seed] of [[0, 1], [3, 2], [8, 3], [20, 4]]) {
    if (best && best.edits <= 1) break;
    const r = smartRepair(cc.grid, W, H, cc.k, lambda, best ? best.edits : limit + 4, seed);
    if (better(r)) { r.smart = lambda; best = r; }
  }
  const ok = best && best.edits <= limit;
  console.log(s.name.padEnd(16), `${W}x${H}`, 'k=' + cc.k, best ? `edits ${best.edits}/${limit} cost ${best.cost} rounds ${best.rounds}${best.smart != null ? ' smart' + best.smart : ''}` : 'FAILED', ok ? '' : 'REJECT', (Date.now() - t) + 'ms');
  if (!ok) { rejects.push(s.name); continue; }
  out.push({ name: s.name, W, H, k: cc.k, pal: cc.pal, g: best.grid.join(''), orig: cc.grid.join(''), r: best.rounds });
}
const file = dry ? '/tmp/sprites2_dry.json' : only ? '/tmp/sprites2_sel.json' : 'paintings_more.json';
fs.writeFileSync(file, JSON.stringify(out));
const by = {}; for (const p of out) by[p.W + 'x' + p.H] = (by[p.W + 'x' + p.H] || 0) + 1;
console.log('wrote', file, out.length, JSON.stringify(by), 'maxK', Math.max(...out.map(p => p.k)), 'rejects', rejects.join(', ') || 'none');
if (!dry) { const e = out.map(p => [...p.g].filter((c, i) => c !== p.orig[i]).length); console.log('edits total', e.reduce((a, b) => a + b, 0), 'max', Math.max(...e), 'zero-edit', e.filter(x => !x).length); }
