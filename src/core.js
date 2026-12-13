// Chromagram core — clue model, tiered solver, generator. Works in Node and browser.
(function (root) {
'use strict';

// ---------- RNG ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// ---------- Clues ----------
// For each line: cnt[c] = number of cells of color c; runs[c] = 0 (absent), 1 (one block = circled), 2 (split in 2+ blocks)
function lineClue(vals, k) {
  const cnt = new Array(k).fill(0), runs = new Array(k).fill(0);
  let prev = -1;
  for (const c of vals) { cnt[c]++; if (c !== prev) runs[c]++; prev = c; }
  for (let c = 0; c < k; c++) if (runs[c] > 2) runs[c] = 2;
  return { cnt, runs };
}
function makeClues(g, W, H, k) {
  const rows = [], cols = [];
  for (let r = 0; r < H; r++) rows.push(lineClue(Array.from(g.slice(r * W, r * W + W)), k));
  for (let c = 0; c < W; c++) { const v = []; for (let r = 0; r < H; r++) v.push(g[r * W + c]); cols.push(lineClue(v, k)); }
  return { W, H, k, rows, cols };
}

// ---------- Tier 1: per-color line logic ----------
// Binary view of one color x: cell is x or not-x. Exact over that view.
// Returns false on contradiction, else updates dom in place and returns number of bits removed.
function colorPass(n, dom, x, c, req) {
  const bx = 1 << x;
  const hidden = c < 0; if (hidden) { c = n; req = -1; }
  const S = (c + 1) * 6;
  const F = new Uint8Array((n + 1) * S), B = new Uint8Array((n + 1) * S);
  const id = (j, r, l) => (j * 3 + r) * 2 + l;
  F[id(0, 0, 0)] = 1;
  for (let i = 0; i < n; i++) {
    const m = dom[i], canX = (m & bx) !== 0, canN = (m & ~bx) !== 0;
    const fo = i * S, fn = (i + 1) * S;
    for (let j = 0; j <= c; j++) for (let r = 0; r < 3; r++) for (let l = 0; l < 2; l++) {
      if (!F[fo + id(j, r, l)]) continue;
      if (canX && j < c) {
        if (l === 1) F[fn + id(j + 1, r, 1)] = 1;
        else if (!(req === 1 && r >= 1)) F[fn + id(j + 1, r < 2 ? r + 1 : 2, 1)] = 1;
      }
      if (canN) F[fn + id(j, r, 0)] = 1;
    }
  }
  const bo = n * S;
  let any = false;
  if (hidden) { for (let s = 0; s < S; s++) if (F[bo + s]) { B[bo + s] = 1; any = true; } }
  else for (let l = 0; l < 2; l++) { const s = id(c, req, l); if (F[bo + s]) { B[bo + s] = 1; any = true; } }
  if (!any) return false;
  let removed = 0;
  for (let i = n - 1; i >= 0; i--) {
    const m = dom[i], canX = (m & bx) !== 0, canN = (m & ~bx) !== 0;
    const fo = i * S, fn = (i + 1) * S;
    let okX = false, okN = false;
    for (let j = 0; j <= c; j++) for (let r = 0; r < 3; r++) for (let l = 0; l < 2; l++) {
      const s = id(j, r, l);
      let ok = false;
      if (canX && j < c) {
        let t = -1;
        if (l === 1) t = id(j + 1, r, 1);
        else if (!(req === 1 && r >= 1)) t = id(j + 1, r < 2 ? r + 1 : 2, 1);
        if (t >= 0 && B[fn + t]) { ok = true; if (F[fo + s]) okX = true; }
      }
      if (canN && B[fn + id(j, r, 0)]) { ok = true; if (F[fo + s]) okN = true; }
      if (ok) B[fo + s] = 1;
    }
    if (!okX && !okN) return false;
    if (!okX && (m & bx)) { dom[i] = m & ~bx; removed++; }
    else if (!okN && (m & ~bx)) { dom[i] = bx; removed += popcount(m & ~bx); }
  }
  return removed;
}

function popcount(m) { let c = 0; while (m) { m &= m - 1; c++; } return c; }

function tier1Line(n, dom, clue, k) {
  let total = 0;
  for (;;) {
    let ch = 0;
    for (let x = 0; x < k; x++) {
      const r = colorPass(n, dom, x, clue.cnt[x], clue.runs[x]);
      if (r === false) return false;
      ch += r;
    }
    total += ch;
    if (!ch) return total;
  }
}

// ---------- Tier 2: joint line logic (all colors at once), capped ----------
function jointLine(n, dom, clue, k, cap) {
  if (clue.cnt.some(v => v < 0)) return 0;
  const cols = []; for (let x = 0; x < k; x++) if (clue.cnt[x] > 0) cols.push(x);
  const m = cols.length;
  const radix = [], cnt = [], req = [];
  let mul = 1;
  for (const x of cols) { radix.push(mul); mul *= (clue.cnt[x] + 1); cnt.push(clue.cnt[x]); req.push(clue.runs[x]); }
  const SM = mul;               // count part
  const enc = (cpart, sbits, last) => (last * 256 + sbits) * SM + cpart;
  const layers = [new Map()];
  layers[0].set(enc(0, 0, m), true); // last=m means none
  const posIdx = new Array(k).fill(-1); cols.forEach((x, i) => posIdx[x] = i);
  for (let i = 0; i < n; i++) {
    const cur = layers[i], nxt = new Map();
    for (const key of cur.keys()) {
      const cpart = key % SM, rest = (key - cpart) / SM, sbits = rest % 256, last = (rest - sbits) / 256;
      for (let t = 0; t < m; t++) {
        const x = cols[t];
        if (!(dom[i] >> x & 1)) continue;
        const jt = Math.floor(cpart / radix[t]) % (cnt[t] + 1);
        if (jt >= cnt[t]) continue;
        let sb = sbits;
        if (t !== last && jt > 0) { if (req[t] === 1) continue; sb |= 1 << t; }
        nxt.set(enc(cpart + radix[t], sb, t), true);
      }
    }
    if (nxt.size === 0) return false;
    if (nxt.size > cap) return 0; // too big, skip (sound: no deduction)
    layers.push(nxt);
  }
  let reqBits = 0; for (let t = 0; t < m; t++) if (req[t] === 2) reqBits |= 1 << t;
  let good = new Set();
  for (const key of layers[n].keys()) {
    const cpart = key % SM, rest = (key - cpart) / SM, sbits = rest % 256;
    if (cpart === SM - 1 && sbits === reqBits) good.add(key);
  }
  if (!good.size) return false;
  const newDom = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    const keep = new Set();
    for (const key of layers[i].keys()) {
      const cpart = key % SM, rest = (key - cpart) / SM, sbits = rest % 256, last = (rest - sbits) / 256;
      for (let t = 0; t < m; t++) {
        const x = cols[t];
        if (!(dom[i] >> x & 1)) continue;
        const jt = Math.floor(cpart / radix[t]) % (cnt[t] + 1);
        if (jt >= cnt[t]) continue;
        let sb = sbits;
        if (t !== last && jt > 0) { if (req[t] === 1) continue; sb |= 1 << t; }
        if (good.has(enc(cpart + radix[t], sb, t))) { keep.add(key); newDom[i] |= 1 << x; }
      }
    }
    good = keep;
  }
  let removed = 0;
  for (let i = 0; i < n; i++) if (newDom[i] !== dom[i]) { removed += popcount(dom[i] & ~newDom[i]); dom[i] = newDom[i]; }
  return removed;
}

// ---------- Grid solver ----------
// opts.full: every line is solved exactly (all colours together) in each round; this is the line logic a player has.
// opts.joint: allow tier 2 only when tier 1 stalls; opts.probe: allow tier 3 (contradiction, 1 level)
// opts.cross: N = allow cross-checks (a "what if" refuted by line logic within N rounds), see below
function solve(cl, opts) {
  opts = opts || {};
  const { W, H, k } = cl;
  const full = (1 << k) - 1;
  const D = opts.dom ? Int32Array.from(opts.dom) : new Int32Array(W * H).fill(full);
  const stats = { rounds: 0, t1Steps: 0, t2Steps: 0, t3Steps: 0, crossSteps: 0, maxChain: 0, firstRoundCells: 0, contradiction: false };
  const rowBuf = new Int32Array(W), colBuf = new Int32Array(H);
  const getLine = (li) => {
    if (li < H) { for (let c = 0; c < W; c++) rowBuf[c] = D[li * W + c]; return rowBuf; }
    const c = li - H; for (let r = 0; r < H; r++) colBuf[r] = D[r * W + c]; return colBuf;
  };
  const putLine = (li, buf, changedLines) => {
    if (li < H) { for (let c = 0; c < W; c++) if (D[li * W + c] !== buf[c]) { D[li * W + c] = buf[c]; changedLines.add(H + c); } }
    else { const c = li - H; for (let r = 0; r < H; r++) if (D[r * W + c] !== buf[r]) { D[r * W + c] = buf[r]; changedLines.add(r); } }
  };
  const lineLen = (li) => li < H ? W : H;
  const lineClueOf = (li) => li < H ? cl.rows[li] : cl.cols[li - H];
  const unsolvedLine = (li) => { const b = getLine(li); for (let i = 0; i < b.length; i++) if (b[i] & (b[i] - 1)) return true; return false; };

  function propagateT1(dirty) {
    // synchronous rounds: every dirty line evaluated, changes feed next round
    while (dirty.size) {
      if (opts.maxRounds && stats.rounds >= opts.maxRounds) return true; // bounded look-ahead (cross-checks)
      stats.rounds++;
      const next = new Set();
      for (const li of dirty) {
        const buf = getLine(li);
        let r = tier1Line(lineLen(li), buf, lineClueOf(li), k);
        if (r === false) { stats.contradiction = true; return false; }
        if (opts.full) { // whole-line logic: every arrangement of all the colours of the line at once (what a player does when they reason on the order of the blocks)
          const j = jointLine(lineLen(li), buf, lineClueOf(li), k, opts.cap || 40000);
          if (j === false) { stats.contradiction = true; return false; }
          if (j) { r += j; stats.t2Steps++; const r1 = tier1Line(lineLen(li), buf, lineClueOf(li), k); if (r1 === false) { stats.contradiction = true; return false; } r += r1; }
        }
        if (r) { stats.t1Steps++; if (stats.rounds === 1) stats.firstRoundCells += r; putLine(li, buf, next); }
      }
      dirty = next;
    }
    return true;
  }
  const allLines = new Set(opts.dirty || []); if (!opts.dirty) for (let i = 0; i < W + H; i++) allLines.add(i);
  if (!propagateT1(allLines)) return { solved: false, dom: D, stats };
  for (;;) {
    let solved = true; for (let i = 0; i < D.length; i++) if (D[i] & (D[i] - 1)) { solved = false; break; }
    if (solved) return { solved: true, dom: D, stats };
    let progressed = false;
    if (opts.joint) {
      const next = new Set();
      for (let li = 0; li < W + H; li++) {
        if (!unsolvedLine(li)) continue;
        const buf = getLine(li);
        const r = jointLine(lineLen(li), buf, lineClueOf(li), k, opts.cap || 40000);
        if (r === false) { stats.contradiction = true; return { solved: false, dom: D, stats }; }
        if (r) { stats.t2Steps++; putLine(li, buf, next); progressed = true; break; } // one joint step, then back to tier1
      }
      if (progressed) { if (!propagateT1(next)) return { solved: false, dom: D, stats }; continue; }
    }
    if (opts.cross) {
      // Cross-check, the step a player makes when line logic stalls: "if this cell had that colour…", followed through its row and column and the lines they touch.
      // If line logic breaks within a few rounds, the colour is out. opts.cross = longest chain allowed (rounds; 2 = the cell's own lines, then the lines crossing them).
      // The shortest chains are taken first; stats.crossSteps counts the steps, stats.maxChain is the longest chain that was needed.
      for (let lim = 2; lim <= opts.cross && !progressed; lim++) for (let i = 0; i < D.length && !progressed; i++) {
        if (!(D[i] & (D[i] - 1))) continue;
        const r = Math.floor(i / W), c = i % W;
        for (let x = 0; x < k; x++) {
          if (!(D[i] >> x & 1)) continue;
          const trial = Int32Array.from(D); trial[i] = 1 << x;
          if (!solve(cl, { dom: trial, full: opts.full, cap: opts.cap, maxRounds: lim, dirty: [r, H + c] }).stats.contradiction) continue;
          D[i] &= ~(1 << x); stats.crossSteps++; if (lim > stats.maxChain) stats.maxChain = lim; progressed = true;
          if (!propagateT1(new Set([r, H + c]))) return { solved: false, dom: D, stats };
          break;
        }
      }
      if (progressed) continue;
    }
    if (opts.probe) {
      // try each undecided cell/color; if assuming it leads to contradiction under tier1, eliminate it
      // with opts.full a second pass follows each "what if" with whole-line logic too (slower, so only when the quick pass finds nothing)
      for (let pass = 0; pass < (opts.full ? 2 : 1) && !progressed; pass++) for (let i = 0; i < D.length && !progressed; i++) {
        if (!(D[i] & (D[i] - 1))) continue;
        for (let x = 0; x < k; x++) {
          if (!(D[i] >> x & 1)) continue;
          const trial = Int32Array.from(D); trial[i] = 1 << x;
          const sub = solve(cl, pass ? { dom: trial, full: true, cap: opts.cap } : { dom: trial });
          if (sub.stats.contradiction) {
            D[i] &= ~(1 << x); stats.t3Steps++; progressed = true;
            const r = Math.floor(i / W), c = i % W;
            if (!propagateT1(new Set([r, H + c]))) return { solved: false, dom: D, stats };
            break;
          }
        }
      }
      if (progressed) continue;
    }
    return { solved: false, dom: D, stats };
  }
}

// ---------- Fair cross-checks (0.10.2) ----------
// What the owner calls a cross-check "expected for this game": a line with exactly two arrangements left (a group that goes "here or there"),
// one of which breaks another line after passing through a few lines. Measured in lines: the two-way line, the lines in between, the line that breaks.
// (The older opts.cross tier accepts any refuted "what if"; its round count hides how many lines a check sweeps, so it is not a difficulty measure.)
// every arrangement of a line that fits its clue and the current domains, up to `cap` of them (null when a clue is hidden or the search is too wide)
function lineWays(n, dom, clue, k, cap) {
  if (clue.cnt.some(v => v < 0)) return null;
  const out = [], cur = new Int8Array(n), left = Array.from(clue.cnt), blocks = new Array(k).fill(0); let nodes = 0, wide = false;
  (function rec(i, last) {
    if (out.length >= cap || wide) return; if (++nodes > 200000) { wide = true; return; }
    if (i === n) { for (let x = 0; x < k; x++) if (left[x] || (clue.cnt[x] >= 2 && clue.runs[x] === 2 && blocks[x] < 2)) return; out.push(Int8Array.from(cur)); return; }
    for (let x = 0; x < k; x++) { if (!(dom[i] >> x & 1) || !left[x]) continue; const nb = x !== last; if (nb && blocks[x] >= 1 && clue.runs[x] === 1) continue;
      left[x]--; if (nb) blocks[x]++; cur[i] = x; rec(i + 1, x); left[x]++; if (nb) blocks[x]--; }
  })(0, -1);
  return wide ? null : out;
}
const lineCells = (cl, li) => li < cl.H ? Array.from({ length: cl.W }, (_, c) => li * cl.W + c) : Array.from({ length: cl.H }, (_, r) => r * cl.W + (li - cl.H));
// the smallest fair cross-check available on the board D, or null. Result: { line, keep, drop, lines (in between + the one that breaks), size }
function fairCheck(cl, D, maxLines) {
  const { W, H, k } = cl, one = (dom, li) => solve(cl, { dom, full: true, maxRounds: 1, dirty: [li] }); let best = null;
  for (let li = 0; li < W + H; li++) {
    const idx = lineCells(cl, li), dom = idx.map(i => D[i]); if (!dom.some(d => d & (d - 1))) continue;
    const ways = lineWays(idx.length, dom, li < H ? cl.rows[li] : cl.cols[li - H], k, 3); if (!ways || ways.length !== 2) continue;
    for (let w = 0; w < 2; w++) {
      const t = Int32Array.from(D), queue = [], used = []; let st = t, broke = -1;
      idx.forEach((i, q) => { if (t[i] !== 1 << ways[w][q]) { t[i] = 1 << ways[w][q]; queue.push(li < H ? H + q : q); } });
      while (queue.length && used.length < 16) { // breadth-first through the crossing lines
        const l = queue.shift(), s = one(st, l); if (s.stats.contradiction) { broke = l; break; } let ch = false;
        for (let i = 0; i < st.length; i++) if (s.dom[i] !== st[i]) { ch = true; const l2 = l < H ? H + i % W : Math.floor(i / W); if (!queue.includes(l2)) queue.push(l2); }
        if (ch) { used.push(l); st = s.dom; } }
      if (broke < 0) continue;
      const replay = lines => { let s2 = t; for (let pass = 0; pass < 4; pass++) { let any = false; for (const l of lines) { const s = one(s2, l); if (s.stats.contradiction) return true; for (let i = 0; i < s2.length; i++) if (s.dom[i] !== s2[i]) { any = true; break; } s2 = s.dom; } if (!any) break; } return one(s2, broke).stats.contradiction; };
      let need = used.slice(); for (let q = need.length - 1; q >= 0; q--) { const tr = need.slice(0, q).concat(need.slice(q + 1)); if (replay(tr)) need = tr; } // keep only the lines the contradiction needs
      const size = new Set(need).size + 2;
      if (size <= maxLines && (!best || size < best.size)) best = { line: li, keep: ways[1 - w], drop: ways[w], lines: need.concat([broke]), size };
    }
  }
  return best;
}
// whole-line logic plus fair cross-checks of at most maxLines lines. steps = the size of each check that was needed, in order
function solveFair(cl, maxLines) {
  let res = solve(cl, { full: true }), rounds = res.stats.rounds; const steps = [], first = countSolved(res.dom); // first = cells known when line logic first stalls
  while (!res.solved && !res.stats.contradiction) { const f = fairCheck(cl, res.dom, maxLines); if (!f) break; steps.push(f.size); const t = Int32Array.from(res.dom); lineCells(cl, f.line).forEach((i, q) => { t[i] = 1 << f.keep[q]; }); res = solve(cl, { dom: t, full: true }); rounds += res.stats.rounds; }
  return { solved: res.solved, dom: res.dom, steps, rounds, first };
}

// ---------- Base pattern generators ----------
function genBase(W, H, k, style, density, rnd) {
  const g = new Int8Array(W * H);
  if (style === 'noise') { for (let i = 0; i < g.length; i++) g[i] = Math.floor(rnd() * k); return g; }
  // organic regions: jittered Voronoi with warped distance
  const n = Math.max(k, Math.round(W * H * density));
  const pts = [];
  const bag = [];
  for (let i = 0; i < n; i++) { if (!bag.length) { for (let x = 0; x < k; x++) bag.push(x); for (let j = k - 1; j > 0; j--) { const q = Math.floor(rnd() * (j + 1)); [bag[j], bag[q]] = [bag[q], bag[j]]; } } pts.push([rnd() * W, rnd() * H, bag.pop(), 0.6 + rnd() * 0.8]); }
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    let best = 1e9, col = 0;
    for (const p of pts) {
      const dx = p[0] - c - 0.5, dy = p[1] - r - 0.5;
      const d = (dx * dx + dy * dy) / p[3];
      if (d < best) { best = d; col = p[2]; }
    }
    g[r * W + c] = col;
  }
  if (style === 'mirror') { for (let r = 0; r < H; r++) for (let c = 0; c < W >> 1; c++) g[r * W + (W - 1 - c)] = g[r * W + c]; }
  return g;
}

