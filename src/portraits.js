// Portrait frescoes (30×45 = 3 × 3 sections): frescoes_portrait.json. Each one shows a subject taken from a small drawing, enlarged with a
// pixel-art scaler (Scale3x for the 10×15 paintings, Scale2x for the 15×20 ones, Scale2x twice for the 5×10 easy pictures) and set on a backdrop
// drawn at full resolution: a two-tone textured ground, with stars on dark skies and clouds on blue ones.
// The records only hold the drawing (`orig`); frescoes4.js then cuts each section to 4 colours and makes it a puzzle.
// node portraits.js [out.json]   (default /tmp/portraits_try.json; pass frescoes_portrait.json once, then never again: fresco ids are positions)
const HC = require('./core.js'), fs = require('fs');
const W = 30, H = 45;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], toHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const lum = c => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
function scale2(g, w, h) { const o = new Array(4 * w * h), at = (x, y) => g[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const B = at(x, y - 1), D = at(x - 1, y), E = at(x, y), F = at(x + 1, y), Hh = at(x, y + 1), i = (2 * y) * 2 * w + 2 * x;
    o[i] = D === B && B !== F && D !== Hh ? D : E; o[i + 1] = B === F && B !== D && F !== Hh ? F : E; o[i + 2 * w] = D === Hh && D !== B && Hh !== F ? D : E; o[i + 2 * w + 1] = Hh === F && D !== Hh && B !== F ? F : E; }
  return o; }
function scale3(g, w, h) { const o = new Array(9 * w * h), at = (x, y) => g[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const A = at(x - 1, y - 1), B = at(x, y - 1), C = at(x + 1, y - 1), D = at(x - 1, y), E = at(x, y), F = at(x + 1, y), G = at(x - 1, y + 1), Hh = at(x, y + 1), I = at(x + 1, y + 1);
    let e = [E, E, E, E, E, E, E, E, E];
    if (B !== Hh && D !== F) e = [D === B ? D : E, (D === B && E !== C) || (B === F && E !== A) ? B : E, B === F ? F : E, (D === B && E !== G) || (D === Hh && E !== A) ? D : E, E, (B === F && E !== I) || (Hh === F && E !== C) ? F : E, D === Hh ? D : E, (D === Hh && E !== I) || (Hh === F && E !== G) ? Hh : E, Hh === F ? F : E];
    for (let q = 0; q < 9; q++) o[(3 * y + Math.floor(q / 3)) * 3 * w + 3 * x + q % 3] = e[q]; }
  return o; }
const SRC = [];
for (const p of [...JSON.parse(fs.readFileSync('paintings.json', 'utf8')), ...JSON.parse(fs.readFileSync('paintings_more.json', 'utf8'))]) { const g = p.orig.split('').map(Number), pal = p.pal0 || p.pal;
  if (p.W === 10 && p.H === 15) SRC.push({ name: p.name, pal, g: scale3(g, 10, 15), w: 30, h: 45, dx: 0, dy: 0 }); else if (p.W === 15 && p.H === 20) SRC.push({ name: p.name, pal, g: scale2(g, 15, 20), w: 30, h: 40, dx: 0, dy: 5 }); }
