const HC = require('./core.js'); const SP = require('./sprites.js'); const fs = require('fs');
const out = [];
for (const s of SP) {
  const H = s.rows.length, W = s.rows[0].length;
  const bad = s.rows.findIndex(r => r.length !== W); if (bad >= 0) { console.log('BAD ROW', s.name, bad, s.rows[bad]); continue; }
  const keys = Object.keys(s.pal);
  const grid = []; for (const r of s.rows) for (const ch of r) { const i = keys.indexOf(ch); if (i < 0) throw s.name + ' unknown ' + ch; grid.push(i); }
  const cc = HC.compactColors(grid, keys.map(k => s.pal[k]));
  const t = Date.now();
  let best = null;
  for (let seed = 1; seed <= 6 && (!best || best.edits > 0); seed++) { const r = HC.repairPicture(cc.grid, W, H, cc.k, { seed, maxEdits: 12 }); if (r && (!best || r.edits < best.edits)) best = r; }
  console.log(s.name.padEnd(12), 'k=' + cc.k, best ? `edits ${best.edits} rounds ${best.rounds}` : 'FAILED', (Date.now() - t) + 'ms');
  if (best) out.push({ name: s.name, W, H, k: cc.k, pal: cc.pal, g: best.grid.join(''), orig: cc.grid.join(''), r: best.rounds });
}
fs.writeFileSync('paintings.json', JSON.stringify(out));
