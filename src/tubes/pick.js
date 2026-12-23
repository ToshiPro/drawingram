// Picks the shipped levels out of the candidates written by gen.c (see README) and checks them with the app's own engine.
// Usage: node pick.js <folder of *.jsonl candidates>   → ../tubes.json. REFUSES to overwrite: ids are <pack>-<index>, append only.
const fs = require('fs'), path = require('path'), TB = require('./engine.js'); const OUT = path.join(__dirname, '../tubes.json'), DIR = process.argv[2];
if (fs.existsSync(OUT)) { console.error('tubes.json exists: replacing levels would break saves'); process.exit(1); }
// difficulty: how rarely a short-sighted player gets through, how many losing pours lie along the shortest solution, how long they look fine, and length
const D = l => -Math.log10(l.p) * .8 + l.risk * .55 + l.life * .12 + l.opt * .05;
const packs = [['C', 'Classic', 'Same height everywhere, two spare tubes.', 12, .02], ['P', 'Padlocks', 'A padlocked tube opens once its color is corked.', 12, .08], ['H', 'Tall and short', 'Tubes of 2 to 6 units: a tall color needs a tall tube.', 12, .08], ['B', 'Both', 'Mixed heights and padlocks.', 12, .1], ['X', 'Expert', '11 or 12 colors, mixed heights, padlocks.', 12, .1]];
const out = packs.map(([key, name, sub, n, minTraps]) => { const all = fs.readFileSync(path.join(DIR, key + '.jsonl'), 'utf8').trim().split('\n').map(JSON.parse).filter(l => l.traps >= minTraps && l.worst < 40000).sort((a, b) => D(a) - D(b));
  const lo = .15, pick = Array.from({ length: n }, (_, i) => all[Math.floor((lo + (1 - lo) * i / (n - 1)) * (all.length - 1))]);
  return { key, name, sub, items: [...new Set(pick)].map(l => ({ t: l.t, caps: l.caps, locks: l.locks, best: l.opt, d: +D(l).toFixed(1), sol: l.sol, _: l })) }; });
for (const p of out) { console.log(p.name.padEnd(15), p.items.length, 'best', p.items.map(l => l.best).join(' '), '| difficulty', p.items.map(l => l.d).join(' '), '| traps', p.items.map(l => l._.traps).join(' ')); for (const l of p.items) delete l._; }
fs.writeFileSync(OUT, JSON.stringify(out)); 