function shareCap(k) { return Math.min(0.6, Math.max(0.3, 2.4 / k)); }
function overCap(g, x, k) { let c = 0; for (let i = 0; i < g.length; i++) if (g[i] === x) c++; return c > shareCap(k) * g.length; }
function countSolved(D) { let s = 0; for (let i = 0; i < D.length; i++) if (!(D[i] & (D[i] - 1))) s++; return s; }

// ---------- Generator: base pattern + local repair until uniquely solvable ----------
// level: 1 = tier1 only (human line logic), 2 = needs joint line logic allowed, 3 = probing allowed
function generate(W, H, k, o) {
  o = o || {};
  const rnd = mulberry32(o.seed >>> 0 || (Math.random() * 2 ** 32) >>> 0);
  const solveOpts = { joint: o.level >= 2, probe: o.level >= 3, cap: 20000 };
  const maxIter = o.maxIter || 4000;
  let g = genBase(W, H, k, o.style || 'blobs', o.density || 0.08, rnd);
  // ensure every color appears
  let res = solve(makeClues(g, W, H, k), solveOpts);
  let score = countSolved(res.dom);
  let iter = 0;
  const t0 = Date.now();
  while (!res.solved && iter < maxIter) {
    iter++;
    if (o.budgetMs && Date.now() - t0 > o.budgetMs) break;
    // pick an unsolved cell, recolor it (prefer a neighbor's color to keep regions organic)
    const un = []; for (let i = 0; i < g.length; i++) if (res.dom[i] & (res.dom[i] - 1)) un.push(i);
    const g2 = Int8Array.from(g);
    const edits = 1 + (rnd() < 0.3 ? 1 : 0);
    for (let e = 0; e < edits; e++) {
      const i = un[Math.floor(rnd() * un.length)];
      const r = Math.floor(i / W), c = i % W;
      const nb = [];
      if (r > 0) nb.push(g[i - W]); if (r < H - 1) nb.push(g[i + W]); if (c > 0) nb.push(g[i - 1]); if (c < W - 1) nb.push(g[i + 1]);
      let nc = rnd() < (o.organic ?? 0.75) ? nb[Math.floor(rnd() * nb.length)] : Math.floor(rnd() * k);
      if (nc === g[i]) nc = (g[i] + 1 + Math.floor(rnd() * (k - 1))) % k;
      g2[i] = nc;
    }
    const r2 = solve(makeClues(g2, W, H, k), solveOpts);
    const s2 = countSolved(r2.dom);
    if (r2.solved || s2 >= score || rnd() < 0.02) { g = g2; res = r2; score = s2; }
  }
  if (!res.solved) return null;
  // colors used
  const used = new Set(g); if (used.size < k && !o.allowMissing) return null;
  return { W, H, k, grid: Array.from(g), iter, stats: res.stats, seed: o.seed };
}

