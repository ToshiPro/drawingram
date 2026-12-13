// Wide frescoes: 100×60 pictures = 10×4 tiles of 10×15, the format of the original's frescoes. Each returns {name, cv:{W,H,g}, pal} (palette of at most 10, each tile is cut to 6 by frescoes3.js).
// Every part of the picture carries detail on purpose: a tile that is one flat colour is no puzzle.
const HC = require('./core.js');
// ---- helpers (same as scenes2.js) ----
function canvas(W, H, c) { return { W, H, g: new Int8Array(W * H).fill(c) }; }
function set(cv, x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < cv.W && y < cv.H) cv.g[y * cv.W + x] = c; }
function get(cv, x, y) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= cv.W || y >= cv.H) return -1; return cv.g[y * cv.W + x]; }
function noise1(seed, scale) { const r = HC.mulberry32(seed), pts = []; for (let i = 0; i < 400; i++) pts.push(r()); return x => { const t = Math.abs(x) / scale, i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f); return pts[i % 400] * (1 - s) + pts[(i + 1) % 400] * s; }; }
function bands(cv, y0, y1, cols, seed, wob = 1.2) { const n = noise1(seed, 6); for (let x = 0; x < cv.W; x++) for (let y = y0; y < y1; y++) { const t = (y - y0 + (n(x) - .5) * wob * 2) / (y1 - y0); const i = Math.max(0, Math.min(cols.length - 1, Math.floor(t * cols.length))); set(cv, x, y, cols[i]); } }
function disc(cv, cx, cy, r, c) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx + .5) ** 2 + (y - cy + .5) ** 2 <= r * r) set(cv, x, y, c); }
function ridge(cv, base, amp, scale, c, seed, toY) { const n = noise1(seed, scale), m = noise1(seed + 9, scale / 3); const tops = []; for (let x = 0; x < cv.W; x++) { const top = Math.round(base - amp * (0.7 * n(x) + 0.3 * m(x))); tops.push(top); for (let y = Math.max(0, top); y < (toY ?? cv.H); y++) set(cv, x, y, c); } return tops; }
function rect(cv, x0, y0, w, h, c) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(cv, x, y, c); }
function pine(cv, x, yb, h, c, trunk) { for (let k = 0; k < h; k++) { const hw = Math.floor((k + 1) * 0.45); for (let d = -hw; d <= hw; d++) set(cv, x + d, yb - h + k, c); } if (trunk != null) set(cv, x, yb, trunk); }
function blob(cv, cx, cy, rx, ry, c, seed) { const r = HC.mulberry32(seed); for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d < 0.85 || (d < 1.15 && r() < 0.5)) set(cv, x, y, c); } }
function streaks(cv, on, wc, count, lmin, lmax, seed, y0 = 0, y1 = cv.H) { const r = HC.mulberry32(seed); for (let i = 0; i < count; i++) { const y = y0 + Math.floor(r() * (y1 - y0)), x = Math.floor(r() * cv.W), l = lmin + Math.floor(r() * (lmax - lmin + 1)); for (let k = 0; k < l; k++) if (get(cv, Math.min(cv.W - 1, x + k), y) === on) set(cv, x + k, y, wc); } }
function cloud(cv, x, y, w, c, under) { rect(cv, x + 1, y, w - 2, 1, c); rect(cv, x, y + 1, w, 1, c); if (under != null) rect(cv, x + 1, y + 2, w - 2, 1, under); }
function bird(cv, x, y, c) { set(cv, x, y, c); set(cv, x + 2, y, c); set(cv, x + 1, y + 1, c); }
function line(cv, x0, y0, x1, y1, c) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { set(cv, x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } }
function speckle(cv, on, c, n, seed, y0 = 0, y1 = cv.H, x0 = 0, x1 = cv.W) { const r = HC.mulberry32(seed), ons = [].concat(on); for (let i = 0; i < n; i++) { const x = x0 + Math.floor(r() * (x1 - x0)), y = y0 + Math.floor(r() * (y1 - y0)); if (on === -1 || ons.includes(get(cv, x, y))) set(cv, x, y, c); } }
function roof(cv, cx, ytop, h, c, extra = 0) { for (let k = 0; k < h; k++) rect(cv, Math.round(cx - k - extra), ytop + k, 2 * k + 1 + 2 * extra, 1, c); }
function ellipse(cv, cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx + .5) / rx) ** 2 + ((y - cy + .5) / ry) ** 2 <= 1) set(cv, x, y, c); }
function ring(cv, cx, cy, rx, ry, c, th = 0.25, skip) { for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) { const d = ((x - cx + .5) / rx) ** 2 + ((y - cy + .5) / ry) ** 2; if (Math.abs(d - 1) < th && !(skip && skip(x, y))) set(cv, x, y, c); } }
function waves(cv, on, c, y0, y1, seed, gap = 5, len = 2) { const r = HC.mulberry32(seed); for (let y = y0; y < y1; y++) { let x = Math.floor(r() * gap); while (x < cv.W) { for (let k = 0; k < len; k++) if (get(cv, x + k, y) === on) set(cv, x + k, y, c); x += len + 2 + Math.floor(r() * gap); } } }
function house(cv, x, yb, w, h, wall, roofC, win, door) { rect(cv, x, yb - h, w, h, wall); roof(cv, x + (w - 1) / 2, yb - h - Math.ceil(w / 2), Math.ceil(w / 2), roofC, 0); if (win != null) for (let wx = x + 1; wx < x + w - 1; wx += 2) set(cv, wx, yb - h + 1, win); if (door != null) { set(cv, x + Math.floor(w / 2), yb - 1, door); if (h > 3) set(cv, x + Math.floor(w / 2), yb - 2, door); } }
function replace(cv, from, to, x0 = 0, y0 = 0, x1 = cv.W, y1 = cv.H) { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (get(cv, x, y) === from) set(cv, x, y, to); }
function palm(cv, x, yb, h, lean, c) { // trunk leaning by `lean`, then fronds
  let tx = x; for (let k = 0; k <= h; k++) { tx = x + lean * (k / h) ** 1.6; set(cv, tx, yb - k, c); if (k < h * .5) set(cv, tx + 1, yb - k, c); }
  const cx = Math.round(tx), cy = yb - h;
  for (const [dx, dy, l] of [[-1, -.55, 7], [1, -.55, 7], [-1, -.1, 9], [1, -.1, 9], [-1, .45, 8], [1, .45, 8], [0, -1, 4]]) for (let k = 1; k <= l; k++) { const px = cx + dx * k, py = cy + dy * k + (k * k) / (l * 2.2); set(cv, px, py, c); if (k > 2 && k < l) set(cv, px, py + 1, c); }
}
function tower(cv, x, yb, w, h, wall, roofC, win) { rect(cv, x, yb - h, w, h, wall); for (let k = 0; k < w; k += 2) set(cv, x + k, yb - h - 1, wall); if (roofC != null) roof(cv, x + (w - 1) / 2, yb - h - 1 - Math.ceil(w / 2) - 1, Math.ceil(w / 2) + 1, roofC); if (win != null) for (let y = yb - h + 2; y < yb - 2; y += 4) set(cv, x + Math.floor(w / 2), y, win); }
function star4(cv, x, y, c) { set(cv, x, y, c); set(cv, x - 1, y, c); set(cv, x + 1, y, c); set(cv, x, y - 1, c); set(cv, x, y + 1, c); }

