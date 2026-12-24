// Appends levels to ../tubes.json from candidates written by gen.c (one <pack key>.jsonl per pack). Ids are <pack>-<index>, so levels are only ever
// ADDED at the end of a pack; the app shows a pack by difficulty (TVIEW in sort.js), so the new ones fall in between the old ones.
// Usage: node grow.js <folder> [per pack = 12] [--write]. Same filters and difficulty formula as pick.js; each new level aims between two neighbours of the pack, so its slope stays.
const fs = require('fs'), path = require('path'), TB = require('./engine.js'); const OUT = path.join(__dirname, '../tubes.json'), DIR = process.argv[2], N = +process.argv[3] || 12, WR = process.argv.includes('--write');
const D = l => -Math.log10(l.p) * .8 + l.risk * .55 + l.life * .12 + l.opt * .05, MINT = { C: .02, P: .08, H: .08, B: .1, X: .1 };
const packs = JSON.parse(fs.readFileSync(OUT, 'utf8')), have = new Set(packs.flatMap(p => p.items.map(l => l.t)));
for (const p of packs) { const f = path.join(DIR, p.key + '.jsonl'); if (!fs.existsSync(f)) continue;
  const all = fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(x => JSON.parse(x)).filter(l => l.traps >= MINT[p.key] && l.worst < 40000 && !have.has(l.t)).map(l => ({ ...l, d: +D(l).toFixed(1) }));
  const ds = p.items.map(l => l.d).sort((a, b) => a - b), pick = []; // each target lies between two neighbours of the pack: the new levels follow the slope that is there
  for (let i = 0; i < N; i++) { const q = i * (ds.length - 1) / Math.max(1, N - 1), a = Math.floor(q), want = (ds[a] + ds[Math.min(ds.length - 1, a + 1)]) / 2; let b = -1; all.forEach((l, j) => { if (!l.used && (b < 0 || Math.abs(l.d - want) < Math.abs(all[b].d - want))) b = j; }); if (b < 0) break; all[b].used = 1; pick.push(all[b]); }
  pick.sort((a, b) => a.d - b.d); console.log(p.name.padEnd(15), 'candidates', String(all.length).padEnd(4), 'had', ds.join(' '), '\n   + ', pick.map(l => l.d).join(' '), '| best', pick.map(l => l.opt).join(' '), '| colours', pick.map(l => l.k).join(' '));
  for (const l of pick) { have.add(l.t); p.items.push({ t: l.t, caps: l.caps, locks: l.locks, best: l.opt, d: l.d, sol: l.sol }); } }
if (WR) { fs.writeFileSync(OUT, JSON.stringify(packs)); console.log('written:', packs.map(p => p.key + ' ' + p.items.length).join(', ')); }
