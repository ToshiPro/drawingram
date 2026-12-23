// A bot plays the Merge game from start to the last building, to measure length, coins and how full the board gets. node sim.js [games]
const ME = require('./engine.js'); const N = +process.argv[2] || 4;
function need(s) { // items still to make, one entry each; recipes are split into their two halves
  const have = {}; for (const x of [...s.b, ...s.bag]) if (x) have[x] = (have[x] || 0) + 1; const out = [], add = it => { if (have[it] > 0) { have[it]--; return; } if (it[0] === 'R') { add(ME.REC[+it.slice(1)][2]); add(ME.REC[+it.slice(1)][3]); } else out.push(it); }; const L = [...s.ord.map(o => o.it), ...ME.needs(s).filter((_, k) => !s.given[k]).map(n => [n])].sort((a, b) => a.reduce((q, i) => q + ME.effort(s, i), 0) - b.reduce((q, i) => q + ME.effort(s, i), 0)); L.forEach(l => l.forEach(add)); return out; }
function play(seed) { const s = ME.start(seed); let acts = 0, stuck = 0, log = [], last = 0, full = 0, tight = 0, nt = 0;
  const keep = () => { const w = {}; for (const [k, v] of Object.entries(ME.wants(s))) { w[k] = (w[k] || 0) + v; if (k[0] === 'R') for (const q of [2, 3]) { const h = ME.REC[+k.slice(1)][q]; w[h] = (w[h] || 0) + v; } } return w; };
  while (s.proj < ME.PROJ.length && acts < 400000) { let did = false;
    for (let k = 0; k < s.ord.length; k++) if (ME.deliver(s, k)) { acts++; did = true; } ME.needs(s).forEach((_, k) => { if (ME.give(s, k) != null) { acts++; did = true; } });
    if (ME.build(s)) { log.push([s.proj, acts - last, Object.values(s.gen).join('')]); last = acts; did = true; }
    // upgrades: keep the price of the building aside once its items are in
    const F = ME.fams(s).sort((a, b) => ME.upCost(s, a) - ME.upCost(s, b)); if (!ME.needs(s).every((_, k) => s.given[k]) && ME.upgrade(s, F[0])) { acts++; did = true; }
    const w = keep(), at = {}; s.b.forEach((x, i) => { if (x) (at[x] ||= []).push(i); });
    for (const x in at) if (x === 'X' && ME.free(s).length > 2) { ME.crate(s, at[x][0]); acts++; did = true; break; }
    if (!did) for (const [n] of Object.entries(w)) if (n[0] === 'R') { const [, , a, b] = ME.REC[+n.slice(1)]; if (at[a] && at[b] && !at[n]) { ME.move(s, at[a][0], at[b][0]); acts++; did = true; break; } }
    if (!did) for (const x of Object.keys(at).sort((a, b) => ME.isFam(a) && ME.isFam(b) ? ME.tier(a) - ME.tier(b) : 0)) if (ME.isFam(x) && ME.tier(x) < ME.MAX && at[x].length - (w[x] || 0) >= 2) { ME.move(s, at[x][0], at[x][1]); acts++; did = true; break; }
    if (!did && at['*']) { const c = Object.keys(at).filter(x => ME.isFam(x) && ME.tier(x) < 8 && !w[x]).sort((a, b) => ME.tier(b) - ME.tier(a))[0]; if (c) { ME.move(s, at['*'][0], at[c][0]); acts++; did = true; } }
    if (did) continue; const fr = ME.free(s).length; nt++; if (fr < 5) tight++; if (!fr) { full++; const cand = s.b.map((x, i) => [x, i]).filter(([x]) => x && !w[x]).sort((a, b) => ME.value(a[0]) - ME.value(b[0]))[0] || s.b.map((x, i) => [x, i]).filter(([x]) => x)[0]; ME.sellAt(s, cand[1]); acts++; continue; }
    const nd = need(s); if (!nd.length) { ME.tap(s, ME.fams(s)[Math.floor(Math.random() * ME.fams(s).length)]); acts++; stuck++; continue; } ME.tap(s, nd[0][0]); acts++; }
  return { s, acts, full, log, stuck, tight: tight / nt }; }
for (let g = 1; g <= N; g++) { const R = play(g * 7919); console.log(`game ${g}: buildings ${R.s.proj}/24, actions ${R.acts} (${(R.acts / 3600 / 1.1).toFixed(1)} h at 1.1 per second), taps ${R.s.st.taps}, orders ${R.s.st.orders}, fresh ${(100 * R.s.st.fresh / R.s.st.orders).toFixed(0)}%, sold ${R.s.st.sold}, board full ${R.full}×, under 5 free cells ${(100 * R.tight).toFixed(0)}%, coins left ${R.s.coins}`); if (g === 1) console.log(R.log.map(l => l.join(':')).join('  ')); }
