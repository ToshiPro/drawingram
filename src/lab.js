// Solver-test grids ("lab"): each has exactly ONE solution, but whole-line logic (the solver's model of a player) cannot finish it:
// at some point it needs a "what if" step (assume a colour in a cell, follow the consequences to a contradiction).
// They are shipped apart from the logic grids, on their own home card, so that a player can check whether the solver is missing a deduction.
// node lab.js -> writes lab.json (ids LAB-<j>; append only, never reorder).
// Each grid: random regions that line logic cannot finish, then pushed further by nudging cells while the solution stays unique
// (score = "what if" steps needed, then cells still open when line logic stalls).
const HC = require('./core.js'), fs = require('fs');
const WANT = [[10, 15, 4, 8, 0], [15, 20, 4, 2, 1]], out = [];
const test = (g, W, H, k) => { const cl = HC.makeClues(Int8Array.from(g), W, H, k), line = HC.solve(cl, { full: true }); if (line.solved) return null; const pr = HC.solve(cl, { full: true, probe: true }); if (!pr.solved) return null; return { left: W * H - HC.countSolved(line.dom), steps: pr.stats.t3Steps, r: pr.stats.rounds }; };
for (const [W, H, k, n, big] of WANT) {
  const found = []; let seed = 910000 + W * 101;
  while (found.length < n * 3) { const p = HC.generate(W, H, k, { seed: seed++, level: 3, density: 0.07, maxIter: 2500, budgetMs: 4000 }); if (!p) continue; const t = test(p.grid, W, H, k); if (t) found.push({ g: Array.from(p.grid), t, seed: seed - 1 }); }
  found.sort((a, b) => a.t.steps - b.t.steps || a.t.left - b.t.left);
  for (let j = 0; j < n; j++) { // the first ones stay as found (one step short), the later ones are pushed harder and harder
    let { g, t, seed: sd } = found[j]; const rnd = HC.mulberry32(sd * 7 + 1), goal = [1, 1, 2, 3, 4, 6, 8, 12][Math.min(7, Math.round(j * 7 / Math.max(1, n - 1)))], t0 = Date.now();
    while (t.steps < goal && Date.now() - t0 < (big ? 45000 : 20000)) { const i = Math.floor(rnd() * g.length), x = i % W, y = Math.floor(i / W), nb = [];
      if (y > 0) nb.push(g[i - W]); if (y < H - 1) nb.push(g[i + W]); if (x > 0) nb.push(g[i - 1]); if (x < W - 1) nb.push(g[i + 1]); const o = nb.filter(c => c !== g[i]); if (!o.length) continue;
      const g2 = g.slice(); g2[i] = o[Math.floor(rnd() * o.length)]; if (new Set(g2).size < k) continue; const t2 = test(g2, W, H, k); if (!t2 || t2.steps > goal + 2) continue;
      if (t2.steps > t.steps || (t2.steps === t.steps && t2.left >= t.left)) { g = g2; t = t2; } }
    out.push({ W, H, k, g: g.join(''), h: '', r: t.r, left: t.left, steps: t.steps }); console.log(W + 'x' + H, 'cells open when line logic stalls', t.left, '| what-if steps', t.steps);
  }
}
out.sort((a, b) => a.W - b.W || a.steps - b.steps || a.left - b.left);
fs.writeFileSync('lab.json', JSON.stringify(out)); console.log('wrote lab.json', out.length);
