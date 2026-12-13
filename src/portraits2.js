// Portrait frescoes drawn at full size (30×45), one original picture each, composed to fill the frame.
// Subjects and layouts are our own; the list of ideas comes from looking at what the original game's portrait frescoes show (a fishbowl, a court seen
// from above, a bouquet, a wave, a train on a bridge...). No character, logo or drawing of the original is reproduced.
// node portraits2.js [out.json]  (default /tmp/portraits2_try.json; a real file is written once and never overwritten: fresco ids are positions)
const HC = require('./core.js'), fs = require('fs');
const W = 30, H = 45;
function kit() { const g = new Int8Array(W * H), K = {
  g, set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) g[y * W + x] = c; }, get(x, y) { return x < 0 || y < 0 || x >= W || y >= H ? -1 : g[Math.round(y) * W + Math.round(x)]; },
  fill(c) { g.fill(c); }, rect(x, y, w, h, c) { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) K.set(xx, yy, c); },
  ell(cx, cy, rx, ry, c, test) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (!test || test(x, y))) K.set(x, y, c); },
  line(x0, y0, x1, y1, c, th = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let a = 0; a < th; a++) for (let b = 0; b < th; b++) K.set(x + a, y + b, c); } },
  poly(pts, c) { for (let y = 0; y < H; y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + (y - y0) / (y1 - y0) * (x1 - x0)); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) K.set(x, y, c); } },
  on(from, c, test) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ([].concat(from).includes(g[y * W + x]) && test(x, y)) g[y * W + x] = c; },
  speck(from, c, n, seed, y0 = 0, y1 = H) { const r = HC.mulberry32(seed); for (let i = 0; i < n; i++) { const x = Math.floor(r() * W), y = y0 + Math.floor(r() * (y1 - y0)); if ([].concat(from).includes(K.get(x, y))) K.set(x, y, c); } },
  streak(from, c, n, seed, y0 = 0, y1 = H, lmin = 2, lmax = 6) { const r = HC.mulberry32(seed); for (let i = 0; i < n; i++) { const x = Math.floor(r() * W), y = y0 + Math.floor(r() * (y1 - y0)), l = lmin + Math.floor(r() * (lmax - lmin + 1)); for (let k = 0; k < l; k++) if ([].concat(from).includes(K.get(x + k, y))) K.set(x + k, y, c); } },
}; return K; }
const P = [];
P.push(['Fishbowl', ['#F3D9B1', '#E2BE8A', '#8A5A3C', '#8CC6EA', '#3A7CC8', '#F7F7F2', '#F08A2C', '#3FA65A', '#EBC57A', '#2B2B33'], k => {
  k.fill(0); for (let x = 0; x < W; x += 6) k.rect(x, 0, 2, 36, 1); k.rect(0, 36, W, 9, 2); k.streak(2, 9, 10, 3, 38, 45, 4, 9); k.rect(0, 36, W, 1, 8);
  k.ell(15, 23, 12.5, 13, 3, (x, y) => y >= 12); k.on(3, 4, (x, y) => y > 27); k.on([3, 4], 8, (x, y) => y > 32); k.rect(7, 11, 17, 1, 5); k.rect(8, 10, 15, 1, 5); k.line(5, 20, 6, 15, 5); k.line(7, 14, 8, 13, 5);
  k.ell(13, 21, 4.2, 2.6, 6); k.poly([[17, 21], [21, 17], [21, 25]], 6); k.set(11, 20, 9); k.ell(20, 28, 2.4, 1.5, 6); k.poly([[22, 28], [24, 26], [24, 30]], 6); k.set(19, 28, 9);
  for (const [x, h] of [[8, 9], [10, 6], [22, 7], [24, 10]]) for (let i = 0; i < h; i++) k.set(x + (i % 3 === 1 ? 1 : 0), 33 - i, 7); for (const [x, y] of [[10, 17], [11, 15], [18, 16], [16, 14]]) k.set(x, y, 5); }]);
