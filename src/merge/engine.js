// Merge: rules and data, shared by the app and by sim.js (UMD). No energy, no timers, no payments: the only pressure is room on the board.
// Item: 'b4' = family b, tier 4 · 'R2' = recipe 2 · '*' = star (raises an item one tier) · 'X' = crate (opens into useful items)
// State: { b: [item | null] × 42, open: n (cells opened, in ORDER), gen: {b: level…}, coins, ord: [{it, p, P, pay}], slots, bag: [], bagN, proj, given: [bool], seen: {}, st: {taps, merges, sold, orders, fresh}, r }
(function (root) {
  const ME = { W: 6, H: 7, MAX: 10 };
  ME.FAM = {
    b: ['Bakery', '#E9A24A', '🥣', ['🌾', '🥚', '🍞', '🥐', '🥨', '🧇', '🥞', '🧁', '🍰', '🎂'], ['Wheat', 'Egg', 'Bread', 'Croissant', 'Pretzel', 'Waffle', 'Pancakes', 'Cupcake', 'Cake slice', 'Birthday cake']],
    g: ['Garden', '#5DB65A', '🪴', ['🌰', '🌱', '🌿', '🍀', '🌼', '🌷', '🌻', '🌹', '💐', '🌳'], ['Seed', 'Sprout', 'Herb', 'Clover', 'Daisy', 'Tulip', 'Sunflower', 'Rose', 'Bouquet', 'Tree']],
    o: ['Orchard', '#E4574F', '🧺', ['🍒', '🍓', '🍋', '🍊', '🍎', '🍐', '🍑', '🍇', '🍍', '🍉'], ['Cherries', 'Strawberry', 'Lemon', 'Orange', 'Apple', 'Pear', 'Peach', 'Grapes', 'Pineapple', 'Watermelon']],
    c: ['Café', '#9B6B4A', '🫖', ['🥛', '🍵', '☕', '🧃', '🥤', '🧋', '🍦', '🍨', '🍹', '🍾'], ['Milk', 'Green tea', 'Coffee', 'Juice', 'Soda', 'Bubble tea', 'Soft ice cream', 'Sundae', 'Cocktail', 'Champagne']],
    s: ['Harbor', '#3E9BD6', '🎣', ['🐚', '🦐', '🦀', '🐟', '🐠', '🐡', '🐙', '🐢', '🐬', '🐳'], ['Shell', 'Shrimp', 'Crab', 'Fish', 'Tropical fish', 'Pufferfish', 'Octopus', 'Turtle', 'Dolphin', 'Whale']],
    w: ['Workshop', '#7D8797', '🏭', ['📎', '🔩', '🔧', '🔨', '🧲', '🔦', '🧰', '⏰', '📷', '🤖'], ['Paper clip', 'Bolt', 'Wrench', 'Hammer', 'Magnet', 'Flashlight', 'Toolbox', 'Alarm clock', 'Camera', 'Robot']],
    f: ['Farm', '#D98BB2', '🛖', ['🐣', '🐥', '🐔', '🐰', '🐑', '🐷', '🐮', '🐴', '🦙', '🦄'], ['Hatchling', 'Chick', 'Hen', 'Rabbit', 'Sheep', 'Pig', 'Cow', 'Horse', 'Llama', 'Unicorn']],
    m: ['Music', '#8A63D2', '📻', ['🔔', '🎤', '🎧', '🥁', '🪕', '🎸', '🎺', '🎷', '🎻', '🎹'], ['Bell', 'Microphone', 'Headphones', 'Drum', 'Banjo', 'Guitar', 'Trumpet', 'Saxophone', 'Violin', 'Piano']],
    v: ['Garage', '#2FA79B', '🏁', ['🛹', '🛴', '🚲', '🛵', '🏍️', '🚗', '🏎️', '🚁', '✈️', '🚀'], ['Skateboard', 'Scooter', 'Bicycle', 'Moped', 'Motorbike', 'Car', 'Race car', 'Helicopter', 'Plane', 'Rocket']],
    j: ['Jeweler', '#D9B327', '⛏️', ['🪨', '🧱', '🪙', '🥉', '🥈', '🥇', '📿', '💍', '💎', '👑'], ['Rock', 'Brick', 'Coin', 'Bronze', 'Silver', 'Gold', 'Necklace', 'Ring', 'Diamond', 'Crown']] };
  // two different items dropped on each other make something no family gives
  ME.REC = [['Fruit pie', '🥧', 'b4', 'o4'], ['Teacake', '🥮', 'b5', 'c4'], ['Honey', '🍯', 'g5', 'o5'], ['Sushi', '🍣', 's4', 'g4'], ['Sailboat', '⛵', 's5', 'w5'], ['Breakfast', '🍳', 'f4', 'c5'], ['Kite', '🪁', 'w5', 'g6'], ['Carousel', '🎠', 'f6', 'm5'], ['Tour bus', '🚌', 'v5', 'm6'], ['Watch', '⌚', 'j5', 'w6'], ['Trophy', '🏆', 'j6', 'v6'], ['Disco ball', '🪩', 'm7', 'j7']];
  // the street: 24 buildings. needs = items handed in one by one, coins, and what it unlocks: a family, cells, an order slot, a bag slot
  ME.PROJ = [
    ['Market stall', '⛺', ['b3', 'g3'], 0, { cells: 3 }], ['Bakery', '🏠', ['b4', 'b4', 'g4'], 40, { fam: 'o' }], ['Flower shop', '🏡', ['g5', 'o4'], 90, { cells: 3, bag: 1 }], ['Pie shop', '🏪', ['R0', 'b5', 'o5'], 160, { slot: 1 }], ['Café terrace', '⛱️', ['g5', 'o5', 'b6'], 260, { fam: 'c' }], ['Tea house', '🏘️', ['R1', 'c5', 'g6'], 420, { cells: 3 }],
    ['Fountain', '⛲', ['R2', 'o6', 'c6'], 650, { bag: 1 }], ['Pier', '🌉', ['b7', 'g6', 'c6'], 900, { fam: 's' }], ['Sushi bar', '🍱', ['R3', 's5', 'o7'], 1300, { cells: 3 }], ['Tool shed', '🏚️', ['s6', 'c7', 'g7'], 1800, { fam: 'w' }], ['Marina', '⚓', ['R4', 'w6', 's6'], 2500, { slot: 1 }], ['Barn', '🏕️', ['w6', 'g8', 'b8'], 3300, { fam: 'f' }],
    ['Diner', '🍽️', ['R5', 'f6', 'o8'], 4400, { cells: 3, bag: 1 }], ['Kite hill', '⛰️', ['R6', 's8', 'f7'], 5800, { fam: 'm' }], ['Carousel', '🎠', ['R7', 'm7', 'c8'], 7500, { cells: 3 }], ['Theater', '🎭', ['m7', 'f8', 'w8'], 9500, { fam: 'v' }], ['Bus station', '🚏', ['R8', 'v7', 's8'], 12000, { bag: 1 }], ['Stadium', '🏟️', ['v8', 'm8', 'b9'], 15000, { fam: 'j' }],
    ['Clock tower', '🕰️', ['R9', 'j7', 'w9'], 19000, { cells: 3 }], ['Museum', '🏛️', ['R10', 'g9', 's9'], 24000, { bag: 1 }], ['Nightclub', '🎡', ['R11', 'f9', 'c9'], 30000, { cells: 3 }], ['Airport', '🛫', ['v9', 'j9', 'm9'], 37000, { slot: 1, cells: 2 }], ['Space center', '🛰️', ['v10', 'w9', 's10'], 40000, { cells: 2 }], ['Castle', '🏰', ['j10', 'b10', 'f10', 'm10'], 48000, {}]];
  // cells open from the middle outwards
  ME.ORDER = Array.from({ length: 42 }, (_, i) => i).sort((a, b) => { const d = i => Math.max(Math.abs(i % 6 - 2.5) * 1.05, Math.abs(Math.floor(i / 6) - 3)) + Math.hypot(i % 6 - 2.5, Math.floor(i / 6) - 3) * .08; return d(a) - d(b) || a - b; }); ME.START = 14; ME.STRAY = .25; // share of taps that bring something from another family: that is what fills a board
  const rnd = s => { s.r = (s.r * 1664525 + 1013904223) >>> 0; let x = s.r; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; return (x >>> 0) / 4294967296; };
  const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
  ME.isFam = it => !!it && !!ME.FAM[it[0]] && it.length > 1; ME.tier = it => +it.slice(1);
  ME.icon = it => it === '*' ? '⭐' : it === 'X' ? '📦' : it[0] === 'R' ? ME.REC[+it.slice(1)][1] : ME.FAM[it[0]][3][ME.tier(it) - 1];
  ME.label = it => it === '*' ? 'Star' : it === 'X' ? 'Crate' : it[0] === 'R' ? ME.REC[+it.slice(1)][0] : ME.FAM[it[0]][4][ME.tier(it) - 1];
  // what a source gives at level L: [tier, chance]…  every second level lifts the base by one tier
  ME.drops = L => { const b = Math.floor((L - 1) / 2) + 1; return L % 2 ? [[b, .82], [b + 1, .18]] : [[b, .48], [b + 1, .42], [b + 2, .10]]; };
  ME.power = L => ME.drops(L).reduce((a, [t, p]) => a + p * 2 ** (t - 1), 0); ME.GMAX = 9;
  ME.effort = (s, it) => it[0] === 'R' ? ME.effort(s, ME.REC[+it.slice(1)][2]) + ME.effort(s, ME.REC[+it.slice(1)][3]) : 2 ** (ME.tier(it) - 1) / ME.power(s.gen[it[0]] || 1); // taps it takes on average
  ME.value = it => it === '*' ? 40 : it === 'X' ? 15 : it[0] === 'R' ? Math.round((ME.value(ME.REC[+it.slice(1)][2]) + ME.value(ME.REC[+it.slice(1)][3])) * 1.35) : Math.round(2 ** (ME.tier(it) - 1) * (1 + 'bgocswfmvj'.indexOf(it[0]) * .06) * 1.5 + ME.tier(it) - 1);
  ME.sell = it => Math.max(1, Math.floor(ME.value(it) * .3));
  ME.upCost = (s, f) => Math.round(45 * 2.45 ** (s.gen[f] - 1) * (1 + 'bgocswfmvj'.indexOf(f) * .05) / 5) * 5;
  ME.starCost = s => 60 + 40 * s.proj;
  ME.cells = s => ME.ORDER.slice(0, s.open); ME.free = s => ME.cells(s).filter(i => !s.b[i]);
  ME.fams = s => Object.keys(ME.FAM).filter(f => s.gen[f]);
  // an order asks for one to three items worth a target number of taps, mostly from families already in demand, so the board does not fill with everything at once
  ME.newOrder = s => { const dup = o => s.ord.some(x => x.it.some(i => o.it.includes(i))); let o = makeOrder(s); for (let q = 0; q < 6 && dup(o); q++) o = makeOrder(s); return o; }; // two orders never ask for the same item if it can be helped
  const makeOrder = s => { const F = ME.fams(s), busy = [...new Set(s.ord.flatMap(o => o.it).filter(ME.isFam).map(i => i[0]))], easy = !s.ord.some(o => o.it.reduce((a, i) => a + ME.effort(s, i), 0) < 9); const goal = easy ? 3 + rnd(s) * 5 : 6 + rnd(s) * (12 + s.proj * 1.7); let left = goal; const it = [], recs = ME.REC.map((r, i) => i).filter(i => s.seen['R' + i] && [2, 3].every(k => s.gen[ME.REC[i][k][0]]));
    if (!easy && recs.length && rnd(s) < .18) { const r = pick(s, recs.slice(-4)); it.push('R' + r); left -= ME.effort(s, 'R' + r); } const n = it.length ? 1 : rnd(s) < .35 ? 1 : rnd(s) < .7 ? 2 : 3;
    for (let q = 0; q < n && (left > 1.5 || !it.length); q++) { const f = busy.length && rnd(s) < .45 ? pick(s, busy) : pick(s, F), share = q === n - 1 ? left : left * (.35 + rnd(s) * .4), pw = ME.power(s.gen[f]), base = ME.drops(s.gen[f])[0][0]; let t = Math.round(Math.log2(Math.max(1, share * pw)) + 1); t = Math.max(base + 1, Math.min(ME.MAX, t)); it.push(f + t); left -= 2 ** (t - 1) / pw; }
    it.sort(); const e = it.reduce((a, i) => a + ME.effort(s, i), 0), P = Math.round(8 + e * 1.9); return { it, p: P, P, pay: Math.round(it.reduce((a, i) => a + ME.value(i), 0) * 1.15 + 6), who: Math.floor(rnd(s) * 24) }; };
  ME.fill = s => { while (s.ord.length < s.slots) s.ord.push(ME.newOrder(s)); };
  ME.fresh = o => o.p > 0; ME.payOf = o => Math.round(o.pay * (1 + Math.max(0, o.p) / o.P)); // up to double when delivered at once, never less than the base price
  ME.start = seed => { const s = { b: Array(42).fill(null), open: ME.START, gen: { b: 1, g: 1 }, coins: 0, ord: [], slots: 3, bag: [], bagN: 2, proj: 0, given: [], seen: {}, st: { taps: 0, merges: 0, sold: 0, orders: 0, fresh: 0, t: 0 }, r: (seed >>> 0) || 1, swap: 3 }; ME.fill(s); return s; };
  ME.see = (s, it) => { if (it && it !== '*' && it !== 'X' && !s.seen[it]) { s.seen[it] = 1; return true; } return false; };
  const near = (s, from) => { const f = ME.free(s); if (!f.length) return -1; if (from == null) return pick(s, f); const d = i => Math.hypot(i % 6 - from % 6, Math.floor(i / 6) - Math.floor(from / 6)); return f.sort((a, b) => d(a) - d(b) || a - b)[0]; };
  ME.tap = (s, f) => { const at = near(s, 38); if (at < 0 || !s.gen[f]) return null; let x = rnd(s), t = 1; for (const [k, p] of ME.drops(s.gen[f])) { t = k; if ((x -= p) < 0) break; } const O = ME.fams(s).filter(x => x !== f); let g = f; if (O.length && s.st.taps > 12 && rnd(s) < ME.STRAY) { g = pick(s, O); t = ME.drops(s.gen[g])[0][0]; } const it = g + Math.min(ME.MAX, t); s.b[at] = it; s.st.taps++; s.ord.forEach(o => { if (o.p > 0) o.p--; }); return { at, it, neu: ME.see(s, it), stray: g !== f }; };
  ME.recipe = (a, b) => ME.REC.findIndex(r => (r[2] === a && r[3] === b) || (r[2] === b && r[3] === a));
  ME.joins = (a, b) => !a || !b ? null : a === '*' && b === '*' ? null : a === '*' || b === '*' ? (() => { const o = a === '*' ? b : a; return ME.isFam(o) && ME.tier(o) < 8 ? o[0] + (ME.tier(o) + 1) : null; })() : a === b && ME.isFam(a) && ME.tier(a) < ME.MAX ? a[0] + (ME.tier(a) + 1) : (() => { const r = ME.recipe(a, b); return r >= 0 ? 'R' + r : null; })();
  // move an item: join, swap or place. gift: now and then a join leaves a star or a crate beside it
  ME.move = (s, a, b) => { const x = s.b[a], y = s.b[b]; if (a === b || !x || !ME.cells(s).includes(b)) return null; const j = ME.joins(x, y); if (!j) { s.b[b] = x; s.b[a] = y; return { kind: y ? 'swap' : 'move' }; } s.b[a] = null; s.b[b] = j; s.st.merges++; const out = { kind: 'join', it: j, neu: ME.see(s, j) }; if (x !== '*' && y !== '*' && ME.isFam(j) && ME.tier(j) >= 4 && rnd(s) < .045) { const at = near(s, b); if (at >= 0) { s.b[at] = rnd(s) < .4 ? '*' : 'X'; out.gift = at; } } return out; };
  ME.wants = s => { const w = {}; for (const o of s.ord) for (const i of o.it) w[i] = (w[i] || 0) + 1; ME.needs(s).forEach((n, k) => { if (!s.given[k]) w[n] = (w[n] || 0) + 1; }); return w; };
  ME.crate = (s, at) => { if (s.b[at] !== 'X') return null; s.b[at] = null; const out = []; for (let q = 0; q < 3; q++) { const o = pick(s, s.ord), i = pick(s, o.it), src = i[0] === 'R' ? ME.REC[+i.slice(1)][2 + (q & 1)] : i, t = Math.max(1, ME.tier(src) - 2 - Math.floor(rnd(s) * 2)), c = q ? near(s, at) : at; if (c < 0) break; s.b[c] = src[0] + t; ME.see(s, src[0] + t); out.push(c); } return out; };
  ME.sellAt = (s, at) => { const it = s.b[at]; if (!it) return 0; const v = ME.sell(it); s.b[at] = null; s.coins += v; s.st.sold++; return v; };
  // which cells (or bag places, as 100 + n) would fill a list of items; null when something is missing
  ME.find = (s, list) => { const used = new Set(), out = []; for (const it of list) { let at = s.b.findIndex((x, i) => x === it && !used.has(i)); if (at < 0) { const k = s.bag.findIndex((x, i) => x === it && !used.has(100 + i)); at = k < 0 ? -1 : 100 + k; } if (at < 0) return null; used.add(at); out.push(at); } return out; };
  ME.take = (s, ats) => { ats.filter(a => a < 100).forEach(a => { s.b[a] = null; }); ats.filter(a => a >= 100).map(a => a - 100).sort((a, b) => b - a).forEach(k => s.bag.splice(k, 1)); };
  ME.deliver = (s, k) => { const o = s.ord[k], at = o && ME.find(s, o.it); if (!at) return null; const pay = ME.payOf(o), fresh = ME.fresh(o); ME.take(s, at); s.coins += pay; s.st.orders++; if (fresh) s.st.fresh++; s.ord.splice(k, 1, null); s.ord[k] = { it: [], p: 0, P: 1, pay: 0 }; s.ord[k] = ME.newOrder(s); if (s.st.orders % 3 === 0 && s.swap < 3) s.swap++; return { pay, fresh, at }; };
  ME.swapOrder = (s, k) => { if (s.swap < 1) return false; s.swap--; s.ord[k] = { it: [], p: 0, P: 1, pay: 0 }; s.ord[k] = ME.newOrder(s); return true; };
  // after the last building: festivals, without end, each asking for four high items
  ME.needs = s => { if (s.proj < ME.PROJ.length) return ME.PROJ[s.proj][2]; const k = s.proj - ME.PROJ.length, F = Object.keys(ME.FAM); return [0, 1, 2].map(q => F[(k * 3 + q * 7) % 10] + Math.min(10, 8 + ((k + q) % 3))).concat('R' + k % 12); };
  ME.projCost = s => s.proj < ME.PROJ.length ? ME.PROJ[s.proj][3] : 60000; ME.projName = s => s.proj < ME.PROJ.length ? [ME.PROJ[s.proj][0], ME.PROJ[s.proj][1]] : ['Festival ' + (s.proj - ME.PROJ.length + 1), '🎆'];
  ME.give = (s, k) => { const n = ME.needs(s)[k], at = !s.given[k] && ME.find(s, [n]); if (!at) return null; ME.take(s, at); s.given[k] = true; return at[0]; };
  ME.canBuild = s => ME.needs(s).every((_, k) => s.given[k]) && s.coins >= ME.projCost(s);
  ME.build = s => { if (!ME.canBuild(s)) return null; s.coins -= ME.projCost(s); const g = s.proj < ME.PROJ.length ? ME.PROJ[s.proj][4] : {}; if (g.fam) { s.gen[g.fam] = Math.max(1, Math.min(...Object.values(s.gen)) - 1); } if (g.cells) s.open = Math.min(42, s.open + g.cells); if (g.slot) s.slots++; if (g.bag) s.bagN++; s.proj++; s.given = []; ME.fill(s); return g; };
  ME.upgrade = (s, f) => { const c = ME.upCost(s, f); if (s.gen[f] >= ME.GMAX || s.coins < c) return false; s.coins -= c; s.gen[f]++; return true; };
  ME.buyStar = s => { const c = ME.starCost(s), at = near(s, 38); if (s.coins < c || at < 0) return -1; s.coins -= c; s.b[at] = '*'; return at; };
  if (typeof module !== 'undefined' && module.exports) module.exports = ME; else root.ME = ME;
})(typeof self !== 'undefined' ? self : this);