// Hardening: mutate a solvable grid, keep mutations that stay uniquely solvable (tier 1)
// and lengthen the deduction chain / shrink the opening.
function hardScore(st, cells, k) { return st.rounds * 10 - 40 * st.firstRoundCells / (cells * (k - 1)); }
function harden(p, iters, seed, organic, opt) {
  opt = opt || {};
  const t0 = Date.now();
  const rnd = mulberry32(seed >>> 0);
  const { W, H, k } = p;
  let g = Int8Array.from(p.grid);
  let best = solve(makeClues(g, W, H, k), {});
  let score = hardScore(best.stats, W * H, k);
  for (let it = 0; it < iters; it++) {
    if (opt.budgetMs && Date.now() - t0 > opt.budgetMs) break;
    if (opt.onProgress && it % 25 === 0) opt.onProgress(it / iters, best.stats.rounds);
    const g2 = Int8Array.from(g);
    const i = Math.floor(rnd() * g.length), r = Math.floor(i / W), c = i % W;
    const nb = [];
    if (r > 0) nb.push(g[i - W]); if (r < H - 1) nb.push(g[i + W]); if (c > 0) nb.push(g[i - 1]); if (c < W - 1) nb.push(g[i + 1]);
    let nc = rnd() < (organic ?? 0.85) ? nb[Math.floor(rnd() * nb.length)] : Math.floor(rnd() * k);
    if (nc === g[i]) nc = (g[i] + 1 + Math.floor(rnd() * (k - 1))) % k;
    g2[i] = nc;
    if (overCap(g2, nc, k)) continue;
    const r2 = solve(makeClues(g2, W, H, k), {});
    if (!r2.solved) continue;
    const s2 = hardScore(r2.stats, W * H, k);
    if (s2 >= score) { g = g2; score = s2; best = r2; }
  }
  if (new Set(g).size < k) return p;
  return { W, H, k, grid: Array.from(g), stats: best.stats, seed: p.seed };
}

