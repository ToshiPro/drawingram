// More procedural pixel scenes for frescoes. Each returns {name, cv:{W,H,g}, pal}. Sizes are multiples of 10×15.
const HC = require('./core.js');
// ---- helpers (same as scenes.js) ----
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
// ---- new helpers ----
function line(cv, x0, y0, x1, y1, c) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (;;) { set(cv, x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } }
function speckle(cv, on, c, n, seed, y0 = 0, y1 = cv.H, x0 = 0, x1 = cv.W) { const r = HC.mulberry32(seed), ons = [].concat(on); for (let i = 0; i < n; i++) { const x = x0 + Math.floor(r() * (x1 - x0)), y = y0 + Math.floor(r() * (y1 - y0)); if (on === -1 || ons.includes(get(cv, x, y))) set(cv, x, y, c); } }
function roof(cv, cx, ytop, h, c, extra = 0) { for (let k = 0; k < h; k++) rect(cv, Math.round(cx - k - extra), ytop + k, 2 * k + 1 + 2 * extra, 1, c); }
function ellipse(cv, cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx + .5) / rx) ** 2 + ((y - cy + .5) / ry) ** 2 <= 1) set(cv, x, y, c); }
function ring(cv, cx, cy, rx, ry, c, th = 0.25, skip) { for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) { const d = ((x - cx + .5) / rx) ** 2 + ((y - cy + .5) / ry) ** 2; if (Math.abs(d - 1) < th && !(skip && skip(x, y))) set(cv, x, y, c); } }
function waves(cv, on, c, y0, y1, seed, gap = 5, len = 2) { const r = HC.mulberry32(seed); for (let y = y0; y < y1; y++) { let x = Math.floor(r() * gap); while (x < cv.W) { for (let k = 0; k < len; k++) if (get(cv, x + k, y) === on) set(cv, x + k, y, c); x += len + 2 + Math.floor(r() * gap); } } }
function house(cv, x, yb, w, h, wall, roofC, win, door) { rect(cv, x, yb - h, w, h, wall); roof(cv, x + (w - 1) / 2, yb - h - Math.ceil(w / 2), Math.ceil(w / 2), roofC, 0); if (win != null) for (let wx = x + 1; wx < x + w - 1; wx += 2) set(cv, wx, yb - h + 1, win); if (door != null) { set(cv, x + Math.floor(w / 2), yb - 1, door); if (h > 3) set(cv, x + Math.floor(w / 2), yb - 2, door); } }
function replace(cv, from, to, x0 = 0, y0 = 0, x1 = cv.W, y1 = cv.H) { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (get(cv, x, y) === from) set(cv, x, y, to); }

const scenes = [];

// 1. Mountain village (40×60, 4×4 tiles)
scenes.push(() => {
  const pal = ['#D6ECFA', '#A7D0EE', '#FFFFFF', '#7A8299', '#2E6B4E', '#86C06C', '#C4553A', '#F1E2C2'];
  const cv = canvas(40, 60, 0);
  bands(cv, 0, 30, [1, 1, 0], 3, 2);
  for (const [x, y, w] of [[2, 3, 8], [15, 1, 6], [27, 4, 9], [8, 9, 5], [33, 11, 5]]) cloud(cv, x, y, w, 2, 0);
  const tops = ridge(cv, 30, 20, 9, 3, 41, 44);
  for (let x = 0; x < 40; x++) { const t = tops[x]; if (t < 24) for (let y = t; y < t + 2 + ((x * 7) % 3) + (24 - t) / 4; y++) set(cv, x, y, 2); }
  streaks(cv, 3, 2, 40, 1, 3, 5, 12, 32);
  streaks(cv, 2, 3, 16, 1, 2, 6, 8, 24);
  const ft = ridge(cv, 38, 6, 7, 4, 17, 50);
  for (let x = 1; x < 40; x += 3) pine(cv, x, ft[x] + 1, 4 + (x * 5) % 4, 4);
  speckle(cv, 4, 5, 30, 8, 36, 48);
  ridge(cv, 47, 3, 8, 5, 23);
  streaks(cv, 5, 4, 40, 2, 5, 9, 47, 60);
  // path
  let px = 21; for (let y = 47; y < 60; y++) { rect(cv, px, y, 2 + Math.floor((y - 47) / 5), 1, 7); px += (y % 3 === 0 ? (y < 53 ? -1 : 1) : 0); }
  // houses
  for (const [x, yb, w, h] of [[3, 51, 5, 4], [10, 49, 5, 3], [27, 50, 5, 4], [33, 53, 5, 4], [14, 57, 5, 4], [29, 59, 5, 3], [4, 59, 5, 3]]) house(cv, x, yb, w, h, 7, 6, 4, 3);
  speckle(cv, 5, 6, 30, 31, 46, 60); speckle(cv, 5, 2, 30, 32, 46, 60);
  return { name: 'Mountain village', cv, pal };
});