const scenes = [];

// 1. Alpine lake
scenes.push(() => {
  const pal = ['#C6E6F8', '#93C7EC', '#FFFFFF', '#8189A3', '#4C5778', '#2E6B4E', '#7DBE6A', '#2F6FA8', '#74B2DE', '#8A5A3C'];
  const cv = canvas(100, 60, 0);
  bands(cv, 0, 30, [1, 1, 0, 0], 3, 3);
  streaks(cv, 1, 0, 60, 3, 9, 5, 0, 14); streaks(cv, 0, 1, 50, 3, 8, 6, 14, 30);
  for (const [x, y, w] of [[3, 3, 12], [22, 7, 9], [38, 2, 14], [61, 5, 10], [80, 2, 13], [90, 10, 8], [12, 12, 8], [50, 11, 9], [70, 13, 7]]) cloud(cv, x, y, w, 2, 1);
  const tops = ridge(cv, 34, 30, 16, 3, 41, 44);
  for (let x = 0; x < 100; x++) { const t = tops[x]; if (t < 22) for (let y = t; y < t + 2 + ((x * 7) % 4) + (22 - t) / 3; y++) set(cv, x, y, 2); }
  streaks(cv, 3, 4, 150, 2, 6, 7, 10, 42); streaks(cv, 2, 3, 40, 1, 3, 8, 6, 24); streaks(cv, 3, 2, 30, 1, 3, 9, 14, 30);
  const mid = ridge(cv, 38, 10, 9, 4, 77, 44); streaks(cv, 4, 3, 60, 2, 5, 10, 30, 43);
  const ft = ridge(cv, 41, 4, 6, 5, 17, 44);
  for (let x = 1; x < 100; x += 3) pine(cv, x, ft[x] + 1, 4 + (x * 5) % 5, 5);
  rect(cv, 0, 44, 100, 13, 7);
  streaks(cv, 7, 8, 150, 2, 8, 11, 44, 57); streaks(cv, 7, 5, 50, 2, 6, 12, 44, 47); streaks(cv, 7, 4, 36, 2, 5, 13, 45, 50); streaks(cv, 7, 2, 30, 1, 4, 14, 46, 56); streaks(cv, 7, 3, 24, 2, 5, 16, 46, 52);
  // rowing boat
  rect(cv, 34, 50, 7, 1, 9); rect(cv, 35, 51, 5, 1, 4); set(cv, 37, 49, 2); set(cv, 37, 48, 4);
  const sh = ridge(cv, 58, 3, 12, 6, 23); streaks(cv, 6, 5, 60, 1, 4, 15, 54, 60); speckle(cv, 6, 2, 36, 31, 54, 60); speckle(cv, 6, 9, 22, 32, 55, 60);
  for (const [x, h] of [[5, 13], [13, 8], [91, 11], [97, 15]]) { pine(cv, x, sh[x] + 1, h, 5, 9); set(cv, x, sh[x] + 2, 9); }
  // cabin with a jetty
  house(cv, 68, 57, 9, 5, 9, 4, 2, 4); rect(cv, 58, 56, 10, 1, 9); set(cv, 59, 57, 9); set(cv, 63, 57, 9); set(cv, 75, 49, 3); set(cv, 75, 48, 2); set(cv, 76, 47, 2);
  for (const [x, y] of [[30, 16], [34, 18], [56, 20], [76, 8]]) bird(cv, x, y, 4);
  return { name: 'Alpine lake', cv, pal };
});