P.push(['Clay court', ['#D9772B', '#C2611F', '#F7F7F2', '#2E6B4E', '#3FA65A', '#2B2B33', '#F2C230', '#3A7CC8', '#8A5A3C'], k => {
  k.fill(3); k.speck(3, 4, 60, 5); k.rect(3, 3, 24, 39, 0); k.streak(0, 1, 70, 6, 3, 42, 3, 8);
  for (const [x, y, w, h] of [[5, 5, 20, 1], [5, 39, 20, 1], [5, 5, 1, 35], [24, 5, 1, 35], [8, 5, 1, 35], [21, 5, 1, 35], [8, 13, 14, 1], [8, 31, 14, 1], [14, 13, 1, 19]]) k.rect(x, y, w, h, 2);
  k.rect(3, 22, 24, 1, 5); k.rect(3, 21, 24, 1, 2); k.set(3, 20, 5); k.set(26, 20, 5);
  k.ell(11, 35, 1.6, 1.6, 7); k.rect(10, 36, 3, 3, 7); k.line(13, 35, 16, 32, 8); k.ell(17, 31, 1.4, 1.4, 6); k.set(19, 27, 6); k.ell(19, 9, 1.5, 1.5, 2); k.rect(18, 10, 3, 3, 2); k.set(1, 22, 8); k.set(28, 22, 8); }]);
P.push(['Bouquet', ['#E9F3EA', '#CFE3D2', '#2E6B4E', '#5FA05A', '#F28CB1', '#D8434B', '#F7F7F2', '#F2C230', '#7FB6D9', '#4A7FA8'], k => {
  k.fill(0); k.streak(0, 1, 60, 7, 0, 45, 3, 8); k.rect(0, 39, W, 6, 9); k.rect(0, 39, W, 1, 8); k.poly([[10, 28], [20, 28], [18, 41], [12, 41]], 8); k.rect(10, 28, 11, 1, 6); k.on(8, 9, (x, y) => x > 17 && y > 28);
  for (const [x0, y0, x1, y1] of [[15, 28, 8, 12], [15, 28, 22, 11], [15, 28, 15, 8], [14, 28, 4, 18], [16, 28, 26, 19], [15, 28, 11, 6], [15, 28, 20, 5]]) k.line(x0, y0, x1, y1, 2);
  for (const [x, y, r] of [[5, 22, 3], [25, 23, 3], [3, 14, 2], [27, 13, 2], [12, 22, 2.5], [19, 23, 2.5]]) k.ell(x, y, r * 1.3, r * .8, 3);
  const fl = (x, y, r, c, m) => { k.ell(x, y, r, r, c); k.ell(x, y, r * .4, r * .4, m); };
  fl(8, 12, 4, 4, 7); fl(22, 11, 4, 5, 7); fl(15, 8, 4, 6, 7); fl(4, 18, 3, 5, 6); fl(26, 19, 3, 4, 6); fl(11, 5, 2.6, 7, 5); fl(20, 5, 2.6, 4, 7); fl(15, 17, 3.4, 5, 7); fl(10, 19, 2.4, 6, 7); fl(20, 18, 2.4, 7, 5); }]);
P.push(['The wave', ['#BFE3F7', '#F7F7F2', '#1F6F8A', '#2FA39B', '#7FD3C8', '#14425C', '#F2C230', '#D8434B', '#F3D9B1', '#F08A2C'], k => {
  k.fill(0); k.ell(24, 6, 3.5, 3.5, 6); k.streak(0, 1, 16, 2, 2, 14, 4, 8);
  for (let x = 0; x < W; x++) { const top = 30 - 22 * Math.exp(-(((x - 9) / 9) ** 2)) + (x > 9 ? (x - 9) * .25 : 0); for (let y = Math.round(top); y < H; y++) k.set(x, y, y - top < 4 ? 4 : y - top < 12 ? 3 : 2); }
  for (let t = 0; t < 40; t++) { const a = Math.PI * (0.15 + t / 40 * 1.1), x = 9 - 8 * Math.cos(a) * .9 + 2, y = 14 - 7 * Math.sin(a) + 4; k.set(x, y, 1); k.set(x + 1, y, 1); }
  k.ell(15, 19, 6, 7, 5, (x, y) => x > 11); k.ell(16, 21, 4, 4.5, 2, (x, y) => x > 12); for (const [x, y] of [[3, 12], [5, 9], [8, 7], [12, 6], [16, 8], [2, 16], [19, 11], [21, 14]]) { k.set(x, y, 1); k.set(x + 1, y + 1, 1); }
  k.streak([2, 3], 4, 40, 9, 26, 45, 3, 7); k.streak([3, 4], 1, 14, 11, 24, 40, 2, 4); k.poly([[18, 29], [27, 26], [28, 27], [19, 31]], 6); k.rect(22, 22, 2, 5, 7); k.ell(23, 21, 1.3, 1.3, 8); k.line(21, 24, 25, 23, 8); }]);