// 2. Harbor at dusk (50×45, 5×3)
scenes.push(() => {
  const pal = ['#FAD08A', '#F29A6B', '#B5607E', '#4B3A62', '#2E4A78', '#FFE9A6', '#1C1B33', '#6C7FB0'];
  const cv = canvas(50, 45, 0);
  bands(cv, 0, 27, [3, 2, 1, 0], 4, 2);
  disc(cv, 36, 24, 4.5, 5);
  streaks(cv, 1, 2, 30, 3, 8, 11, 6, 20); streaks(cv, 0, 1, 20, 3, 7, 12, 17, 26); streaks(cv, 2, 3, 20, 2, 6, 13, 2, 12); streaks(cv, 5, 1, 4, 3, 6, 14, 21, 26);
  speckle(cv, 3, 5, 18, 15, 0, 8);
  rect(cv, 0, 27, 50, 18, 4);
  // sun reflection
  waves(cv, 4, 7, 28, 45, 16, 6, 2);
  { const rr = HC.mulberry32(99); for (let y = 28; y < 45; y += 1 + (y % 2)) { const hw = 1 + Math.floor((y - 28) / 3); const a = 36 - hw + Math.floor(rr() * 2), b = 36 + hw - Math.floor(rr() * 2); for (let x = a; x <= b; x++) if (rr() < .8) set(cv, x, y, y < 35 ? 5 : 0); } }
  // town silhouette on the left
  const r = HC.mulberry32(17); let x = 0;
  while (x < 22) { const w = 3 + Math.floor(r() * 3), h = 5 + Math.floor(r() * 9); rect(cv, x, 27 - h, w, h, 6); if (r() < .5) roof(cv, x + (w - 1) / 2, 27 - h - Math.ceil(w / 2), Math.ceil(w / 2), 6); for (let yy = 28 - h; yy < 26; yy += 2) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (r() < .6) set(cv, xx, yy, 5); x += w; }
  rect(cv, 9, 8, 2, 12, 6); set(cv, 9, 7, 6); set(cv, 10, 6, 6); // church spire
  // pier
  rect(cv, 0, 30, 26, 1, 6); for (let px = 1; px < 26; px += 4) rect(cv, px, 31, 1, 4, 6);
  // boats
  for (const [bx, by, w] of [[28, 34, 9], [41, 37, 7], [12, 40, 8]]) {
    rect(cv, bx, by, w, 1, 6); rect(cv, bx + 1, by + 1, w - 2, 1, 6);
    const m = bx + Math.floor(w / 2); rect(cv, m, by - 7, 1, 7, 6);
    for (let k = 0; k < 6; k++) rect(cv, m + 1, by - 7 + k, 1 + Math.floor(k * 0.7), 1, 0);
    for (let k = 1; k < 6; k++) rect(cv, m - Math.floor(k * 0.6), by - 7 + k, Math.floor(k * 0.6), 1, 1);
    for (let x = bx + 1; x < bx + w - 1; x += 2) set(cv, x, by + 3, 3);
    set(cv, m, by - 8, 5);
  }
  for (const [bx, by] of [[30, 9], [24, 4], [42, 12]]) bird(cv, bx, by, 6);
  return { name: 'Harbor at dusk', cv, pal };
});

// 3. Lighthouse coast (30×60, 3×4)
scenes.push(() => {
  const pal = ['#BFE3F5', '#FFFFFF', '#D94A4A', '#6B7A8F', '#3E8E5E', '#2F6DA6', '#7FB8E0', '#E8D29A'];
  const cv = canvas(30, 60, 0);
  for (const [x, y, w] of [[1, 3, 7], [12, 6, 6], [3, 13, 5], [16, 1, 6], [6, 21, 6]]) cloud(cv, x, y, w, 1);
  for (const [x, y] of [[3, 9], [9, 16], [12, 11]]) bird(cv, x, y, 3);
  // light beams
  for (let k = 0; k < 9; k++) { set(cv, 17 - k * 2, 11 - k, 1); set(cv, 16 - k * 2, 11 - k, 1); set(cv, 17 - k * 2, 13 + Math.floor(k / 2), 1); }
  // sea and cliff
  rect(cv, 0, 33, 30, 27, 5);
  waves(cv, 5, 6, 33, 50, 4, 5, 3);
  const n = noise1(7, 4);
  for (let y = 24; y < 52; y++) { const left = Math.round(13 + (y - 24) * 0.12 + n(y) * 3); rect(cv, left, y, 30 - left, 1, 3); }
  for (let y = 22; y < 26; y++) rect(cv, 12 + (y - 22), y, 30, 1, 4);
  ridge(cv, 24, 2, 4, 4, 9, 26);
  for (let x = 0; x < 12; x++) for (let y = 0; y < 26; y++) if (get(cv, x, y) === 4 && x < 12) set(cv, x, y, 0);
  streaks(cv, 3, 0, 0, 1, 1, 1); speckle(cv, 3, 4, 26, 21, 26, 50); streaks(cv, 3, 6, 14, 2, 4, 22, 28, 50); streaks(cv, 3, 7, 22, 2, 5, 23, 27, 50); streaks(cv, 3, 0, 10, 1, 3, 24, 27, 50);
  // foam at cliff base
  for (let y = 33; y < 52; y++) for (let x = 1; x < 30; x++) if (get(cv, x, y) === 3 && (get(cv, x - 1, y) === 5 || get(cv, x - 1, y) === 6) && (x + y) % 2) set(cv, x - 1, y, 1);
  // rocks in the sea
  blob(cv, 5, 41, 2.5, 1.6, 3, 4); blob(cv, 9, 46, 1.8, 1.2, 3, 5); set(cv, 3, 40, 1); set(cv, 8, 45, 1);
  // beach
  ridge(cv, 53, 2, 5, 7, 31);
  for (let x = 0; x < 30; x++) for (let y = 0; y < 60; y++) if (get(cv, x, y) === 7) { if (get(cv, x, y - 1) === 5 || get(cv, x, y - 1) === 6) set(cv, x, y - 1, 1); break; }
  speckle(cv, 7, 3, 20, 33, 53, 60); speckle(cv, 7, 2, 6, 34, 53, 60);
  // lighthouse
  for (let y = 12; y < 24; y++) rect(cv, 19, y, 5, 1, Math.floor((y - 12) / 3) % 2 ? 1 : 2);
  rect(cv, 18, 23, 7, 1, 3);
  rect(cv, 19, 10, 5, 2, 3); rect(cv, 20, 10, 3, 2, 1); rect(cv, 18, 9, 7, 1, 3); roof(cv, 21, 6, 3, 2); set(cv, 21, 5, 3);
  set(cv, 21, 15, 3); set(cv, 21, 19, 3);
  house(cv, 25, 24, 4, 2, 1, 2, 3);
  return { name: 'Lighthouse coast', cv, pal };
});

