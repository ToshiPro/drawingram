// Level generator and grader for the Tubes game. Build and run through make.js.
// A tube is a uint32 of 4-bit colours, bottom unit in the lowest nibble (0 = empty, so at most 8 units and 15 colours).
// Rules (same as tubes.js): pour the top run of a tube on an empty tube or on the same colour, as many units as fit; a tube that
// holds every unit of its colour and nothing else is corked for good; a padlocked tube is closed until its colour is corked.
// Usage: gen <seed> <K> <caps of the filled tubes, e.g. 4444> <spare tubes, e.g. 44 or 4a> <locks> <pmin> <pmax> <want> <seconds> <minopt>
//   locks = number of padlocks, put on the last spares first ("s1"), or on filled tubes ("f1"), or "s1f1", or "-"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <math.h>
#include <time.h>
typedef uint32_t u32; typedef uint64_t u64;
static int N, K, cap[16], lockc[16], cnt[16];
typedef struct { u32 t[16]; } St;
static u64 rs; static inline u64 rnd(void) { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return rs * 0x2545F4914F6CDD1DULL; }
static inline int rn(int n) { return (int)((rnd() >> 33) % n); }
static inline int len(u32 v) { return v ? (35 - __builtin_clz(v)) >> 2 : 0; }
static inline int topc(u32 v) { return v >> ((len(v) - 1) * 4) & 15; }
static inline int run(u32 v) { int n = len(v), c = topc(v), r = 0; while (r < n && (v >> ((n - 1 - r) * 4) & 15) == c) r++; return r; }
static inline int uniform(u32 v) { return v && run(v) == len(v); }
static inline int corked(u32 v) { return uniform(v) && len(v) == cnt[v & 15]; }
static inline u32 doneMask(const St *s) { u32 m = 0; for (int i = 0; i < N; i++) if (corked(s->t[i])) m |= 1u << (s->t[i] & 15); return m; }
static inline int shut(int i, u32 dm) { return lockc[i] && !(dm >> lockc[i] & 1); }
static int runs(const St *s) { int b = 0; for (int i = 0; i < N; i++) { u32 v = s->t[i]; int p = 0; while (v) { int c = v & 15; if (c != p) b++; p = c; v >>= 4; } } return b; }
static inline int won(const St *s) { return __builtin_popcount(doneMask(s)) == K; }
static u64 mix(u64 x) { x ^= x >> 30; x *= 0xbf58476d1ce4e5b9ULL; x ^= x >> 27; x *= 0x94d049bb133111ebULL; return x ^ x >> 31; }
// order-free key: tubes with the same height and the same padlock are interchangeable (an open padlock counts as none)
static u64 key(const St *s) { u32 dm = doneMask(s); u64 h = 0; for (int i = 0; i < N; i++) h += mix((u64)s->t[i] | (u64)cap[i] << 32 | (u64)(shut(i, dm) ? lockc[i] : 0) << 40 | 1ULL << 50); return h ? h : 1; }
typedef struct { signed char a, b, n, whole; } Mv;
static int moves(const St *s, Mv *m) { // legal moves without the pointless ones (a one-colour tube to an empty tube of the same height; twice the same empty tube)
  u32 dm = doneMask(s); int k = 0;
  for (int i = 0; i < N; i++) { u32 v = s->t[i]; if (!v || shut(i, dm) || corked(v)) continue; int c = topc(v), r = run(v), un = r == len(v); u32 seen = 0;
    for (int j = 0; j < N; j++) { if (j == i || shut(j, dm)) continue; u32 w = s->t[j]; int room = cap[j] - len(w); if (room <= 0) continue;
      if (w) { if (topc(w) != c) continue; } else { if (seen >> cap[j] & 1) continue; seen |= 1u << cap[j]; if (un && cap[j] == cap[i]) continue; }
      int n = r < room ? r : room; m[k++] = (Mv){ i, j, n, n == r }; } }
  return k; }