P.push(['Desert highway', ['#F9D9A0', '#F6B26B', '#E8735A', '#B5536A', '#5C3B5E', '#2B2B33', '#F7E38C', '#C98F4A', '#EBC57A', '#3F6F4A'], k => {
  const bands = [3, 2, 2, 1, 1, 0, 0]; for (let y = 0; y < 24; y++) for (let x = 0; x < W; x++) k.set(x, y, bands[Math.min(6, Math.floor((y + Math.sin(x / 3 + y) * .8) / 3.5))]);
  k.ell(15, 22, 6, 6, 6, (x, y) => y < 24); k.streak([0, 1, 2, 3], 6, 10, 3, 2, 18, 4, 9); k.poly([[0, 24], [5, 18], [9, 22], [14, 17], [18, 24]], 4); k.poly([[14, 24], [21, 16], [25, 21], [30, 15], [30, 24]], 4);
  k.rect(0, 24, W, 21, 8); k.streak(8, 7, 50, 5, 24, 45, 3, 8); k.poly([[14, 24], [16, 24], [27, 45], [3, 45]], 5); for (let i = 0; i < 6; i++) { const y = 26 + i * i * .55 + i * 1.6; k.rect(15 - (i > 3 ? 1 : 0), Math.round(y), 1 + (i > 3 ? 1 : 0), 1 + Math.floor(i / 2), 6); }
  const cactus = (x, y, h) => { k.rect(x, y - h, 2, h, 9); k.rect(x - 2, y - h + 3, 2, 1, 9); k.rect(x - 2, y - h + 1, 1, 3, 9); k.rect(x + 2, y - h + 4, 2, 1, 9); k.rect(x + 3, y - h + 2, 1, 3, 9); };
  cactus(4, 36, 9); cactus(24, 31, 6); cactus(26, 43, 10); k.speck(8, 5, 12, 8, 26, 45); }]);
P.push(['Grand prix', ['#6F7480', '#5A5F6B', '#F7F7F2', '#D8434B', '#2B2B33', '#3FA65A', '#8E1F2B', '#F2C230', '#BFE3F7'], k => {
  k.fill(5); k.poly([[9, 0], [21, 0], [30, 45], [0, 45]], 0); k.streak(0, 1, 40, 4, 0, 45, 2, 5); for (let y = 0; y < H; y += 4) { const l = 9 - y * 9 / 45, r = 21 + y * 9 / 45; k.rect(Math.round(l) - 1, y, 2, 2, (y / 4) % 2 ? 3 : 2); k.rect(Math.round(r), y, 2, 2, (y / 4) % 2 ? 2 : 3); }
  for (let y = 2; y < 14; y += 5) k.rect(15, y, 1, 3, 2);
  k.rect(6, 26, 4, 9, 4); k.rect(20, 26, 4, 9, 4); k.rect(4, 36, 5, 8, 4); k.rect(21, 36, 5, 8, 4); k.poly([[13, 16], [17, 16], [20, 40], [10, 40]], 3); k.rect(8, 28, 14, 2, 6); k.rect(7, 41, 16, 3, 3); k.rect(5, 43, 20, 1, 6);
  k.rect(11, 13, 9, 2, 3); k.rect(10, 12, 1, 4, 6); k.rect(20, 12, 1, 4, 6); k.ell(15, 24, 2.4, 3, 4); k.ell(15, 23, 1.6, 1.4, 7); k.rect(14, 30, 3, 6, 2); k.rect(14, 18, 3, 2, 2); k.streak(5, 2, 8, 9, 0, 45, 1, 1); }]);
