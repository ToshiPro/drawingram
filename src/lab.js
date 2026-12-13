// Solver-test grids ("lab"), ids LAB-<j>: APPEND ONLY, never reorder or regenerate (the search below is time-budgeted, so it is not repeatable).
// Each has exactly ONE solution, but whole-line logic cannot finish it: it needs cross-checks ("if this cell had that colour…", refuted by line logic within a few rounds).
// They are shipped apart from the logic grids, on their own home card, so that a player can check what the solver calls logic.
//   steps = cross-checks needed, chain = longest chain among them in rounds (2 = the cell's own lines, then the lines crossing them).
//   fair  = { n, max } when two-way-line checks alone finish it (n checks, the widest spanning max lines), else null. This is the difficulty measure:
//           the owner finds checks of 4 lines fair (#1 to #3) and a six-line check on a five-way line (#8) too hard even when shown.
// History: LAB-0..9 (0.10) were found as "needs a what-if step"; the owner solved the first two by plain reasoning, so since 0.10.1 a short cross-check
// counts as logic (solve(cl, {full: true, cross: N})) and LAB-10.. look for longer chains.
// node lab.js                 -> regrades lab.json (steps, chain, r) without touching any grid
// node lab.js --add N [secs]  -> also searches N new grids with chains as long as it can find (default 200 s) and appends them
const HC = require('./core.js'), fs = require('fs');
const grade = (g, W, H, k) => { const cl = HC.makeClues(Int8Array.from(g), W, H, k); if (HC.solve(cl, { full: true }).solved) return null; const r = HC.solve(cl, { full: true, cross: 12 }); if (!r.solved) return null; const f = HC.solveFair(cl, 20); return { steps: r.stats.crossSteps, chain: r.stats.maxChain, r: r.stats.rounds, fair: f.solved ? { n: f.steps.length, max: Math.max(...f.steps) } : null }; };
const LAB = JSON.parse(fs.readFileSync('lab.json', 'utf8'));
for (const it of LAB) { const t = grade(it.g.split('').map(Number), it.W, it.H, it.k); if (!t) throw new Error('lab grid no longer qualifies'); Object.assign(it, t); delete it.left; }
if (process.argv[2] === '--add') {
  const n = +process.argv[3] || 4, secs = +process.argv[4] || 200, W = 10, H = 15, k = 4, t0 = Date.now(), pool = []; let seed = 930000 + LAB.length * 977;
  const sc = t => t ? t.chain * 100 - t.steps : 0;
  while (Date.now() - t0 < secs * 1000) { // climb from a fresh grid: nudge border cells, keep what lengthens the longest chain (fewer steps on a tie)
    const p = HC.generate(W, H, k, { seed: seed++, level: 3, density: 0.07, maxIter: 2500, budgetMs: 3000 }); if (!p) continue; let g = Array.from(p.grid), t = grade(g, W, H, k); const rnd = HC.mulberry32(seed * 13 + 5), t1 = Date.now();
    while (Date.now() - t1 < 12000) { const i = Math.floor(rnd() * g.length), x = i % W, y = Math.floor(i / W), nb = [];
      if (y > 0) nb.push(g[i - W]); if (y < H - 1) nb.push(g[i + W]); if (x > 0) nb.push(g[i - 1]); if (x < W - 1) nb.push(g[i + 1]); const o = nb.filter(c => c !== g[i]); if (!o.length) continue;
      const g2 = g.slice(); g2[i] = o[Math.floor(rnd() * o.length)]; if (new Set(g2).size < k) continue; const t2 = grade(g2, W, H, k);
      if (t2 ? sc(t2) >= sc(t) : !t) { g = g2; t = t2; } }
    if (t && t.chain >= 3) { pool.push({ W, H, k, g: g.join(''), h: '', ...t }); console.log('found chain', t.chain, 'steps', t.steps); }
  }
  pool.sort((a, b) => b.chain - a.chain || a.steps - b.steps); const add = pool.filter(q => !LAB.some(it => it.g === q.g)).slice(0, n).sort((a, b) => a.chain - b.chain || a.steps - b.steps);
  LAB.push(...add); console.log('appended', add.length, add.map(a => 'chain ' + a.chain + '/' + a.steps + ' steps').join(', '));
}
fs.writeFileSync('lab.json', JSON.stringify(LAB)); console.log('lab.json:', LAB.map((it, j) => `#${j + 1} ${it.steps}×(≤${it.chain})`).join('  '));
