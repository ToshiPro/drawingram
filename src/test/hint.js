// play every grid of a sample with hints only: each hint must be sound (cells match the solution) and the grid must finish
const HC = require('../core.js'), fs = require('fs'), S = __dirname + '/../';
const packs = JSON.parse(fs.readFileSync(S + 'packs4.json')), easy = JSON.parse(fs.readFileSync(S + 'easy.json')), paint = JSON.parse(fs.readFileSync(S + 'paintings.json'));
const grids = [];
const dec = g => typeof g === 'string' ? Array.from(g, ch => parseInt(ch, 36)) : g;
for (const pk of packs) (pk.items || []).slice(0, +process.argv[2] || 2).forEach((it, j) => grids.push({ id: pk.key + '-' + j, W: it.W || pk.W, H: it.H || pk.H, k: it.k || pk.k, g: dec(it.g || it.grid) }));
easy.filter((_, i) => i % 40 === 0).forEach((p, i) => grids.push({ id: 'e' + i * 40, W: p.W, H: p.H, k: p.k, g: dec(p.g) }));
paint.slice(0, 3).forEach((p, i) => grids.push({ id: 'p' + i, W: p.W, H: p.H, k: p.k, g: dec(p.g) }));
let bad = 0;
for (const P of grids) { const cl = HC.makeClues(P.g, P.W, P.H, P.k), B = new Int8Array(P.W * P.H).fill(-1); let n = 0, tMax = 0, tSum = 0, types = { line0: 0, lineN: 0, cross: 0 }, maxAlso = 0, stuck = false;
  for (;;) { if (!B.includes(-1)) break; const t0 = Date.now(), h = HC.hint(cl, B), dt = Date.now() - t0; tMax = Math.max(tMax, dt); tSum += dt; n++;
    if (!h) { stuck = true; break; } if (!h.cells.length) { console.log('  empty hint', P.id); stuck = true; break; }
    for (const [i, c] of h.cells) { if (P.g[i] !== c) { console.log('  UNSOUND', P.id, i, c, P.g[i]); bad++; } if (B[i] >= 0) { console.log('  cell already painted', P.id); bad++; } B[i] = P.g[i]; }
    if (h.type === 'cross') types.cross++; else if (h.also.length) { types.lineN++; maxAlso = Math.max(maxAlso, h.also.length); } else types.line0++; }
  console.log(P.id.padEnd(10), (P.W + 'x' + P.H).padEnd(6), 'k' + P.k, stuck ? 'STUCK at ' + Array.from(B).filter(v => v >= 0).length + '/' + B.length : 'done', '| hints', n, '| own line', types.line0, 'with crossing lines', types.lineN, '(max ' + maxAlso + ')', 'cross-check', types.cross, '| ms avg', (tSum / n).toFixed(0), 'max', tMax);
  if (stuck) bad++; }
console.log('problems', bad);
