// Rebuilds every painting from its original drawing (`orig`) the way frescoes4.js rebuilds fresco sections:
// same colours as drawn (up to 6), repaired until whole-line logic solves it uniquely, then deepened by nudging ragged borders (straight edges and small details are kept).
// node paintings4.js          -> rewrites paintings.json and paintings_more.json (g, k, pal, r; names, sizes and order kept, so ids p<i> stay)
// node paintings4.js --try    -> writes /tmp/paint4_try.json only
const HC = require('./core.js'), fs = require('fs'), L = require('./frescoes4.js');
const KEEP = +(process.env.KEEP || 6); // colours kept per painting: small pictures lose their subject at 4, so they keep all of theirs
const FILES = ['paintings.json', 'paintings_more.json']; const tryOnly = process.argv[2] === '--try'; const all = []; let n = 0, fails = 0;
for (const fn of FILES) { const A = JSON.parse(fs.readFileSync(fn, 'utf8'));
  for (const p of A) { n++; L.size(p.W, p.H);
    const pal0 = p.pal0 || p.pal, src = p.orig.split('').map(Number), red = L.reduceTile(src, pal0, KEEP), cc = HC.compactColors(red, pal0.map((_, i) => i)); let done = null;
    for (let s = 1; s <= 8 && !done; s++) { const rp = L.repair(cc.grid, cc.k, n * 100 + s); if (rp) done = L.deepen(cc.grid, rp.g, cc.k, n * 1000 + s); }
    if (!done) { fails++; console.log('FAIL', p.name); continue; }
    // orig and pal0 keep the drawing and its full palette, so the rebuild can be repeated
    Object.assign(p, { pal0, k: cc.k, pal: cc.pal.map(i => pal0[i]), g: done.g.join(''), r: done.res.stats.rounds }); all.push(p); }
  if (!tryOnly) fs.writeFileSync(fn, JSON.stringify(A)); }
const rs = all.map(p => p.r).sort((a, b) => a - b); console.log('paintings', all.length, 'fails', fails, 'depth median', rs[rs.length >> 1], 'mean', (rs.reduce((a, b) => a + b, 0) / rs.length).toFixed(1), '<=3:', rs.filter(v => v <= 3).length, 'max', rs[rs.length - 1]);
if (tryOnly) fs.writeFileSync('/tmp/paint4_try.json', JSON.stringify(all));
