// Adds logic-grid packs to packs4.json WITHOUT touching the packs already there.
// (packs4.js regenerates everything, and hardening is time-budgeted, so re-running it would change existing grids and break saves.)
// Each entry: [key, name, W, H, colours, difficulty, mystery fraction, count, insert after this key]. Ids are <key>-<j>, so the position in the list is free.
const HC = require('./core.js'); const fs = require('fs');
const ADD = [
  ['L-10s6', '10×15 six colors', 10, 15, 6, 'standard', 0, 25, 'L-10s5'],
  ['L-15s6', '15×20 six colors', 15, 20, 6, 'hard', 0, 15, 'L-15h'],
  // no pack with hidden "?" clues: the mystery packs (L-10m, L-15m, L-20m) were removed in 0.10.3 at the owner's request. Do not reuse those keys.
];
const out = JSON.parse(fs.readFileSync('packs4.json', 'utf8'));
for (const [key, name, W, H, k, diff, myst, n, after] of ADD) {
  if (out.some(p => p.key === key)) { console.log(key, 'already there, kept as is'); continue; }
  const items = []; let seed = 50000 + key.length * 131 + W * 17 + H + n + k * 1000;
  while (items.length < n) { const p = HC.make({ W, H, k, diff, myst, seed: seed++ }); if (!p) continue; items.push({ g: p.grid.join(''), h: p.hidden.map(a => a.join('.')).join(','), r: p.rounds }); }
  items.sort((a, b) => a.r - b.r);
  const at = out.findIndex(p => p.key === after); out.splice(at < 0 ? out.length : at + 1, 0, { key, name, W, H, k, diff, myst, items });
  fs.writeFileSync('packs4.json', JSON.stringify(out));
  console.log(key, n, 'depth', items[0].r + '-' + items[items.length - 1].r);
}
console.log('DONE');