static inline void apply(St *s, Mv m) { u32 v = s->t[(int)m.a], w = s->t[(int)m.b]; int c = topc(v), lv = len(v), lw = len(w); for (int x = 0; x < m.n; x++) { v &= ~(15u << ((lv - 1 - x) * 4)); w |= (u32)c << ((lw + x) * 4); } s->t[(int)m.a] = v; s->t[(int)m.b] = w; }
// ---- hash map u64 -> int
typedef struct { u64 *k; int *v; u32 mask, n; } Map;
static void mclr(Map *m) { memset(m->k, 0, (m->mask + 1ULL) * 8); m->n = 0; }
static Map mnew(int bits) { Map m; m.mask = (1u << bits) - 1; m.k = calloc(m.mask + 1ULL, 8); m.v = malloc((m.mask + 1ULL) * 4); m.n = 0; return m; }
static int *mget(Map *m, u64 k, int ins) { u32 i = (u32)k & m->mask; while (m->k[i]) { if (m->k[i] == k) return &m->v[i]; i = (i + 1) & m->mask; } if (!ins) return 0; m->k[i] = k; m->v[i] = -1; m->n++; return &m->v[i]; }
// ---- can this position still be solved? memo shared by all questions on one level. 1 yes, 0 no, -1 gave up
static Map memo; static u32 memoCap; static long dfsN;
static int dfs(const St *s, int depth) { // 1 solved (path marked), 0 nothing found below unseen positions
  u64 k = key(s); int *p = mget(&memo, k, 1); if (*p == 1) return 1; if (*p == 0 || *p == 2) return 0; *p = 2; dfsN++;
  if (won(s)) { *mget(&memo, k, 0) = 1; return 1; } if (memo.n > memoCap || depth > 400) return -1;
  Mv m[128]; int n = moves(s, m), sc[128]; for (int i = 0; i < n; i++) sc[i] = (s->t[(int)m[i].b] ? 4 : 0) + (m[i].whole ? 2 : 0) + (run(s->t[(int)m[i].a]) == len(s->t[(int)m[i].a]) ? 1 : 0);
  for (int pass = 7; pass >= 0; pass--) for (int i = 0; i < n; i++) if (sc[i] == pass) { St q = *s; apply(&q, m[i]); int r = dfs(&q, depth + 1); if (r == 1) { *mget(&memo, k, 0) = 1; return 1; } if (r < 0) return -1; }
  return 0; }
static void settle(void) { for (u32 i = 0; i <= memo.mask; i++) if (memo.k[i] && memo.v[i] == 2) memo.v[i] = 0; }
// after a success, positions seen but not on the path are unknown again: they may reach the solution through a position seen earlier
static u64 *vis; static int visN;
static int solvable(const St *s) { u64 k = key(s); int *p = mget(&memo, k, 0); if (p && *p >= 0 && *p != 2) return *p; dfsN = 0; int r = dfs(s, 0); if (r == 0) settle(); else for (u32 i = 0; i <= memo.mask; i++) if (memo.k[i] && memo.v[i] == 2) memo.v[i] = -1; return r; }
// ---- shortest solution: A* on (moves + runs - colours); a pour removes one run at most, so the estimate never overshoots
typedef struct { St s; int par; short g; Mv m; } Nd;
static Nd *pool; static int poolCap; static Map gm; typedef struct { int *a, n, c; } Bk; static Bk bk[512];
static void bpush(int f, int x) { Bk *b = &bk[f]; if (b->n == b->c) { b->c = b->c ? b->c * 2 : 64; b->a = realloc(b->a, b->c * 4); } b->a[b->n++] = x; }
static Mv sol[256];
static int astar(const St *s0) { mclr(&gm); for (int i = 0; i < 512; i++) bk[i].n = 0; int pn = 0; pool[pn] = (Nd){ *s0, -1, 0 }; pn++; *mget(&gm, key(s0), 1) = 0; bpush(runs(s0) - K, 0);
  for (int f = 0; f < 511; f++) while (bk[f].n) { int x = bk[f].a[--bk[f].n]; Nd nd = pool[x]; if (*mget(&gm, key(&nd.s), 0) < nd.g) continue;
    if (won(&nd.s)) { int g = nd.g; for (int y = x; pool[y].par >= 0; y = pool[y].par) sol[pool[y].g - 1] = pool[y].m; return g; }
    Mv m[128]; int n = moves(&nd.s, m); for (int i = 0; i < n; i++) { St q = nd.s; apply(&q, m[i]); int *p = mget(&gm, key(&q), 1); if (*p >= 0 && *p <= nd.g + 1) continue; *p = nd.g + 1; if (pn >= poolCap) return -1; pool[pn] = (Nd){ q, x, nd.g + 1, m[i] }; bpush(nd.g + 1 + runs(&q) - K, pn); pn++; } }
  return -2; }
// ---- a sensible but short-sighted player: joins colours when possible, keeps empty tubes for later, never undoes its last pour
static int playout(St s, int *life) { Mv last = { -1, -1 }; int r0 = runs(&s); *life = 0; for (int st = 0; st < 220; st++) { *life = r0 - runs(&s); if (won(&s)) return 1; Mv m[128]; int n = moves(&s, m), w[128], tot = 0;
    for (int i = 0; i < n; i++) { int b = s.t[(int)m[i].b] != 0; w[i] = b ? (m[i].whole ? 10 : 2) : 2; if (m[i].a == last.b && m[i].b == last.a) w[i] = 0; tot += w[i]; }
    if (!tot) return 0; int r = rn(tot), i = 0; while (r >= w[i]) r -= w[i++]; apply(&s, m[i]); last = m[i]; } return 0; }