const WEAK = ['Sitting cat', 'Rabbit', 'Robot', 'Owl']; // too crude once enlarged four times
for (const p of JSON.parse(fs.readFileSync('easy.json', 'utf8'))) if (p.W === 5 && p.H === 10 && !WEAK.includes(p.name)) SRC.push({ name: p.name, pal: p.pal, g: scale2(scale2(p.g.split('').map(Number), 5, 10), 10, 20), w: 20, h: 40, dx: 5, dy: 3 });
const out = [], seen = {};
SRC.forEach((s, n) => {
  const rnd = HC.mulberry32(1000 + n * 37), bgc = (() => { const c = {}; for (let x = 0; x < s.w; x++) { c[s.g[x]] = (c[s.g[x]] || 0) + 1; } for (let y = 0; y < s.h; y++) { c[s.g[y * s.w]] = (c[s.g[y * s.w]] || 0) + 1; c[s.g[y * s.w + s.w - 1]] = (c[s.g[y * s.w + s.w - 1]] || 0) + 1; } return +Object.keys(c).sort((a, b) => c[b] - c[a])[0]; })();
  const BG = -1, g = new Array(W * H).fill(BG);
  // the subject: everything that is not border-connected background
  const key = new Uint8Array(s.w * s.h), st = []; for (let i = 0; i < s.g.length; i++) { const x = i % s.w, y = Math.floor(i / s.w); if ((x === 0 || y === 0 || x === s.w - 1 || y === s.h - 1) && s.g[i] === bgc && !key[i]) { key[i] = 1; st.push(i); } }
  while (st.length) { const i = st.pop(), x = i % s.w, y = Math.floor(i / s.w); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= s.w || yy >= s.h) continue; const j = yy * s.w + xx; if (!key[j] && s.g[j] === bgc) { key[j] = 1; st.push(j); } } }
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (!key[y * s.w + x]) g[(y + s.dy) * W + x + s.dx] = s.g[y * s.w + x];
  // palette: the subject's colours, the backdrop in two tones, one light for stars / clouds
  const used = [...new Set(g.filter(v => v >= 0))], pal = used.map(i => s.pal[i]), remap = new Map(used.map((v, i) => [v, i])); for (let i = 0; i < g.length; i++) if (g[i] >= 0) g[i] = remap.get(g[i]);
  const b0 = hex(s.pal[bgc]), dark = lum(b0) < 0.3, b1 = b0.map((v, q) => dark ? v + ([150, 170, 215][q] - v) * 0.38 : v * [0.80, 0.83, 0.88][q]) /* the second tone must be told apart on a brush and in the clues */, add = h => { let i = pal.indexOf(h); if (i < 0) { pal.push(h); i = pal.length - 1; } return i; };
  const i0 = add(s.pal[bgc]), i1 = add(toHex(b1)), blue = !dark && b0[2] > b0[0] + 18 && b0[2] >= b0[1], deco = dark || blue ? add(dark ? '#F6E7A1' : '#FFFFFF') : -1;
  for (let i = 0; i < g.length; i++) if (g[i] === BG) g[i] = i0;
  const free = i => g[i] === i0, put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H && free(y * W + x)) g[y * W + x] = c; };
  for (let k = 0; k < 70; k++) { const y = Math.floor(rnd() * H), x = Math.floor(rnd() * W), len = 3 + Math.floor(rnd() * 6); for (let q = 0; q < len; q++) put(x + q, y, i1); } // streaks
  if (dark) for (let k = 0; k < 26; k++) { const i = Math.floor(rnd() * W * H); if (g[i] === i0 || g[i] === i1) g[i] = deco; }
  if (blue) for (let k = 0; k < 5; k++) { const x = Math.floor(rnd() * (W - 8)), y = 1 + Math.floor(rnd() * 16), w = 5 + Math.floor(rnd() * 5); const cells = []; for (let q = 1; q < w - 1; q++) cells.push([x + q, y]); for (let q = 0; q < w; q++) cells.push([x + q, y + 1]); if (cells.every(([cx, cy]) => { const v = g[cy * W + cx]; return v === i0 || v === i1; })) for (const [cx, cy] of cells) g[cy * W + cx] = deco; }
  if (pal.length > 10) return console.log('skip (palette)', s.name);
  let name = s.name; if (seen[name]) name += ' ' + 'I'.repeat(++seen[s.name]); else seen[name] = 1;
  const str = g.join(''); out.push({ name, W, H, pal, g: str, orig: str, tiles: [], fails: 0 });
});
const dest = process.argv[2] || '/tmp/portraits_try.json'; if (dest !== '/tmp/portraits_try.json' && fs.existsSync(dest)) { console.log(dest, 'exists: not overwritten'); process.exit(0); }
fs.writeFileSync(dest, JSON.stringify(out)); console.log('portraits', out.length, '->', dest);