// 2. Tropical sunset
scenes.push(() => {
  const pal = ['#FFE08A', '#F9A65A', '#E8635A', '#A2457A', '#4A2F6B', '#FFF6D6', '#1E1B3A', '#2D5F8A', '#F4D9A0', '#6C9CC2'];
  const cv = canvas(100, 60, 0);
  bands(cv, 0, 36, [4, 4, 3, 3, 2, 2, 1, 1, 0], 4, 3);
  streaks(cv, 4, 3, 50, 4, 12, 21, 0, 10); streaks(cv, 3, 2, 60, 4, 12, 22, 6, 18); streaks(cv, 2, 1, 60, 4, 12, 23, 14, 26); streaks(cv, 1, 0, 50, 4, 10, 24, 22, 32); streaks(cv, 3, 4, 40, 3, 9, 25, 8, 16); streaks(cv, 2, 3, 40, 3, 9, 26, 16, 24); streaks(cv, 0, 1, 30, 3, 8, 27, 30, 36);
  speckle(cv, 4, 5, 40, 28, 0, 9);
  disc(cv, 52, 33, 10, 5); streaks(cv, 5, 0, 40, 4, 10, 29, 29, 36); streaks(cv, 5, 1, 14, 3, 7, 30, 33, 36);
  rect(cv, 0, 36, 100, 16, 7);
  streaks(cv, 7, 9, 160, 2, 8, 31, 36, 52); streaks(cv, 7, 6, 40, 2, 6, 32, 40, 52);
  for (let y = 36; y < 52; y++) { const w = 3 + ((y * 5) % 5) + Math.floor((y - 36) / 3); rect(cv, 52 - w, y, 2 * w, 1, (y % 3 === 0) ? 1 : 0); if (y % 2) { set(cv, 52 - w - 2, y, 5); set(cv, 52 + w + 1, y, 5); } }
  streaks(cv, 0, 5, 30, 1, 4, 33, 36, 52); streaks(cv, 1, 2, 12, 1, 3, 34, 36, 52);
  // far islands and a sailing boat
  blob(cv, 14, 36, 13, 3, 6, 35); blob(cv, 86, 36, 10, 2.4, 6, 36); rect(cv, 0, 36, 28, 1, 6); rect(cv, 76, 36, 22, 1, 6);
  rect(cv, 28, 42, 7, 1, 6); rect(cv, 29, 43, 5, 1, 6); for (let k = 0; k < 6; k++) rect(cv, 31, 36 + k, 1 + Math.floor(k / 1.5), 1, 5); line(cv, 30, 35, 30, 42, 6);
  // beach
  const sd = noise1(37, 14); for (let x = 0; x < 100; x++) { const t = Math.round(51 + 5 * Math.abs(x - 50) / 50 * -1 + 4 * sd(x)) ; for (let y = Math.max(49, t); y < 60; y++) set(cv, x, y, 8); }
  streaks(cv, 8, 1, 70, 2, 6, 38, 50, 60); streaks(cv, 8, 5, 50, 2, 5, 39, 50, 60); speckle(cv, 8, 2, 26, 40, 52, 60); speckle(cv, 8, 3, 16, 41, 53, 60);
  streaks(cv, 7, 5, 40, 3, 8, 42, 49, 53);
  palm(cv, 9, 58, 40, 9, 6); palm(cv, 20, 59, 30, -6, 6); palm(cv, 90, 58, 43, -10, 6); palm(cv, 80, 59, 27, 5, 6);
  rect(cv, 0, 58, 26, 2, 6); rect(cv, 76, 58, 24, 2, 6); speckle(cv, 8, 6, 30, 43, 55, 58, 0, 26); speckle(cv, 8, 6, 30, 44, 55, 58, 76, 100);
  // crab, starfish, birds
  rect(cv, 43, 56, 3, 1, 2); set(cv, 42, 55, 2); set(cv, 46, 55, 2); star4(cv, 61, 56, 1);
  for (const [x, y] of [[36, 12], [41, 15], [62, 10], [68, 14], [73, 20]]) bird(cv, x, y, 6);
  return { name: 'Tropical sunset', cv, pal };
});

