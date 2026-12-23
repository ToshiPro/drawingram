const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, hasTouch: false });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('file://' + require('path').join(__dirname, '../../index.html')); await pg.waitForTimeout(500); await pg.click('[data-g=draw]'); await pg.waitForTimeout(200); // the app opens on the game selection
  await pg.screenshot({ path: __dirname + '/shots/v3_home.png' });
  await pg.click('[data-m=grids]'); await pg.waitForTimeout(300); await pg.screenshot({ path: __dirname + '/shots/v3_grids.png' });
  // start a logic grid (no pack has hidden clues any more, so the hidden-clue tap below is skipped)
  await pg.evaluate(() => __cg.start(__cg.puzzleById('L-10s-0'))); await pg.waitForTimeout(300);
  const info = await pg.evaluate(() => { const G = __cg.G, V = __cg.V; return { cs: V.cs, ox: V.ox, oy: V.oy, W: G.P.W, H: G.P.H, k: G.P.k, rows: G.cl.rows.map(r => r.cnt) }; });
  console.log('cs', info.cs.toFixed(1), 'k', info.k);
  const box = await pg.locator('#cv').boundingBox();
  const cx = (c) => box.x + info.ox + (c + .5) * info.cs, cy = (r) => box.y + info.oy + (r + .5) * info.cs;
  // free diagonal stroke starting from the left margin edge
  await pg.mouse.move(box.x + 3, cy(0)); await pg.mouse.down();
  for (let s = 0; s <= 20; s++) await pg.mouse.move(box.x + 3 + (cx(5) - box.x - 3) * s / 20, cy(0) + (cy(4) - cy(0)) * s / 20);
  await pg.mouse.up();
  const painted = await pg.evaluate(() => [...__cg.G.B].map((v, i) => v >= 0 ? i : -1).filter(i => i >= 0));
  console.log('painted after edge diagonal', painted.length, painted.join(','));
  // tap a hidden clue: should not select
  const hid = info.rows.findIndex(r => r.some(v => v < 0));
  const cluePt = (o, i, x) => pg.evaluate(a => __cg.cluePos(...a), [o, i, x]);
  if (hid >= 0) { const x = info.rows[hid].findIndex(v => v < 0); const p = await cluePt('r', hid, x); await pg.evaluate(() => __cg.G.brush = 0); await pg.mouse.click(box.x + p.x, box.y + p.y); console.log('hidden clue tap -> brush', await pg.evaluate(() => __cg.G.brush), 'hidden color', x); }
  // tap a normal clue
  const r0 = info.rows[0], xn = r0.findIndex((v, x) => v > 0 && x !== 0); if (xn >= 0) { const p = await cluePt('r', 0, xn); await pg.mouse.click(box.x + p.x, box.y + p.y); console.log('clue tap -> brush', await pg.evaluate(() => __cg.G.brush), 'expected', xn); }
  await pg.waitForTimeout(100); await pg.screenshot({ path: __dirname + '/shots/v3_play.png' });
  // hypothesis
  await pg.click('#hypBtn'); await pg.evaluate(() => __cg.G.brush = 1);
  await pg.mouse.click(cx(8), cy(10)); await pg.mouse.click(cx(9), cy(10)); await pg.waitForTimeout(400); await pg.screenshot({ path: __dirname + '/shots/v3_hyp.png' });
  await pg.click('#hypBtn'); await pg.click('#hNo'); await pg.waitForTimeout(300); console.log('mark', await pg.evaluate(() => !!__cg.G.hypMark)); await pg.screenshot({ path: __dirname + '/shots/v3_rej.png' });
  await pg.waitForTimeout(3500); console.log('mark after 3.5s', await pg.evaluate(() => !!__cg.G.hypMark));
  // solve via sol and check win flow
  await pg.evaluate(() => { const G = __cg.G; for (let i = 0; i < G.B.length - 1; i++) G.B[i] = G.sol[i]; });
  const last = info.W * info.H - 1; const sv = await pg.evaluate(l => __cg.G.sol[l], last); await pg.evaluate(v => __cg.G.brush = v, sv); await pg.evaluate(l => __cg.G.B[l] = -1, last);
  await pg.mouse.click(cx(info.W - 1), cy(info.H - 1)); await pg.waitForTimeout(1600); await pg.screenshot({ path: __dirname + '/shots/v3_win.png' });
  await pg.click('#wBack'); await pg.waitForTimeout(500); await pg.screenshot({ path: __dirname + '/shots/v3_after.png' });
  console.log('next highlighted', await pg.evaluate(() => { const e = document.querySelector('.tile.next'); return e && e.dataset.id; }));
  // paintings + fresco
  await pg.click('[data-back]'); await pg.click('[data-back]'); await pg.click('[data-m=paint]'); await pg.waitForTimeout(300); await pg.screenshot({ path: __dirname + '/shots/v3_paint.png' });
  await pg.click('[data-back]'); await pg.click('[data-m=fresco]'); await pg.waitForTimeout(300); await pg.screenshot({ path: __dirname + '/shots/v3_fres.png' });
  await pg.click('#listBody .strip >> nth=0'); await pg.waitForTimeout(300); await pg.click('#listBody .tile >> nth=0'); await pg.waitForTimeout(300);
  const fb = await pg.locator('#frescoCv').boundingBox(); await pg.mouse.click(fb.x + 20, fb.y + 20); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const G = __cg.G; for (let i = 0; i < 30; i++) G.B[i] = G.sol[i]; }); await pg.click('#backBtn'); await pg.waitForTimeout(300); await pg.screenshot({ path: __dirname + '/shots/v3_fview.png' });
  await pg.click('[data-back]'); await pg.click('[data-back]'); await pg.click('[data-back]'); await pg.waitForTimeout(200); await pg.screenshot({ path: __dirname + '/shots/v3_home2.png' });
  // settings + profile
  await pg.click('#gearBtn'); await pg.waitForTimeout(300); await pg.screenshot({ path: __dirname + '/shots/v3_set.png' }); await pg.click('#setClose');
  await pg.click('#profBtn'); await pg.click('[data-pick="1"]'); await pg.click('#profClose'); await pg.waitForTimeout(200); await pg.screenshot({ path: __dirname + '/shots/v3_prof.png' });
  console.log('profile b done count', await pg.evaluate(() => Object.keys(__cg.S.done).length));
  console.log('errors', errs);
  await b.close();
})();