// 4. Rainy city street (40×60, 4×4)
scenes.push(() => {
  const pal = ['#3A4256', '#56617A', '#9FB3C8', '#1E2433', '#F6C85F', '#2E3548', '#C94C4C', '#7A869C'];
  const cv = canvas(40, 60, 0);
  bands(cv, 0, 30, [0, 1, 1], 6, 2);
  const r = HC.mulberry32(41);
  // far buildings
  let x = 0; while (x < 40) { const w = 4 + Math.floor(r() * 5), h = 12 + Math.floor(r() * 14); rect(cv, x, 44 - h, w, h, 5); for (let yy = 46 - h; yy < 42; yy += 3) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (r() < .45) set(cv, xx, yy, 4); x += w + (r() < .3 ? 1 : 0); }
  // near buildings left and right
  rect(cv, 0, 10, 9, 36, 3); rect(cv, 32, 6, 8, 40, 3);
  for (let yy = 12; yy < 42; yy += 4) { for (const xx of [1, 4, 7]) if (r() < .7) rect(cv, xx, yy, 1, 2, r() < .75 ? 4 : 1); for (const xx of [33, 36, 38]) if (r() < .7) rect(cv, xx, yy, 1, 2, r() < .75 ? 4 : 1); }
  rect(cv, 9, 38, 3, 1, 6); rect(cv, 29, 36, 3, 1, 6); // awnings
  rect(cv, 0, 46, 40, 14, 7);
  // street and sidewalk
  rect(cv, 0, 44, 40, 2, 1); rect(cv, 0, 51, 40, 1, 5);
  for (let xx = 2; xx < 40; xx += 7) rect(cv, xx, 55, 3, 1, 2);
  // reflections
  for (let y = 46; y < 60; y++) for (let xx = 0; xx < 40; xx++) { const up = get(cv, xx, 45 - (y - 45) * 2); if (up === 4 && y % 2 && r() < .75) set(cv, xx, y, 4); else if (r() < .08) set(cv, xx, y, 2); }
  // lamps
  for (const lx of [12, 27]) { rect(cv, lx, 30, 1, 16, 3); rect(cv, lx - 1, 29, 3, 1, 3); set(cv, lx - 1, 30, 4); set(cv, lx + 1, 30, 4); for (let y = 47; y < 58; y += 2) set(cv, lx, y, 4); }
  // umbrellas with people
  for (const [ux, uy, c] of [[16, 45, 6], [22, 47, 2], [6, 49, 6], [31, 50, 4]]) { rect(cv, ux - 1, uy - 3, 3, 1, c); rect(cv, ux - 2, uy - 2, 5, 1, c); set(cv, ux, uy - 1, 3); rect(cv, ux - 1, uy, 2, 2, 3); set(cv, ux - 1, uy + 2, 3); set(cv, ux, uy + 2, 3); }
  // rain
  for (let i = 0; i < 180; i++) { const xx = Math.floor(r() * 40), yy = Math.floor(r() * 44); const c = get(cv, xx, yy); if (c === 0 || c === 1 || c === 5) { set(cv, xx, yy, 2); if (get(cv, xx, yy + 1) === c) set(cv, xx, yy + 1, 2); } }
  return { name: 'Rainy street', cv, pal };
});

// 5. Northern lights (50×45, 5×3)
scenes.push(() => {
  const pal = ['#0B1630', '#1A2E58', '#3DDC97', '#A6F5D2', '#8A63C9', '#FFFFFF', '#B9CBE2', '#0E2A26'];
  const cv = canvas(50, 45, 0);
  bands(cv, 0, 32, [0, 0, 1], 5, 2);
  const r = HC.mulberry32(77), n = noise1(19, 5);
  for (let x = 0; x < 50; x++) {
    const yc = Math.round(7 + 5 * Math.sin(x / 6.5) + n(x) * 4), len = 6 + Math.floor(n(x + 50) * 8);
    for (let k = 0; k < len; k++) { if (r() < .12) continue; const t = k / len; set(cv, x, yc + k, t < .2 ? 3 : t < .7 ? 2 : 4); }
    if (r() < .35) for (let k = len; k < len + 4; k++) set(cv, x, yc + k, 4);
  }
  speckle(cv, [0, 1], 5, 60, 21, 0, 30);
  speckle(cv, 0, 1, 40, 22, 0, 30);
  const t1 = ridge(cv, 33, 5, 9, 6, 23);
  const t2 = ridge(cv, 38, 4, 7, 5, 29);
  streaks(cv, 5, 6, 40, 2, 5, 24, 36, 45); streaks(cv, 6, 5, 20, 1, 3, 25, 30, 40);
  for (let x = 1; x < 50; x += 2 + Math.floor(r() * 3)) if (x < 18 || x > 32) pine(cv, x, (x < 18 ? t1[x] : t2[x]) + 2, 3 + Math.floor(r() * 5), 7);
  // cabin
  rect(cv, 22, 33, 7, 4, 7); roof(cv, 25, 29, 4, 6, 0); set(cv, 24, 34, 3); set(cv, 26, 34, 3); rect(cv, 27, 27, 1, 3, 7);
  for (let y = 37; y < 45; y++) set(cv, 25 + Math.round(Math.sin(y) * 1.2), y, 6);
  return { name: 'Northern lights', cv, pal };
});

