// Keeps the colours of a grid apart. Two shades that are too close (two greens, cream next to white) are hard to tell on the brushes, in the clues
// and on the board, so any two colours that appear in the SAME grid (a painting, or one 10×15 section of a fresco) must differ by at least MIN
// (CIE76 distance in Lab; 2.3 is a just-noticeable difference, the pairs players mix up sit under about 15).
// This script only edits palettes: grids, clues and saves are untouched. Pairs that are too close are pushed apart, mostly in lightness.
// node recolor.js          -> report only        node recolor.js --fix -> rewrite the palettes in the content files
// verify.js applies the same rule, so new content must be passed through this before it can be built.
const HC = require('./core.js'), fs = require('fs');
const MIN = 22;
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, gam = v => Math.round(255 * Math.max(0, Math.min(1, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)));
const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, fi = t => t ** 3 > .008856 ? t ** 3 : (t - 16 / 116) / 7.787;
function lab(hex) { const r = lin(parseInt(hex.slice(1, 3), 16)), g = lin(parseInt(hex.slice(3, 5), 16)), b = lin(parseInt(hex.slice(5, 7), 16));
  const x = (.4124 * r + .3576 * g + .1805 * b) / .95047, y = .2126 * r + .7152 * g + .0722 * b, z = (.0193 * r + .1192 * g + .9505 * b) / 1.08883; return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]; }
function hex([L, a, b]) { const y = fi((L + 16) / 116), x = fi((L + 16) / 116 + a / 500) * .95047, z = fi((L + 16) / 116 - b / 200) * 1.08883;
  const r = 3.2406 * x - 1.5372 * y - .4986 * z, g = -.9689 * x + 1.8758 * y + .0415 * z, bl = .0557 * x - .204 * y + 1.057 * z; return '#' + [r, g, bl].map(v => gam(v).toString(16).padStart(2, '0')).join('').toUpperCase(); }
const dE = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), dist = (h1, h2) => dE(lab(h1), lab(h2));
// pairs: [i, j] palette indices that share a grid. Returns the adjusted palette (same order) and the smallest distance before / after
function spread(pal, pairs) {
  const P = pal.map(lab), worst = () => pairs.reduce((m, [i, j]) => Math.min(m, dE(lab(hex(P[i])), lab(hex(P[j])))), 999), before = worst();
  for (let it = 0; it < 400 && worst() < MIN; it++) for (const [i, j] of pairs) { const d = dE(P[i], P[j]); if (d >= MIN + 1) continue;
    let v = [P[i][0] - P[j][0], (P[i][1] - P[j][1]) * .45, (P[i][2] - P[j][2]) * .45]; if (Math.hypot(...v) < 1e-6) v = [1, 0, 0]; if (Math.abs(v[0]) < 2) v[0] = P[i][0] >= P[j][0] ? 2 : -2; // mostly lightness
    const n = Math.hypot(...v), s = (MIN + 1 - d) / 2 * .35; for (let q = 0; q < 3; q++) { P[i][q] += v[q] / n * s; P[j][q] -= v[q] / n * s; }
    for (const p of [P[i], P[j]]) { p[0] = Math.max(6, Math.min(97, p[0])); const back = lab(hex(p)); p[0] = back[0]; p[1] = back[1]; p[2] = back[2]; } } // stay inside what a screen can show
  return { pal: P.map((p, i) => { const h = hex(p); return dist(h, pal[i]) < .6 ? pal[i] : h; }), before, after: worst() };
}
const allPairs = k => { const o = []; for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) o.push([i, j]); return o; };
function frescoPairs(fr) { const set = new Set(); for (let ti = 0; ti < fr.W / 10 * fr.H / 15; ti++) { const i0 = ti % (fr.W / 10), j0 = Math.floor(ti / (fr.W / 10)), u = new Set(); for (let y = 0; y < 15; y++) for (let x = 0; x < 10; x++) u.add(+fr.g[(j0 * 15 + y) * fr.W + i0 * 10 + x]); const a = [...u].sort((p, q) => p - q); for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) set.add(a[i] + ',' + a[j]); } return [...set].map(s => s.split(',').map(Number)); }
const FILES = { paint: ['paintings.json', 'paintings_more.json', 'paintings_big.json', 'paintings_big2.json', 'easy.json'], fresco: ['frescoes.json', 'frescoes_more.json', 'frescoes_wide.json', 'frescoes_portrait.json', 'frescoes_wide2.json', 'frescoes_portrait2.json'] };
function run(fix) { const rep = { grids: 0, close: 0, left: 0, min: 999 };
  for (const kind of ['paint', 'fresco']) for (const fn of FILES[kind]) { if (!fs.existsSync(fn)) continue; const A = JSON.parse(fs.readFileSync(fn, 'utf8')); let ch = false;
    for (const p of A) { const pairs = kind === 'paint' ? allPairs(p.pal.length) : frescoPairs(p); rep.grids++; const r = spread(p.pal, pairs); if (r.before < MIN) { rep.close++; if (fix) { p.pal = r.pal; ch = true; if (r.after < MIN - .5) rep.left++; rep.min = Math.min(rep.min, r.after); } else rep.min = Math.min(rep.min, r.before); } }
    if (fix && ch) fs.writeFileSync(fn, JSON.stringify(A)); }
  return rep; }
module.exports = { MIN, dist, lab, frescoPairs, allPairs };
if (require.main === module) { const fix = process.argv[2] === '--fix', r = run(fix); console.log(fix ? 'fixed' : 'report', '| pictures', r.grids, '| with a pair closer than', MIN + ':', r.close, fix ? '| still too close: ' + r.left : '', '| smallest distance', r.min.toFixed(1)); }
