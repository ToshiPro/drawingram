// "Expert" logic packs (0.11): grids that whole-line logic cannot finish. Each needs 1 to 3 fair cross-checks
// (a line with two arrangements left, one of which breaks another line within 4 lines: HC.solveFair(cl, 4)), and only late:
// line logic alone fills at least LATE of the grid first. The owner's rule: fine in a very difficult category, where the hypothesis button is an acceptable help.
// How they are made:
//   1. CORES are 10×15 grids with one such check, found by scanning ~110,000 random grids (HC.generate level 3; about 1 in 14,000 qualifies), shallow as found.
//   2. A core is flipped / recoloured, and for 15×20 set inside a fresh line-solvable grid (the check survives in about 1 try out of 12).
//   3. The grid is then deepened: cells are nudged for SECS seconds, keeping only changes that stay in the band and add rounds of logic.
// Appends packs to packs4.json WITHOUT touching the others. Step 3 is time-budgeted, so a run is not repeatable: never re-run for a key that exists.
// Each entry: [key, name, W, H, count, insert after this key, seconds per grid]
const HC = require('./core.js'), fs = require('fs');
const CORES = ["110000111111000011111000001111100001111110000111111100222111110022222211002222231000033333000223333300222333330022233333002200000300200000000300000000", "111000000011100100001110000110333300111033330111003333331100111133300011113332201111332222111333222211133332221133333333222333333322220033332222000022", "000002222200002222230002222223000222223302222111332222213303322223330033222230003332222000333322200023333220002233332200221111110022111111102211111111", "200001111120000111332000221133220022113320022211332002222113220022211303333330000333333000000333000000033300000000333033000003333311000333331111003333", "000000111111000011111110001111111112111111112222111112222233111222223311122222331002222222000022223200000223330000003332000003333200000333220000022222", "111111333311111333331111133333111133333311133333331113333333211113333321111111332211111111222111333122233333322223333302113003000210003300221003300022", "333333333333333333333333333333333333333333333333313333333311223333111122222211111222221111212221111022211222002221122200222211230022220033302200003333", "220000033322000003332220000333222233333322222330002222200000222220002022222000002111210011111111331111111333111222133331222220333322220000030000000000"];
const ADD = [['L-10x', '10×15 expert', 10, 15, 20, 'L-10f', 14], ['L-15x', '15×20 expert', 15, 20, 12, 'L-15s6', 35]], K = 4, LINES = 4, LATE = 0.7;
const grade = (g, W, H) => { const cl = HC.makeClues(Int8Array.from(g), W, H, K); if (HC.solve(cl, { full: true }).solved) return null; const f = HC.solveFair(cl, LINES); if (!f.solved || f.steps.length > 3 || f.first / (W * H) < LATE) return null; return { n: f.steps.length, r: f.rounds, late: f.first / (W * H) }; };
const only = process.argv[2], out = JSON.parse(fs.readFileSync('packs4.json', 'utf8'));
for (const [key, name, W, H, n, after, secs] of ADD) {
  if (only && only !== key) continue; if (out.some(p => p.key === key)) { console.log(key, 'already there, kept as is'); continue; }
  const items = [], rnd = HC.mulberry32(77 + W * 13 + H); let seed = 5000 + W, tries = 0;
  while (items.length < n && tries++ < 4000) {
    // a core, flipped and recoloured
    const src = CORES[(items.length + tries) % CORES.length].split('').map(Number), fx = rnd() < .5, fy = rnd() < .5, perm = [0, 1, 2, 3].sort(() => rnd() - .5), core = new Array(150);
    for (let y = 0; y < 15; y++) for (let x = 0; x < 10; x++) core[y * 10 + x] = perm[src[(fy ? 14 - y : y) * 10 + (fx ? 9 - x : x)]];
    let g = core;
    if (W > 10 || H > 15) { const p = HC.generate(W, H, K, { seed: seed++, level: 1, density: 0.05, maxIter: 2500, budgetMs: 2500 }); if (!p) continue; g = Array.from(p.grid); const dx = Math.floor(rnd() * (W - 9)), dy = Math.floor(rnd() * (H - 14)); for (let y = 0; y < 15; y++) for (let x = 0; x < 10; x++) g[(y + dy) * W + x + dx] = core[y * 10 + x]; }
    let t = grade(g, W, H); if (!t) continue;
    const t0 = Date.now(); // deepen inside the band
    while (Date.now() - t0 < secs * 1000) { const i = Math.floor(rnd() * g.length), x = i % W, y = Math.floor(i / W), nb = [];
      if (y > 0) nb.push(g[i - W]); if (y < H - 1) nb.push(g[i + W]); if (x > 0) nb.push(g[i - 1]); if (x < W - 1) nb.push(g[i + 1]); const o = nb.filter(c => c !== g[i]); if (!o.length) continue;
      const g2 = g.slice(); g2[i] = o[Math.floor(rnd() * o.length)]; if (new Set(g2).size < K) continue; const t2 = grade(g2, W, H); if (t2 && (t2.r > t.r || (t2.r === t.r && rnd() < .3))) { g = g2; t = t2; } }
    if (items.some(it => it.g === g.join(''))) continue;
    items.push({ g: g.join(''), h: '', r: t.r, x: t.n }); console.log(key, items.length + '/' + n, 'checks', t.n, 'depth', t.r, '| painted before the first check', Math.round(100 * t.late) + '%');
  }
  items.sort((a, b) => a.x - b.x || a.r - b.r);
  const at = out.findIndex(p => p.key === after); out.splice(at < 0 ? out.length : at + 1, 0, { key, name, W, H, k: K, diff: 'expert', myst: 0, cross: LINES, items });
  fs.writeFileSync('packs4.json', JSON.stringify(out));
}
console.log('DONE');