int main(int ac, char **av) {
  if (ac < 11) return 1; rs = strtoull(av[1], 0, 10) * 0x9E3779B97F4A7C15ULL | 1; for (int i = 0; i < 9; i++) rnd(); K = atoi(av[2]); int nf = strlen(av[3]), ns = strlen(av[4]); N = nf + ns;
  for (int i = 0; i < N; i++) cap[i] = (i < nf ? av[3][i] : av[4][i - nf]) - '0';
  int ls = 0, lf = 0; for (char *p = av[5]; *p; p++) { if (*p == 's') ls = p[1] - '0'; if (*p == 'f') lf = p[1] - '0'; }
  double pmin = atof(av[6]), pmax = atof(av[7]), secs = atof(av[9]); int want = atoi(av[8]), minopt = atoi(av[10]), got = 0;
  memo = mnew(23); memoCap = 5000000; gm = mnew(24); poolCap = 9000000; pool = malloc(sizeof(Nd) * (size_t)poolCap); time_t t0 = time(0); long tried = 0, uns = 0, easy = 0, hard = 0;
  while (got < want && time(0) - t0 < secs) { tried++;
    // each colour has as many units as one of the filled tubes is tall, so tall colours need a tall tube at the end
    int u[128], n = 0; for (int c = 1; c <= K; c++) { cnt[c] = cap[c - 1]; for (int x = 0; x < cnt[c]; x++) u[n++] = c; }
    for (int i = n - 1; i > 0; i--) { int j = rn(i + 1), t = u[i]; u[i] = u[j]; u[j] = t; }
    St s; memset(&s, 0, sizeof s); int at = 0, bad = 0, room = 0; for (int i = 0; i < nf; i++) room += cap[i]; int miss = room - n;
    for (int i = 0; i < nf; i++) { int h = cap[i]; if (miss > 0 && i >= nf - 1) h -= miss; for (int x = 0; x < h && at < n; x++) s.t[i] |= (u32)u[at++] << (4 * x); }
    memset(lockc, 0, sizeof lockc); u32 used = 0; for (int i = 0; i < ls; i++) { int c; do c = 1 + rn(K); while (used >> c & 1); used |= 1u << c; lockc[N - 1 - i] = c; }
    for (int i = 0; i < lf; i++) { int c, j; do c = 1 + rn(K); while (used >> c & 1); do j = rn(nf); while (lockc[j]); used |= 1u << c; lockc[j] = c; }
    for (int i = 0; i < N; i++) { if (uniform(s.t[i])) bad = 1; if (lockc[i]) { u32 v = s.t[i]; while (v) { if ((int)(v & 15) == lockc[i]) bad = 1; v >>= 4; } } }
    if (runs(&s) < n * 86 / 100) bad = 1; if (bad) continue;
    // cheap filter first: how often does the short-sighted player get through?
    int wins = 0, life, T = 400; for (int i = 0; i < T; i++) wins += playout(s, &life); if (wins > pmax * T * 1.4 + 2) { easy++; continue; }
    mclr(&memo); int r = solvable(&s); if (r != 1) { uns++; continue; }
    T = 6000; wins = 0; for (int i = 0; i < T; i++) wins += playout(s, &life); double p = (wins + .5) / (T + 1); if (p > pmax) { easy++; continue; } if (p < pmin) { hard++; continue; }
    int opt = astar(&s); if (opt < minopt) continue;
    // traps along the shortest solution: pours that look fine but lose, and how long they go on looking fine
    St q = s; int legal = 0, fatal = 0; double risk = 0; int un = 0, first = -1; double lifeSum = 0; long worst = 0; for (int g = 0; g < opt && !un; g++) { Mv m[128]; int nm = moves(&q, m); int f0 = fatal; for (int i = 0; i < nm; i++) { St z = q; apply(&z, m[i]); int sv = solvable(&z); if (dfsN > worst) worst = dfsN; if (sv < 0) { un = 1; break; } legal++; if (!sv) { fatal++; if (first < 0) first = g; int b = 0; for (int y = 0; y < 60; y++) { playout(z, &life); if (life > b) b = life; } lifeSum += b; } } risk += (double)(fatal - f0) / nm; apply(&q, sol[g]); }
    if (un) continue; got++;
    printf("{\"p\":%.5f,\"opt\":%d,\"lb\":%d,\"traps\":%.3f,\"life\":%.1f,\"risk\":%.2f,\"br\":%.1f,\"first\":%d,\"worst\":%ld,\"k\":%d,\"caps\":\"", p, opt, runs(&s) - K, (double)fatal / legal, fatal ? lifeSum / fatal : 0, risk, (double)legal / opt, first, worst, K);
    for (int i = 0; i < N; i++) printf("%d", cap[i]); printf("\",\"locks\":\""); for (int i = 0; i < N; i++) printf("%c", lockc[i] ? 'a' + lockc[i] - 1 : '.'); printf("\",\"t\":\"");
    for (int i = 0; i < N; i++) { u32 v = s.t[i]; while (v) { putchar('a' + (v & 15) - 1); v >>= 4; } if (i < N - 1) putchar('/'); }
    printf("\",\"sol\":\""); for (int g = 0; g < opt; g++) printf("%x%x", sol[g].a, sol[g].b); printf("\"}\n"); fflush(stdout);
  }
  fprintf(stderr, "tried %ld unsolvable %ld too easy %ld too hard %ld got %d in %lds\n", tried, uns, easy, hard, got, (long)(time(0) - t0)); return 0; }
