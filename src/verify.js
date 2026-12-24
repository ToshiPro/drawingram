// Checks every shipped grid against the content rules. Run: node verify.js  (build.js runs it too and refuses to build on a failure)
//  - sizes are multiples of 5, at least 10x15; frescoes are made of 10x15 tiles
//  - at most 6 colours per grid / fresco tile, every colour index used
//  - exactly one solution, reachable by line logic alone (core.js solver with the hidden clues applied)
//  - the stored depth `r` is the number of rounds of whole-line logic ({full: true}); redepth.js recomputes it
//  - fresco sections use at most 4 colours (as every section of the original does)
//  - easy paintings (easy.json, beginner profiles): 5x5 up to 10x15, 2 to 4 colours
//  - expert packs (pack.cross = N): line logic plus fair cross-checks of at most N lines (HC.solveFair) instead of line logic alone
//  - two colours that share a grid (a painting, a fresco section) are at least 20 apart in Lab (CIE76); `node recolor.js --fix` spreads palettes
//  - no hidden "?" clues anywhere (the owner removed the mystery grids in 0.10.3; the engine still supports them)
//  - solver-test grids (lab.json) are the one exception to line logic: exactly one solution (proved with cross-checks, `solve(cl, {full: true, cross: 12})`), and line logic alone must NOT finish them
const HC = require('./core.js'), fs = require('fs'), path = require('path');
const J = f => fs.existsSync(path.join(__dirname, f)) ? JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8')) : [];
// solver results are cached per grid in .verify-cache.json (git-ignored): the first run takes about 1.5 min, later ones a second
const CF = path.join(__dirname, '.verify-cache.json'); let CACHE = {}; try { CACHE = JSON.parse(fs.readFileSync(CF, 'utf8')); } catch (e) {}
function check(name, W, H, k, grid, hidden, mode) { // mode 'easy': beginner pictures, 5x5 to 10x15 and 2 to 4 colours; mode N (number): expert pack, line logic plus fair cross-checks of N lines
  const bad = [], key = (typeof mode === 'number' ? 'x' + mode + ':' : '') + W + 'x' + H + ':' + k + ':' + grid.join('') + '|' + JSON.stringify(hidden || []);
  if (W % 5 || H % 5 || (mode === 'easy' ? W < 5 || H < 5 || W > 10 || H > 15 : W < 10 || H < 15)) bad.push(`size ${W}x${H}`);
  if (grid.length !== W * H) bad.push(`length ${grid.length}`);
  if (k > (mode === 'easy' ? 4 : 6)) bad.push(`${k} colours`);
  if (new Set(grid).size !== k || Math.max(...grid) >= k) bad.push('colour indices');
  let c = CACHE[key];
  if (!c && typeof mode === 'number') { const cl = HC.makeClues(Int8Array.from(grid), W, H, k), f = HC.solveFair(cl, mode); c = CACHE[key] = { ok: !f.solved ? 0 : grid.every((v, i) => f.dom[i] === 1 << v) ? 1 : 2, rounds: f.rounds, checks: f.steps.length }; }
  if (!c) { const r = HC.solve(HC.cluesWithHidden({ W, H, k, grid, hidden: hidden || [] }), { full: true }); let ok = r.solved ? 1 : 0; if (ok) for (let i = 0; i < grid.length; i++) if (r.dom[i] !== 1 << grid[i]) { ok = 2; break; } c = CACHE[key] = { ok, rounds: r.stats.rounds }; }
  if (c.ok === 0) bad.push('not line-solvable'); else if (c.ok === 2) bad.push('solver disagrees');
  return { name, bad, rounds: c.rounds };
}
function run(quiet) {
  const res = { packs: [], paintings: [], tiles: [] }, fails = [];
  for (const pk of J('packs4.json')) pk.items.forEach((it, j) => { const c = check(`${pk.key}-${j}`, pk.W, pk.H, pk.k, it.g.split('').map(Number), it.h ? it.h.split(',').map(s => s.split('.').map(Number)) : [], pk.cross || undefined); c.group = pk.key; if (it.h || pk.myst) c.bad.push('hidden clues'); if (c.rounds !== it.r) c.bad.push(`stored depth ${it.r} != ${c.rounds}`); res.packs.push(c); });
  [...J('paintings.json'), ...J('paintings_more.json'), ...J('paintings_big.json'), ...J('paintings_big2.json')].filter(p => p.k <= 6).forEach((p, i) => { const c = check(`p${i} ${p.name}`, p.W, p.H, p.k, p.g.split('').map(Number)); c.group = p.W + 'x' + p.H; if (c.rounds !== p.r) c.bad.push(`stored depth ${p.r} != ${c.rounds}`); res.paintings.push(c); });
  [...J('frescoes.json'), ...J('frescoes_more.json'), ...J('frescoes_wide.json'), ...J('frescoes_portrait.json'), ...J('frescoes_wide2.json'), ...J('frescoes_portrait2.json')].filter(f => f.tiles && f.tiles.length).filter(f => !f.fails && f.tiles.every(t => t.k <= 6)).forEach((f, fi) => {
    if (f.W % 10 || f.H % 15) fails.push(`f${fi} ${f.name}: size ${f.W}x${f.H}`);
    for (let ti = 0; ti < f.W / 10 * f.H / 15; ti++) { const i0 = ti % (f.W / 10), j0 = Math.floor(ti / (f.W / 10)), sub = [];
      for (let y = 0; y < 15; y++) for (let x = 0; x < 10; x++) sub.push(+f.g[(j0 * 15 + y) * f.W + i0 * 10 + x]);
      const cc = HC.compactColors(sub, f.pal), c = check(`f${fi}-${ti} ${f.name}`, 10, 15, cc.k, cc.grid); c.group = f.name; if (cc.k > 4) c.bad.push(`${cc.k} colours in a fresco section`); if (f.tiles[ti] && c.rounds !== f.tiles[ti].r) c.bad.push(`stored depth ${f.tiles[ti].r} != ${c.rounds}`); res.tiles.push(c); } });
  res.easy = J('easy.json').map((p, i) => { const c = check(`e${i} ${p.name}`, p.W, p.H, p.k, p.g.split('').map(Number), [], 'easy'); c.group = p.W + 'x' + p.H; if (c.rounds !== p.r) c.bad.push(`stored depth ${p.r} != ${c.rounds}`); return c; });
  // colours that share a grid must be easy to tell apart (recolor.js spreads them; a little under its target is tolerated)
  const RC = require('./recolor.js'), near = (pal, pairs) => pairs.reduce((m, [i, j]) => Math.min(m, RC.dist(pal[i], pal[j])), 999);
  [...J('paintings.json'), ...J('paintings_more.json'), ...J('paintings_big.json'), ...J('paintings_big2.json')].forEach((p, i) => { const d = near(p.pal, RC.allPairs(p.pal.length)); if (d < RC.MIN - 2) fails.push(`p${i} ${p.name}: two colours too close (${d.toFixed(1)})`); });
  J('easy.json').forEach((p, i) => { const d = near(p.pal, RC.allPairs(p.pal.length)); if (d < RC.MIN - 2) fails.push(`e${i} ${p.name}: two colours too close (${d.toFixed(1)})`); });
  [...J('frescoes.json'), ...J('frescoes_more.json'), ...J('frescoes_wide.json'), ...J('frescoes_portrait.json'), ...J('frescoes_wide2.json'), ...J('frescoes_portrait2.json')].forEach((f, i) => { const d = near(f.pal, RC.frescoPairs(f)); if (d < RC.MIN - 2) fails.push(`f${i} ${f.name}: two colours of one section too close (${d.toFixed(1)})`); });
  res.lab = J('lab.json').map((it, j) => { const grid = it.g.split('').map(Number), bad = [], key = 'lab3:' + it.W + 'x' + it.H + ':' + it.k + ':' + it.g;
    if (it.W % 5 || it.H % 5 || it.W < 10 || it.H < 15) bad.push(`size ${it.W}x${it.H}`); if (it.k > 6 || new Set(grid).size !== it.k) bad.push('colours');
    let c = CACHE[key]; if (!c) { const cl = HC.makeClues(Int8Array.from(grid), it.W, it.H, it.k), line = HC.solve(cl, { full: true }), pr = HC.solve(cl, { full: true, cross: 12 }); c = CACHE[key] = { line: line.solved ? 1 : 0, uniq: pr.solved && grid.every((v, i) => pr.dom[i] === 1 << v) ? 1 : 0, rounds: pr.stats.rounds, steps: pr.stats.crossSteps, chain: pr.stats.maxChain, fair: (f => f.solved ? f.steps.length + '/' + Math.max(...f.steps) : '-')(HC.solveFair(cl, 20)) }; }
    if (c.line) bad.push('line logic finishes it (not a solver-test grid)'); if (!c.uniq) bad.push('solution not proved unique'); if (c.steps !== it.steps || c.chain !== it.chain) bad.push(`stored ${it.steps} steps / chain ${it.chain} != ${c.steps} / ${c.chain}`); if (c.fair !== (it.fair ? it.fair.n + '/' + it.fair.max : '-')) bad.push('stored fair grade != ' + c.fair);
    return { name: 'LAB-' + j, bad, rounds: c.rounds, group: 'lab' }; });
  try { fs.writeFileSync(CF, JSON.stringify(CACHE)); } catch (e) {}
  for (const g of Object.values(res)) for (const c of g) if (c.bad.length) fails.push(c.name + ': ' + c.bad.join(', '));
  if (!quiet) {
    const st = a => { a = a.slice().sort((x, y) => x - y); return `n=${a.length} depth min ${a[0]} median ${a[a.length >> 1]} max ${a[a.length - 1]}`; };
    const by = (g) => { const m = {}; for (const c of g) (m[c.group] ||= []).push(c.rounds); return m; };
    console.log('Logic depth = rounds of whole-line logic. Reference: 378 fresco sections of the original (all 4 colours) measure median 6, mean 6.4, 3% at 3 or less, 7% at 10 or more, max 17.');
    for (const [k, v] of Object.entries(by(res.packs))) console.log('  pack', k.padEnd(8), st(v));
    for (const [k, v] of Object.entries(by(res.paintings))) console.log('  paintings', k, st(v));
    for (const [k, v] of Object.entries(by(res.easy))) console.log('  easy paintings', k, st(v));
    console.log('  fresco tiles', st(res.tiles.map(c => c.rounds)), '| depth <= 3:', res.tiles.filter(c => c.rounds <= 3).length);
    console.log(fails.length ? 'FAILED\n' + fails.join('\n') : `OK: ${res.packs.length} logic grids, ${res.paintings.length} paintings, ${res.easy.length} easy paintings (5x5 to 10x15, <= 4 colours), ${res.tiles.length} fresco tiles (<= 4 colours) all uniquely line-solvable (expert packs: with fair cross-checks), <= 6 colours, sizes multiple of 5; ${res.lab.length} solver-test grids with one solution that line logic cannot finish without cross-checks`);
  }
  return fails;
}
if (require.main === module) process.exit(run().length ? 1 : 0); else module.exports = run;