// 3. Castle valley
scenes.push(() => {
  const pal = ['#BFE4F5', '#8FC6E8', '#FFFFFF', '#B9B4AE', '#7E7A80', '#B5483D', '#3C7A46', '#8CCB6B', '#3E86C4', '#E9C46A'];
  const cv = canvas(100, 60, 0);
  bands(cv, 0, 26, [1, 1, 0, 0], 51, 3); streaks(cv, 1, 0, 50, 3, 9, 52, 0, 13); streaks(cv, 0, 1, 40, 3, 8, 53, 13, 26);
  for (const [x, y, w] of [[2, 4, 11], [20, 9, 8], [62, 3, 13], [84, 8, 11], [42, 13, 7], [74, 15, 8], [8, 16, 7]]) cloud(cv, x, y, w, 2, 1);
  const far = ridge(cv, 32, 12, 15, 6, 54, 47); streaks(cv, 6, 7, 90, 2, 6, 55, 22, 46);
  // castle hill
  for (let x = 16; x < 62; x++) { const t = Math.round(36 - 9 * Math.exp(-(((x - 38) / 13) ** 2))); for (let y = t; y < 47; y++) set(cv, x, y, 7); }
  streaks(cv, 7, 6, 50, 2, 5, 56, 28, 47);
  const CY = 6; // castle, drawn 6 rows lower than first sketched
  rect(cv, 27, 14 + CY, 24, 9, 3); for (let x = 27; x < 51; x += 2) set(cv, x, 13 + CY, 3);
  tower(cv, 24, 23 + CY, 5, 14, 3, 5, 4); tower(cv, 49, 23 + CY, 5, 14, 3, 5, 4); tower(cv, 36, 23 + CY, 6, 19, 3, 5, 4);
  streaks(cv, 3, 4, 40, 1, 4, 57, 4 + CY, 23 + CY); rect(cv, 38, 19 + CY, 2, 4, 4); set(cv, 38, 18 + CY, 4); set(cv, 39, 18 + CY, 4);
  for (const x of [30, 33, 43, 46]) { set(cv, x, 17 + CY, 4); set(cv, x, 18 + CY, 4); }
  line(cv, 39, 1, 39, 4, 4); rect(cv, 40, 1, 3, 2, 5); line(cv, 26, 4 + CY - 2, 26, 6 + CY - 1, 4); rect(cv, 27, 4 + CY - 2, 2, 1, 9); line(cv, 51, 4 + CY - 2, 51, 6 + CY - 1, 4); rect(cv, 52, 4 + CY - 2, 2, 1, 9);
  // winding road down the hill
  let rx = 39; for (let y = 29; y < 48; y++) { rect(cv, rx, y, 2 + Math.floor((y - 29) / 7), 1, 9); rx += [1, 1, 0, -1, -1, -1, 0, 1][(y - 29) % 8]; }
  // meadow, river and bridge
  const md = ridge(cv, 47, 3, 12, 7, 58); streaks(cv, 7, 6, 120, 2, 6, 59, 42, 60); speckle(cv, 7, 2, 50, 60, 44, 60); speckle(cv, 7, 9, 40, 61, 44, 60); speckle(cv, 7, 5, 24, 62, 46, 60);
  const rv = noise1(63, 9); for (let y = 43; y < 60; y++) { const c = 70 + (y - 40) * .5 + 8 * (rv(y) - .5), w = 2 + (y - 40) * .28; rect(cv, Math.round(c - w), y, Math.round(2 * w), 1, 8); }
  streaks(cv, 8, 2, 40, 1, 3, 64, 40, 60); streaks(cv, 8, 1, 50, 1, 4, 65, 40, 60);
  rect(cv, 64, 47, 20, 2, 3); for (const x of [66, 71, 76, 81]) rect(cv, x, 49, 2, 3, 4); rect(cv, 64, 46, 20, 1, 4); for (let x = 68; x < 82; x += 5) rect(cv, x, 49, 3, 2, 8);
  // village
  for (const [x, yb, w, h] of [[4, 50, 7, 4], [13, 53, 6, 4], [22, 50, 7, 5], [6, 58, 7, 4], [18, 59, 6, 3], [29, 57, 7, 4], [44, 52, 6, 4], [52, 57, 7, 4], [90, 53, 7, 4], [86, 59, 6, 3]]) house(cv, x, yb, w, h, 2, 5, 8, 4);
  for (const [x, yb, h] of [[1, 46, 6], [34, 49, 7], [40, 58, 6], [58, 49, 6], [96, 47, 8], [61, 58, 5], [93, 44, 5], [12, 45, 5]]) { blob(cv, x, yb - h, 2.4, 2.6, 6, x * 3); set(cv, x, yb - 1, 4); set(cv, x, yb - 2, 4); }
  for (let x = 0; x < 100; x += 7) pine(cv, x + 3, far[Math.min(99, x + 3)] + 2, 4 + (x % 3), 6);
  for (const [x, y] of [[58, 8], [63, 11], [15, 7]]) bird(cv, x, y, 4);
  return { name: 'Castle valley', cv, pal };
});

