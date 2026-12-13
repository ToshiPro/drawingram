// Rebuilds every fresco from its original drawing (`orig`) with the rules measured on the original game:
//   - each 10×15 section is cut to at most 4 colours (the least important colours are folded into the closest remaining one),
//   - it is repaired until whole-line logic solves it uniquely,
//   - then "deepened": a few cells along colour borders are nudged (at most EDITS per section) while the section stays uniquely solvable,
//     keeping the changes that lengthen the chain of deductions and shrink what can be filled straight away.
//     Small details (patches of SMALL cells or fewer: windows, birds, flowers) are never touched.
// node frescoes4.js            -> rewrites frescoes.json, frescoes_more.json, frescoes_wide.json (g and tiles only; names, sizes, palettes, order kept)
// node frescoes4.js --try N    -> only the N-th fresco overall, written to /tmp/fres4_try.json
const HC = require('./core.js'), fs = require('fs'), os = require('os'), cp = require('child_process');
let TW = 10, TH = 15; const MAXK = 4, EDITS = 12, ITERS = 1500, TARGET = 12, SMALL = 5;
// ONLY=file.json node frescoes4.js rebuilds just that file (new content); without it every file is rebuilt, which voids all fresco saves
const FILES = process.env.ONLY ? process.env.ONLY.split(',') : ['frescoes.json', 'frescoes_more.json', 'frescoes_wide.json', 'frescoes_portrait.json', 'frescoes_wide2.json', 'frescoes_portrait2.json'].filter(f => fs.existsSync(f));
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const dist = (a, b) => { const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2], rm = (a[0] + b[0]) / 2; return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db); };
// keep the 4 colours whose loss would cost the picture most; every other colour becomes its closest kept colour
function reduceTile(sub, pal, maxK = MAXK) {
  const cnt = new Map(); for (const c of sub) cnt.set(c, (cnt.get(c) || 0) + 1);
  const keep = new Set(cnt.keys()), map = new Map();
  while (keep.size > maxK) { let worst = -1, wc = 1e18; for (const c of keep) { let d = 1e18; for (const o of keep) if (o !== c) d = Math.min(d, dist(rgb(pal[c]), rgb(pal[o]))); let n = 0; for (const [x, v] of cnt) if (x === c || map.get(x) === c) n += v; const cost = n * d; if (cost < wc) { wc = cost; worst = c; } }
    keep.delete(worst); let to = -1, bd = 1e18; for (const o of keep) { const d = dist(rgb(pal[worst]), rgb(pal[o])); if (d < bd) { bd = d; to = o; } }
    map.set(worst, to); for (const [x, t] of map) if (t === worst) map.set(x, to); }
  return sub.map(c => map.has(c) ? map.get(c) : c);
}
const solveF = (g, k) => HC.solve(HC.makeClues(Int8Array.from(g), TW, TH, k), { full: true });
const score = (st, k) => st.rounds * 10 - 40 * st.firstRoundCells / (TW * TH * Math.max(1, k - 1));
// May cell i take colour c without spoiling the drawing?  No cut through a 1-cell-wide line, no spike, no orphan cell left behind,
// and no dent in a straight edge (upright edges of 3 cells or more, level edges of 6 or more): stripes, walls, roofs and horizons keep their shape,
// only ragged borders, short streaks and the ends of streaks move.
function clean(g, i, c) {
  const x = i % TW, y = Math.floor(i / TW), o = g[i], at = (xx, yy) => xx < 0 || yy < 0 || xx >= TW || yy >= TH ? -1 : (xx === x && yy === y ? c : g[yy * TW + xx]), was = (xx, yy) => xx < 0 || yy < 0 || xx >= TW || yy >= TH ? -1 : g[yy * TW + xx];
  if ((was(x - 1, y) !== o && was(x + 1, y) !== o) || (was(x, y - 1) !== o && was(x, y + 1) !== o)) return false;
  let same = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && was(x + dx, y + dy) === c) same++; if (same < 3) return false;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy, v = was(xx, yy); if (v < 0) continue;
    if (v === o && at(xx - 1, yy) !== v && at(xx + 1, yy) !== v && at(xx, yy - 1) !== v && at(xx, yy + 1) !== v) return false;
    if (v === c) { const lim = dy ? 6 : 3; let len = 1; for (const sgn of [1, -1]) for (let t = 1; t < lim; t++) { const px = x + dy * t * sgn, py = y + dx * t * sgn; if (was(px, py) === o && was(px + dx, py + dy) === c) len++; else break; } if (len >= lim) return false; } }
  return true;
}
function repair(grid, k, seed) { // like HC.repairPicture, with whole-line logic
  const rnd = HC.mulberry32(seed); let g = grid.slice(), res = solveF(g, k), edits = 0;
  while (!res.solved) { if (edits > 30) return null;
    const un = []; for (let i = 0; i < g.length; i++) if (res.dom[i] & (res.dom[i] - 1)) un.push(i);
    let best = null, bs = -1;
    for (let t = 0; t < Math.min(60, un.length * 3); t++) { const i = un[Math.floor(rnd() * un.length)], x = i % TW, y = Math.floor(i / TW), nb = new Set();
      if (y > 0) nb.add(g[i - TW]); if (y < TH - 1) nb.add(g[i + TW]); if (x > 0) nb.add(g[i - 1]); if (x < TW - 1) nb.add(g[i + 1]); nb.delete(g[i]); if (!nb.size) continue;
      const g2 = g.slice(); g2[i] = [...nb][Math.floor(rnd() * nb.size)]; if (new Set(g2).size < k) continue;
      const r2 = solveF(g2, k), sc = (r2.solved ? 1e6 : HC.countSolved(r2.dom)) + (clean(g, i, g2[i]) ? 3 : 0); if (sc > bs) { bs = sc; best = [g2, r2]; } }
    if (!best) return null; g = best[0]; res = best[1]; edits++; }
  return { g, res };
}
function deepen(base, g, k, seed) { // base = the section before any nudge, to count how far we drift from the drawing
  const rnd = HC.mulberry32(seed); let res = solveF(g, k), sc = score(res.stats, k);
  const lock = new Uint8Array(base.length), seen = new Uint8Array(base.length); // cells of small patches stay as drawn
  for (let s0 = 0; s0 < base.length; s0++) { if (seen[s0]) continue; const comp = [s0]; seen[s0] = 1; for (let q = 0; q < comp.length; q++) { const i = comp[q], x = i % TW, y = Math.floor(i / TW); for (const j of [y > 0 ? i - TW : -1, y < TH - 1 ? i + TW : -1, x > 0 ? i - 1 : -1, x < TW - 1 ? i + 1 : -1]) if (j >= 0 && !seen[j] && base[j] === base[s0]) { seen[j] = 1; comp.push(j); } } if (comp.length <= SMALL) for (const i of comp) lock[i] = 1; }
  const diff = a => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== base[i]) n++; return n; };
  for (let it = 0; it < ITERS && res.stats.rounds < TARGET; it++) {
    const i = Math.floor(rnd() * g.length), x = i % TW, y = Math.floor(i / TW), nb = []; if (lock[i]) continue;
    if (y > 0) nb.push(g[i - TW]); if (y < TH - 1) nb.push(g[i + TW]); if (x > 0) nb.push(g[i - 1]); if (x < TW - 1) nb.push(g[i + 1]);
    const opts = nb.filter(c => c !== g[i]); if (!opts.length) continue;
    const g2 = g.slice(); g2[i] = base[i] !== g[i] && rnd() < .5 ? base[i] : opts[Math.floor(rnd() * opts.length)]; if (g2[i] === g[i]) continue;
    if (g2[i] !== base[i] && !clean(g, i, g2[i])) continue;
    if (diff(g2) > EDITS || new Set(g2).size < k) continue;
    const r2 = solveF(g2, k); if (!r2.solved) continue; const s2 = score(r2.stats, k);
    if (s2 > sc || (s2 === sc && rnd() < .3)) { g = g2; res = r2; sc = s2; }
  }
  return { g, res, edits: diff(g) };
}
function build(f, seed0) {
  const W = f.W, H = f.H, src = f.orig.split('').map(Number), out = src.slice(), tx = W / TW, ty = H / TH, tiles = []; let fails = 0, ed = 0;
  for (let j = 0; j < ty; j++) for (let i = 0; i < tx; i++) {
    let sub = []; for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) sub.push(src[(j * TH + y) * W + i * TW + x]);
    sub = reduceTile(sub, f.pal); const cc = HC.compactColors(sub, f.pal.map((_, k) => k));
    let done = null;
    if (cc.k === 1) done = { g: cc.grid, res: { stats: { rounds: 1 } }, edits: 0 };
    else for (let s = 1; s <= 8 && !done; s++) { const rp = repair(cc.grid, cc.k, seed0 * 100 + s); if (rp) done = deepen(cc.grid, rp.g, cc.k, seed0 * 1000 + j * 31 + i * 7 + s); }
    if (!done) { fails++; tiles.push(null); continue; }
    ed += done.edits; done.g.forEach((v, n) => { out[(j * TH + Math.floor(n / TW)) * W + i * TW + n % TW] = cc.pal[v]; }); tiles.push({ k: cc.k, r: done.res.stats.rounds });
  }
  const rs = tiles.filter(Boolean).map(t => t.r).sort((a, b) => a - b);
  return { rec: Object.assign({}, f, { g: out.join(''), tiles, fails }), line: `${f.name.padEnd(18)} ${W}x${H} cells changed ${ed} fails ${fails} k ${tiles.map(t => t ? t.k : 'X').join('')} depth median ${rs[rs.length >> 1]} mean ${(rs.reduce((a, b) => a + b, 0) / rs.length).toFixed(1)} <=3: ${rs.filter(v => v <= 3).length} max ${rs[rs.length - 1]}` };
}
const all = () => FILES.flatMap(fn => JSON.parse(fs.readFileSync(fn, 'utf8')).map((f, n) => ({ fn, n, f })));
module.exports = { reduceTile, repair, deepen, solveF, size(w, h) { TW = w; TH = h; } }; // paintings4.js reuses the same steps on whole pictures
if (require.main !== module) { /* used as a library */ }
else if (process.argv[2] === '--child') { const A = all(), idx = +process.argv[3]; process.send(build(A[idx].f, idx + 1)); process.exit(0); }
else {
  const A = all(), only = process.argv[2] === '--try' ? [+process.argv[3]] : A.map((_, i) => i), res = new Array(A.length); let next = 0, running = 0; const N = Math.max(1, os.cpus().length), t0 = Date.now();
  const finish = () => { if (process.argv[2] === '--try') { fs.writeFileSync('/tmp/fres4_try.json', JSON.stringify(only.map(i => res[i]))); return; }
    for (const fn of FILES) fs.writeFileSync(fn, JSON.stringify(A.map((a, i) => a.fn === fn ? res[i] : null).filter(Boolean)));
    console.log('wrote', FILES.join(', '), ((Date.now() - t0) / 1000).toFixed(0) + 's'); };
  const launch = () => { while (running < N && next < only.length) { const idx = only[next++]; running++; const ch = cp.fork(__filename, ['--child', String(idx)]);
      ch.on('message', m => { res[idx] = m.rec; console.log(m.line); }); ch.on('exit', () => { running--; if (next < only.length) launch(); else if (!running) finish(); }); } };
  launch();
}
