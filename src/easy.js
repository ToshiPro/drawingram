// "Easy" painting book for beginner profiles (ids e<i>, APPEND ONLY once shipped): small pictures, 5×5 up to 10×15, 2 to 4 colours, never more.
// Hand-drawn 5×5 and 5×10 pictures below; the 10×10 and 10×15 levels reuse the drawings of the regular paintings (`orig`), cropped / cut to 4 colours.
// Every picture must be uniquely solvable by whole-line logic; one that is not is repaired with very few cell changes or dropped.
// node easy.js easy.json -> writes easy.json, once: it refuses to overwrite an existing file, because ids are positions in it (node easy.js alone writes a trial to /tmp)
const HC = require('./core.js'), fs = require('fs'), L = require('./frescoes4.js');
const C = { sky: '#BFE3F7', cream: '#FBF3DC', night: '#1E2A4A', mint: '#CFEFDD', rose: '#FBD9E2', sand: '#F3E2B3', white: '#F7F7F2', lilac: '#E3D9F5',
  red: '#D8434B', blue: '#3A7CC8', green: '#3FA65A', yellow: '#F2C230', orange: '#F08A2C', brown: '#8A5A3B', black: '#2B2B33', pink: '#F28CB1', purple: '#8E57C9', grey: '#8D929E', teal: '#2FA39B', navy: '#2E4A7A', leaf: '#6CBF4B', gold: '#E0A526' };