// 6. Jungle waterfall (40×60, 4×4)
scenes.push(() => {
  const pal = ['#BEE6C8', '#2F7D4A', '#1B4D33', '#7A6A58', '#FFFFFF', '#5FB3D9', '#E8577A', '#A8D86B'];
  const cv = canvas(40, 60, 0);
  const n = noise1(3, 4);
  for (let y = 4; y < 46; y++) { const l = Math.round(13 + n(y) * 3), rr = Math.round(26 - n(y + 60) * 3); rect(cv, 0, y, l, 1, 3); rect(cv, rr, y, 40 - rr, 1, 3); rect(cv, l, y, rr - l, 1, 5); }
  streaks(cv, 3, 2, 50, 2, 4, 4, 6, 46);
  for (let x = 12; x < 29; x++) for (let y = 4; y < 46; y++) if (get(cv, x, y) === 5 && ((x * 3 + Math.floor(y / 3)) % 5 === 0 || (x + y) % 11 === 0)) set(cv, x, y, 4);
  rect(cv, 0, 45, 40, 9, 5);
  waves(cv, 5, 4, 46, 54, 5, 5, 2);
  for (let y = 44; y < 48; y++) for (let x = 13; x < 28; x++) if ((x + y) % 3) set(cv, x, y, 4);
  // canopy
  for (const [cx, cy, rx, ry, c] of [[3, 3, 6, 5, 1], [12, 1, 5, 3, 2], [27, 1, 6, 3, 1], [36, 4, 6, 5, 2], [20, 0, 5, 2, 7], [1, 14, 3, 4, 2], [38, 18, 3, 5, 1], [2, 30, 3, 4, 1], [38, 34, 3, 4, 2]]) blob(cv, cx, cy, rx, ry, c, cx * 31 + cy);
  speckle(cv, [1, 2], 7, 60, 9, 0, 40); speckle(cv, [1, 2], 6, 12, 10, 0, 40);
  // vines
  for (const vx of [6, 10, 31, 35]) { let xx = vx; for (let y = 4; y < 18 + (vx % 7); y++) { set(cv, xx, y, y % 4 ? 1 : 7); if (y % 5 === 0) xx += vx < 20 ? 1 : -1; } }
  // foreground
  for (const [cx, cy, rx, ry, c] of [[3, 57, 6, 5, 2], [14, 59, 6, 4, 1], [26, 58, 5, 4, 2], [36, 56, 6, 6, 1], [8, 53, 3, 2, 1], [31, 53, 3, 2, 7]]) blob(cv, cx, cy, rx, ry, c, cx * 7 + cy);
  speckle(cv, [1, 2], 7, 50, 11, 50, 60); speckle(cv, [1, 2], 6, 14, 12, 50, 60);
  rect(cv, 0, 0, 40, 0, 0);
  return { name: 'Jungle waterfall', cv, pal };
});

// 7. Lavender fields (50×45, 5×3)
scenes.push(() => {
  const pal = ['#FFE3B3', '#F7B27A', '#FFF6DC', '#5E3F8F', '#A584D1', '#6E9A45', '#8C5A3C', '#3E5A2A'];
  const cv = canvas(50, 45, 0);
  bands(cv, 0, 18, [1, 0, 0], 8, 2);
  disc(cv, 12, 9, 4, 2);
  streaks(cv, 0, 1, 18, 3, 8, 3, 2, 16); streaks(cv, 1, 0, 14, 3, 6, 4, 0, 10); streaks(cv, 0, 2, 8, 2, 5, 5, 4, 16);
  ridge(cv, 18, 3, 8, 7, 12, 20);
  for (const [cx, cy, rx, ry] of [[4, 15, 2.5, 3], [36, 14, 2, 4], [40, 15, 2.5, 3], [45, 16, 2, 2.5], [21, 16, 2, 2]]) blob(cv, cx, cy, rx, ry, 7, cx);
  house(cv, 28, 19, 6, 3, 2, 6, 6, 6);
  for (const [bx, by] of [[18, 5], [24, 8], [30, 4]]) bird(cv, bx, by, 6);
  const vx = 26, vy = 12;
  for (let y = 19; y < 45; y++) for (let x = 0; x < 50; x++) { const u = (x - vx) / (y - vy); const s = Math.floor(u * 3 + 100); const t = u * 3 + 100 - s; set(cv, x, y, s % 2 ? 5 : (t < .2 || t > .8 ? 3 : 4)); }
  speckle(cv, 4, 3, 140, 13, 24, 45); speckle(cv, 3, 4, 60, 14, 26, 45); speckle(cv, 5, 7, 60, 15, 22, 45);
  rect(cv, 0, 19, 50, 1, 5);
  return { name: 'Lavender fields', cv, pal };
});

// 8. Volcano (30×45, 3×3)
scenes.push(() => {
  const pal = ['#2B1E3F', '#4A2F55', '#8C8394', '#5A4636', '#3A2C22', '#E63B2E', '#FFA62B', '#FFE08A'];
  const cv = canvas(30, 45, 0);
  bands(cv, 0, 30, [0, 1, 1], 9, 2);
  speckle(cv, 0, 7, 10, 3, 0, 12);
  for (const [cx, cy, rx, ry] of [[15, 6, 6, 3.5], [9, 3, 4, 2.5], [21, 2, 5, 2.5], [5, 8, 3, 2], [25, 7, 3.5, 2]]) blob(cv, cx, cy, rx, ry, 2, cx + cy * 9);
  speckle(cv, 2, 1, 20, 4, 0, 12);
  const n = noise1(5, 3);
  for (let y = 13; y < 45; y++) { const hw = 2 + (y - 13) * 0.55 + n(y) * 1.5; rect(cv, Math.round(15 - hw), y, Math.round(2 * hw), 1, 3); }
  streaks(cv, 3, 4, 40, 1, 3, 6, 15, 45);
  rect(cv, 13, 13, 4, 1, 5); rect(cv, 12, 14, 1, 1, 6);
  // lava flows
  for (const [sx, dir, seed] of [[14, -1, 1], [16, 1, 2], [15, 0.4, 3]]) { let x = sx; const rr = HC.mulberry32(seed); for (let y = 13; y < 44; y++) { set(cv, x, y, 5); if (y % 2) set(cv, x + 1, y, 6); x += dir * (rr() < .45 ? 1 : 0); } }
  // sparks and glow
  for (const [x, y] of [[13, 10], [17, 9], [15, 11], [11, 8], [19, 11], [14, 8], [16, 12], [12, 11], [18, 7], [20, 10]]) set(cv, x, y, (x + y) % 2 ? 6 : 7);
  rect(cv, 0, 40, 30, 5, 4); ridge(cv, 41, 2, 4, 4, 7, 45);
  for (let x = 0; x < 30; x++) { const y = 42 + Math.round(Math.sin(x / 3) * 1.2); set(cv, x, y, 5); if (x % 3) set(cv, x, y + 1, 6); }
  speckle(cv, 4, 3, 12, 8, 40, 45);
  return { name: 'Volcano', cv, pal };
});