P.push(['Monarch', ['#CFE8B6', '#A9D08A', '#F08A2C', '#2B2B33', '#F7F7F2', '#8E57C9', '#C9A7EA', '#3F7F4A', '#F2C230', '#D95F1A'], k => {
  k.fill(0); k.streak(0, 1, 70, 4, 0, 45, 3, 8); for (const [x, y, r, c] of [[5, 38, 4, 5], [13, 41, 3.5, 6], [23, 39, 4.5, 5], [28, 33, 3, 6], [1, 30, 3, 6]]) { k.ell(x, y, r, r, c); k.ell(x, y, r * .35, r * .35, 8); }
  for (const [x0, y0, x1, y1] of [[5, 45, 5, 40], [13, 45, 13, 43], [23, 45, 23, 42], [9, 45, 16, 30]]) k.line(x0, y0, x1, y1, 7);
  const wing = s => { k.poly([[15, 16], [15 + s * 13, 4], [15 + s * 14, 14], [15 + s * 9, 20]], 3); k.poly([[15, 17], [15 + s * 11, 7], [15 + s * 12, 13], [15 + s * 8, 18]], 2); k.poly([[15, 19], [15 + s * 10, 22], [15 + s * 9, 31], [15 + s * 3, 29]], 3); k.poly([[15, 21], [15 + s * 8, 23], [15 + s * 7, 29], [15 + s * 3, 27]], 9);
    for (const [a, b, c, d] of [[15, 17, 15 + s * 11, 9], [15, 18, 15 + s * 10, 15], [15, 22, 15 + s * 7, 28]]) k.line(a, b, c, d, 3); for (const [x, y] of [[13, 6], [13, 10], [12, 13], [9, 24], [8, 28], [11, 8]]) k.set(15 + s * x, y, 4); };
  wing(1); wing(-1); k.rect(14, 13, 2, 17, 3); k.ell(15, 12, 1.5, 1.5, 3); k.line(14, 11, 11, 6, 3); k.line(16, 11, 19, 6, 3); }]);
P.push(['Laundry cat', ['#E9EEF2', '#C9D3DC', '#8D99A6', '#2B2B33', '#F2C230', '#7FB6D9', '#F7F7F2', '#D8434B', '#4A5560', '#3FA65A'], k => {
  k.fill(0); k.rect(0, 0, W, 9, 1); k.rect(0, 9, W, 1, 2); k.rect(2, 2, 9, 5, 6); k.rect(3, 3, 3, 1, 5); k.rect(3, 5, 6, 1, 2); for (const [x, c] of [[15, 7], [19, 9], [23, 4]]) k.ell(x, 4, 1.6, 1.6, c); k.rect(26, 3, 2, 3, 8);
  k.ell(15, 26, 13, 13, 2); k.ell(15, 26, 11, 11, 8); k.ell(15, 26, 9.5, 9.5, 3); k.rect(0, 41, W, 4, 1); k.rect(0, 41, W, 1, 2); k.rect(3, 43, 5, 1, 8); k.rect(22, 43, 5, 1, 8);
  k.poly([[9, 21], [10, 15], [13, 20]], 8); k.poly([[21, 21], [20, 15], [17, 20]], 8); k.ell(15, 26, 6.5, 6, 8); k.ell(12, 25, 1.4, 1, 4); k.ell(18, 25, 1.4, 1, 4); k.set(12, 25, 3); k.set(18, 25, 3); k.set(15, 28, 7); k.line(13, 30, 15, 29, 2); k.line(17, 30, 15, 29, 2);
  k.line(6, 19, 9, 16, 5); k.line(7, 22, 8, 21, 5); k.line(22, 33, 24, 30, 5); }]);
