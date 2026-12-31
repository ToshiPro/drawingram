// Minesweeper: rules, a solver that only uses certainties, and a generator that keeps changing a board until the solver finishes it.
// Runs in the page, in a worker of the page and in node. Cells are numbers y * w + x. A board = Uint8Array, 1 = mine.
const MS = (() => {
  const nbCache = {};
  function near(w, h) { const k = w + 'x' + h; if (nbCache[k]) return nbCache[k]; const n = Array(w * h); for (let i = 0; i < w * h; i++) { const x = i % w, y = (i - x) / w, l = []; for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) if (u !== x || v !== y) l.push(v * w + u); n[i] = l; } return nbCache[k] = n; }
  const count = (w, h, m) => { const nb = near(w, h), c = new Uint8Array(w * h); for (let i = 0; i < c.length; i++) for (const j of nb[i]) c[i] += m[j]; return c; };

  // Every certain conclusion from what is open. st: 0 unknown, 1 open, 2 known mine. Returns how the board ends and what the hardest step was:
  // 1 = one number, 2 = two numbers compared, 3 = several numbers together (every arrangement of a stretch of the edge), 4 = the count of mines left
  function solve(w, h, m, start, max = 4) {
    const N = w * h, nb = near(w, h), c = count(w, h, m), st = new Uint8Array(N), lv = [0, 0, 0, 0, 0]; let mines = 0, left = N, top = 0; for (let i = 0; i < N; i++) mines += m[i];
    const queue = [], inQ = new Uint8Array(N), push = i => { if (st[i] === 1 && c[i] && !inQ[i]) { inQ[i] = 1; queue.push(i); } };
    const open = i => { if (st[i] !== 0) return; const s = [i]; st[i] = 1; while (s.length) { const p = s.pop(); left--; push(p); for (const q of nb[p]) { push(q); if (c[p] === 0 && st[q] === 0) { st[q] = 1; s.push(q); } } } };
    const mark = i => { if (st[i] !== 0) return; st[i] = 2; left--; mines--; for (const q of nb[i]) push(q); };
    if (m[start]) return null; open(start);
    const unk = i => { const u = []; let k = c[i]; for (const j of nb[i]) if (st[j] === 0) u.push(j); else if (st[j] === 2) k--; return [u, k]; };
    const single = () => { let any = false; while (queue.length) { const i = queue.pop(); inQ[i] = 0; const [u, k] = unk(i); if (!u.length) continue; if (k === 0) { u.forEach(open); any = true; } else if (k === u.length) { u.forEach(mark); any = true; } } return any; };
    const pairs = () => { for (let i = 0; i < N; i++) { if (st[i] !== 1 || !c[i]) continue; const [A, a] = unk(i); if (!A.length) continue; const x = i % w, y = (i - x) / w;
      for (let v = Math.max(0, y - 2); v <= Math.min(h - 1, y + 2); v++) for (let u = Math.max(0, x - 2); u <= Math.min(w - 1, x + 2); u++) { const j = v * w + u; if (j === i || st[j] !== 1 || !c[j]) continue; const [B, b] = unk(j); if (!B.length) continue; const onlyA = A.filter(q => !B.includes(q)); if (onlyA.length === A.length || a - b !== onlyA.length) continue; const onlyB = B.filter(q => !A.includes(q)); if (!onlyA.length && !onlyB.length) continue; onlyA.forEach(mark); onlyB.forEach(open); if (onlyA.length + onlyB.length) return true; } } return false; };
    // all arrangements of each stretch of the edge; with fin, also against the number of mines left
    const groups = fin => { const id = new Int32Array(N).fill(-1), G = []; for (let i = 0; i < N; i++) { if (st[i] !== 1 || !c[i]) continue; const [u] = unk(i); if (!u.length) continue; let g = -1; for (const q of u) if (id[q] >= 0) { const o = id[q]; if (g < 0) g = o; else if (g !== o) { for (const z of G[o].cells) { id[z] = g; G[g].cells.push(z); } G[g].cons.push(...G[o].cons); G[o] = { cells: [], cons: [] }; } } if (g < 0) { g = G.length; G.push({ cells: [], cons: [] }); } for (const q of u) if (id[q] < 0) { id[q] = g; G[g].cells.push(q); } G[g].cons.push(i); }
      const sets = []; let inner = 0; for (let i = 0; i < N; i++) if (st[i] === 0 && id[i] < 0) inner++;
      for (const g of G) { if (!g.cells.length) continue; const r = arrange(g); if (!r) { if (fin) return false; continue; } if (!fin) { const n = r.total; let hit = false; g.cells.forEach((q, k) => { if (st[q] !== 0) return; if (r.ones[k] === 0) { open(q); hit = true; } else if (r.ones[k] === n) { mark(q); hit = true; } }); if (hit) return true; } sets.push([g, r]); }
      if (!fin) return false; const M = mines; // the marks made below count down `mines`
      // how many mines the groups can hold together, and with them each cell
      if (sets.length > 14) return false; const all = sets.map(([, r]) => r.by), ways = L => { let s = new Set([0]); for (const by of L) { const t = new Set(); for (const a of s) for (const b of by.keys()) if (a + b <= M) t.add(a + b); s = t; } return s; };
      const okSum = s => M - s >= 0 && M - s <= inner, tot = [...ways(all)].filter(okSum); if (!tot.length) return false; let hit = false;
      if (inner) { if (tot.every(s => s === M)) { for (let i = 0; i < N; i++) if (st[i] === 0 && id[i] < 0) { open(i); hit = true; } } else if (tot.every(s => M - s === inner)) { for (let i = 0; i < N; i++) if (st[i] === 0 && id[i] < 0) { mark(i); hit = true; } } if (hit) return true; }
      sets.forEach(([g, r], z) => { const rest = ways(all.filter((_, k) => k !== z)); const ks = [...r.by.keys()].filter(k => [...rest].some(s => okSum(s + k))); g.cells.forEach((q, k) => { let can1 = false, can0 = false; for (const n of ks) { const [t, o] = r.by.get(n); if (o[k]) can1 = true; if (o[k] < t) can0 = true; } if (st[q] !== 0) return; if (!can1) { open(q); hit = true; } else if (!can0) { mark(q); hit = true; } }); }); return hit; };
    const arrange = g => { const n = g.cells.length; if (n > 60) return null; const at = new Map(g.cells.map((q, k) => [q, k])), cons = [...new Set(g.cons)].map(i => { const [u, k] = unk(i); return { u: u.map(q => at.get(q)), k }; }), of = g.cells.map(() => []); cons.forEach((r, z) => r.u.forEach(k => of[k].push(z)));
      // order: walk along the edge, so that a wrong start is seen early
      const ord = [], seen = new Uint8Array(n); for (let s = 0; s < n; s++) { if (seen[s]) continue; const Q = [s]; seen[s] = 1; while (Q.length) { const k = Q.shift(); ord.push(k); for (const z of of[k]) for (const q of cons[z].u) if (!seen[q]) { seen[q] = 1; Q.push(q); } } }
      const need = cons.map(r => r.k), room = cons.map(r => r.u.length), v = new Uint8Array(n), ones = new Float64Array(n), by = new Map(); let total = 0, steps = 0;
      const go = (d, sum) => { if (++steps > 60000) return false; if (d === n) { total++; let e = by.get(sum); if (!e) by.set(sum, e = [0, new Float64Array(n)]); e[0]++; for (let k = 0; k < n; k++) if (v[k]) { ones[k]++; e[1][k]++; } return true; }
        const k = ord[d]; for (let b = 0; b < 2; b++) { let ok = true; for (const z of of[k]) { room[z]--; need[z] -= b; if (need[z] < 0 || need[z] > room[z]) ok = false; } v[k] = b; const r = !ok || go(d + 1, sum + b); for (const z of of[k]) { room[z]++; need[z] += b; } v[k] = 0; if (!r) return false; } return true; };
      return go(0, 0) && total ? { total, ones, by } : null; };
    while (left > 0) { if (single()) { lv[1]++; top = Math.max(top, 1); continue; } if (left <= 0) break; if (max >= 2 && pairs()) { lv[2]++; top = Math.max(top, 2); continue; } if (max >= 3 && groups(false)) { lv[3]++; top = Math.max(top, 3); continue; } if (max >= 4 && groups(true)) { lv[4]++; top = Math.max(top, 4); continue; } break; }
    return { left, st, top, lv };
  }

  // A board that the solver finishes from `start`, which opens a patch. Swaps mines with safe cells where it is stuck and keeps what leaves less unsolved. rnd() in [0, 1)
  // A generator function: it stops after every try, so that a page can breathe; the last value is the board
  function* make(w, h, n, start, rnd = Math.random, max = 4) {
    const N = w * h, nb = near(w, h), clear = new Uint8Array(N); clear[start] = 1; for (const j of nb[start]) clear[j] = 1; const free = []; for (let i = 0; i < N; i++) if (!clear[i]) free.push(i);
    const pick = l => l[Math.floor(rnd() * l.length)];
    for (let round = 0; ; round++) { const m = new Uint8Array(N), f = free.slice(); for (let k = 0; k < n; k++) { const j = k + Math.floor(rnd() * (f.length - k)); [f[k], f[j]] = [f[j], f[k]]; m[f[k]] = 1; }
      let r = solve(w, h, m, start, max), dull = 0; yield { left: r.left, tries: 0 };
      for (let t = 1; r.left && dull < 260; t++) { const unk = [], edge = []; for (let i = 0; i < N; i++) if (r.st[i] === 0 && !clear[i]) { unk.push(i); if (nb[i].some(j => r.st[j] === 1)) edge.push(i); }
        // a cell of the stuck edge changes places with one that is also unsolved (or, when nothing else is left, with any)
        const m2 = m.slice(), swaps = 1 + Math.floor(rnd() * 2); let did = 0; for (let s = 0; s < swaps; s++) { const a = pick(edge.length ? edge : unk); if (a === undefined) break; let pool = unk.filter(i => m2[i] !== m2[a]); if (!pool.length || rnd() < .15) pool = free.filter(i => m2[i] !== m2[a]); const b = pick(pool); if (b === undefined) continue; [m2[a], m2[b]] = [m2[b], m2[a]]; did++; }
        if (!did) { dull++; continue; } const r2 = solve(w, h, m2, start, max); if (r2.left <= r.left) { dull = r2.left < r.left ? 0 : dull + 1; m.set(m2); r = r2; } else dull++; yield { left: r.left, tries: t }; }
      if (!r.left) return { m, top: r.top, lv: r.lv, round }; } }
  const makeNow = (...a) => { const g = make(...a); for (;;) { const x = g.next(); if (x.done) return x.value; } };
  // sizes: [key, name, columns, rows, mines]. Columns <= rows; a screen on its side shows the board turned
  const SIZES = [['b', 'Beginner', 9, 9, 10], ['i', 'Intermediate', 16, 16, 40], ['e', 'Expert', 16, 30, 99], ['l', 'Large', 24, 36, 180], ['g', 'Giant', 40, 60, 500]];
  return { near, count, solve, make, makeNow, SIZES };
})();
if (typeof module !== 'undefined') module.exports = MS;
