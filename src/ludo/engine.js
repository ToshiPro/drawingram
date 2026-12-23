// Ludo: rules, AI and dice, shared by the app and by sim.js (UMD).
// Two rule sets on the same 15×15 cross. Seats 0 to 3 go clockwise. A pawn's place is counted from its own start square: -1 = stable, 0 = start square.
//   F, petits chevaux: 56 squares; 55 = foot of the staircase, 56 to 61 = steps 1 to 6, 62 = arrived
//   L, international Ludo: 52 squares; 50 = last square of the lap, 51 to 55 = home column, 56 = arrived
// Safe squares (option): 0 none, 1 = the 4 start squares, 2 = those and 4 stars. Nobody is sent back from one. Ludo: any colours share it. Petits chevaux keeps
//   one horse per square: a protected horse cannot be landed on, and a start square only protects its owner (or its horses could be locked in the stable).
// State: { rules, safe, n (pawns each), seats: [null | {ai, name}], pos: [[…]], turn, die (0 = to roll), six, win, rolls: [[…6]] }
(function (root) {
  const LD = {};
  LD.R = { F: { len: 56, off: 14, foot: 55, home: 62 }, L: { len: 52, off: 13, foot: 50, home: 56 } };
  // The die: the system's cryptographic generator, one byte, bytes 252 to 255 thrown away so that the six faces are exactly equally likely.
  // It takes no argument on purpose: it cannot know who is rolling or who is winning.
  const buf = new Uint8Array(1), C = (typeof crypto !== 'undefined' && crypto.getRandomValues) ? crypto : require('crypto').webcrypto;
  LD.roll = () => { do C.getRandomValues(buf); while (buf[0] >= 252); return buf[0] % 6 + 1; };
  LD.start = (rules, seats, n, first, safe = 0) => ({ rules, safe, n, seats, pos: seats.map(s => s ? Array(n).fill(-1) : []), turn: first, die: 0, six: 0, win: -1, rolls: seats.map(() => [0, 0, 0, 0, 0, 0]) });
  LD.abs = (S, q, p) => { const r = LD.R[S.rules]; return p < 0 || p > r.foot ? -1 : (q * r.off + p) % r.len; };
  LD.STAR = { F: 10, L: 8 }; // place of the star in each quarter: the same spot of the board in both games
  LD.kept = (S, a, o) => { if (!S.safe || a < 0) return false; const r = LD.R[S.rules], x = a % r.off; return x === 0 ? S.rules === 'L' || a / r.off === o : S.safe === 2 && x === LD.STAR[S.rules]; }; // is a pawn of colour o safe on square a?
  const at = (S, a) => { const o = []; for (let q = 0; q < 4; q++) S.pos[q].forEach((p, k) => { if (LD.abs(S, q, p) === a) o.push([q, k]); }); return o; };
  const own = (S, q, p, k) => S.pos[q].some((x, i) => i !== k && x === p);
  // where pawn k goes with d: null = cannot, else { k, from, to, path: [places walked], hit: [[q, k]…] }
  LD.move = (S, q, k, d) => { const r = LD.R[S.rules], p = S.pos[q][k], path = []; if (p === r.home) return null; const foes = to => { const a = LD.abs(S, q, to); return a < 0 ? [] : at(S, a).filter(x => x[0] !== q); }, done = to => { const a = LD.abs(S, q, to), f = foes(to), kept = f.filter(([o]) => LD.kept(S, a, o)); return kept.length && S.rules === 'F' ? null : { k, from: p, to, path, hit: f.filter(x => !kept.includes(x)) }; };
    if (S.rules === 'F') { const free = x => !at(S, LD.abs(S, q, x)).some(([o, i]) => o !== q || i !== k);
      if (p < 0) { if (d !== 6 || own(S, q, 0, k)) return null; path.push(0); return done(0); } // a horse leaves on a 6, unless one of its own stands on the start square
      if (p >= r.foot) { const step = p - r.foot; if (step < 6 ? d !== step + 1 : d !== 6) return null; if (p + 1 < r.home && own(S, q, p + 1, k)) return null; path.push(p + 1); return done(p + 1); } // staircase: a 1 for step 1, a 2 for step 2 … then a 6 for the center
      const gap = r.foot - p, back = Math.max(0, d - gap), to = back ? r.foot - back : p + d; for (let x = p + 1; x <= Math.min(p + d, r.foot); x++) path.push(x); for (let x = r.foot - 1; back && x >= to; x--) path.push(x); // too many: up to the foot, then back
      if (to === p) return null; // there and back to its own square: not a move
      for (const x of path.slice(0, -1)) if (!free(x)) return null; // never over another horse, of any colour
      return own(S, q, to, k) ? null : done(to); }
    if (p < 0) { if (d !== 6) return null; const f = foes(0); if (!S.safe && f.length > 1 && f.some(([o]) => f.filter(x => x[0] === o).length > 1)) return null; path.push(0); return done(0); }
    const to = p + d; if (to > r.home) return null; for (let x = p + 1; x <= to; x++) { path.push(x); if (x <= r.foot) { const f = foes(x); if (f.some(([o]) => f.filter(z => z[0] === o).length > 1)) return null; } } return done(to); }; // two pawns of one colour on a square are a block: nobody else lands on it or passes it
  LD.moves = (S, d = S.die, q = S.turn) => { const out = []; for (let k = 0; k < S.n; k++) { if (S.pos[q].indexOf(S.pos[q][k]) !== k) continue; const m = LD.move(S, q, k, d); if (m) out.push(m); } return out; }; // pawns standing together count once
  LD.play = (S, m) => { m.hit.forEach(([q, k]) => { S.pos[q][k] = -1; }); S.pos[S.turn][m.k] = m.to; if (S.pos[S.turn].every(p => p === LD.R[S.rules].home)) S.win = S.turn; };
  LD.throwDie = (S, d) => { S.die = d; S.rolls[S.turn][d - 1]++; S.six = d === 6 ? S.six + 1 : 0; };
  LD.lost = S => S.rules === 'L' && S.six >= 3; // Ludo: the third 6 in a row is not played and ends the turn
  LD.next = S => { const again = S.die === 6 && !LD.lost(S); S.die = 0; if (again || S.win >= 0) return again; S.six = 0; do S.turn = (S.turn + 1) % 4; while (!S.seats[S.turn]); return false; };
  // ---- AI. It sees the board and the die it has just thrown, like anyone at the table; never a future throw.
  const worth = (S, p) => { const r = LD.R[S.rules]; if (p < 0) return 0; if (S.rules === 'L') return p === r.home ? 78 : 12 + p + (p > r.foot ? 6 : 0); return p < r.foot ? 12 + p : 87 + (p - r.foot) * 9; };
  const copy = S => ({ ...S, pos: S.pos.map(a => a.slice()) });
  // chance that each of my pawns is sent back before I play again, times what it would lose
  const danger = (S, me) => { let sum = 0; const safe = S.pos[me].map(() => 1); for (let j = 1; j < 4; j++) { const q = (me + j) % 4; if (!S.seats[q]) continue; const p = S.pos[me].map(() => 0); for (let d = 1; d <= 6; d++) { const h = new Set(); for (const m of LD.moves(S, d, q)) for (const [o, k] of m.hit) if (o === me) h.add(k); h.forEach(k => { p[k] += 1 / 6 / Math.max(1, h.size); }); } p.forEach((x, k) => { safe[k] *= 1 - x; }); } S.pos[me].forEach((x, k) => { sum += (1 - safe[k]) * worth(S, x); }); return sum; };
  const hope = (S, me) => { let s = 0; for (let d = 1; d <= 6; d++) { let b = 0; for (const m of LD.moves(S, d, me)) { let v = worth(S, m.to) - worth(S, m.from); for (const [q, k] of m.hit) v += worth(S, S.pos[q][k]) * .7; if (v > b) b = v; } s += b / 6; } return s; };
  LD.choose = (S, lv, rnd = Math.random) => { const M = LD.moves(S), me = S.turn; if (M.length < 2) return M[0] || null; if (lv === 0) return M[Math.floor(rnd() * M.length)];
    const score = m => { let v = 0; for (const [q, k] of m.hit) v += worth(S, S.pos[q][k]); if (lv === 1) return v * 1.2 + (m.to === LD.R[S.rules].home ? 30 : 0) + (m.from < 0 ? 14 : 0) + m.to * .12 + rnd() * 9; // medium: takes, comes out, pushes the front pawn; does not look at danger
      const T = copy(S); LD.play(T, m); if (T.win >= 0) return 1e6; const lead = Math.max(...S.seats.map((s, q) => s && q !== me ? S.pos[q].reduce((a, p) => a + worth(S, p), 0) : 0)), hitLead = m.hit.reduce((a, [q, k]) => a + worth(S, S.pos[q][k]) * (S.pos[q].reduce((x, p) => x + worth(S, p), 0) === lead ? 1 : .6), 0);
      return worth(S, m.to) - worth(S, m.from) + hitLead - danger(T, me) * .95 + hope(T, me) * (S.rules === 'F' ? 1.3 : .8) + rnd() * .01; };
    let b = M[0], bs = -1e9; for (const m of M) { const v = score(m); if (v > bs) { bs = v; b = m; } } return b; };
  if (typeof module !== 'undefined' && module.exports) module.exports = LD; else root.LD = LD;
})(typeof self !== 'undefined' ? self : this);
