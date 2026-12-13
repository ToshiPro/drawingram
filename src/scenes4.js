// 40 more classic frescoes (100×60 = 10 × 4 sections), composed from parts: a sky, a far layer, a middle layer, a ground and a few extras.
// Palette slots (10 at most): 0-1 sky, 2 light (clouds, snow, stars, sails), 3-4 far land, 5 vegetation / shade, 6 ground, 7-8 water, 9 accent.
// node scenes4.js [out.json]  (default /tmp/scenes4_try.json; pass frescoes_wide2.json once, then never again: fresco ids are positions)
const HC = require('./core.js'), fs = require('fs'), { canvas, set, get, bands, disc, ridge, rect, pine, blob, streaks, cloud, bird, line, speckle, roof, ellipse, waves, house, palm, tower, star4 } = require('./scenes3.js').H;
const SKY = { day: ['#BFE3F7', '#93C7EC', '#FFFFFF'], sunset: ['#F6B26B', '#E8735A', '#FCE7A8'], dusk: ['#E58A7A', '#5C4B8A', '#F9D9A0'], night: ['#22325E', '#14213D', '#F3E9B5'], dawn: ['#F8D5C0', '#F2A6A0', '#FFFFFF'], storm: ['#8A94A3', '#5A6474', '#E3E8EE'], polar: ['#1B2A4E', '#2EC4A0', '#EAF6FF'] };
const LAND = { rock: ['#8189A3', '#4C5778'], dusk: ['#7A4E6E', '#4A2F52'], night: ['#4E4878', '#2B2548'], red: ['#C9683F', '#8E3F2C'], ice: ['#DCE9F5', '#9DB7D4'], green: ['#5FA05A', '#2E6B4E'] };
const GROUND = { meadow: ['#2E6B4E', '#7DBE6A'], sand: ['#C98F4A', '#EBC57A'], snow: ['#B8C7DA', '#EEF3F8'], dark: ['#1E3A2F', '#2F5A45'], field: ['#C9A23C', '#8DB255'], savanna: ['#A66B2E', '#D9A441'] };
const WATER = { blue: ['#2F6FA8', '#74B2DE'], warm: ['#A8506A', '#F0A070'], night: ['#0F3B4A', '#2A7480'], teal: ['#1F8A8A', '#6FD0C6'], grey: ['#3F5870', '#7D97AD'] };
const ACC = { brown: '#8A5A3C', red: '#D8434B', yellow: '#F2C230', orange: '#F08A2C', white: '#F7F7F2', black: '#2B2B33', pink: '#F28CB1', purple: '#8E57C9', green: '#3FA65A' };
// [name, sky, land, ground, water, accent, far, mid[], ground type, extras[]]
const R = [
  ['Fishing village', 'day', 'green', 'meadow', 'blue', 'red', 'hills', ['village'], 'water', ['boats', 'birds']],
  ['Dunes at dusk', 'sunset', 'red', 'sand', 'warm', 'green', 'dunes', ['cacti'], 'sand', ['sun', 'birds']],
  ['Lighthouse point', 'day', 'rock', 'meadow', 'blue', 'red', 'none', ['cliff', 'lighthouse'], 'water', ['boats', 'birds']],
  ['Harbor lights', 'night', 'night', 'dark', 'night', 'yellow', 'skyline', [], 'water', ['moon', 'boats']],
  ['Mountain pass', 'dawn', 'rock', 'meadow', 'blue', 'brown', 'mountains', ['forest'], 'meadow', ['birds', 'cabin']],
  ['Balloon meadow', 'day', 'green', 'meadow', 'blue', 'red', 'hills', ['trees'], 'meadow', ['balloons']],
  ['Windmill fields', 'day', 'green', 'field', 'blue', 'brown', 'hills', ['windmills'], 'fields', ['birds']],
  ['Castle hill', 'sunset', 'dusk', 'dark', 'warm', 'yellow', 'hills', ['castle'], 'meadow', ['sun', 'birds']],
  ['Palm beach', 'day', 'green', 'sand', 'teal', 'brown', 'islands', ['palms'], 'beach', ['boats', 'birds']],
  ['Frozen lake', 'dawn', 'ice', 'snow', 'grey', 'brown', 'mountains', ['forest'], 'water', ['cabin']],
  ['River city', 'sunset', 'dusk', 'dark', 'warm', 'yellow', 'skyline', ['bridge'], 'water', ['sun']],
  ['Night camp', 'night', 'night', 'dark', 'night', 'orange', 'mountains', ['forest', 'tents'], 'meadow', ['moon']],
  ['Volcano island', 'sunset', 'dusk', 'dark', 'warm', 'orange', 'volcano', ['palms'], 'water', ['birds']],
  ['Red canyon', 'day', 'red', 'sand', 'teal', 'green', 'mesas', ['cacti'], 'river', ['birds']],
  ['Vineyard', 'day', 'green', 'field', 'blue', 'purple', 'hills', ['village'], 'fields', ['birds']],
  ['Polar lights', 'polar', 'night', 'snow', 'night', 'yellow', 'mountains', ['igloos'], 'snow', []],
  ['Storm at sea', 'storm', 'rock', 'dark', 'grey', 'brown', 'none', ['cliff'], 'water', ['ship', 'bolt']],
  ['Pyramids', 'sunset', 'red', 'sand', 'warm', 'green', 'pyramids', ['palms'], 'sand', ['sun']],
  ['Savanna', 'sunset', 'dusk', 'savanna', 'warm', 'black', 'hills', ['acacias'], 'meadow', ['sun', 'birds']],
  ['Pine lake', 'day', 'rock', 'meadow', 'blue', 'brown', 'mountains', ['forest'], 'water', ['boats', 'cabin']],
  ['Snow village', 'night', 'night', 'snow', 'night', 'yellow', 'hills', ['village', 'forest'], 'snow', ['moon']],
  ['Island chain', 'day', 'green', 'sand', 'teal', 'white', 'islands', [], 'water', ['boats', 'birds']],
  ['Moonlit desert', 'night', 'night', 'sand', 'night', 'green', 'dunes', ['cacti'], 'sand', ['moon']],
  ['Harvest', 'sunset', 'dusk', 'field', 'warm', 'red', 'hills', ['barn', 'windmills'], 'fields', ['sun']],
  ['Regatta', 'day', 'green', 'meadow', 'blue', 'red', 'hills', [], 'water', ['boats', 'boats2', 'birds']],
  ['Ski slopes', 'day', 'ice', 'snow', 'blue', 'red', 'mountains', ['forest', 'village'], 'snow', ['birds']],
  ['Stone bridge', 'dawn', 'green', 'meadow', 'blue', 'brown', 'hills', ['bridge', 'trees'], 'river', ['birds']],
  ['Oasis', 'day', 'red', 'sand', 'teal', 'green', 'dunes', ['palms'], 'pond', ['birds']],
  ['Flower valley', 'day', 'rock', 'meadow', 'blue', 'pink', 'mountains', ['trees'], 'flowers', ['birds']],
  ['Iceberg bay', 'dawn', 'ice', 'snow', 'grey', 'red', 'icebergs', [], 'water', ['ship', 'birds']],
  ['Launch night', 'night', 'night', 'dark', 'night', 'orange', 'hills', ['rocket'], 'meadow', ['moon']],
  ['Farm morning', 'dawn', 'green', 'field', 'blue', 'red', 'hills', ['barn', 'trees'], 'fields', ['birds']],
  ['Kite beach', 'day', 'green', 'sand', 'teal', 'red', 'none', ['palms'], 'beach', ['kites', 'boats']],
  ['Autumn hills', 'dusk', 'red', 'savanna', 'warm', 'yellow', 'hills', ['trees', 'cabin2'], 'meadow', ['birds']],
  ['Lagoon', 'dawn', 'green', 'sand', 'teal', 'brown', 'islands', ['palms'], 'pond', ['birds']],
  ['Twin peaks', 'dusk', 'dusk', 'dark', 'warm', 'yellow', 'mountains', ['forest'], 'water', ['sun']],
  ['Old town', 'dawn', 'rock', 'meadow', 'blue', 'red', 'hills', ['village', 'castle'], 'meadow', ['birds']],
  ['Northern port', 'storm', 'ice', 'snow', 'grey', 'red', 'mountains', ['village'], 'water', ['ship']],
  ['Bamboo coast', 'sunset', 'green', 'meadow', 'warm', 'brown', 'islands', ['trees'], 'water', ['sun', 'boats']],
  ['Starry plain', 'night', 'night', 'dark', 'night', 'yellow', 'none', ['trees', 'windmills'], 'flowers', ['moon']],
];
function build([name, sky, land, ground, water, acc, far, mid, gt, extra], n) {
  const pal = [...SKY[sky], ...LAND[land], ...GROUND[ground], ...WATER[water], ACC[acc]], cv = canvas(100, 60, 0), s = 900 + n * 53, rnd = HC.mulberry32(s), has = k => extra.includes(k), M = k => mid.includes(k), night = sky === 'night' || sky === 'polar';
  // ---- sky
  bands(cv, 0, 34, sky === 'polar' ? [0, 0, 0, 0] : [1, 1, 0, 0], s, 3); streaks(cv, 1, 0, 50, 3, 9, s + 1, 0, 16); streaks(cv, 0, 1, 50, 3, 8, s + 2, 14, 34);
  if (sky === 'polar') { for (let x = 0; x < 100; x++) { const y = 9 + Math.round(5 * Math.sin(x / 9) + 3 * Math.sin(x / 4 + 1)); for (let k = 0; k < 4 + (x * 7) % 5; k++) set(cv, x, y + k, 1); } }
  // every scene of a kind gets its own sky: v counts the earlier scenes with the same kind of sky
  const v = R.slice(0, n).filter(r => (r[1] === 'night') === (sky === 'night') && (['sunset', 'dusk'].includes(r[1])) === (['sunset', 'dusk'].includes(sky)) && (r[1] === 'polar') === (sky === 'polar')).length;
  const stars = (cnt, big) => { speckle(cv, [0, 1], 2, cnt, s + 3, 0, 30); for (let k = 0; k < big; k++) star4(cv, 6 + Math.floor(rnd() * 88), 3 + Math.floor(rnd() * 18), 2); };
  const crescent = (x, y, r, dir) => { const bgc = get(cv, x, Math.max(0, y - r - 2)); disc(cv, x, y, r, 2); disc(cv, x + dir * r * .5, y - r * .3, r * .8, bgc); };
  if (sky === 'polar') stars(50, 4);
  if (sky === 'night') [
    () => { stars(60, 5); crescent(80, 9, 5, 1); },                                                             // crescent, upper right
    () => { stars(25, 2); disc(cv, 24, 22, 9, 2); for (const [x, y] of [[21, 19], [27, 24], [23, 26]]) disc(cv, x, y, 1.6, 0); }, // big full moon, low on the left
    () => { for (let x = 0; x < 100; x++) { const y = 26 - x * .22 + 3 * Math.sin(x / 11); for (let k = -4; k <= 4; k++) if (rnd() < .5 - Math.abs(k) * .09) set(cv, x, y + k, k % 2 ? 2 : 0); } stars(45, 3); line(cv, 70, 4, 82, 9, 2); }, // milky way, shooting star, no moon
    () => { stars(40, 3); disc(cv, 14, 8, 4, 2); rect(cv, 14, 4, 5, 9, get(cv, 30, 2)); for (const [x, y, w] of [[30, 6, 22], [58, 12, 26], [8, 17, 18], [70, 20, 24]]) { rect(cv, x + 2, y, w - 4, 1, 0); rect(cv, x, y + 1, w, 1, 0); } },   // half moon on the left, long night clouds
    () => { stars(30, 0); crescent(50, 7, 4, -1); for (const [x, y] of [[12, 16], [17, 13], [23, 14], [28, 17], [34, 16], [35, 21], [29, 22]]) star4(cv, x, y, 2); for (const [a, b, c, d] of [[12, 16, 17, 13], [17, 13, 23, 14], [23, 14, 28, 17], [28, 17, 34, 16], [34, 16, 35, 21], [35, 21, 29, 22], [29, 22, 28, 17]]) if (rnd() < 2) line(cv, a, b, c, d, 0); for (const [x, y] of [[12, 16], [17, 13], [23, 14], [28, 17], [34, 16], [35, 21], [29, 22]]) set(cv, x, y, 2); }, // a constellation, small crescent
    () => { stars(70, 8); disc(cv, 62, 12, 7, 2); for (const y of [9, 13, 16]) rect(cv, 50 + (y * 3) % 7, y, 22, 1, 0); },   // full moon behind thin clouds, many stars
    () => { stars(90, 10); line(cv, 20, 3, 34, 10, 2); line(cv, 60, 6, 70, 11, 2); },                           // no moon, two shooting stars
  ][v % 7]();
  if (sky === 'sunset' || sky === 'dusk') [
    () => { disc(cv, 30, 24, 7, 2); },                                                    // sun on the left
    () => { disc(cv, 50, 40, 15, 2); },                                                   // huge sun half below the horizon
    () => { disc(cv, 78, 12, 4, 2); for (const [x, y, w] of [[8, 20, 40], [30, 25, 50], [4, 29, 30]]) rect(cv, x, y, w, 1, 2); },   // small high sun, long light bars
    () => { for (let k = 0; k < 9; k++) rect(cv, Math.floor(rnd() * 70), 6 + k * 3, 18 + Math.floor(rnd() * 26), 1 + (k % 2), k % 3 ? 2 : 1); }, // no sun, layered cloud bars
    () => { disc(cv, 70, 27, 8, 2); rect(cv, 60, 26, 22, 1, 1); rect(cv, 63, 30, 16, 1, 1); },     // sun on the right, crossed by two bars
    () => { disc(cv, 16, 14, 5, 2); },
    () => { disc(cv, 50, 20, 10, 2); disc(cv, 50, 20, 6, 0); disc(cv, 50, 20, 3, 2); },            // ringed sun
    () => { disc(cv, 86, 30, 9, 2); },
    () => { disc(cv, 40, 33, 6, 2); for (let k = 0; k < 6; k++) rect(cv, 10 + k * 14, 8 + (k * 5) % 9, 9, 1, 2); },
    () => { disc(cv, 60, 16, 6, 2); },
  ][v % 10]();
  if (!night && sky !== 'sunset' && sky !== 'dusk') { const kind = sky === 'storm' ? 3 : v % 5;
    if (kind === 0) for (let k = 0; k < 8; k++) cloud(cv, Math.floor(rnd() * 90), 1 + Math.floor(rnd() * 16), 7 + Math.floor(rnd() * 9), 2, null);              // small flat clouds
    if (kind === 1) for (const [x, y, r] of [[18, 12, 6], [26, 14, 5], [11, 15, 4], [70, 8, 7], [80, 11, 5], [62, 12, 4]]) { ellipse(cv, x, y, r * 1.5, r, 2); rect(cv, x - r * 1.5, y + r * .5, r * 3, r, get(cv, x, y + r + 3)); } // two big cumulus
    if (kind === 2) { disc(cv, 82, 10, 6, 2); for (let k = 0; k < 4; k++) cloud(cv, Math.floor(rnd() * 60), 3 + Math.floor(rnd() * 14), 8 + Math.floor(rnd() * 8), 2, null); }   // pale sun, few clouds
    if (kind === 3) for (let k = 0; k < 12; k++) cloud(cv, Math.floor(rnd() * 90), 1 + Math.floor(rnd() * 18), 9 + Math.floor(rnd() * 12), 2, sky === 'storm' ? 1 : null);       // heavy cover
    if (kind === 4) for (let k = 0; k < 14; k++) rect(cv, Math.floor(rnd() * 80), 2 + Math.floor(rnd() * 20), 10 + Math.floor(rnd() * 16), 1, 2); }                        // cirrus streaks
  if (has('bolt')) { line(cv, 62, 12, 58, 20, 2); line(cv, 58, 20, 63, 20, 2); line(cv, 63, 20, 57, 31, 2); }
  // ---- far layer (colours 3-4)
  let hz = 40; // horizon / ground line
  if (far === 'mountains') { const t = ridge(cv, 36, 28, 15, 3, s + 5, 46); streaks(cv, 3, 4, 150, 2, 6, s + 6, 10, 44); if (land === 'ice' || land === 'rock' || sky === 'polar') for (let x = 0; x < 100; x++) if (t[x] < 24) for (let y = t[x]; y < t[x] + 2 + (x * 7) % 3 + (24 - t[x]) / 3; y++) set(cv, x, y, 2); ridge(cv, 40, 9, 9, 4, s + 7, 46); streaks(cv, 4, 3, 50, 2, 5, s + 8, 32, 44); }
  if (far === 'hills') { ridge(cv, 38, 12, 22, 3, s + 5, 46); streaks(cv, 3, 4, 90, 2, 7, s + 6, 24, 44); ridge(cv, 41, 7, 14, 4, s + 7, 46); streaks(cv, 4, 3, 40, 2, 5, s + 8, 34, 44); }
  if (far === 'dunes') { ridge(cv, 38, 10, 30, 3, s + 5, 46); ridge(cv, 41, 8, 20, 4, s + 7, 46); streaks(cv, 3, 4, 60, 3, 9, s + 6, 28, 41); }
  if (far === 'mesas') { for (const [x, w, h] of [[2, 20, 20], [28, 12, 14], [46, 24, 24], [76, 10, 12], [88, 14, 18]]) { rect(cv, x, 42 - h, w, h + 4, 3); rect(cv, x + 2, 42 - h - 1, w - 4, 1, 3); rect(cv, x + w - 4, 42 - h, 4, h + 4, 4); } streaks(cv, 3, 4, 120, 3, 8, s + 6, 16, 44); }
  if (far === 'skyline') { let x = 0; while (x < 100) { const w = 4 + Math.floor(rnd() * 6), h = 8 + Math.floor(rnd() * 22); rect(cv, x, 42 - h, w, h + 2, (x >> 2) % 2 ? 3 : 4); for (let yy = 44 - h; yy < 41; yy += 2) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (rnd() < (night ? .55 : .3)) set(cv, xx, yy, night ? 9 : 2); x += w + (rnd() < .3 ? 1 : 0); } }
  if (far === 'volcano') { for (let k = 0; k < 30; k++) rect(cv, 50 - 6 - k * 1.3, 12 + k, 12 + k * 2.6, 1, k % 5 === 4 ? 4 : 3); rect(cv, 45, 10, 10, 2, 4); for (const [x0, y0, x1, y1] of [[49, 12, 44, 26], [51, 12, 56, 22], [50, 12, 50, 18]]) line(cv, x0, y0, x1, y1, 9); blob(cv, 50, 6, 9, 3, 2, s); blob(cv, 60, 3, 6, 2, 2, s + 1); }
  if (far === 'islands') { for (const [x, w] of [[8, 18], [38, 12], [62, 22], [90, 10]]) for (let k = 0; k < w / 3; k++) rect(cv, x + k, 40 - k, w - 2 * k, 1, k > 1 ? 3 : 4); }
  if (far === 'icebergs') { for (const [x, w, h] of [[6, 16, 14], [34, 10, 8], [56, 20, 18], [84, 12, 10]]) { for (let k = 0; k < h; k++) rect(cv, x + Math.floor(k / 3), 40 - k, w - Math.floor(k * .7), 1, 3); rect(cv, x + w - 4, 40 - h + 4, 3, h - 4, 4); } }
  if (far === 'pyramids') { for (const [cx, h, c] of [[28, 24, 3], [58, 30, 3], [84, 16, 3]]) for (let k = 0; k < h; k++) { rect(cv, cx - k, 42 - h + k, 2 * k + 1, 1, c); rect(cv, cx + Math.floor(k / 3), 42 - h + k, k - Math.floor(k / 3) + 1, 1, 4); } }
  // ---- ground (5-6) and water (7-8)
  const wet = gt === 'water' || gt === 'river' || gt === 'pond' || gt === 'beach';
  if (gt === 'water') { hz = 41; rect(cv, 0, hz, 100, 60 - hz, 7); streaks(cv, 7, 8, 190, 2, 8, s + 10, hz, 60); if (night || sky === 'sunset' || sky === 'dusk') streaks(cv, 7, 2, 40, 2, 5, s + 11, hz, 58); }
  else { hz = 42; const gtop = ridge(cv, hz + 2, 4, 18, 6, s + 10); streaks(cv, 6, 5, 110, 2, 7, s + 11, hz, 60);
    if (gt === 'fields') for (let y = hz + 3; y < 60; y++) for (let x = 0; x < 100; x++) if (get(cv, x, y) === 6 || get(cv, x, y) === 5) set(cv, x, y, Math.floor((x + (y - hz) * 2.2 + (y > 50 ? 50 : 0)) / 6) % 2 ? 5 : 6);
    if (gt === 'flowers') { speckle(cv, [5, 6], 9, 130, s + 12, hz + 3, 60); speckle(cv, [5, 6], 2, 70, s + 13, hz + 3, 60); }
    if (gt === 'meadow') speckle(cv, [5, 6], ground === 'dark' ? 5 : 2, 30, s + 12, hz + 4, 60);
    if (gt === 'river') { for (let y = hz + 2; y < 60; y++) { const cx = 50 + 18 * Math.sin((y - hz) / 5) + (y - hz) * .6, w = 3 + (y - hz) * .55; rect(cv, Math.round(cx - w), y, Math.round(2 * w), 1, 7); } streaks(cv, 7, 8, 60, 2, 5, s + 14, hz, 60); }
    if (gt === 'pond') { ellipse(cv, 50, 52, 24, 5, 7); streaks(cv, 7, 8, 40, 2, 6, s + 14, 46, 58); }
    if (gt === 'beach') { for (let y = hz - 1; y < 60; y++) { const edge = 58 + 10 * Math.sin(y / 3.5) - (y - hz) * 1.6; rect(cv, Math.round(edge), y, 100, 1, 7); set(cv, Math.round(edge) - 1, y, 2); } streaks(cv, 7, 8, 80, 2, 7, s + 14, hz - 1, 60); }
    if (gt === 'snow') speckle(cv, [5, 6], 2, 60, s + 12, hz + 2, 60); }
  // ---- middle layer
  const gy = x => { for (let y = 30; y < 60; y++) { const v = get(cv, x, y); if (v === 5 || v === 6) return y; } return hz + 3; }; // ground height at x (land scenes)
  const base = x => gt === 'water' ? hz : gy(x);
  if (M('cliff')) { for (let x = 0; x < 34; x++) { const top = 30 + Math.round(x * x / 90); for (let y = top; y < 60; y++) set(cv, x, y, y < top + 2 ? 6 : 3); } streaks(cv, 3, 4, 70, 2, 6, s + 20, 30, 60); }
  if (M('forest')) for (let x = 1; x < 100; x += 3) { if (wet && gt !== 'water' && get(cv, x, base(x) + 1) === 7) continue; pine(cv, x, (gt === 'water' ? hz - 1 : base(x)) , 4 + (x * 5) % 5, 5); }
  if (M('trees')) for (const x of [6, 15, 27, 44, 61, 73, 86, 95]) { const b = base(x) + 1; rect(cv, x, b - 5, 1, 5, land === 'red' ? 4 : 9 === 9 && acc === 'brown' ? 9 : 4); blob(cv, x, b - 8, 3.5, 3, gt === 'meadow' && sky === 'dusk' ? 9 : 5, s + x); }
  if (M('palms')) for (const [x, h, l] of [[10, 13, 3], [22, 10, -2], [84, 14, -3], [93, 9, 2]]) palm(cv, x, base(x) + 1, h, l, acc === 'green' ? 9 : land === 'green' ? 4 : 5);
  if (M('cacti')) for (const [x, h] of [[8, 8], [24, 6], [47, 9], [66, 6], [90, 8]]) { const b = base(x) + 2; const c = acc === 'green' ? 9 : 5; rect(cv, x, b - h, 2, h, c); rect(cv, x - 2, b - h + 3, 2, 1, c); rect(cv, x - 2, b - h + 1, 1, 3, c); rect(cv, x + 2, b - h + 4, 2, 1, c); rect(cv, x + 3, b - h + 2, 1, 3, c); }
  if (M('acacias')) for (const [x, w] of [[14, 9], [42, 12], [70, 8], [90, 10]]) { const b = base(x) + 1; rect(cv, x, b - 9, 1, 9, 9); line(cv, x, b - 6, x - 3, b - 9, 9); line(cv, x, b - 6, x + 3, b - 9, 9); rect(cv, x - w / 2, b - 11, w, 2, 9); rect(cv, x - w / 2 + 2, b - 12, w - 4, 1, 9); }
  if (M('village')) for (const [x, w, h] of [[38, 7, 4], [47, 6, 5], [55, 8, 4], [66, 6, 4], [74, 7, 5]]) house(cv, x, (gt === 'water' ? hz : base(x + 3) + 1), w, h, 2, 9, night ? 9 : 4, 4);
  if (M('castle')) { const b = base(50) + 1; rect(cv, 40, b - 10, 22, 10, 3); for (let x = 40; x < 62; x += 2) set(cv, x, b - 11, 3); tower(cv, 37, b, 5, 16, 3, 9, night ? 9 : 4); tower(cv, 60, b, 5, 16, 3, 9, night ? 9 : 4); tower(cv, 48, b, 6, 20, 3, 9, night ? 9 : 4); rect(cv, 50, b - 4, 2, 4, 4); }
  if (M('lighthouse')) { const b = 30; for (let k = 0; k < 16; k++) rect(cv, 12 + (k < 8 ? 1 : 0), b - 16 + k, 5 - (k < 8 ? 2 : 0) + (k >= 8 ? 0 : 0), 1, Math.floor(k / 3) % 2 ? 9 : 2); rect(cv, 12, b - 19, 5, 2, 4); rect(cv, 13, b - 21, 3, 2, 2); roof(cv, 14, b - 23, 2, 9, 1); }
  if (M('windmills')) for (const x of [20, 52, 82]) { const b = base(x) + 1; for (let k = 0; k < 9; k++) rect(cv, x - 1 - Math.floor(k / 4), b - 9 + k, 3 + 2 * Math.floor(k / 4), 1, 2); roof(cv, x, b - 11, 2, 9, 1); for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) line(cv, x, b - 10, x + dx * 6, b - 10 + dy * 6, 9); }
  if (M('tents')) for (const [x, c] of [[34, 9], [58, 2], [76, 9]]) { const b = base(x) + 2; for (let k = 0; k < 6; k++) rect(cv, x - k, b - 6 + k, 2 * k + 1, 1, c); rect(cv, x, b - 3, 1, 3, 4); } 
  if (M('barn')) { const b = base(30) + 1; rect(cv, 24, b - 8, 14, 8, 9); roof(cv, 30.5, b - 13, 5, 4, 2); rect(cv, 29, b - 5, 4, 5, 4); line(cv, 29, b - 5, 32, b - 1, 2); line(cv, 32, b - 5, 29, b - 1, 2); rect(cv, 40, b - 11, 4, 11, 2); roof(cv, 41.5, b - 13, 2, 4, 1); }
  if (M('bridge')) { const b = gt === 'water' ? hz + 6 : hz + 8; rect(cv, 20, b - 6, 60, 2, 3); for (const x of [26, 42, 58, 74]) { rect(cv, x - 1, b - 4, 3, 8, 3); } for (let x = 20; x < 80; x++) { const a = ((x - 26) % 16 + 16) % 16; if (x > 26 && x < 74) set(cv, x, b - 4 + Math.round(2.2 - 2.2 * Math.sin(a / 16 * Math.PI)), 4); } }
  if (M('igloos')) for (const x of [30, 62]) { const b = hz; ellipse(cv, x, b, 7, 6, 2); rect(cv, x - 8, b, 17, 7, get(cv, x - 9, b + 1)); rect(cv, x - 1, b - 3, 3, 3, 4); }
  if (M('rocket')) { const b = base(60) + 1; rect(cv, 58, b - 22, 5, 20, 2); roof(cv, 60, b - 26, 3, 9, 0); rect(cv, 56, b - 6, 2, 5, 9); rect(cv, 63, b - 6, 2, 5, 9); rect(cv, 59, b - 16, 3, 3, 4); rect(cv, 66, b - 24, 2, 24, 4); for (let y = b - 22; y < b; y += 4) rect(cv, 63, y, 3, 1, 4); blob(cv, 60, b + 1, 8, 2, 2, s); }
  if (has('cabin')) { const x = 70, b = gt === 'water' ? hz : base(x) + 1; house(cv, x, b, 8, 4, 9, 4, 2, 4); }
  if (has('cabin2')) { house(cv, 46, base(48) + 1, 9, 5, 2, 4, 9, 4); }
  // ---- extras
  if (has('boats')) for (const [x, y, sz] of [[30, 47, 4], [62, 52, 6], [84, 45, 3]]) if (get(cv, x, y) === 7 || get(cv, x, y) === 8) { rect(cv, x - sz, y, 2 * sz + 1, 1, 9); rect(cv, x - sz + 1, y + 1, 2 * sz - 1, 1, 9); for (let k = 0; k < sz + 2; k++) rect(cv, x, y - 1 - k, Math.max(1, sz + 1 - k), 1, 2); rect(cv, x - 1, y - sz - 2, 1, sz + 2, 4); }
  if (has('boats2')) for (const [x, y, sz] of [[14, 50, 5], [46, 44, 3], [74, 56, 5], [94, 50, 3]]) if (get(cv, x, y) === 7 || get(cv, x, y) === 8) { rect(cv, x - sz, y, 2 * sz + 1, 1, 9); for (let k = 0; k < sz + 2; k++) rect(cv, x, y - 1 - k, Math.max(1, sz + 1 - k), 1, 2); rect(cv, x - 1, y - sz - 2, 1, sz + 2, 4); }
  if (has('ship')) { const x = 56, y = 48; rect(cv, x - 10, y, 22, 2, 9); rect(cv, x - 8, y + 2, 18, 1, 9); rect(cv, x - 4, y - 4, 10, 4, 2); rect(cv, x, y - 8, 3, 4, 4); rect(cv, x - 3, y - 2, 8, 1, 4); }
  if (has('balloons')) for (const [x, y, r] of [[22, 12, 6], [52, 7, 5], [78, 16, 7]]) { ellipse(cv, x, y, r, r * 1.15, 9); for (let k = -r; k <= r; k += 3) rect(cv, x + k, y - r, 1, 2 * r, 2); rect(cv, x - 1, y + r + 3, 3, 2, 4); line(cv, x - r + 2, y + r - 1, x - 1, y + r + 3, 4); line(cv, x + r - 2, y + r - 1, x + 1, y + r + 3, 4); }
  if (has('kites')) for (const [x, y] of [[20, 10], [48, 6], [70, 14]]) { for (let k = 0; k < 4; k++) { rect(cv, x - k, y + k, 2 * k + 1, 1, 9); rect(cv, x - (3 - k), y + 4 + k, 2 * (3 - k) + 1, 1, 9); } line(cv, x, y + 8, x + 6, y + 22, 4); }
  if (has('birds')) for (let k = 0; k < 5; k++) bird(cv, 8 + Math.floor(rnd() * 84), 4 + Math.floor(rnd() * 18), 4);
  if (n % 2) for (let y = 0; y < 60; y++) for (let x = 0; x < 50; x++) { const a = y * 100 + x, b = y * 100 + 99 - x, t = cv.g[a]; cv.g[a] = cv.g[b]; cv.g[b] = t; } // every other scene is mirrored, so layouts differ
  return { name, cv, pal };
}
const out = R.map((r, n) => { const { name, cv, pal } = build(r, n); const g = Array.from(cv.g).join(''); return { name, W: 100, H: 60, pal, g, orig: g, tiles: [], fails: 0 }; });
const dest = process.argv[2] || '/tmp/scenes4_try.json'; if (dest !== '/tmp/scenes4_try.json' && fs.existsSync(dest)) { console.log(dest, 'exists: not overwritten'); process.exit(0); }
fs.writeFileSync(dest, JSON.stringify(out)); console.log('scenes', out.length, '->', dest);