P.push(['Morning coffee', ['#F6B26B', '#E8935A', '#B5371F', '#D8434B', '#F7F7F2', '#5C2E1A', '#8A4A2A', '#F9D9A0', '#7A1F14', '#F2C230'], k => {
  k.fill(0); for (let y = 0; y < 32; y++) for (let x = 0; x < W; x++) if ((Math.floor((x + y) / 5)) % 2) k.set(x, y, 1); k.rect(0, 32, W, 13, 6); k.streak(6, 5, 20, 3, 33, 45, 5, 12); k.ell(15, 39, 13, 3.5, 4); k.ell(15, 39, 10, 2.4, 7);
  k.poly([[5, 17], [25, 17], [22, 38], [8, 38]], 3); k.on(3, 2, (x, y) => x > 18); k.on(3, 8, (x, y) => x > 21); k.ell(15, 17, 10, 2.6, 4); k.ell(15, 17, 8.4, 1.8, 5); k.ell(13, 17, 3, .9, 6);
  for (let t = 0; t < 30; t++) { const a = t / 30 * Math.PI * 2; k.set(26 + 3.6 * Math.cos(a), 26 + 5 * Math.sin(a), 3); k.set(26.8 + 3.6 * Math.cos(a), 26 + 5 * Math.sin(a), 2); } k.on([3, 2, 8], 3, (x, y) => false);
  for (const [x, ph] of [[10, 0], [15, 2], [20, 4]]) for (let y = 2; y < 14; y++) { const xx = x + Math.round(1.6 * Math.sin((y + ph) / 2)); k.set(xx, y, 4); if (y % 3) k.set(xx + 1, y, 7); } k.rect(9, 24, 3, 8, 4); k.set(9, 23, 4); }]);
P.push(['Hill castle', ['#9ED8E0', '#6FBAC8', '#F7F7F2', '#C9D3DC', '#8D99A6', '#B5371F', '#1E3A4A', '#2E6B4E', '#1F4A38', '#F2C230'], k => {
  k.fill(0); k.streak(0, 1, 50, 2, 0, 26, 3, 9); for (const [x, y, w] of [[2, 4, 8], [18, 7, 9], [9, 12, 6]]) { k.rect(x + 1, y, w - 2, 1, 2); k.rect(x, y + 1, w, 1, 2); }
  k.poly([[0, 33], [8, 25], [15, 22], [23, 26], [30, 31], [30, 45], [0, 45]], 7); k.streak(7, 8, 60, 5, 24, 45, 2, 6); for (let x = 1; x < W; x += 3) { const b = 38 + (x * 7) % 6; for (let i = 0; i < 6; i++) k.rect(x - Math.floor(i / 2), b - 6 + i, 1 + 2 * Math.floor(i / 2), 1, 8); }
  const tw = (x, y, w, h) => { k.rect(x, y, w, h, 3); k.rect(x + w - 1, y, 1, h, 4); k.poly([[x - 1, y], [x + w / 2 - .5, y - w - 1], [x + w, y]], 5); for (let yy = y + 2; yy < y + h - 2; yy += 4) k.set(x + Math.floor(w / 2) - (w > 3 ? 1 : 0), yy, 6); };
  k.rect(9, 17, 12, 8, 3); k.rect(9, 16, 12, 1, 4); for (let x = 9; x < 21; x += 2) k.set(x, 15, 3); tw(7, 11, 3, 14); tw(20, 12, 3, 13); tw(13, 5, 4, 20); tw(10, 13, 2, 6); tw(18, 14, 2, 5); k.rect(14, 21, 2, 4, 6); k.set(14, 20, 6); k.set(15, 20, 6); k.set(15, 0, 9); k.rect(15, 0, 2, 1, 9); k.line(15, 0, 15, 2, 6); }]);