// 4. Night fair
scenes.push(() => {
  const pal = ['#141833', '#27305E', '#F7E08A', '#E5484D', '#3FA7D6', '#F2F2F2', '#8E5BD0', '#2E7D5B', '#F29B38', '#0B0C1C'];
  const cv = canvas(100, 60, 0);
  bands(cv, 0, 40, [0, 0, 1, 1], 71, 3); streaks(cv, 0, 1, 70, 3, 9, 72, 0, 20); streaks(cv, 1, 0, 60, 3, 9, 73, 18, 40); streaks(cv, 1, 6, 26, 3, 8, 74, 26, 40);
  speckle(cv, [0, 1], 5, 90, 75, 0, 34); speckle(cv, [0, 1], 2, 40, 76, 0, 30); for (const [x, y] of [[7, 5], [31, 3], [58, 6], [93, 4], [47, 14], [83, 16]]) star4(cv, x, y, 5);
  disc(cv, 86, 9, 5, 2); disc(cv, 88, 8, 4, 0);
  // ferris wheel
  const wx = 30, wy = 24, R = 19; ring(cv, wx, wy, R, R, 5, .16); ring(cv, wx, wy, R * .55, R * .55, 4, .2);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; line(cv, wx, wy, wx + Math.cos(a) * R, wy + Math.sin(a) * R, 4); }
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, x = Math.round(wx + Math.cos(a) * R), y = Math.round(wy + Math.sin(a) * R); rect(cv, x - 1, y, 3, 3, [3, 2, 8, 6][k % 4]); set(cv, x, y + 1, 5); }
  disc(cv, wx + .5, wy + .5, 2.5, 2); line(cv, wx, wy, wx - 9, 47, 5); line(cv, wx, wy, wx + 9, 47, 5); line(cv, wx - 5, 36, wx + 5, 36, 5);
  // big top
  for (let k = 0; k < 14; k++) { const w = 3 + k * 1.2; for (let x = Math.round(68 - w); x <= Math.round(68 + w); x++) set(cv, x, 22 + k, (Math.floor((x - 68 + 60) / 3) % 2) ? 3 : 5); }
  rect(cv, 51, 36, 35, 11, 3); for (let x = 51; x < 86; x++) if (Math.floor((x - 51) / 3) % 2) rect(cv, x, 36, 1, 11, 5); rect(cv, 51, 35, 35, 1, 2); rect(cv, 65, 40, 7, 7, 9); rect(cv, 66, 41, 5, 6, 8);
  line(cv, 68, 16, 68, 22, 5); rect(cv, 69, 16, 4, 2, 2); line(cv, 54, 30, 54, 35, 5); rect(cv, 55, 30, 3, 2, 4); line(cv, 83, 30, 83, 35, 5); rect(cv, 84, 30, 3, 2, 4);
  // string lights
  for (let x = 0; x < 100; x++) { const y = Math.round(44 - 6 * Math.abs(Math.sin(x * Math.PI / 25))); if (get(cv, x, y) <= 1) set(cv, x, y, x % 3 === 0 ? 2 : x % 3 === 1 ? 9 : get(cv, x, y)); }
  // stalls, carousel, ground
  rect(cv, 0, 47, 100, 13, 7); streaks(cv, 7, 9, 120, 2, 6, 77, 47, 60); streaks(cv, 7, 1, 60, 2, 5, 78, 47, 60); speckle(cv, 7, 2, 50, 79, 48, 60); speckle(cv, 7, 8, 30, 80, 48, 60);
  for (const [x, c1, c2] of [[2, 8, 5], [88, 6, 2]]) { rect(cv, x, 40, 10, 8, 9); rect(cv, x + 1, 42, 8, 4, 2); for (let k = 0; k < 10; k++) rect(cv, x + k, 38, 1, 2, k % 2 ? c1 : c2); rect(cv, x - 1, 37, 12, 1, c1); set(cv, x + 3, 44, 3); set(cv, x + 6, 44, 4); }
  rect(cv, 42, 40, 9, 1, 6); rect(cv, 41, 41, 11, 1, 2); for (const x of [42, 46, 50]) rect(cv, x, 42, 1, 6, 5); set(cv, 44, 45, 3); set(cv, 48, 44, 4); rect(cv, 41, 48, 11, 1, 6); roof(cv, 46, 36, 4, 8);
  // balloons and visitors
  for (const [x, y, c] of [[14, 34, 3], [17, 31, 4], [20, 35, 2], [93, 28, 6], [96, 31, 8], [58, 50, 3]]) { disc(cv, x + .5, y + .5, 1.6, c); line(cv, x, y + 2, x, y + 5, 5); }
  for (const [x, c] of [[8, 3], [16, 4], [24, 2], [36, 6], [56, 5], [62, 8], [76, 4], [82, 3], [95, 2]]) { set(cv, x, 52, 5); rect(cv, x, 53, 1, 3, c); set(cv, x, 56, 9); }
  for (let x = 0; x < 100; x += 4) rect(cv, x, 58, 2, 1, 9);
  return { name: 'Night fair', cv, pal };
});