// 9. Space with planets (40×45, 4×3)
scenes.push(() => {
  const pal = ['#0A0F2C', '#1F2457', '#5B3C88', '#FFFFFF', '#E8A15A', '#B5543A', '#9AD1E8', '#F2DCA0'];
  const cv = canvas(40, 45, 0);
  const n = noise1(4, 6);
  for (let x = 0; x < 40; x++) { const yc = 18 + (n(x) - .5) * 14 - x * 0.2; for (let y = 0; y < 45; y++) { const d = Math.abs(y - yc); if (d < 5) set(cv, x, y, d < 2 ? 2 : 1); } }
  streaks(cv, 1, 0, 30, 2, 5, 3); streaks(cv, 2, 1, 30, 2, 4, 4); streaks(cv, 0, 1, 20, 2, 4, 5);
  speckle(cv, [0, 1, 2], 3, 70, 6);
  // ringed planet
  disc(cv, 13, 31, 8, 4);
  for (let y = 23; y < 40; y++) for (let x = 5; x < 22; x++) if (get(cv, x, y) === 4 && (y === 27 || y === 28 || y === 33 || y === 36)) set(cv, x, y, 5);
  for (let y = 23; y < 40; y++) for (let x = 5; x < 22; x++) if (get(cv, x, y) === 4 && (x - 13) * 0.6 + (y - 31) > 5) set(cv, x, y, 5);
  ring(cv, 13, 31, 14, 3.2, 7, 0.28, (x, y) => y < 31 && (x - 13 + .5) ** 2 + (y - 31 + .5) ** 2 < 64);
  // ice planet
  disc(cv, 31, 9, 5.5, 6); for (let y = 3; y < 16; y++) for (let x = 25; x < 38; x++) if (get(cv, x, y) === 6 && (x - 31) + (y - 9) > 3) set(cv, x, y, 1);
  set(cv, 29, 7, 3); set(cv, 30, 6, 3);
  disc(cv, 36, 22, 1.6, 7); set(cv, 36, 22, 5);
  // comet
  for (let k = 0; k < 8; k++) { set(cv, 4 + k, 4 + Math.floor(k / 2), k > 5 ? 3 : 6); }
  set(cv, 12, 8, 3); set(cv, 12, 7, 3);
  // small rocket
  rect(cv, 31, 34, 2, 5, 3); set(cv, 31, 33, 5); set(cv, 32, 33, 5); set(cv, 31, 35, 6); set(cv, 30, 38, 5); set(cv, 33, 38, 5); set(cv, 31, 39, 4); set(cv, 32, 40, 7); set(cv, 31, 40, 4);
  return { name: 'Space voyage', cv, pal };
});

// 10. Cherry blossom park (40×45, 4×3)
scenes.push(() => {
  const pal = ['#DDF1FA', '#F7B7C8', '#E57FA0', '#6B4A3A', '#8FCB72', '#4E9A4A', '#6FB3D9', '#FFFFFF'];
  const cv = canvas(40, 45, 0);
  for (const [x, y, w] of [[2, 2, 7], [24, 1, 8], [14, 5, 5], [33, 7, 6]]) cloud(cv, x, y, w, 7);
  ridge(cv, 26, 3, 9, 5, 5, 30);
  rect(cv, 0, 29, 40, 16, 4);
  streaks(cv, 4, 5, 50, 2, 4, 6, 29, 45);
  ellipse(cv, 26, 38, 10, 4, 6); waves(cv, 6, 7, 35, 42, 7, 5, 2); ring(cv, 26, 38, 10, 4, 5, 0.18);
  // trees
  for (const [tx, ty, s] of [[7, 30, 1], [20, 28, 0.8], [33, 31, 1]]) {
    rect(cv, tx, ty - 10 * s, 2, 10 * s + 1, 3); line(cv, tx, ty - 6 * s, tx - 4 * s, ty - 10 * s, 3); line(cv, tx + 1, ty - 7 * s, tx + 5 * s, ty - 11 * s, 3);
    blob(cv, tx + 1, ty - 13 * s, 7 * s, 5 * s, 1, tx * 3); blob(cv, tx - 3 * s, ty - 10 * s, 3.5 * s, 2.5 * s, 1, tx * 5); blob(cv, tx + 5 * s, ty - 11 * s, 3.5 * s, 2.5 * s, 1, tx * 7);
    speckle(cv, 1, 2, 40 * s, tx * 11, Math.floor(ty - 19 * s), ty, tx - 9, tx + 11);
    speckle(cv, 1, 3, 6, tx * 13, Math.floor(ty - 15 * s), ty, tx - 7, tx + 9);
  }
  speckle(cv, [0, 4, 5], 1, 40, 21, 0, 45); speckle(cv, [0, 4], 2, 14, 22, 0, 45);
  // bench and path
  rect(cv, 11, 33, 6, 1, 3); set(cv, 11, 34, 3); set(cv, 16, 34, 3);
  speckle(cv, [4, 5], 2, 12, 23, 39, 45, 0, 16); speckle(cv, [4, 5], 7, 6, 24, 39, 45, 0, 16);
  return { name: 'Cherry blossoms', cv, pal };
});