P.push(['Winter robin', ['#B9C4C9', '#A3AFB6', '#F7F7F2', '#6B4A32', '#8A6A4A', '#E8642C', '#2B2B33', '#D8434B', '#4A3420', '#DDE5E8'], k => {
  k.fill(0); k.streak(0, 1, 70, 3, 0, 45, 3, 9); k.speck([0, 1], 2, 40, 5); k.line(0, 33, 30, 27, 3, 2); k.line(8, 31, 2, 20, 3); k.line(20, 29, 27, 17, 3); k.line(24, 22, 29, 21, 3); k.line(5, 25, 1, 24, 3); k.on(3, 8, (x, y) => k.get(x, y + 1) !== 3 && k.get(x, y + 1) !== 8 && y > 26);
  for (let x = 0; x < W; x++) { const y = Math.round(33 - x * .2) - 1; if (x % 7 < 5) k.set(x, y, 2); if (x % 7 < 3) k.set(x, y - 1, 2); } for (const [x, y] of [[3, 20], [26, 17], [9, 37], [22, 36], [14, 40], [27, 40], [4, 41]]) { k.set(x, y, 7); k.set(x + 1, y, 7); k.set(x, y + 1, 7); }
  k.ell(15, 22, 7, 6.5, 4); k.ell(12, 16, 4.2, 4, 4); k.ell(13, 22, 5, 5, 5, (x, y) => x < 16); k.ell(11, 17, 2.6, 2.6, 5, (x, y) => y > 16); k.ell(16, 26, 4, 2.4, 9); k.poly([[20, 21], [27, 25], [26, 27], [19, 25]], 3); k.poly([[22, 24], [28, 29], [26, 29]], 8);
  k.set(11, 15, 6); k.poly([[8, 16], [5, 17], [8, 18]], 8); k.line(14, 28, 14, 31, 6); k.line(17, 28, 17, 30, 6); k.on(4, 3, (x, y) => x > 17 && y < 24 && y > 18); }]);
P.push(['Eruption', ['#1B1B33', '#2A2A52', '#5A2A3A', '#3A2A2A', '#D8434B', '#F08A2C', '#F7E38C', '#6B6F8A', '#241A1A', '#8E3F2C'], k => {
  k.fill(0); k.streak(0, 1, 60, 2, 0, 30, 3, 9); k.speck([0, 1], 7, 24, 3, 0, 22); k.poly([[15, 14], [18, 14], [30, 40], [30, 45], [0, 45], [0, 41], [12, 14]], 3); k.on(3, 8, (x, y) => x > 15 + (y - 14) * .1 && (x + y) % 5 < 2); k.on(3, 9, (x, y) => x < 14 - (y - 14) * .35 && (x * 2 + y) % 7 < 2);
  for (const [x0, y0, x1, y1, x2, y2] of [[14, 14, 11, 26, 6, 40], [15, 14, 16, 28, 20, 44], [16, 14, 22, 30, 27, 40], [14, 16, 13, 22, 14, 33]]) { k.line(x0, y0, x1, y1, 5, 1); k.line(x1, y1, x2, y2, 5, 1); k.line(x0, y0, x1, y1 - 4, 6); }
  k.ell(15, 10, 4.5, 5, 4); k.ell(15, 9, 3, 4, 5); k.ell(15, 9, 1.5, 3, 6); for (const [x, y] of [[9, 5], [21, 4], [6, 10], [24, 9], [12, 1], [18, 0], [4, 16], [26, 15], [10, 8], [20, 7]]) { k.set(x, y, 5); k.set(x, y + 1, 4); }
  k.ell(8, 4, 5, 2.5, 2, (x, y) => k.get(x, y) < 2); k.ell(23, 2, 6, 2.2, 2, (x, y) => k.get(x, y) < 2); k.ell(15, 1, 5, 1.5, 7, (x, y) => k.get(x, y) < 3); k.rect(0, 43, W, 2, 8); k.speck(8, 5, 8, 9, 43, 45); }]);
