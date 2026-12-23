// Tubes: rules and solver, shared by the app and by the Node scripts (UMD, like core.js).
// Level: { t: ['abca', ...] bottom unit first, caps: '4445', locks: '..a.' } — a letter is a colour, a lock letter = the colour that opens the tube.
// Position: array of strings, one per tube.
// Rules: a pour moves the top run of a tube to an empty tube or on the same colour, as many units as fit. A tube holding every unit
// of its colour and nothing else is corked for good. A padlocked tube is closed both ways until its colour is corked.
(function (root) {
  const TB = {};
  TB.level = d => { const t = d.t.split('/'), cnt = {}; for (const c of t.join('')) cnt[c] = (cnt[c] || 0) + 1; return { t, cap: [...d.caps].map(Number), lock: [...d.locks].map(c => c === '.' ? '' : c), cnt, k: Object.keys(cnt).length }; };
  const top = v => v[v.length - 1], run = v => { let r = 1; const c = top(v); while (r < v.length && v[v.length - 1 - r] === c) r++; return r; };
  TB.run = v => v ? run(v) : 0;
  TB.corked = (L, v) => !!v && v.length === L.cnt[v[0]] && run(v) === v.length;
  TB.doneSet = (L, s) => { const d = new Set(); for (const v of s) if (TB.corked(L, v)) d.add(v[0]); return d; };
  TB.shut = (L, i, d) => !!L.lock[i] && !d.has(L.lock[i]);
  TB.won = (L, s) => TB.doneSet(L, s).size === L.k;
  // how many units would go from a to b (0 = not allowed)
  TB.can = (L, s, a, b, d = TB.doneSet(L, s)) => { const v = s[a], w = s[b]; if (a === b || !v || TB.shut(L, a, d) || TB.shut(L, b, d) || TB.corked(L, v) || (w && top(w) !== top(v))) return 0; return Math.min(run(v), L.cap[b] - w.length); };
  TB.pour = (s, a, b, n) => { const q = s.slice(); q[b] += q[a].slice(q[a].length - n); q[a] = q[a].slice(0, q[a].length - n); return q; };
  // useful pours only: not a one-colour tube into an empty one of the same height, not twice the same kind of empty tube
  TB.moves = (L, s) => { const d = TB.doneSet(L, s), out = []; for (let a = 0; a < s.length; a++) { const v = s[a]; if (!v || TB.shut(L, a, d) || TB.corked(L, v)) continue; const seen = {}; for (let b = 0; b < s.length; b++) { if (!s[b]) { if (seen[L.cap[b]] || TB.shut(L, b, d) || a === b) continue; seen[L.cap[b]] = 1; if (run(v) === v.length && L.cap[a] === L.cap[b]) continue; } const n = TB.can(L, s, a, b, d); if (n) out.push([a, b, n]); } } return out; };
  TB.runs = s => { let n = 0; for (const v of s) for (let i = 0; i < v.length; i++) if (!i || v[i] !== v[i - 1]) n++; return n; };
  TB.key = (L, s) => { const d = TB.doneSet(L, s); return s.map((v, i) => L.cap[i] + (TB.shut(L, i, d) ? L.lock[i] : '') + ':' + v).sort().join('|'); };
  // best-first search. { ok: true, path } = can still be solved, { ok: false } = proved lost (every reachable position seen), { ok: null } = gave up
  TB.solve = (L, s0, limit = 150000, w = 3) => {
    const seen = new Set([TB.key(L, s0)]), B = [], put = (f, x) => (B[f] ||= []).push(x); put(0, { s: s0, p: null, g: 0 }); let n = 0;
    for (let f = 0; f < B.length; f++) while (B[f] && B[f].length) { const x = B[f].pop(); if (TB.won(L, x.s)) { const path = []; for (let y = x; y.p; y = y.p) path.unshift(y.m); return { ok: true, path, n }; }
      if (++n > limit) return { ok: null, n };
      for (const m of TB.moves(L, x.s)) { const q = TB.pour(x.s, m[0], m[1], m[2]), k = TB.key(L, q); if (seen.has(k)) continue; seen.add(k); const g = x.g + 1, ff = g + w * (TB.runs(q) - L.k); put(ff, { s: q, p: x, m, g }); if (ff < f) f = ff - 0; }
      while (f > 0 && B[f - 1] && B[f - 1].length) f--; }
    return { ok: false, n };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = TB; else root.TB = TB;
})(typeof self !== 'undefined' ? self : this);