// 11. Farm with barn (50×60, 5×4)
scenes.push(() => {
  const pal = ['#BEE3F8', '#FFFFFF', '#B23A30', '#7A2620', '#86C35E', '#4E8B3A', '#E3B94E', '#8A5A3A'];
  const cv = canvas(50, 60, 0);
  for (const [x, y, w] of [[2, 3, 9], [17, 1, 7], [30, 4, 10], [42, 2, 6], [10, 10, 6], [37, 11, 7]]) cloud(cv, x, y, w, 1, y > 8 ? 0 : null);
  for (const [bx, by] of [[25, 8], [28, 6], [22, 13]]) bird(cv, bx, by, 3);
  ridge(cv, 24, 5, 10, 5, 3, 32);
  for (const [cx, cy] of [[3, 20], [8, 21], [41, 19], [46, 21], [36, 22]]) blob(cv, cx, cy, 2.5, 3, 5, cx * 7);
  ridge(cv, 30, 3, 8, 4, 9);
  // barn
  rect(cv, 9, 22, 18, 14, 2); roof(cv, 18, 13, 9, 3, 1); rect(cv, 9, 21, 18, 1, 3);
  for (let y = 23; y < 36; y += 2) rect(cv, 9, y, 18, 1, 2);
  for (let y = 23; y < 36; y++) for (let x = 9; x < 27; x++) if ((x - 9) % 3 === 2 && get(cv, x, y) === 2) set(cv, x, y, 3);
  rect(cv, 14, 27, 8, 9, 1); for (let k = 0; k < 8; k++) { set(cv, 14 + k, 28 + k, 2); set(cv, 21 - k, 28 + k, 2); } rect(cv, 15, 28, 6, 0, 2);
  rect(cv, 16, 18, 4, 3, 1); rect(cv, 17, 19, 2, 1, 7);
  // silo
  rect(cv, 29, 16, 6, 20, 1); for (let y = 18; y < 36; y += 3) rect(cv, 29, y, 6, 1, 0); disc(cv, 32, 16, 3, 7); rect(cv, 29, 16, 6, 1, 1);
  // fields
  for (let y = 36; y < 60; y++) for (let x = 0; x < 50; x++) { const u = Math.floor((x + (y - 36) * 0.6) / 4); const b = y < 47 ? (u % 2 ? 6 : 4) : (u % 3 === 0 ? 7 : u % 3 === 1 ? 6 : 5); set(cv, x, y, b); }
  for (let y = 46; y < 48; y++) rect(cv, 0, y, 50, 1, 7);
  // fence
  rect(cv, 0, 38, 50, 1, 1); rect(cv, 0, 40, 50, 1, 1); for (let x = 1; x < 50; x += 4) rect(cv, x, 37, 1, 5, 7);
  speckle(cv, [4, 6], 1, 18, 5, 48, 60); speckle(cv, [6, 5], 3, 14, 6, 48, 60);
  // cows
  for (const [cx, cy] of [[38, 33], [44, 34]]) { rect(cv, cx, cy, 4, 2, 1); set(cv, cx + 1, cy, 3); set(cv, cx + 4, cy, 1); set(cv, cx + 4, cy - 1, 3); set(cv, cx, cy + 2, 3); set(cv, cx + 3, cy + 2, 3); }
  return { name: 'Red barn farm', cv, pal };
});

// 12. Pirate ship at sea (40×45, 4×3)
scenes.push(() => {
  const pal = ['#9FD3F0', '#FFFFFF', '#5A3A24', '#9A6A3C', '#1F5C99', '#4F9BD9', '#222222', '#E8C34A'];
  const cv = canvas(40, 45, 0);
  for (const [x, y, w] of [[1, 2, 8], [27, 1, 9], [14, 4, 6], [33, 9, 6]]) cloud(cv, x, y, w, 1);
  for (const [bx, by] of [[5, 12], [31, 15], [35, 4]]) bird(cv, bx, by, 6);
  rect(cv, 0, 32, 40, 13, 4); waves(cv, 4, 5, 32, 45, 8, 6, 3); waves(cv, 4, 1, 36, 45, 9, 16, 2);
  // hull
  for (let y = 27; y < 35; y++) { const k = y - 27, x0 = 6 + Math.floor(k * 0.7), x1 = 35 - Math.floor(k * 0.9); rect(cv, x0, y, x1 - x0, 1, k % 3 === 2 ? 3 : 2); }
  rect(cv, 28, 23, 8, 4, 2); rect(cv, 28, 23, 8, 1, 7); rect(cv, 5, 25, 6, 2, 2); rect(cv, 5, 25, 6, 1, 7);
  for (let x = 12; x < 30; x += 3) set(cv, x, 30, 6);
  rect(cv, 6, 27, 30, 1, 7);
  // masts and sails
  for (const [mx, top, w, h] of [[13, 8, 9, 14], [22, 4, 11, 18], [31, 10, 7, 10]]) {
    rect(cv, mx, top, 1, 27 - top, 2);
    for (let s = 0; s < 2; s++) { const sy = top + 2 + s * Math.floor(h / 2); for (let k = 0; k < Math.floor(h / 2) - 1; k++) { const bulge = Math.round(Math.sin((k + .5) / (h / 2 - 1) * Math.PI) * 1.4); rect(cv, mx - Math.floor(w / 2) + bulge, sy + k, w, 1, 1); } rect(cv, mx - Math.floor(w / 2) - 1, sy - 1, w + 2, 1, 2); }
    set(cv, mx, top - 1, 6); rect(cv, mx + 1, top - 1, 3, 2, 6);
  }
  line(cv, 6, 25, 1, 21, 2); line(cv, 1, 21, 13, 8, 6); line(cv, 23, 4, 36, 22, 6);
  // reflection
  { const rr = HC.mulberry32(3); for (let y = 35; y < 40; y += 2) { let x = 9 + Math.floor(rr() * 3); while (x < 32) { rect(cv, x, y, 2 + Math.floor(rr() * 3), 1, 2); x += 5 + Math.floor(rr() * 4); } } }
  return { name: 'Pirate ship', cv, pal };
});