// Mystery clues: hide (line,color) clues while the puzzle stays line-solvable.
function addMystery(p, frac, seed) {
  const rnd = mulberry32(seed >>> 0);
  const { W, H, k } = p;
  const cl = makeClues(Int8Array.from(p.grid), W, H, k);
  const cand = [];
  cl.rows.forEach((L, i) => L.cnt.forEach((v, x) => { if (v > 0) cand.push([0, i, x]); }));
  cl.cols.forEach((L, i) => L.cnt.forEach((v, x) => { if (v > 0) cand.push([1, i, x]); }));
  for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  const target = Math.round(cand.length * frac);
  const hidden = [];
  for (const [o, i, x] of cand) {
    if (hidden.length >= target) break;
    const L = (o ? cl.cols : cl.rows)[i];
    const old = L.cnt[x]; L.cnt[x] = -1;
    const r = solve(cl, {});
    if (r.solved) hidden.push([o, i, x]); else L.cnt[x] = old;
  }
  const fin = solve(cl, {});
  return Object.assign({}, p, { hidden, stats: fin.stats });
}

// ---------- Pictures -> puzzles ----------
// Keep the drawing, but nudge as few cells as possible until line logic alone finishes it.
// grid: color indices 0..k-1 (all present). Returns {grid, edits, rounds} or null.
function repairPicture(grid, W, H, k, o) {
  o = o || {};
  const rnd = mulberry32((o.seed || 7) >>> 0);
  let g = Int8Array.from(grid);
  const maxEdits = o.maxEdits ?? Math.max(3, Math.round(W * H * 0.06));
  let res = solve(makeClues(g, W, H, k), {});
  let edits = 0;
  const t0 = Date.now();
  while (!res.solved) {
    if (edits >= maxEdits || (o.budgetMs && Date.now() - t0 > o.budgetMs)) return null;
    const un = []; for (let i = 0; i < g.length; i++) if (res.dom[i] & (res.dom[i] - 1)) un.push(i);
    // try candidate single-cell recolors inside the stuck pocket, keep the one that resolves most
    let best = null, bestScore = -1;
    const tries = Math.min(o.tries || 40, un.length * 3);
    for (let t = 0; t < tries; t++) {
      const i = un[Math.floor(rnd() * un.length)];
      const r = Math.floor(i / W), c = i % W, nb = new Set();
      if (r > 0) nb.add(g[i - W]); if (r < H - 1) nb.add(g[i + W]); if (c > 0) nb.add(g[i - 1]); if (c < W - 1) nb.add(g[i + 1]);
      nb.delete(g[i]); if (!nb.size) continue;
      const opts = [...nb]; const nc = opts[Math.floor(rnd() * opts.length)];
      const g2 = Int8Array.from(g); g2[i] = nc;
      if (new Set(g2).size < k) continue;
      const r2 = solve(makeClues(g2, W, H, k), {});
      const sc = r2.solved ? 1e9 : countSolved(r2.dom);
      if (sc > bestScore) { bestScore = sc; best = { g2, r2 }; }
    }
    if (!best) return null;
    g = best.g2; res = best.r2; edits++;
  }
  return { grid: Array.from(g), edits, rounds: res.stats.rounds };
}
// Map a picture of arbitrary color ids to 0..k-1 by first appearance order of a palette list.
function compactColors(grid, palette) {
  const used = [...new Set(grid)].sort((a, b) => a - b);
  const map = new Map(used.map((c, i) => [c, i]));
  return { grid: grid.map(c => map.get(c)), pal: used.map(c => palette[c]), k: used.length };
}