// [name, palette ('.', '#', 'o', '+'), rows]
const S55 = [
  ['Heart', ['rose', 'red'], '.#.#. ##### ##### .###. ..#..'], ['Cross', ['white', 'red'], '..#.. ..#.. ##### ..#.. ..#..'], ['Arrow up', ['cream', 'blue'], '..#.. .###. ##### ..#.. ..#..'],
  ['House', ['sky', 'brown'], '..#.. .###. ##### ##.## ##.##'], ['Tree', ['sky', 'green'], '.###. ##### ##### ..#.. ..#..'], ['Smile', ['yellow', 'black'], '.#.#. .#.#. ..... #...# .###.'],
  ['Diamond', ['night', 'teal'], '..#.. .###. ##### .###. ..#..'], ['Frame', ['cream', 'brown'], '##### #...# #...# #...# #####'], ['Mug', ['cream', 'blue'], '###.. ####. ###.# ####. ###..'],
  ['Boat', ['sky', 'navy'], '..#.. ..##. ..#.. ##### .###.'], ['Fish', ['sky', 'orange'], '..... #.##. ##### #.##. .....'], ['Flag', ['sky', 'red'], '####. ####. #.... #.... #....'],
  ['Star', ['night', 'yellow'], '..#.. ##### .###. ##.## #...#'], ['Moon', ['night', 'yellow'], '.###. ##... #.... ##... .###.'], ['Umbrella', ['sky', 'purple'], '.###. ##### ..#.. ..#.. .##..'],
  ['Apple', ['cream', 'red'], '..#.. .###. ##### ##### .#.#.'], ['Cat', ['rose', 'black'], '#...# ##### #.#.# ##### .###.'], ['Snowflake', ['navy', 'white'], '#.#.# .###. ##### .###. #.#.#'],
  ['Crown', ['purple', 'gold'], '..... #.#.# #.#.# ##### #####'], ['Note', ['cream', 'black'], '..##. ..#.# ..#.. ###.. ###..'], ['Anchor', ['sky', 'navy'], '..#.. .###. ..#.. #.#.# .###.'],
  ['Bolt', ['night', 'yellow'], '...#. ..#.. .###. ..#.. .#...'], ['Ghost', ['night', 'white'], '.###. #.#.# ##### ##### #.#.#'], ['Robot', ['mint', 'grey'], '##### #.#.# ##### .###. #.#.#'],
  ['Rocket', ['night', 'red'], '..#.. .###. .###. ##### #.#.#'], ['Candle', ['night', 'cream'], '..#.. ..... .###. .###. .###.'], ['Bell', ['cream', 'gold'], '..#.. .###. .###. ##### ..#..'],
  ['Stairs', ['cream', 'brown'], '#.... ##... ###.. ####. #####'], ['Hourglass', ['lilac', 'purple'], '##### .###. ..#.. .###. #####'], ['Arrow right', ['cream', 'green'], '..#.. ...#. ##### ...#. ..#..'],
  ['Arrow down', ['cream', 'orange'], '..#.. ..#.. ##### .###. ..#..'], ['Arrow left', ['cream', 'purple'], '..#.. .#... ##### .#... ..#..'], ['Window', ['sky', 'brown'], '##### #.#.# ##### #.#.# #####'],
  ['Cherries', ['cream', 'red'], '..##. .#.#. ##.## ##.## .....'], ['Butterfly', ['mint', 'purple'], '#...# ##.## ##### ##.## #...#'], ['Table', ['cream', 'brown'], '##### ##### .#.#. .#.#. .#.#.'],
  ['Chair', ['cream', 'brown'], '#.... #.... ####. #..#. #..#.'], ['Ladder', ['sky', 'brown'], '#...# ##### #...# ##### #...#'], ['Pyramid', ['sky', 'gold'], '..... ..#.. .###. ##### #####'],
  ['Cloud', ['sky', 'white'], '..... .##.. ####. ##### .....'], ['Goblet', ['lilac', 'gold'], '#...# #...# .###. ..#.. .###.'], ['Bottle', ['cream', 'green'], '..#.. ..#.. .###. .###. .###.'],
  ['Lamp', ['night', 'yellow'], '.###. ##### ..#.. ..#.. .###.'], ['Tent', ['sky', 'orange'], '..#.. .###. .#.#. ##.## ##.##'], ['Envelope', ['sky', 'white'], '##### ##.## #.#.# #...# #####'],
  ['Duck', ['sky', 'yellow'], '.##.. ###.. .#### .#### ..##.'], ['Pine', ['white', 'green'], '..#.. .###. .###. ##### ..#..'], ['Bowl', ['cream', 'blue'], '..... #...# ##### ##### .###.'],
  ['Hat', ['cream', 'black'], '..... .###. .###. .###. #####'], ['Shirt', ['cream', 'teal'], '##.## ##### .###. .###. .###.'], ['Castle', ['sky', 'grey'], '#.#.# ##### ##### ##.## ##.##'],
  ['Gift', ['rose', 'red'], '.#.#. ..#.. ##### ##### #####'], ['Leaf', ['cream', 'leaf'], '...## .###. ####. ###.. #....'], ['Hill', ['sky', 'green'], '..... ..... ..#.. .###. #####'],
  ['Door', ['cream', 'brown'], '.###. ##### ##### ###.# #####'], ['Wave', ['sky', 'blue'], '..... .#... ###.# ##### #####'], ['Rain', ['grey', 'blue'], '.#.#. #.#.. .#.#. #.#.. .#.#.'],
];
const S55B = [
  ['Tulip', ['cream', 'green', 'red'], '.o.o. .ooo. ..#.. .##.. ..#..'], ['Red apple', ['cream', 'green', 'red'], '..#.. .ooo. ooooo ooooo .ooo.'], ['Cottage', ['sky', 'brown', 'red'], '..o.. .ooo. ooooo .###. .#.#.'],
  ['Oak', ['sky', 'brown', 'green'], '.ooo. ooooo ooooo ..#.. ..#..'], ['Mushroom', ['mint', 'cream', 'red'], '.ooo. ooooo ..#.. ..#.. .###.'], ['Ice cream', ['sky', 'gold', 'pink'], '.ooo. .ooo. .###. ..#.. ..#..'],
  ['Lift-off', ['night', 'grey', 'orange'], '..#.. .###. .###. ##### .o.o.'], ['Flame', ['night', 'cream', 'orange'], '..o.. ..o.. .###. .###. .###.'], ['Sailboat', ['sky', 'brown', 'white'], '..o.. .oo.. ooo.. ##### .###.'],
  ['Cherry pair', ['cream', 'green', 'red'], '...#. ..#.. .#.#. oo.oo oo.oo'], ['Sunset', ['cream', 'blue', 'orange'], '.ooo. .ooo. ..... ##### #####'], ['Pennant', ['sky', 'brown', 'red'], '#ooo. #ooo. #.... #.... #....'],
  ['Fried egg', ['blue', 'white', 'yellow'], '.###. ##o## #ooo# ##o## .###.'], ['Target', ['cream', 'red', 'white'], '##### #ooo# #o#o# #ooo# #####'], ['Present', ['mint', 'red', 'yellow'], '.o.o. ..o.. ##### ##o## ##o##'],
  ['Carrot', ['cream', 'green', 'orange'], '...## ..o#. .oo.. oo... o....'], ['Duckling', ['sky', 'yellow', 'orange'], '.##.. o##.. .#### .#### ..##.'], ['Kitten', ['rose', 'grey', 'green'], '#...# ##### #o#o# ##### .###.'],
  ['Strawberry', ['cream', 'green', 'red'], '.#.#. ooooo ooooo .ooo. ..o..'], ['Melon', ['cream', 'green', 'red'], '##### ooooo ooooo .ooo. .....'], ['Lollipop', ['lilac', 'brown', 'pink'], '.ooo. .ooo. ..#.. ..#.. ..#..'],
  ['Parasol', ['sky', 'brown', 'red'], '.ooo. ooooo ..#.. ..#.. .##..'], ['Bee', ['sky', 'black', 'yellow'], '.###. ooooo ##### ooooo .###.'], ['Snowman', ['navy', 'white', 'leaf'], '.###. .###. ##### ##### ooooo'],
  ['Buoy', ['sky', 'red', 'white'], '..#.. .###. .ooo. .###. ooooo'], ['Volcano', ['night', 'brown', 'orange'], '..o.. .ooo. ..#.. .###. #####'], ['Planet', ['night', 'orange', 'yellow'], '.###. ##### ooooo ##### .###.'],
  ['Egg cup', ['cream', 'blue', 'white'], '.ooo. .ooo. ##### .###. .###.'], ['Burger', ['mint', 'gold', 'brown'], '.###. ##### ooooo ##### .###.'], ['Traffic cone', ['grey', 'orange', 'white'], '..#.. ..o.. .###. .ooo. #####'],
];
const S510 = [
  ['Fir', ['white', 'green', 'brown'], '..#.. ..#.. .###. .###. ##### ##### ##### ..o.. ..o.. ..o..'], ['Lighthouse', ['sky', 'red', 'white', 'grey'], '..o.. .###. .#o#. .###. .ooo. .###. .ooo. .###. ##### +++++'],
  ['Candle', ['night', 'cream', 'orange'], '..o.. .ooo. ..o.. ..#.. .###. .###. .###. .###. .###. #####'], ['Daisy', ['sky', 'green', 'pink'], '.ooo. ooooo .ooo. ..#.. ..#.. #.#.. .##.. ..#.# ..##. ..#..'],
  ['Cone', ['sky', 'gold', 'pink'], '.ooo. ooooo ooooo ##### ##### .###. .###. ..#.. ..#.. ..#..'], ['Popsicle', ['cream', 'teal', 'brown'], '.###. .###. .###. .###. .###. .###. ..o.. ..o.. ..o.. .....'],
  ['Carrot', ['cream', 'green', 'orange'], '.#.#. ..#.. .ooo. .ooo. .ooo. .ooo. ..o.. ..o.. ..o.. .....'], ['Bottle', ['cream', 'green', 'white'], '..#.. ..#.. ..#.. .###. .###. .ooo. .ooo. .###. .###. .###.'],
  ['Pencil', ['sky', 'black', 'yellow', 'pink'], '..#.. .###. .ooo. .ooo. .ooo. .ooo. .ooo. .+++. .+++. .....'], ['Giraffe', ['sky', 'gold'], '...## ...#. ...#. ...#. ..##. ####. ####. #..#. #..#. #..#.'],
  ['Balloon', ['sky', 'red', 'grey'], '.###. ##### ##### ##### .###. ..#.. ..o.. .o... ..o.. ...o.'], ['Sword', ['night', 'grey', 'gold'], '..#.. ..#.. ..#.. ..#.. ..#.. ..#.. ooooo ..o.. ..o.. ..o..'],
  ['Guitar', ['cream', 'black', 'brown'], '..#.. ..#.. ..#.. ..#.. .ooo. ooooo oo#oo ooooo ooooo .ooo.'], ['Lollipop', ['lilac', 'red', 'white', 'brown'], '.###. #ooo# #o#o# #ooo# .###. ..+.. ..+.. ..+.. ..+.. ..+..'],
  ['Cactus', ['sand', 'green', 'brown'], '..#.. ..#.. #.#.. #.#.# ###.# ..### ..#.. ..#.. ooooo .ooo.'], ['Penguin', ['sky', 'black', 'white', 'orange'], '.###. ##### #o#o# ##+## #ooo# #ooo# #ooo# #ooo# .###. .+.+.'],
  ['Robot', ['mint', 'grey', 'red'], '..#.. .###. #o#o# ##### .###. ##### #.#.# #.#.# .#.#. ##.##'], ['Rabbit', ['mint', 'white', 'pink'], '.#.#. .#.#. .#.#. .###. #o#o# ##### .###. ##### ##### .#.#.'],
  ['Floor lamp', ['night', 'yellow', 'grey'], '.###. ##### ##### ..o.. ..o.. ..o.. ..o.. ..o.. .ooo. ooooo'], ['Tower', ['sky', 'grey', 'night'], '#.#.# ##### .###. .#o#. .###. .###. .#o#. .###. ##### #####'],
  ['Toadstool', ['mint', 'cream', 'red'], '.ooo. ooooo o#o#o ooooo ..#.. ..#.. ..#.. ..#.. .###. .....'], ['Key', ['lilac', 'gold'], '.###. #...# #...# .###. ..#.. ..#.. ..##. ..#.. ..##. .....'],
  ['Snowman', ['navy', 'white', 'orange', 'black'], '.+++. .+++. .###. .#o#. .###. ##### ##o## ##### ##### .###.'], ['Hot-air balloon', ['sky', 'red', 'yellow', 'brown'], '.###. #o#o# #o#o# #o#o# .###. .#.#. .#.#. .+++. .+++. .....'],
  ['Wine glass', ['cream', 'grey', 'red'], '#...# #ooo# #ooo# .###. ..#.. ..#.. ..#.. ..#.. .###. .....'], ['Fork', ['cream', 'grey'], '#.#.# #.#.# ##### .###. ..#.. ..#.. ..#.. ..#.. ..#.. ..#..'],
  ['Owl', ['night', 'brown', 'yellow', 'orange'], '#...# ##### #o#o# ##### ##+## ##### #ooo# #ooo# ##### .#.#.'], ['Sitting cat', ['rose', 'black', 'green'], '#...# ##### #o#o# ##### .###. .###. ####. ####. ##### ....#'],
  ['Rocket', ['night', 'white', 'red', 'orange'], '..o.. .ooo. .###. .#o#. .###. .###. o###o o###o ..+.. .+.+.'], ['Sunflower', ['sky', 'yellow', 'brown', 'green'], '.###. #ooo# #ooo# #ooo# .###. ..+.. .++.. ..+.. ..++. ..+..'],
  ['Skyscraper', ['night', 'grey', 'yellow'], '..#.. ..#.. .###. .#o#. .###. .o#o. .###. .#o#. .###. #####'], ['Ice lolly', ['mint', 'red', 'white', 'brown'], '.###. .###. .ooo. .ooo. .###. .###. .ooo. ..+.. ..+.. ..+..'],
  ['Tree house', ['sky', 'green', 'brown', 'red'], '.###. ##### #+++# #+o+# ##### ..o.. ..o.. ..o.. ..o.. .ooo.'], ['Parrot', ['mint', 'red', 'yellow', 'blue'], '.###. ##o#. ###oo ###.. #+##. #++#. #++#. .+#.. .+... .+...'],
];
const CH = '.#o+';
const fromRows = ([name, pal, rows]) => { const R = rows.split(' '); return { name, W: R[0].length, H: R.length, pal: pal.map(c => C[c]), grid: R.join('').split('').map(ch => CH.indexOf(ch)) }; };
const MAXED = { '5x5': 1, '5x10': 2, '10x10': 3, '10x15': 5 };
function finish(p) { // -> record or null
  const cc = HC.compactColors(p.grid, p.pal.map((_, i) => i)); if (cc.k < 2 || cc.k > 4) return null; L.size(p.W, p.H);
  let g = cc.grid, res = L.solveF(g, cc.k), ed = 0;
  if (!res.solved) { let best = null; for (let s = 1; s <= 6; s++) { const rp = L.repair(cc.grid, cc.k, s * 7 + p.name.length); if (!rp) continue; const d = rp.g.filter((v, i) => v !== cc.grid[i]).length; if (!best || d < best.d) best = { g: rp.g, res: rp.res, d }; } if (!best || best.d > MAXED[p.W + 'x' + p.H]) return null; g = best.g; res = best.res; ed = best.d; }
  return { name: p.name, W: p.W, H: p.H, k: cc.k, pal: cc.pal.map(i => p.pal[i]), g: g.join(''), r: res.stats.rounds, ed };
}
const out = [], drop = [];
for (const s of [...S55, ...S55B, ...S510]) { const r = finish(fromRows(s)); if (r) out.push(r); else drop.push(s[0]); }
// 10×10 and 10×15 from the regular paintings' drawings
const SRC = [...JSON.parse(fs.readFileSync('paintings.json', 'utf8')), ...JSON.parse(fs.readFileSync('paintings_more.json', 'utf8'))].filter(p => p.W === 10 && p.H === 15);
for (const p of SRC) { const pal0 = p.pal0 || p.pal, src = p.orig.split('').map(Number);
  const full = finish({ name: p.name, W: 10, H: 15, pal: pal0, grid: L.reduceTile(src, pal0, 4) }); if (full) out.push(full); else drop.push(p.name + ' 10x15');
  // square crop: the 10 rows that hold most of the subject (cells that differ from the picture's main colour)
  const cnt = {}; for (const v of src) cnt[v] = (cnt[v] || 0) + 1; const bg = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; let by = 0, bs = -1;
  for (let y0 = 0; y0 <= 5; y0++) { let n = 0; for (let i = y0 * 10; i < y0 * 10 + 100; i++) if (src[i] !== bg) n++; if (n > bs) { bs = n; by = y0; } }
  const sq = finish({ name: p.name, W: 10, H: 10, pal: pal0, grid: L.reduceTile(src.slice(by * 10, by * 10 + 100), pal0, 4) }); if (sq) out.push(sq); else drop.push(p.name + ' 10x10');
}
const lvl = p => p.W * p.H * 10 + p.k; out.sort((a, b) => lvl(a) - lvl(b) || a.r - b.r);
const by = {}; for (const p of out) (by[`${p.W}x${p.H} k${p.k}`] ||= []).push(p.r); for (const [k, v] of Object.entries(by)) console.log(k.padEnd(10), String(v.length).padStart(3), 'depth', Math.min(...v) + '-' + Math.max(...v));
console.log('total', out.length, '| edited', out.filter(p => p.ed).length, '| dropped', drop.length + ':', drop.join(', '));
const dest = process.argv[2] || '/tmp/easy_try.json'; if (dest === 'easy.json' && fs.existsSync(dest) && process.argv[3] !== '--force') { console.log('easy.json exists: not overwritten (ids e<i> are positions in it). New pictures must be appended by hand or with a dedicated script.'); process.exit(0); }
fs.writeFileSync(dest, JSON.stringify(out.map(({ ed, ...p }) => p)));
