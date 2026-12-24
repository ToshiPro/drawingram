// Fourth batch of paintings (after paintings5.js, same rules): hand-drawn 15×15 and 15×20 pictures, 3 to 5 colours, big plain shapes.
// node paintings6.js                     -> trial: prints the table, writes /tmp/paintings_big2.json
// node paintings6.js paintings_big2.json -> writes the file once; it refuses to overwrite it: painting ids are positions (p<i>) across
//                                           paintings.json + paintings_more.json + paintings_big.json + paintings_big2.json. Add later pictures in a new file.
// Every picture must be uniquely solvable by whole-line logic; one that is not is repaired with very few cell changes or dropped.
// The pictures are in paintings6.txt: '== name | colours' then one line per row; '.' is the first colour of the palette, then '#', 'o', '+', '*'.
const HC = require('./core.js'), fs = require('fs'), L = require('./frescoes4.js');
const C = { sky: '#BFE3F7', cream: '#FBF3DC', night: '#1E2A4A', mint: '#CFEFDD', rose: '#FBD9E2', sand: '#F3E2B3', white: '#F7F7F2', lilac: '#E3D9F5', ice: '#D6ECF5', azure: '#8CC6EE', sea: '#2F6FB5', deep: '#16407A',
  red: '#D8434B', blue: '#3A7CC8', green: '#3FA65A', yellow: '#F2C230', orange: '#F08A2C', brown: '#8A5A3B', black: '#2B2B33', pink: '#F28CB1', purple: '#8E57C9', grey: '#8D929E', teal: '#2FA39B', navy: '#2E4A7A', leaf: '#6CBF4B', gold: '#E0A526', dusk: '#5B4B8A', stone: '#B9BEC8', terra: '#C8683C', forest: '#1F6B45' };
const PICS = []; for (const ln of fs.readFileSync(__dirname + '/paintings6.txt', 'utf8').split('\n')) { if (ln.startsWith('==')) { const [n, p] = ln.slice(2).split('|'); PICS.push([n.trim(), p.trim().split(/\s+/), []]); } else if (ln.trim()) PICS[PICS.length - 1][2].push(ln); }
const CH = '.#o+*', MAXED = { '15x15': 5, '15x20': 6 };
const out = [], drop = [];
for (const [name, pal, rows] of PICS) {
  const W = 15, H = rows.length; if (rows.some(r => r.length !== W) || (H !== 15 && H !== 20)) throw new Error(name + ': bad size ' + rows.map(r => r.length).join(','));
  const grid = rows.join('').split('').map(ch => { const v = CH.indexOf(ch); if (v < 0 || v >= pal.length) throw new Error(name + ': bad char ' + ch); return v; });
  if (pal.some(c => !C[c])) throw new Error(name + ': unknown colour');
  const cc = HC.compactColors(grid, pal.map((_, i) => i)); L.size(W, H);
  let g = cc.grid, res = L.solveF(g, cc.k), ed = 0;
  if (!res.solved) { let best = null; for (let s = 1; s <= 8; s++) { const rp = L.repair(cc.grid, cc.k, s * 11 + name.length); if (!rp) continue; const d = rp.g.filter((v, i) => v !== cc.grid[i]).length; if (!best || d < best.d) best = { g: rp.g, res: rp.res, d }; }
    if (!best || best.d > MAXED[W + 'x' + H]) { drop.push(name + ' (' + (best ? best.d + ' changes needed' : 'no repair') + ')'); continue; } g = best.g; res = best.res; ed = best.d; }
  out.push({ name, W, H, k: cc.k, pal: cc.pal.map(i => C[pal[i]]), g: Array.from(g).join(''), r: res.stats.rounds, ed });
}
for (const p of out) console.log((p.W + 'x' + p.H).padEnd(6), p.name.padEnd(16), 'colours', p.k, 'depth', String(p.r).padEnd(3), p.ed ? 'changed cells ' + p.ed : '');
console.log(out.length, 'pictures;', 'dropped:', drop.join(', ') || 'none');
const file = process.argv[2] || '/tmp/paintings_big2.json';
if (process.argv[2] && fs.existsSync(file)) { console.error(file + ' exists: ids are positions in it, it is not rewritten'); process.exit(1); }
fs.writeFileSync(file, JSON.stringify(out.map(({ ed, ...p }) => p)));
