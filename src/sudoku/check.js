// Independent check of sudoku.json, sharing no code with gen.c: the stored solution obeys every rule, and a plain search (count = 2 at most) finds no other one.
// node check.js [--quick]   --quick = rules only, used by build.js
const packs = require('../sudoku.json'), quick = process.argv.includes('--quick');
const see = r => { const P = Array.from({ length: 81 }, () => new Set()); for (let a = 0; a < 81; a++) for (let b = 0; b < 81; b++) { if (a === b) continue; const y = Math.abs((a / 9 | 0) - (b / 9 | 0)), x = Math.abs(a % 9 - b % 9); const same = (a / 27 | 0) === (b / 27 | 0) && (a % 9 / 3 | 0) === (b % 9 / 3 | 0); if (!y || !x || same || (r.includes('n') && x * y === 2) || (r.includes('k') && x === 1 && y === 1) || (r.includes('x') && ((a % 10 === 0 && b % 10 === 0) || (a % 8 === 0 && b % 8 === 0 && a && b && a < 80 && b < 80)))) P[a].add(b); } return P; };
// each clue: its cells and a test on a partly filled line (0 = empty), false only when it can no longer hold
function clues(p) { const C = [], add = (cells, f) => C.push({ cells, f }), sum = a => a.reduce((x, y) => x + y, 0), room = (v, t) => { const e = v.filter(x => !x).length, s = sum(v); return s + e <= t && s + 9 * e >= t; };
  for (const l of p.th || []) add(l, v => { let q = 0, gap = 0; for (const x of v) { gap++; if (x) { if (x < q + gap) return false; q = x; gap = 0; } } return q + gap <= 9; });
  for (const l of p.gw || []) add(l, v => v.every((x, i) => !i || !x || !v[i - 1] || Math.abs(x - v[i - 1]) >= 5));
  for (const l of p.rb || []) add(l, v => { const f = v.filter(Boolean); return new Set(f).size === f.length && (!f.length || Math.max(...f) - Math.min(...f) < v.length); });
  for (const l of p.ar || []) add(l, v => { const b = v.slice(1), e = b.filter(x => !x).length, s = sum(b); return v[0] ? s + e <= v[0] && s + 9 * e >= v[0] : s + e <= 9; });
  for (const [t, ...l] of p.kc || []) add(l, v => { const f = v.filter(Boolean); return new Set(f).size === f.length && room(v, t); });
  for (const [t, ...l] of p.lk || []) add(l, v => room(v, t));
  for (const [k, a, b] of p.kr || []) add([a, b], ([x, y]) => !x || !y || (k ? x === 2 * y || y === 2 * x : Math.abs(x - y) === 1));
  for (const [t, col, i] of p.sw || []) add(Array.from({ length: 9 }, (_, j) => col ? j * 9 + i : i * 9 + j), v => { const a = v.indexOf(1), b = v.indexOf(9); if (a < 0 || b < 0) return true; const m = v.slice(Math.min(a, b) + 1, Math.max(a, b)); return m.length ? room(m, t) : t === 0; });
  // queen: no two 9s on a diagonal of any length
  if ((p.r || '').includes('q')) for (let i = 0; i < 81; i++) for (let k = 1; k < 9; k++) for (const s of [1, -1]) { const r = (i / 9 | 0) + k, x = i % 9 + s * k; if (r < 9 && x >= 0 && x < 9) add([i, r * 9 + x], ([a, b]) => a !== 9 || b !== 9); }
  return C; }
function count(p) { const P = see(p.r || ''), C = clues(p), of = Array.from({ length: 81 }, () => []); C.forEach(c => c.cells.forEach(i => of[i].push(c))); const g = [...p.g].map(x => x === '.' ? 0 : +x); let n = 0, nodes = 0;
  const ok = (i, d) => { for (const j of P[i]) if (g[j] === d) return false; g[i] = d; let r = true; for (const c of of[i]) if (!c.f(c.cells.map(x => g[x]))) { r = false; break; } g[i] = 0; return r; };
  const H = []; for (let i = 0; i < 9; i++) { H.push(Array.from({ length: 9 }, (_, j) => i * 9 + j), Array.from({ length: 9 }, (_, j) => j * 9 + i), Array.from({ length: 9 }, (_, j) => ((i / 3 | 0) * 3 + (j / 3 | 0)) * 9 + i % 3 * 3 + j % 3)); }
  const go = () => { if (++nodes > 400000) return; let b = -1, bo = null; const can = Array(81); for (let i = 0; i < 81; i++) if (!g[i]) { const o = []; for (let d = 1; d <= 9; d++) if (ok(i, d)) o.push(d); can[i] = o; if (!o.length) return; if (!bo || o.length < bo.length) { b = i; bo = o; } } if (b < 0) { n++; return; }
    let opts = bo.map(d => [b, d]); if (opts.length > 1) for (const h of H) for (let d = 1; d <= 9; d++) { if (h.some(i => g[i] === d)) continue; const w = h.filter(i => !g[i] && can[i].includes(d)); if (!w.length) return; if (w.length < opts.length) opts = w.map(i => [i, d]); }
    for (const [i, d] of opts) { g[i] = d; go(); g[i] = 0; if (n > 1 || nodes > 400000) return; } };
  go(); return nodes > 400000 ? -1 : n; }
let bad = 0, big = 0, tot = 0; const seen = new Set();
for (const s of packs) { let t0 = Date.now(), un = 0; for (const [k, p] of s.items.entries()) { tot++; const v = [...p.s].map(Number), P = see(p.r || ''); const e = m => { bad++; console.log(s.key, k, m); };
    if (seen.has(p.s + p.g)) e('duplicate'); seen.add(p.s + p.g); if (v.length !== 81 || [...p.g].some((x, i) => x !== '.' && +x !== v[i])) e('givens do not match'); for (let i = 0; i < 81; i++) for (const j of P[i]) if (v[i] === v[j]) { e('digits clash'); i = 99; break; }
    for (const c of clues(p)) if (!c.f(c.cells.map(i => v[i]))) e('clue is false'); if (p.o.length !== 2 * (81 - [...p.g].filter(x => x !== '.').length)) e('solving order incomplete');
    if (!quick) { const n = count(p); if (n > 1 || n === 0) e(n + ' solutions'); if (n < 0) un++; } } big += un; if (!quick) console.log(s.key, s.items.length, 'checked', un ? un + ' too long to settle' : 'all single-solution', Date.now() - t0 + ' ms'); }
console.log(tot, 'sudokus, problems:', bad, quick ? '' : 'unsettled: ' + big); if (require.main === module) process.exit(bad ? 1 : 0); module.exports = bad;