// One-call recipe used by the game (worker) and the pack builder.
const DIFFS = {
  relaxed:  { dens: 0.045, iters: 30,   budget: 1500 },
  standard: { dens: 0.05,  iters: 150,  budget: 3000 },
  hard:     { dens: 0.065, iters: 600,  budget: 9000 },
  fiendish: { dens: 0.075, iters: 2000, budget: 20000 }
};
function make(o, onProgress) {
  const D = DIFFS[o.diff] || DIFFS.standard;
  const prog = onProgress || (() => {});
  let dens = D.dens * Math.min(1.6, Math.sqrt(150 / (o.W * o.H))) * (o.k <= 3 ? 0.75 : 1) * (o.k >= 7 ? 1.15 : 1);
  let p = null, tries = 0;
  const seed = o.seed >>> 0;
  while (!p && tries < 40) {
    prog(0, 'Laying out regions');
    p = generate(o.W, o.H, o.k, { seed: (seed + tries * 7777) >>> 0, level: 1, density: dens, maxIter: 2500, budgetMs: 2500 });
    tries++; dens *= 0.9;
  }
  if (!p) return null;
  if (D.iters) p = harden(p, D.iters, seed, 0.85, { budgetMs: o.budgetMs ?? D.budget, onProgress: (f, r) => prog(f, 'Deepening the logic', r) });
  if (o.myst) p = addMystery(p, o.myst, seed);
  const fin = solve(cluesWithHidden(p), {});
  if (!fin.solved) return null; // safety net: never ship an unsolvable puzzle
  return { W: p.W, H: p.H, k: p.k, grid: p.grid, hidden: p.hidden || [], rounds: fin.stats.rounds, seed };
}
function cluesWithHidden(p) {
  const cl = makeClues(Int8Array.from(p.grid), p.W, p.H, p.k);
  for (const [o, i, x] of (p.hidden || [])) (o ? cl.cols : cl.rows)[i].cnt[x] = -1;
  return cl;
}

