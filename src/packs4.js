// Big logic-grid library: all sizes multiples of 5, max 6 colors.
const HC = require('./core.js'); const fs = require('fs');
const PACKS = [
  ['L-10r', '10×15 relaxed', 10, 15, 4, 'relaxed', 0, 30],
  ['L-10s', '10×15 standard', 10, 15, 4, 'standard', 0, 30],
  ['L-10s5', '10×15 five colors', 10, 15, 5, 'standard', 0, 25],
  ['L-10h', '10×15 hard', 10, 15, 4, 'hard', 0, 30],
  ['L-10m', '10×15 mystery', 10, 15, 4, 'standard', 0.3, 25],
  ['L-10f', '10×15 fiendish', 10, 15, 4, 'fiendish', 0, 20],
  ['L-15s', '15×20 standard', 15, 20, 5, 'standard', 0, 25],
  ['L-15h', '15×20 hard', 15, 20, 5, 'hard', 0, 25],
  ['L-15d', '15×20 duotone', 15, 20, 2, 'hard', 0, 15],
  ['L-15m', '15×20 mystery', 15, 20, 5, 'hard', 0.35, 15],
  ['L-20s', '20×25 standard', 20, 25, 6, 'standard', 0, 20],
  ['L-20h', '20×30 hard', 20, 30, 6, 'hard', 0, 15],
  ['L-25s', '25×35 standard', 25, 35, 6, 'standard', 0, 12],
  ['L-25h', '25×35 hard', 25, 35, 6, 'hard', 0, 10],
];
const out = [];
for (const [key, name, W, H, k, diff, myst, n] of PACKS) {
  const items = []; let seed = 20000 + key.length * 131 + W * 17 + H + n;
  while (items.length < n) { const p = HC.make({ W, H, k, diff, myst, seed: seed++ }); if (!p) continue; items.push({ g: p.grid.join(''), h: p.hidden.map(a => a.join('.')).join(','), r: p.rounds }); }
  items.sort((a, b) => a.r - b.r);
  out.push({ key, name, W, H, k, diff, myst, items });
  fs.writeFileSync('packs4.json', JSON.stringify(out));
  console.log(key, n, 'depth', items[0].r + '-' + items[items.length - 1].r);
}
console.log('DONE');
