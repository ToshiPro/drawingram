// Builds frescoes_wide.json from scenes3.js: 100×60 pictures = 10×4 tiles (same pipeline and record format as frescoes2.js).
// Each 10×15 tile is first reduced to at most 6 colors (rarest colors recolored to their most common neighbor),
// then repaired until line logic solves it uniquely.
// node frescoes3.js                 -> all scenes, writes frescoes_wide.json
// node frescoes3.js "Name1,Name2"    -> only those scenes, writes /tmp/frescoes_wide_sel.json
// Scenes run in parallel child processes (one per CPU).
const HC = require('./core.js'), fs = require('fs'), os = require('os'), cp = require('child_process');
const TW = 10, TH = 15, MAXK = 6;

function reduceTile(sub) {
  for (;;) {
    const cnt = new Map(); for (const c of sub) cnt.set(c, (cnt.get(c) || 0) + 1);
    if (cnt.size <= MAXK) return sub;
    let rare = -1, rc = 1e9; for (const [c, n] of cnt) if (n < rc) { rc = n; rare = c; }
    const common = [...cnt].filter(([c]) => c !== rare).sort((a, b) => b[1] - a[1])[0][0];
    // recolor cells of the rarest color, repeatedly taking the most common non-rare 4-neighbor
    let left = true;
    while (left) {
      left = false; const upd = [];
      for (let i = 0; i < sub.length; i++) if (sub[i] === rare) {
        const x = i % TW, y = Math.floor(i / TW), nb = new Map();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= TW || yy >= TH) continue; const c = sub[yy * TW + xx]; if (c !== rare) nb.set(c, (nb.get(c) || 0) + 1); }
        if (nb.size) upd.push([i, [...nb].sort((a, b) => b[1] - a[1] || cnt.get(b[0]) - cnt.get(a[0]))[0][0]]); else left = true;
      }
      if (!upd.length && left) { for (let i = 0; i < sub.length; i++) if (sub[i] === rare) sub[i] = common; left = false; }
      for (const [i, c] of upd) sub[i] = c;
    }
  }
}

function repairTile(cc) {
  if (cc.k === 1) return { grid: cc.grid, edits: 0, rounds: 1 };
  let best = null;
  const plans = [[1, 5, 14, 40], [6, 12, 22, 60], [13, 24, 32, 80]];
  for (const [s0, s1, maxEdits, tries] of plans) {
    for (let seed = s0; seed <= s1 && (!best || best.edits > 1); seed++) {
      const r = HC.repairPicture(cc.grid, TW, TH, cc.k, { seed, maxEdits: best ? Math.min(maxEdits, best.edits - 1) : maxEdits, tries });
      if (r && (!best || r.edits < best.edits)) best = r;
    }
    if (best) break;
  }
  return best;
}

function buildScene(idx) {
  const scenes = require('./scenes3.js');
  const { name, cv, pal } = scenes[idx](); const W = cv.W, H = cv.H, g = Array.from(cv.g), orig = g.slice();
  if (W % TW || H % TH) throw name + ' size not multiple of tile';
  if (pal.length > 10) throw name + ' palette > 10';
  const tx = W / TW, ty = H / TH, tiles = []; let edits = 0, fails = 0, recol = 0; const t0 = Date.now();
  for (let j = 0; j < ty; j++) for (let i = 0; i < tx; i++) {
    let sub = []; for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) sub.push(g[(j * TH + y) * W + i * TW + x]);
    const before = sub.slice(); sub = reduceTile(sub); recol += sub.filter((c, n) => c !== before[n]).length;
    const cc = HC.compactColors(sub, pal.map((_, k) => k));
    const best = repairTile(cc);
    if (!best) { fails++; tiles.push(null); continue; }
    edits += best.edits;
    best.grid.forEach((v, n) => { const y = Math.floor(n / TW), x = n % TW; g[(j * TH + y) * W + i * TW + x] = cc.pal[v]; });
    tiles.push({ k: cc.k, r: best.rounds });
  }
  const line = `${name.padEnd(18)} ${W}x${H} ${tx * ty} tiles  recolored ${recol}  edits ${edits}  fails ${fails}  k ${tiles.map(t => t ? t.k : 'X').join('')}  rounds ${tiles.map(t => t ? t.r : 'X').join(',')}  ${((Date.now() - t0) / 1000).toFixed(0)}s`;
  return { rec: { name, W, H, pal, g: g.join(''), orig: orig.join(''), tiles, fails }, line };
}

if (process.argv[2] === '--child') {
  const idx = +process.argv[3]; process.send(buildScene(idx)); process.exit(0);
} else {
  const scenes = require('./scenes3.js');
  const names = scenes.map(mk => mk().name);
  const sel = process.argv[2] ? new Set(process.argv[2].split(',')) : null;
  const todo = names.map((n, i) => i).filter(i => !sel || sel.has(names[i]));
  const results = new Array(names.length); let next = 0, running = 0;
  const N = Math.max(1, os.cpus().length);
  const launch = () => {
    while (running < N && next < todo.length) {
      const idx = todo[next++]; running++;
      const ch = cp.fork(__filename, ['--child', String(idx)]);
      ch.on('message', m => { results[idx] = m.rec; console.log(m.line); });
      ch.on('exit', () => { running--; if (next < todo.length) launch(); else if (!running) finish(); });
    }
  };
  const finish = () => {
    const out = results.filter(Boolean);
    const file = sel ? '/tmp/frescoes_wide_sel.json' : 'frescoes_wide.json';
    fs.writeFileSync(file, JSON.stringify(out));
    const tiles = out.flatMap(f => f.tiles), maxK = Math.max(...tiles.map(t => t ? t.k : 0));
    console.log('wrote', file, out.length, 'frescoes', tiles.length, 'tiles', 'fails', out.reduce((a, f) => a + f.fails, 0), 'maxK', maxK, 'trivial(r<=2)', tiles.filter(t => t && t.r <= 2).length);
  };
  launch();
}