P.push(['Night express', ['#3A2A5E', '#5A3F86', '#C9A7EA', '#2B2B33', '#8E57C9', '#F2C230', '#F7F7F2', '#6F8A4A', '#4A5F33', '#D8434B'], k => {
  k.fill(0); k.streak(0, 1, 50, 2, 0, 24, 3, 9); k.speck([0, 1], 6, 16, 3, 0, 14); k.ell(24, 6, 3.4, 3.4, 5); k.poly([[0, 45], [0, 30], [10, 24], [30, 34], [30, 45]], 7); k.streak(7, 8, 40, 5, 26, 45, 2, 6);
  k.poly([[0, 22], [30, 30], [30, 33], [0, 25]], 3); for (let x = 2; x < W; x += 7) { const y = 25 + x * .27; k.rect(x, Math.round(y), 2, 20, 3); k.ell(x + 4.5, y + 7, 2.6, 5, 0, (xx, yy) => k.get(xx, yy) === 7 || k.get(xx, yy) === 8); }
  const car = (x, y, w, c) => { k.poly([[x, y], [x + w, y + w * .27], [x + w, y + w * .27 - 6], [x, y - 6]], c); for (let i = 1; i < w - 1; i += 3) k.rect(x + i, Math.round(y + i * .27) - 4, 2, 2, 5); };
  car(0, 22, 9, 4); car(10, 24.7, 8, 4); k.poly([[19, 27], [28, 29.5], [28, 22], [19, 20]], 9); k.rect(25, 17, 2, 6, 3); k.rect(20, 17, 3, 3, 9); k.set(28, 26, 5); k.line(19, 27, 28, 30, 3);
  for (const [x, y, r] of [[25, 13, 2.5], [21, 9, 3.2], [15, 6, 3.6], [8, 5, 4]]) k.ell(x, y, r * 1.3, r, 2); k.ell(12, 6, 3, 2, 6); }]);
P.push(['Rooftop moon', ['#F9D9A0', '#F6B26B', '#D8434B', '#2B2B33', '#F7F7F2', '#8E1F2B', '#5C3B5E', '#F28CB1', '#3F2A44', '#F2C230'], k => {
  k.fill(0); k.streak(0, 1, 70, 4, 0, 45, 3, 9); k.ell(13, 14, 10, 10, 2); k.ell(10, 11, 3, 2.4, 5); k.ell(17, 18, 2.2, 1.8, 5); k.set(15, 9, 5); k.speck([0, 1], 7, 26, 6, 0, 30);
  k.poly([[0, 34], [9, 28], [18, 34], [18, 45], [0, 45]], 6); k.poly([[14, 45], [14, 37], [22, 31], [30, 36], [30, 45]], 8); for (let y = 36; y < H; y += 3) k.streak([6, 8], 3, 8, y, y, y + 1, 3, 6); k.rect(4, 37, 3, 4, 9); k.rect(20, 39, 3, 4, 9); k.rect(25, 40, 2, 3, 9);
  const cat = (x, y, s, c) => { k.ell(x, y, 2.6, 3.4, c); k.ell(x + s * .5, y - 4.4, 2, 1.8, c); k.set(x + s * .5 - 2, y - 6.4, c); k.set(x + s * .5 + 1.4, y - 6.4, c); for (let t = 0; t < 12; t++) k.set(x - s * (2.6 + t * .35), y + 3 - Math.sin(t / 3.2) * 4, c); };
  cat(7, 26, 1, 3); cat(23, 28, -1, 4); k.set(7, 21, 9); k.set(8, 21, 9); for (const [x, y] of [[26, 4], [3, 5], [24, 12], [28, 20]]) { k.set(x, y, 7); k.set(x + 1, y, 7); k.set(x, y + 1, 2); } }]);
const out = P.map(([name, pal, draw]) => { const k = kit(); draw(k); const g = Array.from(k.g).join(''); if (pal.length > 10 || Math.max(...k.g) >= pal.length) throw new Error('palette ' + name); return { name, W, H, pal, g, orig: g, tiles: [], fails: 0 }; });
const dest = process.argv[2] || '/tmp/portraits2_try.json'; if (dest !== '/tmp/portraits2_try.json' && fs.existsSync(dest)) { console.log(dest, 'exists: not overwritten'); process.exit(0); }
fs.writeFileSync(dest, JSON.stringify(out)); console.log('portraits', out.length, '->', dest);