// 5. Winter town
scenes.push(() => {
  const pal = ['#1B2447', '#34437A', '#FFFFFF', '#C9D8EE', '#8FA3C7', '#A64B3C', '#F4C95D', '#2C5E4A', '#6B4A3A', '#62D2B4'];
  const cv = canvas(100, 60, 0);
  bands(cv, 0, 32, [0, 0, 1, 1], 91, 3); streaks(cv, 0, 1, 60, 3, 9, 92, 0, 16); streaks(cv, 1, 0, 50, 3, 8, 93, 16, 32);
  // aurora ribbon
  const au = noise1(94, 16); for (let x = 0; x < 100; x++) { const y = Math.round(8 + 9 * au(x)); for (let k = 0; k < 3 + ((x * 7) % 5); k++) if (k < 2 || x % 2 === 0) set(cv, x, y + k, 9); }
  speckle(cv, [0, 1], 2, 110, 95, 0, 30); for (const [x, y] of [[9, 3], [44, 2], [70, 5], [95, 20], [57, 22]]) star4(cv, x, y, 2);
  disc(cv, 16, 8, 5, 6); disc(cv, 14, 7, 1.2, 3); disc(cv, 18, 10, .9, 3);
  const mt = ridge(cv, 36, 16, 15, 4, 96, 42); for (let x = 0; x < 100; x++) { const t = mt[x]; for (let y = t; y < t + 2 + (x * 5) % 3; y++) set(cv, x, y, 2); } streaks(cv, 4, 3, 90, 2, 6, 97, 22, 42); streaks(cv, 4, 1, 40, 2, 5, 98, 24, 42);
  const ft = ridge(cv, 41, 3, 7, 7, 99, 45); for (let x = 2; x < 100; x += 4) { pine(cv, x, ft[x] + 1, 5 + (x * 3) % 4, 7); set(cv, x, ft[x] - 4 - (x * 3) % 4, 2); }
  rect(cv, 0, 45, 100, 15, 2); streaks(cv, 2, 3, 150, 2, 8, 100, 45, 60); streaks(cv, 2, 4, 50, 2, 5, 101, 45, 60);
  // frozen pond with skaters
  ellipse(cv, 50, 54, 15, 4, 4); streaks(cv, 4, 3, 30, 2, 6, 102, 50, 58); streaks(cv, 4, 2, 16, 1, 4, 103, 50, 58);
  for (const [x, y, c] of [[44, 53, 5], [52, 55, 6], [57, 52, 9]]) { set(cv, x, y - 2, 8); rect(cv, x, y - 1, 1, 2, c); }
  // church and houses with snowy roofs and lit windows
  rect(cv, 70, 37, 9, 12, 5); rect(cv, 72, 28, 5, 9, 5); roof(cv, 74, 22, 5, 2); roof(cv, 74, 23, 5, 1); line(cv, 74, 18, 74, 22, 3); set(cv, 73, 20, 3); set(cv, 75, 20, 3); rect(cv, 73, 31, 3, 3, 6); rect(cv, 73, 43, 3, 6, 8); for (const y of [39, 40]) { set(cv, 71, y, 6); set(cv, 77, y, 6); } rect(cv, 69, 36, 11, 1, 2);
  for (const [x, yb, w, h, wall] of [[3, 51, 9, 6, 5], [15, 49, 8, 5, 8], [26, 52, 9, 6, 5], [84, 50, 9, 6, 8], [92, 55, 8, 5, 5], [8, 59, 9, 5, 8], [22, 60, 8, 4, 5], [78, 59, 9, 5, 5]]) { house(cv, x, yb, w, h, wall, 2, 6, 0); rect(cv, x - 1, yb - h, w + 2, 1, 2); set(cv, x + w - 2, yb - h - 3, 8); set(cv, x + w - 2, yb - h - 4, 3); set(cv, x + w - 1, yb - h - 6, 3); }
  // street lamps, snowman, big tree with lights
  for (const x of [13, 36, 64, 96]) { line(cv, x, 50, x, 56, 0); set(cv, x, 49, 6); set(cv, x - 1, 50, 6); set(cv, x + 1, 50, 6); }
  disc(cv, 38.5, 57.5, 1.6, 3); disc(cv, 38.5, 55, 1.1, 3); set(cv, 38, 54, 0); set(cv, 39, 56, 5);
  pine(cv, 62, 50, 13, 7, 8); for (const [x, y, c] of [[62, 39, 6], [61, 42, 5], [63, 44, 9], [60, 46, 6], [64, 47, 5], [62, 48, 9], [59, 49, 6], [65, 49, 2]]) set(cv, x, y, c); star4(cv, 62, 36, 6);
  speckle(cv, [0, 1, 4, 7], 2, 60, 104, 0, 45); speckle(cv, [5, 8], 2, 14, 105, 40, 60);
  return { name: 'Winter town', cv, pal };
});

