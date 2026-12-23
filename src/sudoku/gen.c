// Sudoku generator and grader. Usage: gen <seed> <kind> <want> <seconds> [top]
// kinds: classic diagonal knight king queen (only the 9s are queens: no two on a diagonal) thermo arrow killer kropki whispers renban sandwich little mixed
// A puzzle starts from a full random grid that respects the rules, gets clues that are true for that grid, then loses givens one by one as long as
// think() still finishes it. think() only makes sound deductions (no trial and error), so finishing also proves there is one solution.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <time.h>
typedef uint16_t u16; typedef uint64_t u64;
#define ALL 511
#define PC __builtin_popcount
static u64 rs; static u64 rnd(void) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return rs * 0x2545F4914F6CDD1DULL; } static int rn(int n) { return (int)((rnd() >> 33) % n); }
static void shuf(int *a, int n) { for (int i = n - 1; i > 0; i--) { int j = rn(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } }
typedef struct { u64 a, b; } Bs; static inline int has(Bs s, int i) { return i < 64 ? s.a >> i & 1 : s.b >> (i - 64) & 1; } static inline void add(Bs *s, int i) { if (i < 64) s->a |= 1ULL << i; else s->b |= 1ULL << (i - 64); }
enum { LT, GT, CON, DBL, WHI }; static u16 rel[5][512];
typedef struct { int a, b, t; } Pair; typedef struct { int n, c[12], tc, tv, der; } Sum; typedef struct { int n, c[9]; } Set; typedef struct { int c[9], s; } Sand;
static Pair pr[400]; static int np; static Sum sm[200]; static int nsm; static Set rb[20]; static int nrb; static Sand sd[18]; static int nsd; static Set hs[29]; static int nh; static Bs ne[81];
// drawn clues
typedef struct { int n, c[12], v; } Clue; static Clue th[20], ar[20], kc[60], kr[160], gw[20], rl[20], sw[18], lk[40]; static int nth, nar, nkc, nkr, ngw, nrl, nsw, nlk, fx, fn, fk, fq; static Bs qn[81];
static int sol[81];
static void peer(int a, int b) { if (a != b) { add(&ne[a], b); add(&ne[b], a); } }
static void baseRules(void) { memset(ne, 0, sizeof ne); memset(qn, 0, sizeof qn); if (fq) for (int i = 0; i < 81; i++) for (int j = 0; j < 81; j++) if (i != j && abs(i / 9 - j / 9) == abs(i % 9 - j % 9)) add(&qn[i], j); nh = 0; np = nsm = nrb = nsd = 0;
  for (int i = 0; i < 9; i++) { Set r = { 9 }, c = { 9 }, b = { 9 }; for (int j = 0; j < 9; j++) { r.c[j] = i * 9 + j; c.c[j] = j * 9 + i; b.c[j] = (i / 3 * 3 + j / 3) * 9 + i % 3 * 3 + j % 3; } hs[i] = b; hs[9 + i] = r; hs[18 + i] = c; } nh = 27;
  if (fx) { Set a = { 9 }, b = { 9 }; for (int j = 0; j < 9; j++) a.c[j] = j * 10, b.c[j] = j * 8 + 8; hs[nh++] = a; hs[nh++] = b; }
  for (int h = 0; h < nh; h++) for (int i = 0; i < 9; i++) for (int j = 0; j < i; j++) peer(hs[h].c[i], hs[h].c[j]);
  for (int i = 0; i < 81; i++) for (int j = 0; j < i; j++) { int dr = abs(i / 9 - j / 9), dc = abs(i % 9 - j % 9); if (fn && dr * dc == 2) peer(i, j); if (fk && dr == 1 && dc == 1) peer(i, j); } }
static void addPair(int a, int b, int t) { pr[np++] = (Pair){ a, b, t }; pr[np++] = (Pair){ b, a, t == LT ? GT : t }; }
static void addSum(int n, int *c, int tc, int tv, int der) { Sum s; s.n = n; memcpy(s.c, c, n * sizeof(int)); s.tc = tc; s.tv = tv; s.der = der; if (nsm < 200) sm[nsm++] = s; }
static void rules(void) { baseRules();
  for (int i = 0; i < nth; i++) for (int j = 0; j + 1 < th[i].n; j++) addPair(th[i].c[j], th[i].c[j + 1], LT);
  for (int i = 0; i < ngw; i++) for (int j = 0; j + 1 < gw[i].n; j++) addPair(gw[i].c[j], gw[i].c[j + 1], WHI);
  for (int i = 0; i < nkr; i++) addPair(kr[i].c[0], kr[i].c[1], kr[i].v ? DBL : CON);
  for (int i = 0; i < nar; i++) addSum(ar[i].n - 1, ar[i].c + 1, ar[i].c[0], 0, 0);
  for (int i = 0; i < nkc; i++) for (int j = 0; j < kc[i].n; j++) for (int k = 0; k < j; k++) peer(kc[i].c[j], kc[i].c[k]);
  for (int i = 0; i < nkc; i++) addSum(kc[i].n, kc[i].c, -1, kc[i].v, 0);
  for (int i = 0; i < nlk; i++) addSum(lk[i].n, lk[i].c, -1, lk[i].v, 0);
  for (int i = 0; i < nrl; i++) { Set s; s.n = rl[i].n; memcpy(s.c, rl[i].c, sizeof s.c); rb[nrb++] = s; for (int j = 0; j < s.n; j++) for (int k = 0; k < j; k++) peer(s.c[j], s.c[k]); }
  for (int i = 0; i < nsw; i++) { Sand s; for (int j = 0; j < 9; j++) s.c[j] = sw[i].c[0] ? j * 9 + sw[i].c[1] : sw[i].c[1] * 9 + j; s.s = sw[i].v; sd[nsd++] = s; }
  // rule of 45: cages filling a region (1 or 2 neighbouring rows / columns, 1 box) but for a few cells give the sum of those cells
  if (nkc) for (int ty = 0; ty < 3; ty++) for (int a = 0; a < 9; a++) for (int w = 1; w <= (ty == 2 ? 1 : 2) && a + w <= 9; w++) { char in[81] = { 0 }; for (int x = 0; x < w; x++) for (int j = 0; j < 9; j++) in[hs[ty == 0 ? 9 + a + x : ty == 1 ? 18 + a + x : a].c[j]] = 1;
    int inner = 45 * w, full = 0, li[81], lo[81], n1 = 0, n2 = 0; char cov[81] = { 0 };
    for (int i = 0; i < nkc; i++) { int k = 0; for (int j = 0; j < kc[i].n; j++) k += in[kc[i].c[j]], cov[kc[i].c[j]] = 1; if (k == kc[i].n) inner -= kc[i].v; else if (k) for (int j = 0; j < kc[i].n; j++) if (in[kc[i].c[j]]) li[n1++] = kc[i].c[j]; if (k) { full += kc[i].v; for (int j = 0; j < kc[i].n; j++) if (!in[kc[i].c[j]]) lo[n2++] = kc[i].c[j]; } }
    int unc = 0; for (int i = 0; i < 81; i++) if (in[i] && !cov[i]) { li[n1++] = i; unc++; } if (n1 && n1 <= 3) addSum(n1, li, -1, inner, 1); if (!unc && n2 && n2 <= 3) addSum(n2, lo, -1, full - 45 * w, 1); } }
// ---- deductions on candidates c[81]
static u16 c[81]; static char done[81]; static unsigned sig[240];
static inline int cut(int i, u16 keep) { if (c[i] & ~keep) { c[i] &= keep; return 1; } return 0; }
static int broken; 
static void put(int i) { done[i] = 1; for (int j = 0; j < 81; j++) if ((has(ne[i], j) || (c[i] == 256 && has(qn[i], j))) && c[j] & c[i]) { c[j] &= ~c[i]; if (!c[j]) broken = 1; } }
static u16 okm[13]; static int need; static Sum *S; static int asg[12], smin[13], smax[13]; static u16 tmask;
static int full(void) { for (int i = 0; i < S->n; i++) if (okm[i] != c[S->c[i]]) return 0; return S->tc < 0 || okm[12] == c[S->tc]; }
static int enumS(int k, int tot) { if (k == S->n) { if (S->tc >= 0) { if (tot > 9 || !(c[S->tc] >> (tot - 1) & 1)) return 0; okm[12] |= 1 << (tot - 1); } else if (tot != S->tv) return 0; for (int i = 0; i < k; i++) okm[i] |= 1 << asg[i]; return full(); }
  if (tot + smin[k] > smax[12] || tot + smax[k] < smin[12]) return 0;
  int x = S->c[k]; for (int d = 0; d < 9; d++) if (c[x] >> d & 1) { int bad = 0; for (int i = 0; i < k; i++) if (asg[i] == d && has(ne[x], S->c[i])) { bad = 1; break; } if (bad) continue; asg[k] = d; if (enumS(k + 1, tot + d + 1)) return 1; } return 0; }
static int doSum(Sum *s) { S = s; memset(okm, 0, sizeof okm); smin[s->n] = smax[s->n] = 0; int t[12]; (void)t; smin[s->n] = 0; for (int i = s->n - 1; i >= 0; i--) { smin[i] = smin[i + 1] + __builtin_ctz(c[s->c[i]]) + 1; smax[i] = smax[i + 1] + 32 - __builtin_clz(c[s->c[i]]); }
  if (s->tc >= 0) { smin[12] = __builtin_ctz(c[s->tc]) + 1; smax[12] = 32 - __builtin_clz(c[s->tc]); } else smin[12] = smax[12] = s->tv;
  enumS(0, 0); int ch = 0; for (int i = 0; i < s->n; i++) { ch |= cut(s->c[i], okm[i]); if (!c[s->c[i]]) broken = 1; } if (s->tc >= 0) { ch |= cut(s->tc, okm[12]); if (!c[s->tc]) broken = 1; } return ch; }
static Set *R; static int enumR(int k, u16 win, u16 used) { if (k == R->n) { for (int i = 0; i < k; i++) okm[i] |= 1 << asg[i]; return 0; } for (u16 m = c[R->c[k]] & win & ~used; m; m &= m - 1) { asg[k] = __builtin_ctz(m); enumR(k + 1, win, used | (m & -m)); } return 0; }
static int doRen(Set *r) { R = r; memset(okm, 0, sizeof okm); for (int a = 0; a + r->n <= 9; a++) enumR(0, ((1 << r->n) - 1) << a, 0); int ch = 0; for (int i = 0; i < r->n; i++) { ch |= cut(r->c[i], okm[i]); if (!c[r->c[i]]) broken = 1; } return ch; }
static int doSand(Sand *s) { u16 ok[9] = { 0 }; for (int i = 0; i < 9; i++) for (int j = i + 1; j < 9; j++) for (int f = 0; f < 2; f++) { u16 bi = f ? 256 : 1, bj = f ? 1 : 256; if (!(c[s->c[i]] & bi) || !(c[s->c[j]] & bj)) continue; int n = j - i - 1;
    for (int sub = 0; sub < 128; sub++) { if (PC(sub) != n) continue; int t = 0; for (int d = 0; d < 7; d++) if (sub >> d & 1) t += d + 2; if (t != s->s) continue; u16 in = sub << 1, out = 254 & ~in, ui = 0, uo = 0; int bad = 0;
      for (int k = 0; k < 9 && !bad; k++) if (k != i && k != j) { u16 m = c[s->c[k]] & (k > i && k < j ? in : out); if (!m) bad = 1; if (k > i && k < j) ui |= m; else uo |= m; } if (bad || ui != in || uo != out) continue;
      for (int k = 0; k < 9; k++) ok[k] |= k == i ? bi : k == j ? bj : c[s->c[k]] & (k > i && k < j ? in : out); } }
  int ch = 0; for (int k = 0; k < 9; k++) { ch |= cut(s->c[k], ok[k]); if (!c[s->c[k]]) broken = 1; } return ch; }
static u16 where(int h, int d) { u16 m = 0; for (int k = 0; k < 9; k++) if (c[hs[h].c[k]] >> d & 1) m |= 1 << k; return m; }
static int pointing(void) { for (int h = 0; h < nh; h++) for (int d = 0; d < 9; d++) { u16 m = where(h, d); int n = PC(m); if (n < 2 || n > 5) continue; Bs x = { ~0ULL, ~0ULL }; for (int k = 0; k < 9; k++) if (m >> k & 1) { int z = hs[h].c[k]; x.a &= ne[z].a | (d == 8 ? qn[z].a : 0); x.b &= ne[z].b | (d == 8 ? qn[z].b : 0); } int ch = 0; for (int i = 0; i < 81; i++) if (has(x, i) && c[i] >> d & 1) { c[i] &= ~(1 << d); if (!c[i]) broken = 1; ch = 1; } if (ch) return 1; } return 0; }
static int nakedPair(void) { for (int i = 0; i < 81; i++) if (PC(c[i]) == 2) for (int j = i + 1; j < 81; j++) if (c[j] == c[i] && has(ne[i], j)) { int ch = 0; for (int k = 0; k < 81; k++) if (k != i && k != j && has(ne[i], k) && has(ne[j], k) && cut(k, ~c[i])) { ch = 1; if (!c[k]) broken = 1; } if (ch) return 1; } return 0; }
static int subset(int n) { for (int h = 0; h < nh; h++) for (int s = 0; s < 512; s++) if (PC(s) == n) { u16 u = 0; int ok = 1; for (int k = 0; k < 9; k++) if (s >> k & 1) { u16 m = c[hs[h].c[k]]; if (PC(m) < 2) ok = 0; u |= m; } if (ok && PC(u) == n) { int ch = 0; for (int k = 0; k < 9; k++) if (!(s >> k & 1)) ch |= cut(hs[h].c[k], ~u); if (ch) return 1; }
      // the same set read as digits: n digits that only fit in n cells
      u = 0; ok = 1; for (int d = 0; d < 9; d++) if (s >> d & 1) { u16 m = where(h, d); if (PC(m) < 2) ok = 0; u |= m; } if (ok && PC(u) == n) { int ch = 0; for (int k = 0; k < 9; k++) if (u >> k & 1) ch |= cut(hs[h].c[k], s); if (ch) return 1; } } return 0; }
static int fish(int n) { for (int o = 0; o < 2; o++) for (int d = 0; d < 9; d++) { u16 w[9]; for (int i = 0; i < 9; i++) w[i] = where((o ? 18 : 9) + i, d); for (int s = 0; s < 512; s++) if (PC(s) == n) { u16 u = 0; int ok = 1; for (int i = 0; i < 9; i++) if (s >> i & 1) { if (PC(w[i]) < 2) ok = 0; u |= w[i]; } if (!ok || PC(u) != n) continue; int ch = 0; for (int i = 0; i < 9; i++) if (!(s >> i & 1)) for (int k = 0; k < 9; k++) if (u >> k & 1) ch |= cut(o ? k * 9 + i : i * 9 + k, ~(1 << d)); if (ch) return 1; } } return 0; }
static int xywing(void) { for (int p = 0; p < 81; p++) if (PC(c[p]) == 2) for (int a = 0; a < 81; a++) if (has(ne[p], a) && PC(c[a]) == 2 && PC(c[a] & c[p]) == 1) for (int b = a + 1; b < 81; b++) if (has(ne[p], b) && PC(c[b]) == 2 && PC(c[b] & c[p]) == 1 && (c[a] & c[p]) != (c[b] & c[p])) { u16 z = c[a] & c[b] & ~c[p]; if (!z) continue; int ch = 0; for (int k = 0; k < 81; k++) if (k != a && k != b && k != p && has(ne[a], k) && has(ne[b], k)) ch |= cut(k, ~z); if (ch) return 1; } return 0; }
static double score, hard; static int nord; static unsigned char ord[81], ortc[81];
static int stale(int id, unsigned v) { if (sig[id] == v) return 0; sig[id] = v; return 1; }
static unsigned hash(int *cs, int n, int x) { unsigned h = 17; for (int i = 0; i < n; i++) h = h * 1000003u ^ c[cs[i]]; return (x >= 0 ? h * 1000003u ^ c[x] : h) | 1; }
// technique numbers (also stored for hints): 0 single, 1 clue between two cells, 2 blocked in a region, 3 sums and sets, 4 pair, 5 rule of 45, 6 triple, 7 quad or X-wing, 8 XY-wing or swordfish
static const double COST[9] = { 0, 1.2, 3, 3.2, 4.5, 5, 6, 7.5, 9 };
static int think(const char *giv, int top) { for (int i = 0; i < 81; i++) c[i] = giv[i] ? 1 << (sol[i] - 1) : ALL; memset(done, 0, 81); memset(sig, 0, sizeof sig); broken = 0; score = hard = 0; nord = 0; int left = 81, since = 0;
  for (int i = 0; i < 81; i++) if (giv[i]) { put(i); left--; }
  while (left && !broken) { int nk = -1, hb = -1, hl = -1, hd = 0, av = 0, ld = 0;
    for (int i = 0; i < 81; i++) if (!done[i] && PC(c[i]) == 1) { nk = i; av++; }
    for (int h = 0; h < nh; h++) for (int d = 0; d < 9; d++) { u16 m = where(h, d); if (!m) return 0; if (PC(m) == 1) { int i = hs[h].c[__builtin_ctz(m)]; if (!done[i]) { if (PC(c[i]) > 1) av++; if (h < 9) { hb = i; hd = d; } else { hl = i; ld = d; } } } }
    if (av) { int i = hb >= 0 ? hb : hl >= 0 ? hl : nk; if (hb >= 0) c[i] = 1 << hd; else if (hl >= 0) c[i] = 1 << ld; score += (hb >= 0 ? .4 : hl >= 0 ? .6 : 1) * (1 + 2. / av); put(i); left--; ord[nord] = i; ortc[nord++] = since; since = 0; continue; }
    int ch = 0, tq = 0;
    { int k = 0; for (int i = 0; i < np; i++) if (cut(pr[i].b, rel[pr[i].t][c[pr[i].a]])) { k++; if (!c[pr[i].b]) broken = 1; } if (k) { ch = 1; tq = 1; score += .3 * k; } }
    if (!ch && top >= 2 && pointing()) ch = 1, tq = 2;
    if (!ch && top >= 3) { for (int i = 0; i < nsm && !ch && !broken; i++) if (!sm[i].der && stale(i, hash(sm[i].c, sm[i].n, sm[i].tc))) ch = doSum(&sm[i]); for (int i = 0; i < nrb && !ch && !broken; i++) if (stale(200 + i, hash(rb[i].c, rb[i].n, -1))) ch = doRen(&rb[i]); for (int i = 0; i < nsd && !ch && !broken; i++) if (stale(220 + i, hash(sd[i].c, 9, -1))) ch = doSand(&sd[i]); if (ch) tq = 3; }
    if (!ch && top >= 4 && (nakedPair() || subset(2))) ch = 1, tq = 4;
    if (!ch && top >= 5) { for (int i = 0; i < nsm && !ch && !broken; i++) if (sm[i].der && stale(i, hash(sm[i].c, sm[i].n, -1))) ch = doSum(&sm[i]); if (ch) tq = 5; }
    if (!ch && top >= 6 && subset(3)) ch = 1, tq = 6;
    if (!ch && top >= 7 && (subset(4) || fish(2))) ch = 1, tq = 7;
    if (!ch && top >= 8 && (xywing() || fish(3))) ch = 1, tq = 8;
    if (!ch) return 0; score += COST[tq]; if (COST[tq] > hard) hard = COST[tq]; if (tq > since) since = tq; }
  return !broken && !left; }
// ---- full grids
static u16 gm[81]; static long gn; static int fill(void) { if (--gn < 0) return 0; int b = -1, bn = 10; int off = rn(81); for (int q = 0; q < 81; q++) { int i = (q + off) % 81; if (!sol[i]) { int n = PC(gm[i]); if (!n) return 0; if (n < bn) { bn = n; b = i; } } } if (b < 0) return 1;
  int ds[9], n = 0; for (int d = 0; d < 9; d++) if (gm[b] >> d & 1) ds[n++] = d; shuf(ds, n); u16 sv[81]; memcpy(sv, gm, sizeof gm); for (int k = 0; k < n; k++) { sol[b] = ds[k] + 1; for (int j = 0; j < 81; j++) if (has(ne[b], j) || (ds[k] == 8 && has(qn[b], j))) gm[j] &= ~(1 << ds[k]); if (fill()) return 1; memcpy(gm, sv, sizeof gm); sol[b] = 0; if (gn < 0) return 0; } return 0; }
static void grid(void) { do { memset(sol, 0, sizeof sol); for (int i = 0; i < 81; i++) gm[i] = ALL; gn = 6000; } while (!fill()); }
// ---- clues read off the grid: lines through neighbouring cells, never sharing a cell or crossing
static char used[81]; static char dgx[81]; static Clue pth; static int L0, mode;
static int okStep(int x) { int n = pth.n, v = sol[x]; if (mode == 0) return v > sol[pth.c[n - 1]]; if (mode == 1) return abs(v - sol[pth.c[n - 1]]) >= 5; if (mode == 2) { int lo = v, hi = v; for (int i = 0; i < n; i++) { int w = sol[pth.c[i]]; if (w == v) return 0; if (w < lo) lo = w; if (w > hi) hi = w; } return hi - lo < L0; } int t = v; for (int i = 1; i < n; i++) t += sol[pth.c[i]]; int T = sol[pth.c[0]]; return n + 1 == L0 ? t == T : t < T; }
static int walk(void) { if (pth.n == L0) return 1; int x = pth.c[pth.n - 1], o[8] = { 0, 1, 2, 3, 4, 5, 6, 7 }; static const int dr[8] = { -1, 1, 0, 0, -1, -1, 1, 1 }, dc[8] = { 0, 0, -1, 1, -1, 1, -1, 1 }; shuf(o, 8);
  for (int q = 0; q < 8; q++) { int r = x / 9 + dr[o[q]], k = x % 9 + dc[o[q]]; if (r < 0 || k < 0 || r > 8 || k > 8) continue; int y = r * 9 + k; if (used[y]) continue; int dg = o[q] > 3 ? (r < x / 9 ? r : x / 9) * 9 + (k < x % 9 ? k : x % 9) : -1; if (dg >= 0 && dgx[dg]) continue; if (!okStep(y)) continue; used[y] = 1; if (dg >= 0) dgx[dg] = 1; pth.c[pth.n++] = y; if (walk()) return 1; pth.n--; used[y] = 0; if (dg >= 0) dgx[dg] = 0; } return 0; }
static int line(int md, int lo, int hi, Clue *out) { mode = md; for (int t = 0; t < 60; t++) { L0 = lo + rn(hi - lo + 1); int s = rn(81); if (used[s]) continue; pth.n = 1; pth.c[0] = s; used[s] = 1; if (walk()) { *out = pth; return 1; } used[s] = 0; } return 0; }
static void lines(int md, int want, int lo, int hi, Clue *a, int *n) { while (*n < want && line(md, lo, hi, &a[*n])) (*n)++; }
static void cages(int cover, int big) { char u[81]; memcpy(u, used, 81); int o[81]; for (int i = 0; i < 81; i++) o[i] = i; shuf(o, 81); int cov = 0; for (int q = 0; q < 81 && cov < cover && nkc < 58; q++) { int s = o[q]; if (u[s]) continue; int w = rn(10), L = w < 4 ? 2 : w < 8 ? 3 : big && w == 9 ? 5 : 4; Clue k = { 1, { s }, sol[s] }; u16 m = 1 << sol[s]; u[s] = 1;
    while (k.n < L) { int f[40], nf = 0; for (int i = 0; i < k.n; i++) { int x = k.c[i], y[4] = { x >= 9 ? x - 9 : -1, x < 72 ? x + 9 : -1, x % 9 ? x - 1 : -1, x % 9 < 8 ? x + 1 : -1 }; for (int j = 0; j < 4; j++) if (y[j] >= 0 && !u[y[j]] && !(m >> sol[y[j]] & 1)) f[nf++] = y[j]; } if (!nf) break; int x = f[rn(nf)]; u[x] = 1; m |= 1 << sol[x]; k.c[k.n++] = x; k.v += sol[x]; }
    if (k.n == 1) { u[s] = cover < 81 ? 0 : 1; if (cover < 81) continue; } cov += k.n; kc[nkc++] = k; } for (int i = 0; i < nkc; i++) for (int j = 0; j < kc[i].n; j++) used[kc[i].c[j]] = 1; }
static void dots(int pct, int cap) { int e[144], n = 0; for (int i = 0; i < 81; i++) { if (i % 9 < 8) e[n++] = i * 2; if (i < 72) e[n++] = i * 2 + 1; } shuf(e, n); for (int q = 0; q < n && nkr < cap; q++) { int a = e[q] / 2, b = a + (e[q] & 1 ? 9 : 1), x = sol[a], y = sol[b]; int w = abs(x - y) == 1, k = x == 2 * y || y == 2 * x; if (!(w || k) || rn(100) >= pct) continue; if (w && k) k = rn(2); kr[nkr++] = (Clue){ 2, { a, b }, k }; } }
static int emitted; static void jl(const char *nm, Clue *a, int n, int val) { if (!n) return; printf(",\"%s\":[", nm); for (int i = 0; i < n; i++) { printf("%s[", i ? "," : ""); if (val) printf("%d", a[i].v); for (int j = 0; j < a[i].n; j++) printf("%s%d", j || val ? "," : "", a[i].c[j]); printf("]"); } printf("]"); }
int main(int ac, char **av) { rs = strtoull(av[1], 0, 10) * 0x9E3779B97F4A7C15ULL | 1; for (int i = 0; i < 9; i++) rnd(); const char *K = av[2]; int want = atoi(av[3]); double secs = atof(av[4]); int fixTop = ac > 5 ? atoi(av[5]) : 0; time_t t0 = time(0); long tried = 0;
  for (int m = 0; m < 512; m++) for (int a = 0; a < 9; a++) if (m >> a & 1) for (int b = 0; b < 9; b++) { if (a < b) rel[LT][m] |= 1 << b; if (a > b) rel[GT][m] |= 1 << b; if (abs(a - b) == 1) rel[CON][m] |= 1 << b; if (a + 1 == 2 * (b + 1) || b + 1 == 2 * (a + 1)) rel[DBL][m] |= 1 << b; if (abs(a - b) >= 5) rel[WHI][m] |= 1 << b; }
#define IS(s) !strcmp(K, s)
  while (emitted < want && time(0) - t0 < secs) { tried++; nth = nar = nkc = nkr = ngw = nrl = nsw = nlk = fx = fn = fk = fq = 0; memset(used, 0, 81); memset(dgx, 0, 81); int mix[3] = { -1, -1, -1 };
    if (IS("diagonal")) fx = 1; if (IS("knight")) fn = 1; if (IS("king")) fk = 1; if (IS("queen")) fq = 1;
    if (IS("mixed")) { int o[9] = { 0, 1, 2, 3, 4, 5, 6, 7, 8 }; shuf(o, 9); int n = 2 + rn(2); for (int i = 0; i < n; i++) mix[i] = o[i]; for (int i = 0; i < n; i++) { if (mix[i] == 0) fx = 1; if (mix[i] == 1) fn = 1; if (mix[i] == 2) fk = 1; } if (fx + fn + fk > 1 && n == 2) continue; if (fx + fn + fk == 3) continue; }
    baseRules(); grid();
    if (IS("thermo")) lines(0, 4 + rn(4), 3, 7, th, &nth); if (IS("whispers")) lines(1, 3 + rn(4), 3, 8, gw, &ngw); if (IS("renban")) lines(2, 4 + rn(4), 3, 6, rl, &nrl); if (IS("arrow")) lines(3, 5 + rn(5), 3, 5, ar, &nar);
    if (IS("killer")) cages(81, 1); if (IS("kropki")) dots(55 + rn(46), 150);
    if (IS("sandwich")) { int o[18]; for (int i = 0; i < 18; i++) o[i] = i; shuf(o, 18); int n = 10 + rn(9); for (int q = 0; q < n; q++) { int i = o[q], col = i / 9, r = i % 9, on = 0, t = 0; for (int j = 0; j < 9; j++) { int v = sol[col ? j * 9 + r : r * 9 + j]; if (v == 1 || v == 9) on++; else if (on == 1) t += v; } sw[nsw++] = (Clue){ 2, { col, r }, t }; } }
    if (IS("little")) { int cand[60][3], n = 0; for (int i = 0; i < 9; i++) { cand[n][0] = i; cand[n][1] = 1; cand[n++][2] = 1; cand[n][0] = i; cand[n][1] = 1; cand[n++][2] = -1; if (i) { cand[n][0] = i * 9; cand[n][1] = 1; cand[n++][2] = 1; cand[n][0] = i * 9 + 8; cand[n][1] = 1; cand[n++][2] = -1; } } int o[60]; for (int i = 0; i < n; i++) o[i] = i; shuf(o, n); int w = 7 + rn(6); for (int q = 0; q < n && nlk < w; q++) { int *k = cand[o[q]]; Clue l = { 0 }; for (int r = k[0] / 9, x = k[0] % 9; r < 9 && x >= 0 && x < 9; r++, x += k[2]) { if (l.n < 12) l.c[l.n] = r * 9 + x; l.n++; } if (l.n < 2 || l.n > 5) continue; if (rn(2)) for (int i = 0; i < l.n / 2; i++) { int t = l.c[i]; l.c[i] = l.c[l.n - 1 - i]; l.c[l.n - 1 - i] = t; } for (int i = 0; i < l.n; i++) l.v += sol[l.c[i]]; lk[nlk++] = l; } }
    for (int i = 0; i < 3; i++) { if (mix[i] == 3) lines(0, 3 + rn(2), 3, 6, th, &nth); if (mix[i] == 4) lines(3, 3 + rn(3), 3, 4, ar, &nar); if (mix[i] == 5) lines(1, 2 + rn(2), 3, 6, gw, &ngw); if (mix[i] == 6) lines(2, 3 + rn(2), 3, 5, rl, &nrl); if (mix[i] == 8) dots(100, 9 + rn(8)); } for (int i = 0; i < 3; i++) if (mix[i] == 7) cages(18 + rn(12), 0);
    if ((IS("thermo") && nth < 4) || (IS("arrow") && nar < 5)) continue;
    rules(); char giv[81]; memset(giv, 1, 81); static const int tops[7] = { 3, 4, 5, 6, 7, 8, 8 }; int top = fixTop ? fixTop : tops[rn(7)]; int o[81]; for (int i = 0; i < 81; i++) o[i] = i; shuf(o, 81);
    int sym = IS("classic") && rn(4), few = IS("killer") || IS("kropki") || IS("sandwich"), cntg = 81, stop = rn(5) < 2 ? (few ? 8 + rn(16) : IS("classic") ? 28 + rn(8) : 18 + rn(14)) : 0; if (stop && !fixTop) top = 3 + rn(3); // two in five keep extra givens: the gentle end of a section
    for (int q = 0; q < 81 && cntg > stop; q++) { int a = o[q], b = sym ? 80 - a : a; if (!giv[a]) continue; giv[a] = giv[b] = 0; if (!think(giv, top)) giv[a] = giv[b] = 1; else cntg -= a == b ? 1 : 2; }
    if (!think(giv, top)) continue; double sc = score, hd = hard; int ng = 0; for (int i = 0; i < 81; i++) ng += giv[i]; int no = nord; unsigned char od[81], ot[81]; memcpy(od, ord, 81); memcpy(ot, ortc, 81);
    // the variant rule must matter: without it the same givens must not be enough
    if (!IS("classic")) { int f1 = fx, f2 = fn, f3 = fk, f4 = fq; fx = fn = fk = fq = 0; baseRules(); int plain = think(giv, 8); fx = f1; fn = f2; fk = f3; fq = f4; if (plain) continue; }
    printf("{\"d\":%.1f,\"h\":%.1f,\"n\":%d,\"g\":\"", sc, hd, ng); for (int i = 0; i < 81; i++) putchar(giv[i] ? '0' + sol[i] : '.'); printf("\",\"s\":\""); for (int i = 0; i < 81; i++) putchar('0' + sol[i]); printf("\",\"o\":\""); for (int i = 0; i < no; i++) { putchar(od[i] + (od[i] + 35 >= 92 ? 36 : 35)); putchar('0' + ot[i]); } printf("\"");
    if (fx || fn || fk || fq) printf(",\"r\":\"%s%s%s%s\"", fx ? "x" : "", fn ? "n" : "", fk ? "k" : "", fq ? "q" : ""); jl("th", th, nth, 0); jl("ar", ar, nar, 0); jl("gw", gw, ngw, 0); jl("rb", rl, nrl, 0); jl("kc", kc, nkc, 1); jl("kr", kr, nkr, 1); jl("sw", sw, nsw, 1); jl("lk", lk, nlk, 1); printf("}\n"); fflush(stdout); emitted++; }
  fprintf(stderr, "%s: %d kept of %ld in %lds\n", K, emitted, tried, (long)(time(0) - t0)); return 0; }
