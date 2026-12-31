// Builds the installed web app into the repo root: index.html, sw.js, manifest.webmanifest, version.json.
// Usage: cd src && node build.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), S = f => path.join(__dirname, f);
const J = f => fs.existsSync(S(f)) ? JSON.parse(fs.readFileSync(S(f), 'utf8')) : [];
const fails = require('./verify.js')(true); if (fails.length) { console.error('Content check failed:\n' + fails.join('\n')); process.exit(1); } // never ship a grid that breaks the content rules
for (const [f, a] of [['mines/check.js', ['4']], ['tubes/check.js', []], ['sudoku/check.js', ['--quick']]]) require('child_process').execFileSync('node', [S(f), ...a]); // the newer games' content: throws on a broken level
const core = fs.readFileSync(S('core.js'), 'utf8'); if (core.includes('</script')) throw new Error('core.js must not contain </script');
const strip = a => a.map(({ orig, pal0, ...x }) => x);
const packs = J('packs4.json');
const paint = strip([...J('paintings.json'), ...J('paintings_more.json'), ...J('paintings_big.json'), ...J('paintings_big2.json')]).filter(p => p.k <= 6);
const fres = strip([...J('frescoes.json'), ...J('frescoes_more.json'), ...J('frescoes_wide.json'), ...J('frescoes_portrait.json'), ...J('frescoes_wide2.json'), ...J('frescoes_portrait2.json')].filter(f => f.tiles && f.tiles.length).filter(f => !f.fails && f.tiles.every(t => t.k <= 6))); // a file whose sections are not built yet (tiles empty) is left out; it must be the last one, ids are positions
const CL = J('changelog.json');
const now = new Date(Date.now() - 5 * 3600e3); // Montreal time (EST)
const VER = { v: CL[0].v, d: now.toISOString().slice(5, 16).replace('T', ' '), b: Date.now().toString(36) };
// newer games: suite.html (markup and styles), suite.js (shared), one file per game, in this order; tubes/engine.js is the Color Sort engine
const T = f => fs.readFileSync(S(f), 'utf8'), SUITE = ['suite.js', 'sort.js', 'sudoku.js', 'mines.js', 'merge.js', 'ludo.js', 'goldcard.js'].filter(f => fs.existsSync(S(f))).map(T).join('\n'); if (SUITE.includes('</script')) throw new Error('suite files must not contain </script');
const html = T('game3.tpl.html').replace('<!--SUITE-->', () => T('suite.html') + (fs.existsSync(S('merge.html')) ? T('merge.html') : '') + T('ludo.html') + T('mines.html')).replace('/*SUITEJS*/', () => SUITE).replace('/*TUBECORE*/', () => T('tubes/engine.js')).replace('/*MINESCORE*/', () => T('mines/engine.js')).replace('/*LUDOCORE*/', () => T('ludo/engine.js')).replace('/*MERGECORE*/', () => T('merge/engine.js')).replace('/*TUBES*/', () => JSON.stringify(J('tubes.json').map(p => ({ ...p, items: p.items.map(({ sol, ...l }) => l) })))).replace('/*SUDOKU*/', () => fs.existsSync(S('sudoku.js')) ? JSON.stringify(J('sudoku.json').map(s => ({ ...s, items: s.items.map(({ o, h, n, ...p }) => p) }))) : '[]')
  .replace('/*CORE*/', () => core).replace('/*PACKS*/', () => JSON.stringify(packs)).replace('/*PAINTINGS*/', () => JSON.stringify(paint)).replace('/*FRESCOES*/', () => JSON.stringify(fres)).replace('/*EASY*/', () => JSON.stringify(J('easy.json'))).replace('/*LAB*/', () => '[]') // the Solver test section was removed in 0.11.1 (owner's request); lab.json stays in the repo as the solver's test set, it is no longer shipped
  .replace('/*FONTS*/', () => [['Nunito', '200 1000', 'fonts/nunito-latin-wght-normal.woff2'], ['Oswald', '600', 'fonts/oswald-latin-600-normal.woff2']].map(([n, w, f]) => `@font-face{font-family:"${n}";font-weight:${w};font-style:normal;font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(S(f)).toString('base64')}) format("woff2")}`).join('\n')) // both fonts are in the page (OFL, latin): no request to a font server, so the first launch and every launch offline look the same
  .replace('/*CHANGELOG*/', () => JSON.stringify(CL)).replace('/*VER*/', () => JSON.stringify(VER))
  .replace('<!--PWA-->', '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png?v=3"><link rel="icon" href="icon-192.png?v=3">')
  .replace('/*SW*/', "initUpdate(); if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});");
for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) if (!/json/.test(m[1])) new (require('vm').Script)(m[2], { filename: 'index.html script' }); // a syntax error stops the build: one would leave the whole app dead
fs.writeFileSync(path.join(ROOT, 'index.html'), html);
// Golden Pixel is a page of its own (heavy map, WebGL): gold/page.html + rules.js + sound.js + render.js + main.js -> gold.html; its engine and maps are in ../gold
const GP = ['gold/rules.js', 'gold/sound.js', 'gold/render.js', 'gold/main.js'].map(T); if (GP.join('').includes('</script')) throw new Error('gold files must not contain </script');
const gold = T('gold/page.html').replace('/*FONT*/', () => fs.readFileSync(S('gold/font/jersey-10-latin-400-normal.woff2')).toString('base64')).replace('/*DIGITS*/', () => fs.readFileSync(S('gold/font/digits.woff2')).toString('base64')).replace('/*RULES*/', () => T('gold/maps.js') + '\n' + T('gold/icons.js') + GP[0] + '\n' + GP[1]).replace('/*RENDER*/', () => GP[2]).replace('/*MAIN*/', () => GP[3].replace('/*BUILD*/', VER.v) + '\nhome();'); for (const m of gold.matchAll(/<script>([\s\S]*?)<\/script>/g)) new (require('vm').Script)(m[1], { filename: 'gold.html script' });
fs.writeFileSync(path.join(ROOT, 'gold.html'), gold);
fs.writeFileSync(path.join(ROOT, 'sw.js'), fs.readFileSync(S('sw.tpl.js'), 'utf8').replace(/const C = 'drawingram-[^']*', V = '';/, `const C = 'drawingram-${VER.b}', V = '${VER.v}';`));
fs.writeFileSync(path.join(ROOT, 'version.json'), JSON.stringify(VER));
console.log('built v' + VER.v, 'packs', packs.length, 'grids', packs.reduce((a, p) => a + p.items.length, 0), 'paintings', paint.length, 'frescoes', fres.length);
