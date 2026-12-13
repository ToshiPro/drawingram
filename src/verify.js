// Checks every shipped grid against the content rules. Run: node verify.js  (build.js runs it too and refuses to build on a failure)
//  - sizes are multiples of 5, at least 10x15; frescoes are made of 10x15 tiles
//  - at most 6 colours per grid / fresco tile, every colour index used
//  - exactly one solution, reachable by line logic alone (core.js solver, tier 1, with the hidden clues applied)
const HC = require('./core.js'), fs = require('fs'), path = require('path');
const J = f => fs.existsSync(path.join(__dirname, f)) ? JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8')) : [];
function check(name, W, H, k, grid, hidden) {
  const bad = [];
  if (W % 5 || H % 5 || W < 10 || H < 15) bad.push(`size ${W}x${H}`);
  if (grid.length !== W * H) bad.push(`length ${grid.length}`);
  if (k > 6) bad.push(`${k} colours`);
  if (new Set(grid).size !== k || Math.max(...grid) >= k) bad.push('colour indices');
  const r = HC.solve(HC.cluesWithHidden({ W, H, k, grid, hidden: hidden || [] }), {});
  if (!r.solved) bad.push('not line-solvable');
  else for (let i = 0; i < grid.length; i++) if (r.dom[i] !== 1 << grid[i]) { bad.push('solver disagrees'); break; }
  return { name, bad, rounds: r.stats.rounds };
}
function run(quiet) {
  const res = { packs: [], paintings: [], tiles: [] }, fails = [];
  for (const pk of J('packs4.json')) pk.items.forEach((it, j) => { const c = check(`${pk.key}-${j}`, pk.W, pk.H, pk.k, it.g.split('').map(Number), it.h ? it.h.split(',').map(s => s.split('.').map(Number)) : []); c.group = pk.key; if (c.rounds !== it.r) c.bad.push(`stored depth ${it.r} != ${c.rounds}`); res.packs.push(c); });
  [...J('paintings.json'), ...J('paintings_more.json')].filter(p => p.k <= 6).forEach((p, i) => { const c = check(`p${i} ${p.name}`, p.W, p.H, p.k, p.g.split('').map(Number)); c.group = p.W + 'x' + p.H; res.paintings.push(c); });
  [...J('frescoes.json'), ...J('frescoes_more.json'), ...J('frescoes_wide.json')].filter(f => !f.fails && f.tiles.every(t => t.k <= 6)).forEach((f, fi) => {
    if (f.W % 10 || f.H % 15) fails.push(`f${fi} ${f.name}: size ${f.W}x${f.H}`);
    for (let ti = 0; ti < f.W / 10 * f.H / 15; ti++) { const i0 = ti % (f.W / 10), j0 = Math.floor(ti / (f.W / 10)), sub = [];
      for (let y = 0; y < 15; y++) for (let x = 0; x < 10; x++) sub.push(+f.g[(j0 * 15 + y) * f.W + i0 * 10 + x]);
      const cc = HC.compactColors(sub, f.pal), c = check(`f${fi}-${ti} ${f.name}`, 10, 15, cc.k, cc.grid); c.group = f.name; res.tiles.push(c); } });
  for (const g of Object.values(res)) for (const c of g) if (c.bad.length) fails.push(c.name + ': ' + c.bad.join(', '));
  if (!quiet) {
    const st = a => { a = a.slice().sort((x, y) => x - y); return `n=${a.length} depth min ${a[0]} median ${a[a.length >> 1]} max ${a[a.length - 1]}`; };
    const by = (g) => { const m = {}; for (const c of g) (m[c.group] ||= []).push(c.rounds); return m; };
    console.log('Logic depth = solver rounds. Reference: the 10x15 fresco tile in the original recording measures 8.');
    for (const [k, v] of Object.entries(by(res.packs))) console.log('  pack', k.padEnd(8), st(v));
    for (const [k, v] of Object.entries(by(res.paintings))) console.log('  paintings', k, st(v));
    console.log('  fresco tiles', st(res.tiles.map(c => c.rounds)), '| depth <= 3:', res.tiles.filter(c => c.rounds <= 3).length);
    console.log(fails.length ? 'FAILED\n' + fails.join('\n') : `OK: ${res.packs.length} logic grids, ${res.paintings.length} paintings, ${res.tiles.length} fresco tiles all uniquely line-solvable, <= 6 colours, sizes multiple of 5`);
  }
  return fails;
}
if (require.main === module) process.exit(run().length ? 1 : 0); else module.exports = run;
