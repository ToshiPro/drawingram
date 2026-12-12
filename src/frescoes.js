const HC = require('./core.js'); const scenes = require('./scenes.js'); const fs = require('fs');
const TW = 10, TH = 15, out = [];
for (const mk of scenes) {
  const { name, cv, pal } = mk(); const W = cv.W, H = cv.H, g = Array.from(cv.g), orig = g.slice();
  const tx = W / TW, ty = H / TH, tiles = []; let edits = 0, fails = 0;
  for (let j = 0; j < ty; j++) for (let i = 0; i < tx; i++) {
    const sub = []; for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) sub.push(g[(j * TH + y) * W + i * TW + x]);
    // at most 6 colors per grid: fold the rarest colors into their most common neighbour
    for (;;) { const cnt = {}; sub.forEach(v => cnt[v] = (cnt[v] || 0) + 1); const ks = Object.keys(cnt); if (ks.length <= 6) break;
      const rare = +ks.sort((a, b) => cnt[a] - cnt[b])[0];
      for (let n = 0; n < sub.length; n++) if (sub[n] === rare) { const x = n % TW, y = Math.floor(n / TW), nb = {}; for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < TW && yy < TH) { const v = sub[yy * TW + xx]; if (v !== rare) nb[v] = (nb[v] || 0) + 1; } } const best = Object.keys(nb).sort((a, b) => nb[b] - nb[a])[0]; sub[n] = best != null ? +best : +ks.find(k => +k !== rare); } }
    const cc = HC.compactColors(sub, pal.map((_, k) => k));
    let best = null;
    for (let seed = 1; seed <= 5 && (!best || best.edits > 1); seed++) { const r = cc.k === 1 ? { grid: cc.grid, edits: 0, rounds: 1 } : HC.repairPicture(cc.grid, TW, TH, cc.k, { seed, maxEdits: 14 }); if (r && (!best || r.edits < best.edits)) best = r; }
    if (!best) { fails++; tiles.push(null); continue; }
    edits += best.edits;
    best.grid.forEach((v, n) => { const y = Math.floor(n / TW), x = n % TW; g[(j * TH + y) * W + i * TW + x] = cc.pal[v]; });
    tiles.push({ k: cc.k, r: best.rounds });
  }
  console.log(name.padEnd(14), `${W}x${H}`, `${tx * ty} tiles`, 'edits', edits, 'fails', fails, 'k', tiles.map(t => t ? t.k : 'X').join(''), 'rounds', tiles.map(t => t ? t.r : 'X').join(','));
  out.push({ name, W, H, pal, g: g.join(''), orig: orig.join(''), tiles, fails });
}
fs.writeFileSync('frescoes.json', JSON.stringify(out));