// Difficulty profile of a finished grid
function profile(p) {
  const cl = makeClues(Int8Array.from(p.grid), p.W, p.H, p.k);
  const t1 = solve(cl, {});
  const t2 = t1.solved ? t1 : solve(cl, { joint: true, cap: 20000 });
  const t3 = t2.solved ? t2 : solve(cl, { joint: true, probe: true, cap: 20000 });
  let circled = 0, total = 0;
  for (const L of cl.rows.concat(cl.cols)) for (let x = 0; x < p.k; x++) if (L.cnt[x] >= 2) { total++; if (L.runs[x] === 1) circled++; }
  return {
    tier: t1.solved ? 1 : t2.solved ? 2 : t3.solved ? 3 : 4,
    rounds: (t1.solved ? t1 : t2.solved ? t2 : t3).stats.rounds,
    firstRoundFrac: t1.stats.firstRoundCells / (p.W * p.H * (p.k - 1)),
    circledFrac: circled / total,
    t2: t2.stats.t2Steps, t3: t3.stats.t3Steps
  };
}

// ---------- Hint: the next logical step from a board (0.15) ----------
// B: the player's board (-1 = empty); every painted cell must be right. Looks for the step that is easiest to see, in this order:
//  1. one line, one colour at a time, fixes a cell (the line where the largest share of the empty cells gets fixed wins);
//  2. the same with what one or two crossing lines still allow;
//  3. one line with all its colours read together;
//  4. a line read with more crossing lines (a cell where its row and its column leave one common colour is the same kind of step);
//  5. a fair cross-check: a line with two arrangements left, one of which breaks another line.
// Result: { type: 'line' | 'cross', line, also: [lines], cells: [[cell, colour], ...] } or null when line logic and cross-checks both stall.
// Lines are numbered rows first (0..H-1), then columns (H..H+W-1). The all-colours passes are the slow part (about a tenth of a second at worst on a 15×20 with 6 colours).
function hint(cl, B) {
  const { W, H, k } = cl, N = W * H, nL = W + H, all = (1 << k) - 1, fixed = d => !(d & (d - 1)), bit = d => 31 - Math.clz32(d);
  const D0 = new Int32Array(N); for (let i = 0; i < N; i++) D0[i] = B[i] >= 0 ? 1 << B[i] : all;
  const cross = (li, q) => li < H ? H + q : q;
  const idxOf = []; for (let li = 0; li < nL; li++) idxOf.push(lineCells(cl, li));
  const open = []; for (let li = 0; li < nL; li++) if (idxOf[li].some(i => B[i] < 0)) open.push(li);
  const first = [[], []]; // what each line gives on its own, kept so the second all-colours run does not pay for it twice
  function run(full, maxRound) {
    const one = (dom, li) => solve(cl, { dom, full, maxRounds: 1, dirty: [li] }), own = first[+full];
    let D = Int32Array.from(D0), dirty = new Set(open);
    for (let round = 1; round <= maxRound; round++) {
      const next = Int32Array.from(D), cands = [];
      for (const li of open) { if (!dirty.has(li)) continue; const idx = idxOf[li], cells = []; let ld;
        if (round === 1 && own[li]) ld = own[li]; else { const s = one(D, li); if (s.stats.contradiction) return { bad: true }; ld = idx.map(i => s.dom[i]); if (round === 1) own[li] = ld; }
        idx.forEach((i, q) => { next[i] &= ld[q]; if (B[i] < 0 && fixed(ld[q])) cells.push([i, bit(ld[q])]); });
        if (cells.length) { const sup = []; if (round > 1) idx.forEach((i, q) => { if (B[i] < 0 && D[i] !== own[li][q]) sup.push(cross(li, q)); }); cands.push({ line: li, cells, sup, share: cells.length / idx.filter(i => B[i] < 0).length }); } }
      if (cands.length && round === 1) { cands.sort((a, b) => b.share - a.share || b.cells.length - a.cells.length); return { pick: { type: 'line', line: cands[0].line, also: [], cells: cands[0].cells } }; }
      if (cands.length) { // keep only the crossing lines the step needs, on the few most promising lines
        cands.sort((a, b) => a.sup.length - b.sup.length || b.share - a.share); let pick = null;
        for (const c of cands.slice(0, 6)) { const idx = idxOf[c.line]; let need = c.sup.slice();
          const ok = S => { const t = Int32Array.from(D0); idx.forEach((i, q) => { t[i] = S.includes(cross(c.line, q)) ? D[i] : own[c.line][q]; }); const s = one(t, c.line); return !s.stats.contradiction && c.cells.every(([i]) => fixed(s.dom[i])); };
          if (ok(need)) for (let q = need.length - 1; q >= 0; q--) { const tr = need.slice(0, q).concat(need.slice(q + 1)); if (ok(tr)) need = tr; }
          if (!pick || need.length < pick.also.length || (need.length === pick.also.length && c.cells.length > pick.cells.length)) pick = { type: 'line', line: c.line, also: need, cells: c.cells }; }
        return { pick }; }
      // a cell where its row and its column each leave a single common colour
      for (let i = 0; i < N; i++) if (B[i] < 0 && next[i] && fixed(next[i])) return { pick: { type: 'line', line: Math.floor(i / W), also: [H + i % W], cells: [[i, bit(next[i])]] } };
      dirty = new Set(); for (let i = 0; i < N; i++) if (next[i] !== D[i]) { dirty.add(Math.floor(i / W)); dirty.add(H + i % W); }
      if (!dirty.size) return { stall: D }; D = next;
    }
    return { stall: D };
  }
  const a = run(false, 80); if (a.bad) return null; if (a.pick && a.pick.also.length <= 2) return a.pick;
  const b = run(true, 1); if (b.bad) return null; if (b.pick) return b.pick; if (a.pick) return a.pick;
  const c = run(true, 80); if (c.bad) return null; if (c.pick) return c.pick;
  const f = fairCheck(cl, c.stall, 99); if (!f) return null;
  return { type: 'cross', line: f.line, also: Array.from(new Set(f.lines)).filter(l => l !== f.line), cells: idxOf[f.line].map((i, q) => [i, f.keep[q]]).filter(([i]) => B[i] < 0) };
}

const api = { repairPicture, compactColors, make, cluesWithHidden, DIFFS, addMystery, harden, hardScore, mulberry32, lineClue, makeClues, solve, genBase, generate, profile, countSolved, popcount, tier1Line, jointLine, lineWays, fairCheck, solveFair, hint };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HC = api;
})(typeof self !== 'undefined' ? self : this);