// 13. Underwater wreck (30×60, 3×4)
scenes.push(() => {
  const pal = ['#167AA0', '#0C4A6E', '#56B6D9', '#6B5A4A', '#3F3226', '#E8D49A', '#E8706A', '#F6D04D'];
  const cv = canvas(30, 60, 0);
  bands(cv, 0, 60, [2, 0, 0, 1, 1], 7, 2);
  for (let i = 0; i < 6; i++) { let x = -4 + i * 6; for (let y = 0; y < 36; y++) { for (const d of [0, 1]) if (get(cv, Math.round(x) + d, y) === 0 && (y + i * 2) % 7 !== 0) set(cv, Math.round(x) + d, y, 2); x += 0.4; } }
  ridge(cv, 52, 3, 6, 5, 11);
  // wreck hull, tilted
  for (let x = 2; x < 27; x++) { const t = (x - 14) / 12.5, deck = 40 + Math.round((x - 14) * -0.22), depth = Math.round(8 * Math.sqrt(Math.max(0, 1 - t * t)) + (x > 22 ? 1 : 0)); for (let y = deck; y <= deck + depth; y++) set(cv, x, y, (y - deck) % 3 === 0 ? 4 : 3); }
  for (const [px, py] of [[7, 43], [12, 42], [17, 41], [22, 40]]) set(cv, px, py, 1);
  rect(cv, 5, 37, 5, 2, 3); rect(cv, 5, 37, 5, 1, 4); set(cv, 6, 38, 1); set(cv, 8, 38, 1);
  for (let k = 0; k < 18; k++) { set(cv, 14 + Math.round(k * 0.35), 39 - k, k % 4 === 3 ? 4 : 3); }
  line(cv, 15, 30, 22, 28, 4); line(cv, 19, 22, 23, 21, 3);
  for (let x = 16; x < 26; x++) if ((x * 3) % 7 < 3) set(cv, x, 44 + Math.round((x - 16) * 0.4), 1);
  // corals and weeds
  for (const [cx, c] of [[3, 6], [25, 6], [27, 7], [9, 7]]) { blob(cv, cx, 54, 2.2, 3, c, cx * 3); for (let k = -1; k < 2; k++) rect(cv, cx + k * 2, 49 + Math.abs(k), 1, 3, c); }
  for (const wx of [1, 6, 14, 20, 28]) { let x = wx; for (let y = 58; y > 44 + (wx % 5); y--) { set(cv, x, y, 4); if (y % 3 === 0) x += (y % 2 ? 1 : -1); } }
  speckle(cv, 5, 3, 25, 4, 50, 60); speckle(cv, 5, 7, 6, 5, 52, 60);
  // fish and bubbles
  for (const [fx, fy, c] of [[4, 8, 7], [20, 12, 7], [9, 22, 6], [24, 28, 7], [6, 31, 7], [16, 6, 6]]) { rect(cv, fx, fy, 3, 2, c); set(cv, fx - 1, fy, c); set(cv, fx - 1, fy + 1, c); set(cv, fx + 2, fy, 1); }
  for (const [bx, by] of [[13, 34], [14, 31], [12, 28], [14, 25], [26, 40], [27, 36]]) set(cv, bx, by, 2);
  return { name: 'Sunken wreck', cv, pal };
});

// 14. Savanna sunset (50×45, 5×3)
scenes.push(() => {
  const pal = ['#FCE38A', '#F9A64A', '#E8603C', '#9B3D4F', '#2A1A1F', '#C77A3A', '#8A4A2E', '#FFF5D1'];
  const cv = canvas(50, 45, 0);
  bands(cv, 0, 31, [3, 2, 1, 1], 6, 2.5);
  disc(cv, 30, 30, 9, 0); disc(cv, 30, 30, 7, 7);
  for (const [y, x0, l, c] of [[23, 18, 12, 2], [26, 26, 16, 1], [21, 33, 10, 1], [12, 3, 14, 1], [8, 30, 12, 2], [15, 38, 9, 2], [5, 10, 10, 3], [17, 8, 8, 2]]) rect(cv, x0, y, l, 1, c);
  streaks(cv, 2, 1, 20, 2, 6, 7, 6, 24); streaks(cv, 1, 0, 14, 2, 5, 8, 14, 30); streaks(cv, 3, 2, 14, 2, 5, 9, 0, 12);
  rect(cv, 0, 32, 50, 13, 5); rect(cv, 0, 32, 50, 1, 6);
  streaks(cv, 5, 6, 60, 2, 5, 11, 33, 45); speckle(cv, [5, 6], 4, 40, 12, 34, 45);
  { const rr = HC.mulberry32(5); for (let x = 0; x < 50; x++) if (rr() < .4) set(cv, x, 31, 4); else if (rr() < .3) set(cv, x, 32, 4); }
  // acacia trees
  for (const [tx, ty, w] of [[8, 31, 12], [42, 30, 9]]) { rect(cv, tx, ty - 9, 1, 10, 4); line(cv, tx, ty - 6, tx - 3, ty - 9, 4); line(cv, tx, ty - 5, tx + 3, ty - 9, 4); rect(cv, tx - w / 2, ty - 11, w, 2, 4); rect(cv, tx - w / 2 + 2, ty - 12, w - 4, 1, 4); }
  // giraffes
  for (const [gx, gy, f] of [[20, 32, 1], [25, 33, -1]]) { rect(cv, gx, gy - 6, 4, 2, 4); for (const lx of [0, 3]) rect(cv, gx + lx, gy - 4, 1, 4, 4); line(cv, f > 0 ? gx + 3 : gx, gy - 6, f > 0 ? gx + 6 : gx - 3, gy - 12, 4); rect(cv, f > 0 ? gx + 6 : gx - 4, gy - 13, 2, 1, 4); }
  for (const [bx, by] of [[14, 6], [18, 9], [36, 4], [40, 7]]) bird(cv, bx, by, 4);
  return { name: 'Savanna sunset', cv, pal };
});

