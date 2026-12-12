// Procedural pixel scenes for frescoes. Each returns {name, W, H, pal, grid(color indices)}.
const HC = require('./core.js');
function canvas(W, H, c) { return { W, H, g: new Int8Array(W * H).fill(c) }; }
function set(cv, x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < cv.W && y < cv.H) cv.g[y * cv.W + x] = c; }
function get(cv, x, y) { return cv.g[y * cv.W + x]; }
function noise1(seed, scale) { const r = HC.mulberry32(seed), pts = []; for (let i = 0; i < 400; i++) pts.push(r()); return x => { const t = x / scale, i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f); return pts[i % 400] * (1 - s) + pts[(i + 1) % 400] * s; }; }
function bands(cv, y0, y1, cols, seed, wob = 1.2) { const n = noise1(seed, 6); for (let x = 0; x < cv.W; x++) for (let y = y0; y < y1; y++) { const t = (y - y0 + (n(x) - .5) * wob * 2) / (y1 - y0); const i = Math.max(0, Math.min(cols.length - 1, Math.floor(t * cols.length))); set(cv, x, y, cols[i]); } }
function disc(cv, cx, cy, r, c) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx + .5) ** 2 + (y - cy + .5) ** 2 <= r * r) set(cv, x, y, c); }
function ridge(cv, base, amp, scale, c, seed, toY) { const n = noise1(seed, scale), m = noise1(seed + 9, scale / 3); for (let x = 0; x < cv.W; x++) { const top = Math.round(base - amp * (0.7 * n(x) + 0.3 * m(x))); for (let y = Math.max(0, top); y < (toY ?? cv.H); y++) set(cv, x, y, c); } }
function rect(cv, x0, y0, w, h, c) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(cv, x, y, c); }
function pine(cv, x, yb, h, c, trunk) { for (let k = 0; k < h; k++) { const hw = Math.floor((k + 1) * 0.45); for (let d = -hw; d <= hw; d++) set(cv, x + d, yb - h + k, c); } if (trunk != null) set(cv, x, yb, trunk); }
function blob(cv, cx, cy, rx, ry, c, seed) { const r = HC.mulberry32(seed); for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d < 0.85 || (d < 1.15 && r() < 0.5)) set(cv, x, y, c); } }

