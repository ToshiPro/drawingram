// Recomputes the stored logic depth (`r`) of every grid with whole-line logic (solve(..., {full: true})): the number of rounds a player
// needs when every line is reasoned on with all its colours together. Grids, palettes and their order are NOT touched, so saves stay valid.
// Run: node redepth.js   (after adding content; verify.js checks the stored values)
const HC = require('./core.js'), fs = require('fs');
const depth = (W, H, k, grid, hidden) => { const r = HC.solve(HC.cluesWithHidden({ W, H, k, grid, hidden: hidden || [] }), { full: true }); if (!r.solved) throw new Error('not line-solvable'); return r.stats.rounds; };
let n = 0, ch = 0; const t0 = Date.now();
const packs = JSON.parse(fs.readFileSync('packs4.json', 'utf8'));
for (const pk of packs) for (const it of pk.items) { const d = depth(pk.W, pk.H, pk.k, it.g.split('').map(Number), it.h ? it.h.split(',').map(s => s.split('.').map(Number)) : []); n++; if (d !== it.r) { it.r = d; ch++; } }
fs.writeFileSync('packs4.json', JSON.stringify(packs));
for (const f of ['paintings.json', 'paintings_more.json', 'paintings_big.json', 'paintings_big2.json']) { const P = JSON.parse(fs.readFileSync(f, 'utf8')); for (const p of P) { const d = depth(p.W, p.H, p.k, p.g.split('').map(Number)); n++; if (d !== p.r) { p.r = d; ch++; } } fs.writeFileSync(f, JSON.stringify(P)); }
for (const file of ['frescoes.json', 'frescoes_more.json', 'frescoes_wide.json']) { if (!fs.existsSync(file)) continue; const F = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const f of F) { const tx = f.W / 10; f.tiles.forEach((t, ti) => { if (!t) return; const i0 = ti % tx, j0 = Math.floor(ti / tx), sub = []; for (let y = 0; y < 15; y++) for (let x = 0; x < 10; x++) sub.push(+f.g[(j0 * 15 + y) * f.W + i0 * 10 + x]); const cc = HC.compactColors(sub, f.pal), d = depth(10, 15, cc.k, cc.grid); n++; if (d !== t.r) { t.r = d; ch++; } }); }
  fs.writeFileSync(file, JSON.stringify(F)); }
console.log(`depth recomputed for ${n} grids, ${ch} changed, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