// 15. Hot-air balloons over hills (30×60, 3×4)
scenes.push(() => {
  const pal = ['#AEE0F7', '#FFFFFF', '#E63946', '#FFD166', '#2A9D8F', '#8CCB6A', '#3D8B4A', '#7A4E2D'];
  const cv = canvas(30, 60, 0);
  for (const [x, y, w] of [[1, 2, 8], [19, 5, 9], [8, 16, 6], [21, 26, 7], [2, 33, 6], [15, 37, 5]]) cloud(cv, x, y, w, 1);
  function balloon(cx, cy, r, cols) {
    for (let y = Math.floor(cy - r); y <= cy + r * 1.25; y++) { const t = (y - cy) / r; const hw = t < 0 ? Math.sqrt(1 - t * t) * r : Math.max(0.6, r * (1 - t * 0.8)); for (let x = Math.round(cx - hw); x <= Math.round(cx + hw); x++) { const band = Math.floor(((x - cx) / Math.max(hw, .5) + 1) * cols.length / 2.0001); set(cv, x, y, cols[Math.max(0, Math.min(cols.length - 1, band))]); } }
    const by = Math.round(cy + r * 1.25) + 1; set(cv, Math.round(cx - 1), by, 7); set(cv, Math.round(cx + 1), by, 7); rect(cv, Math.round(cx - 1), by + 1, 3, 2, 7);
  }
  balloon(9, 8, 5, [2, 3, 2, 3, 2]); balloon(22, 18, 4, [4, 3, 4, 3]); balloon(7, 27, 3, [3, 2, 3]); balloon(24, 38, 2.5, [2, 4, 2]); balloon(15, 30, 2, [4, 2]);
  const t1 = ridge(cv, 44, 4, 8, 5, 4); ridge(cv, 50, 4, 7, 6, 6);
  for (let y = 40; y < 60; y++) for (let x = 0; x < 30; x++) { const c = get(cv, x, y); if ((c === 5 || c === 6) && ((x + 2 * y) % 9 === 0)) set(cv, x, y, c === 5 ? 6 : 5); }
  streaks(cv, 5, 3, 10, 2, 4, 7, 44, 50);
  for (const [tx, ty] of [[4, 47], [12, 45], [26, 48], [18, 55], [7, 57]]) { blob(cv, tx, ty, 1.8, 1.8, 6, tx); set(cv, tx, ty + 2, 7); }
  for (let x = 0; x < 30; x++) { const y = 53 + Math.round(Math.sin(x / 4) * 2); set(cv, x, y, 3); }
  house(cv, 20, 52, 4, 2, 1, 2, 7);
  return { name: 'Balloon festival', cv, pal };
});

// 16. Desert oasis (40×45, 4×3)
scenes.push(() => {
  const pal = ['#8ED0F0', '#E4F5FC', '#F2C879', '#D49A4C', '#2F8F5B', '#6B4A2B', '#3D8FC7', '#FFF3B0'];
  const cv = canvas(40, 45, 0);
  bands(cv, 0, 22, [0, 0, 1], 5, 2);
  disc(cv, 32, 7, 3.5, 7);
  for (const [x, y, w] of [[2, 3, 7], [14, 6, 6], [22, 1, 6], [6, 12, 5]]) cloud(cv, x, y, w, 1);
  ridge(cv, 22, 5, 9, 3, 2);
  ridge(cv, 28, 4, 8, 2, 8);
  for (let y = 18; y < 45; y++) for (let x = 0; x < 40; x++) if (get(cv, x, y) === 2 && get(cv, x - 1, y - 1) === 3 && (x * 7 + y * 3) % 4 === 0) set(cv, x, y, 3);
  streaks(cv, 2, 3, 40, 2, 5, 9, 26, 45); streaks(cv, 3, 2, 20, 2, 4, 10, 18, 30);
  ellipse(cv, 21, 37, 10, 3.5, 6); waves(cv, 6, 1, 35, 41, 11, 5, 2);
  for (let x = 11; x < 32; x++) for (let y = 33; y < 42; y++) if (get(cv, x, y) === 6 && (get(cv, x, y - 1) === 2 || get(cv, x, y - 1) === 3)) set(cv, x, y - 1, 4);
  // palms
  for (const [px, py, lean] of [[11, 36, -1], [29, 35, 1], [33, 38, 1]]) {
    let x = px; const top = py - 13; for (let y = py; y >= top; y--) { set(cv, Math.round(x), y, 5); if (y % 3 === 0) set(cv, Math.round(x) + 1, y, 3); x += lean * 0.18; }
    const fx = Math.round(x), fy = top;
    for (const [dx, dy] of [[-5, 2], [5, 2], [-3, -2], [3, -2], [-6, 4], [6, 4]]) line(cv, fx, fy, fx + dx, fy + dy, 4);
    set(cv, fx, fy + 1, 5); set(cv, fx - 1, fy + 1, 3);
  }
  for (const [bx, by] of [[18, 31], [24, 31], [6, 41], [36, 43]]) blob(cv, bx, by, 2, 1.2, 4, bx);
  // camel silhouette far away
  rect(cv, 4, 24, 3, 1, 5); set(cv, 5, 23, 5); set(cv, 7, 23, 5); set(cv, 7, 22, 5); set(cv, 4, 25, 5); set(cv, 6, 25, 5);
  return { name: 'Desert oasis', cv, pal };
});

module.exports = scenes;