function streaks(cv, on, wc, count, lmin, lmax, seed, y0 = 0, y1 = cv.H) { const r = HC.mulberry32(seed); for (let i = 0; i < count; i++) { const y = y0 + Math.floor(r() * (y1 - y0)), x = Math.floor(r() * cv.W), l = lmin + Math.floor(r() * (lmax - lmin + 1)); for (let k = 0; k < l; k++) if (get(cv, Math.min(cv.W - 1, x + k), y) === on) set(cv, x + k, y, wc); } }
function cloud(cv, x, y, w, c, under) { rect(cv, x + 1, y, w - 2, 1, c); rect(cv, x, y + 1, w, 1, c); if (under != null) rect(cv, x + 1, y + 2, w - 2, 1, under); }
function bird(cv, x, y, c) { set(cv, x, y, c); set(cv, x + 2, y, c); set(cv, x + 1, y + 1, c); }
const scenes = [];
// 1. Sunset lake (40×45, 4×3 tiles)
scenes.push(() => {
  const pal = ['#FCE3A8', '#F6A97C', '#D9707E', '#FFF6D8', '#8A5D8F', '#4C3A6B', '#252A45', '#6E5486'];
  const cv = canvas(40, 45, 0);
  bands(cv, 0, 24, [2, 1, 0], 11, 2);
  disc(cv, 27, 18, 4.2, 3);
  ridge(cv, 22, 9, 9, 4, 21, 30);
  ridge(cv, 27, 6, 6, 5, 33, 30);
  rect(cv, 0, 30, 40, 15, 7);
  for (let y = 31; y < 45; y += 2) for (let x = 24; x < 31; x++) if ((x + y) % 3) set(cv, x, y, y < 38 ? 3 : 0);
  for (let y = 32; y < 45; y += 3) { const r = HC.mulberry32(y); const x0 = Math.floor(r() * 30); rect(cv, x0, y, 4 + Math.floor(r() * 5), 1, 1); }
  for (const [x, h] of [[2, 9], [6, 12], [9, 8], [13, 10], [33, 11], [37, 9]]) pine(cv, x, 30, h, 6);
  rect(cv, 0, 30, 16, 1, 6); rect(cv, 31, 30, 9, 1, 6);
  for (const [x, y, w] of [[2, 3, 7], [14, 6, 9], [30, 2, 8], [6, 11, 6], [33, 9, 5], [19, 1, 5]]) cloud(cv, x, y, w, y < 7 ? 1 : 0, y < 7 ? null : 1);
  for (const [x, y] of [[10, 15], [14, 13], [36, 14]]) bird(cv, x, y, 6);
  streaks(cv, 7, 5, 40, 2, 5, 17, 31, 45); streaks(cv, 7, 2, 18, 2, 4, 18, 33, 45);
  for (const x of [5, 12, 35]) { set(cv, x, 15 + (x % 3), 3); }
  return { name: 'Sunset lake', cv, pal };
});
// 2. City at night (40×60, 4×4)
scenes.push(() => {
  const pal = ['#121A33', '#24325C', '#F3EBD3', '#0A0E1C', '#2E3650', '#F7C948', '#1B2645', '#E39A3B'];
  const cv = canvas(40, 60, 0);
  bands(cv, 0, 38, [0, 0, 1], 5, 2);
  disc(cv, 8, 8, 4, 2); disc(cv, 10, 6.5, 3.2, 0);
  const r = HC.mulberry32(77);
  for (let i = 0; i < 40; i++) set(cv, Math.floor(r() * 40), Math.floor(r() * 26), 2);
  let x = 0;
  while (x < 40) { const w = 4 + Math.floor(r() * 4), h = 10 + Math.floor(r() * 22), c = r() < .5 ? 3 : 4; rect(cv, x, 42 - h, w, h, c); for (let yy = 44 - h; yy < 40; yy += 2) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (r() < .55) set(cv, xx, yy, r() < .8 ? 5 : 7); if (r() < .3) rect(cv, x + Math.floor(w / 2), 42 - h - 3, 1, 3, c); x += w; }
  rect(cv, 0, 42, 40, 18, 6);
  streaks(cv, 0, 1, 26, 3, 7, 31, 0, 30);
  for (let y = 43; y < 60; y++) for (let xx = 0; xx < 40; xx++) { const up = get(cv, xx, 41 - (y - 42)); if ((up === 5 || up === 7) && r() < .7 && y % 2) set(cv, xx, y, up); else if (r() < .06) set(cv, xx, y, 1); }
  return { name: 'City at night', cv, pal };
});
// 3. Coral reef (30×45, 3×3)
scenes.push(() => {
  const pal = ['#0E6A96', '#0A4E73', '#3FA3C9', '#EDD9A8', '#E8576B', '#F29E4C', '#3FA36B', '#F7D046'];
  const cv = canvas(30, 45, 0);
  bands(cv, 0, 45, [2, 0, 0, 1, 1], 3, 2);
  const r = HC.mulberry32(5);
  for (let i = 0; i < 5; i++) { let x = 3 + i * 6 + Math.floor(r() * 3); for (let y = 0; y < 22; y++) { if (r() < .85) set(cv, x, y, 2); if (y % 4 === 3) x++; } }
  ridge(cv, 41, 3, 5, 3, 8);
  for (const [cx, c] of [[4, 4], [11, 5], [19, 4], [26, 5]]) { blob(cv, cx, 36, 3, 5, c, cx * 7); for (let k = 0; k < 4; k++) rect(cv, cx - 2 + k, 31 - (k % 2) * 2, 1, 3, c); }
  for (const cx of [8, 15, 23]) { let x = cx; for (let y = 40; y > 27; y--) { set(cv, x, y, 6); if (y % 3 === 0) x += (y % 2 ? 1 : -1); } }
  for (let i = 0; i < 26; i++) { const x = Math.floor(r() * 30), y = Math.floor(r() * 28); set(cv, x, y, r() < .5 ? 2 : 3); }
  streaks(cv, 3, 7, 14, 1, 3, 41, 40, 45); streaks(cv, 1, 2, 18, 2, 5, 42, 20, 34);
  for (const [fx, fy] of [[3, 5], [15, 3], [9, 18], [26, 22], [7, 12], [20, 18], [13, 24], [24, 9]]) { rect(cv, fx, fy, 3, 2, 7); set(cv, fx - 1, fy, 7); set(cv, fx - 1, fy + 1, 7); set(cv, fx + 2, fy, 1); }
  return { name: 'Coral reef', cv, pal };
});
// 4. Autumn forest (40×45, 4×3)
scenes.push(() => {
  const pal = ['#F5E6C8', '#E7B07A', '#C2462E', '#E8B33C', '#5A3A2A', '#8C5A2E', '#D9B58A', '#A8743F'];
  const cv = canvas(40, 45, 0);
  bands(cv, 0, 20, [0, 0, 1], 8, 2);
  ridge(cv, 22, 5, 7, 7, 14, 32);
  const r = HC.mulberry32(9);
  for (let i = 0; i < 9; i++) { const cx = 2 + i * 4.4 + r() * 2, top = 8 + r() * 10, c = r() < .5 ? 2 : 3; rect(cv, Math.round(cx), Math.round(top + 6), 2, 40 - Math.round(top + 6), 4); blob(cv, cx + 1, top + 3, 3.6, 5, c, i * 13); }
  rect(cv, 0, 38, 40, 7, 5);
  for (let y = 38; y < 45; y++) { const w = 3 + (y - 38) * 2; rect(cv, 20 - Math.floor(w / 2), y, w, 1, 6); }
  for (let i = 0; i < 30; i++) set(cv, Math.floor(r() * 40), 38 + Math.floor(r() * 7), r() < .5 ? 2 : 3);
  for (const [x, y, w] of [[3, 2, 7], [16, 4, 8], [29, 1, 7], [8, 9, 5]]) cloud(cv, x, y, w, 1);
  for (const [x, y] of [[12, 12], [26, 10], [33, 6]]) bird(cv, x, y, 4);
  for (let i = 0; i < 40; i++) { const x = Math.floor(r() * 40), y = 14 + Math.floor(r() * 24); if (get(cv, x, y) === 7 || get(cv, x, y) === 0 || get(cv, x, y) === 1) set(cv, x, y, r() < .5 ? 2 : 3); }
  streaks(cv, 7, 5, 20, 2, 4, 51, 20, 38);
  return { name: 'Autumn forest', cv, pal };
});
// 5. Desert mesas (30×45, 3×3)
scenes.push(() => {
  const pal = ['#8FD0F0', '#D2ECF7', '#C4613A', '#9E4A2C', '#E9C48A', '#4E8A4E', '#FFF3B0', '#C99554'];
  const cv = canvas(30, 45, 0);
  bands(cv, 0, 26, [0, 0, 1], 4, 2);
  disc(cv, 22, 7, 3.3, 6);
  rect(cv, 2, 14, 9, 16, 2); rect(cv, 1, 16, 11, 14, 2); rect(cv, 3, 14, 7, 1, 3);
  rect(cv, 17, 18, 10, 12, 3); rect(cv, 16, 20, 12, 10, 3); rect(cv, 18, 18, 8, 1, 2);
  rect(cv, 0, 28, 30, 17, 4);
  for (const [x, y, w] of [[2, 3, 6], [11, 6, 8], [3, 10, 5], [24, 13, 5]]) cloud(cv, x, y, w, 1);
  for (const [x, y] of [[14, 2], [18, 11], [8, 7]]) bird(cv, x, y, 3);
  streaks(cv, 2, 3, 22, 2, 4, 61, 14, 30); streaks(cv, 3, 2, 18, 2, 4, 62, 18, 30); streaks(cv, 4, 7, 26, 1, 3, 63, 28, 45);
  for (let y = 29; y < 45; y += 3) for (let x = (y * 7) % 5; x < 30; x += 7) rect(cv, x, y, 3, 1, 7);
  for (const [x, yb, h] of [[6, 41, 8], [23, 39, 6], [14, 43, 5]]) { rect(cv, x, yb - h, 1, h, 5); rect(cv, x - 2, yb - h + 3, 1, 3, 5); rect(cv, x - 2, yb - h + 5, 2, 1, 5); rect(cv, x + 2, yb - h + 2, 1, 2, 5); rect(cv, x + 1, yb - h + 3, 1, 1, 5); }
  return { name: 'Desert mesas', cv, pal };
});
module.exports = scenes;