// 6. Deep ocean
scenes.push(() => {
  const pal = ['#8FD6E8', '#4BA6D1', '#2A6FB0', '#173F7A', '#0E2347', '#F4E3B0', '#F2785C', '#F6C445', '#7ED6A5', '#FFFFFF'];
  const cv = canvas(100, 60, 0);
  bands(cv, 0, 50, [0, 1, 1, 2, 2, 3, 3, 4], 111, 3);
  streaks(cv, 0, 9, 40, 2, 7, 112, 0, 5); streaks(cv, 0, 1, 40, 3, 9, 113, 0, 8); streaks(cv, 1, 0, 60, 3, 9, 114, 5, 18); streaks(cv, 1, 2, 60, 3, 9, 115, 10, 20); streaks(cv, 2, 1, 70, 3, 9, 116, 18, 32); streaks(cv, 2, 3, 60, 3, 9, 117, 22, 34); streaks(cv, 3, 2, 70, 3, 9, 118, 30, 44); streaks(cv, 3, 4, 50, 3, 8, 119, 34, 46); streaks(cv, 4, 3, 60, 3, 8, 120, 42, 52);
  // light rays
  for (const [x0, w] of [[12, 3], [34, 2], [58, 4], [81, 2]]) for (let y = 0; y < 34; y++) for (let k = 0; k < w; k++) { const x = Math.round(x0 + y * .45) + k, c = get(cv, x, y); if (c > 0 && c < 4 && (y + k) % 2 === 0) set(cv, x, y, c - 1); }
  // whale
  ellipse(cv, 60, 20, 18, 7, 4); ellipse(cv, 58, 24.5, 14, 2.5, 0); rect(cv, 44, 21, 30, 1, 4);
  for (let k = 0; k < 10; k++) rect(cv, 77 + k, 18 - Math.floor(k / 2.5), 1, 5 - Math.floor(k / 3), 4);
  rect(cv, 86, 10, 3, 5, 4); rect(cv, 89, 8, 4, 3, 4); rect(cv, 92, 7, 3, 2, 4); rect(cv, 87, 17, 4, 3, 4); rect(cv, 90, 19, 4, 2, 4); rect(cv, 93, 20, 3, 2, 4);
  set(cv, 47, 18, 9); set(cv, 48, 18, 9); set(cv, 48, 19, 9); rect(cv, 55, 26, 8, 2, 4); rect(cv, 58, 28, 5, 2, 4); rect(cv, 60, 30, 3, 1, 4);
  for (let x = 46; x < 70; x += 3) set(cv, x, 25, 1); streaks(cv, 4, 3, 26, 2, 6, 121, 13, 21);
  for (const [x, y] of [[52, 11], [50, 8], [53, 5], [51, 2]]) { set(cv, x, y, 9); set(cv, x + 1, y - 1, 0); set(cv, x - 1, y - 1, 0); }
  // fish shoals
  const fish = (x, y, c, d = 1) => { for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [2, -1], [3, -1], [2, 0], [3, 0], [4, 0], [2, 1], [3, 1]]) set(cv, x + dx * d, y + dy, c); set(cv, x + 3 * d, y, 4); };
  for (const [x, y] of [[6, 13], [14, 16], [4, 20], [16, 23], [23, 13], [25, 19], [10, 26]]) fish(x, y, 7);
  for (const [x, y] of [[84, 34], [92, 37], [78, 38], [87, 42], [96, 32]]) fish(x, y, 6, -1);
  for (const [x, y] of [[29, 36], [37, 39], [27, 42], [41, 34]]) fish(x, y, 8);
  // jellyfish
  for (const [x, y, c] of [[20, 34, 6], [68, 40, 9], [44, 28, 7]]) { rect(cv, x, y, 5, 1, c); rect(cv, x - 1, y + 1, 7, 2, c); for (let k = 0; k < 3; k++) for (let j = 0; j < 4 + k; j++) set(cv, x + k * 2 + (j % 2), y + 3 + j, c); }
  // sea bed, rocks, coral, weed
  const bed = ridge(cv, 53, 4, 11, 5, 122); streaks(cv, 5, 7, 80, 2, 6, 123, 49, 60); streaks(cv, 5, 9, 40, 1, 4, 124, 49, 60); speckle(cv, 5, 6, 24, 125, 51, 60); speckle(cv, 5, 3, 30, 126, 51, 60);
  for (const [x, w, h] of [[10, 9, 5], [52, 12, 6], [88, 10, 5]]) { blob(cv, x, bed[x] - 1, w / 2, h / 2 + 1, 3, x); streaks(cv, 3, 4, 10, 2, 4, 127 + x, bed[x] - 5, bed[x] + 3); }
  const coral = (x, c, h) => { for (let k = 0; k < h; k++) { set(cv, x, bed[x] - k, c); if (k > 1) { set(cv, x - Math.ceil(k / 2), bed[x] - k, c); set(cv, x + Math.ceil(k / 2), bed[x] - k, c); } } };
  for (const [x, c, h] of [[22, 6, 7], [30, 7, 5], [40, 6, 6], [66, 7, 7], [74, 6, 5], [96, 7, 6], [3, 6, 5]]) coral(x, c, h);
  for (let x = 1; x < 100; x += 5) { const h = 5 + (x * 7) % 8; for (let k = 0; k < h; k++) set(cv, x + ((k >> 1) % 2), bed[x] - k, 8); }
  speckle(cv, [1, 2, 3, 4], 9, 70, 128, 4, 50); speckle(cv, [2, 3, 4], 0, 40, 129, 12, 50);
  // chest and starfish
  rect(cv, 45, 54, 6, 3, 7); rect(cv, 45, 53, 6, 1, 6); set(cv, 47, 55, 9); set(cv, 48, 55, 9); star4(cv, 60, 57, 6); star4(cv, 16, 57, 7);
  return { name: 'Deep ocean', cv, pal };
});

module.exports = scenes;
module.exports.H = { canvas, set, get, noise1, bands, disc, ridge, rect, pine, blob, streaks, cloud, bird, line, speckle, roof, ellipse, ring, waves, house, replace, palm, tower, star4 }; // drawing helpers, reused by scenes4.js
