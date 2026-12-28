/* Golden Pixel engine: one byte per pixel, thousands of balls. Compiled to WebAssembly for the game and for the simulations (build: make.sh).
   Cell codes: 0 empty, 1..100 health, 101..200 health of a poisoned pixel, 230 purple, 231 light blue, 229 a sleeping portal of world 5, 232 silver, 233 gold, 234..253 a lock of world 3 (253 whole, 234 nearly broken), 254 inside of a closed drawing, 255 wall. */
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32;
#define API __attribute__((visibility("default"), used))
extern u8 __heap_base; static u32 top;
static void *get(u32 n) { if (!top) top = (u32)&__heap_base; top = (top + 15) & ~15u; u32 p = top; top += n; u32 have = __builtin_wasm_memory_size(0) << 16; if (top > have) __builtin_wasm_memory_grow(0, (top - have + 65535) >> 16); __builtin_memset((void *)p, 0, n); return (void *)p; }
void *memset(void *d, int c, unsigned long n) { u8 *p = d; while (n--) *p++ = c; return d; }
#define MAXB 65536
#define NT 16
#define NP 16
#define CHG 400000
#define NBOLT 6000
#define NSEG 60000
#define NPOI 600000
#define NSPEC 2048
enum { SPD, DMG, FLAGS, PTICKS, PSPREAD, LRATE, LRANGE, LCHAIN, LDMG, SCOUNT, SDMG, PULL, FUEL, STEER, PRC };
enum { PIERCE = 1, DIR = 2, POISON = 4, LIGHT = 8, SMASH = 16, GRAV = 32, SILV = 64, GOLD = 128 };
static int S, S8, nb, nchg, nbolt, nseg, npoi, nspec, nopen, over; static u8 *g, *occ, *dig, *lit; static u8 *near_; /* blocks close to a special pixel */ static int R, was; static double remain, mined;
static double px_[MAXB], py_[MAXB]; /* where a ball is. A float has steps of 1/2048 px past 4,096 px, as much as a slow ball moves in a frame at 120 Hz: it flew up to 75 % too fast or too slow along its short axis. bx, by: the same as floats, for the page */
static float bx[MAXB], by[MAXB], vx[MAXB], vy[MAXB], hx[MAXB], hy[MAXB], tm[MAXB], fu[MAXB], ag[MAXB], cl[MAXB], sl[MAXB], ac[MAXB]; static u8 bt[MAXB], pin[MAXB]; /* ac: turn of a directional ball in a current, it needs a quarter; pin: portal it stands in */ /* ag: age, cl: time since it took health from a pixel, sl: silver ball, time left without speeding up */
static float P[NT][NP], poiEvery = .5f, poiT; static u32 poi[NPOI]; static u8 pot[NPOI];
typedef struct { unsigned short x, y; u8 v, k, w, z; } Chg; /* w: health before */ static Chg chg[CHG]; static u16 opened[CHG]; /* pairs */
static float bolt[NBOLT * 4], seg[NSEG * 5], head[MAXB * 3], ev[256 * 4], tr[64 * 2]; static int nev;
static short sx[NSPEC], sy[NSPEC]; static u8 st[NSPEC], ss[NSPEC]; /* ss: 0 hidden, 1 seen, 2 taken */
static float hitsWall, hitsPix, goldHits; static u32 rs = 2463534242u; static u8 *dirty; static int ST; /* 256-pixel squares changed since the last save */
static inline u32 rnd(void) { rs ^= rs << 13; rs ^= rs >> 17; rs ^= rs << 5; return rs; }
static inline float rf(void) { return (rnd() >> 8) * (1.f / 16777216.f); }
#define SQ __builtin_sqrtf
#define AB __builtin_fabsf
API void seedr(u32 s) { rs = s | 1; }
API u8 *setup(int size) { S = size; S8 = S >> 3; g = get(S * S); occ = get(S8 * S8); dig = get(S8 * S8); lit = get(S8 * S8); near_ = get(S8 * S8); ST = (size + 255) >> 8; dirty = get(ST * ST); return g; }
API u8 *scratch(int n) { u32 t = top; u8 *p = get(n); top = t; return p; } /* temporary room after everything else, valid until the next allocation */
static void event(int t, float x, float y, float v) { if (nev < (t == 5 || t == 6 || t == 16 || t == 18 ? 128 : 256)) /* lost balls and the like never push out a purple pixel */ { float *e = ev + 4 * nev++; e[0] = t; e[1] = x; e[2] = y; e[3] = v; } }
static inline void push(int p, int k) { if (nchg < CHG) { Chg *c = chg + nchg++; c->x = p % S; c->y = p / S; c->v = g[p]; c->k = k; c->w = was; } else over = 1; dirty[((p / S) >> 8) * ST + ((p % S) >> 8)] = 1; }
static void seeAt(int p) { int x = p % S, y = p / S; for (int i = 0; i < nspec; i++) if (!ss[i]) { int a = sx[i] - x, c = sy[i] - y; if (st[i] < 2 ? a <= 30 && a >= -30 && c <= 30 && c >= -30 : (a < 0 ? -a : a) + (c < 0 ? -c : c) <= 3) { /* silver and golden pixels: once in the three visible layers */ /* purple and blue pixels show from 30 px along each axis, as in the original */ ss[i] = 1; event(10 + st[i], sx[i], sy[i], i); } } }
static void mark(int i) { int a = sx[i] >> 3, b = sy[i] >> 3, n = st[i] < 2 ? 4 : 1; for (int v = b - n; v <= b + n; v++) for (int u = a - n; u <= a + n; u++) if (u >= 0 && v >= 0 && u < S8 && v < S8) near_[v * S8 + u] = 1; }
static void light(int b) { if (!lit[b]) { lit[b] = 1; if (nopen < CHG / 2) { opened[2 * nopen] = b % S8; opened[2 * nopen + 1] = b / S8; nopen++; } else over = 1; } }
static void brk(int p, int k) { was = g[p]; g[p] = 0; remain--; mined++; int b = ((p / S) >> 3) * S8 + ((p % S) >> 3); occ[b]--; dig[b]--; push(p, k); light(b); if (near_[b]) seeAt(p); }
static void collect(int p, int k) { int x = p % S, y = p / S; for (int i = 0; i < nspec; i++) if (ss[i] != 2 && sx[i] == x && sy[i] == y) { ss[i] = 2; brk(p, 10 + st[i]); event(st[i], x, y, i); return; } brk(p, k); }
API void take(int i) { if (i >= 0 && i < nspec && ss[i] != 2) collect(sy[i] * S + sx[i], 0); }
static float ox, oy, orad, oreach, opull; static int hole, eaten[12]; static int pendAll;
static void burstOut(void);
/* sine */
static float cs(float a) { a -= 6.2831853f * (float)(int)(a / 6.2831853f); if (a > 3.14159265f) a -= 6.2831853f; if (a < -3.14159265f) a += 6.2831853f; float s = a < 0 ? -1 : 1; a *= s; if (a > 1.5707963f) a = 3.14159265f - a; float q = a * a; return s * a * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72)))); }
/* locks: a plate of pixels closes a chamber; a hit anywhere on it wears the whole plate down, at zero all of it breaks */
#define NLOCK 256
static short kx[NLOCK], ky[NLOCK], kw[NLOCK], kh[NLOCK]; static float khp[NLOCK], kmax[NLOCK]; static int nlock;
static int lockAt(int p) { int x = p % S, y = p / S; for (int i = 0; i < nlock; i++) if (khp[i] > 0 && x >= kx[i] && y >= ky[i] && x < kx[i] + kw[i] && y < ky[i] + kh[i]) return i; return -1; }
static void lockShow(int i, int k) { int v = 234 + (int)(19.99f * khp[i] / kmax[i]); if (v > 253) v = 253; for (int y = ky[i]; y < ky[i] + kh[i]; y++) for (int x = kx[i]; x < kx[i] + kw[i]; x++) { int p = y * S + x; if (g[p] != v) { was = v; g[p] = v; if (k >= 0) push(p, k); } } }
API void addLock(int x, int y, int w, int h, float hp, float max) { if (nlock < NLOCK) { kx[nlock] = x; ky[nlock] = y; kw[nlock] = w; kh[nlock] = h; khp[nlock] = hp; kmax[nlock] = max; if (hp > 0) lockShow(nlock, -1); else for (int v = y; v < y + h; v++) for (int u = x; u < x + w; u++) if (g[v * S + u] >= 234 && g[v * S + u] < 254) g[v * S + u] = 0; /* a save written while the lock broke: its square still held the plate, nothing could ever break it */ nlock++; } }
static int lockHit(int p, int d, int k) { int i = lockAt(p); if (i < 0) return 0; hitsPix++; khp[i] -= d; if (khp[i] > 0) { lockShow(i, 255); was = g[p]; push(p, 128 + k); return 0; } khp[i] = 0; for (int y = ky[i]; y < ky[i] + kh[i]; y++) for (int x = kx[i]; x < kx[i] + kw[i]; x++) if (g[y * S + x]) brk(y * S + x, k); event(14, kx[i] + kw[i] * .5f, ky[i] + kh[i] * .5f, i); if (hole && i < 3 && khp[0] <= 0 && khp[1] <= 0 && khp[2] <= 0) burstOut(); return 1; }
/* currents of world 4: a direction per square of 8 px, they turn the balls and leave their speed alone */
static signed char *wind; static int windy; API signed char *windOn(void) { if (!wind) wind = get(2 * S8 * S8); windy = 1; return wind; } /* before any scratch() in use */
#define TURN 1.5f
/* portals of world 5: square openings, i leads to out[i] (-1: exit only). They sleep as pixels nobody can break until a ball touches them; then both ends open for good */
#define NPORT 128
static short qx[NPORT], qy[NPORT], qs[NPORT], qo[NPORT], qt[NPORT]; static int nport, jumps; static u8 *pg; API void portOn(void) { if (!pg) pg = get(S8 * S8); } /* before any scratch() in use */
static int portAt(float x, float y) { int k = pg[((int)y >> 3) * S8 + ((int)x >> 3)]; if (!k) return 0; for (int i = 0; i < nport; i++) if (x >= qx[i] && y >= qy[i] && x < qx[i] + qs[i] && y < qy[i] + qs[i]) return i + 1; return 0; }
static void portOpen(int i) { for (int y = qy[i]; y < qy[i] + qs[i]; y++) for (int x = qx[i]; x < qx[i] + qs[i]; x++) { int p = y * S + x; if (g[p] == 229) { was = 229; g[p] = 0; int b = (y >> 3) * S8 + (x >> 3); occ[b]--; push(p, 255); light(b); if (near_[b]) seeAt(p); } } }
API void addPort(int x, int y, int s, int out, int from, int fresh) { if (nport >= NPORT) return; qx[nport] = x; qy[nport] = y; qs[nport] = s; qo[nport] = out; qt[nport] = from; nport++; for (int v = y >> 3; v <= (y + s - 1) >> 3; v++) for (int u = x >> 3; u <= (x + s - 1) >> 3; u++) pg[v * S8 + u] = 1; if (fresh) for (int v = y; v < y + s; v++) for (int u = x; u < x + s; u++) g[v * S + u] = 229; }
static int wake(int p) { int x = p % S, y = p / S; for (int i = 0; i < nport; i++) if (x >= qx[i] && y >= qy[i] && x < qx[i] + qs[i] && y < qy[i] + qs[i]) { int o = qo[i] >= 0 ? qo[i] : -1; if (o < 0) return 0; portOpen(i); portOpen(o); event(15, qx[i] + qs[i] * .5f, qy[i] + qs[i] * .5f, i); event(15, qx[o] + qs[o] * .5f, qy[o] + qs[o] * .5f, o); return 1; } return 0; }
/* the black hole of world 6: pulls, swallows what crosses its edge, and gives every ball back once its three anchors (locks 0 to 2) are broken */

API void holeSet(float x, float y, float rad, float reach, float pull, int fresh) { ox = x; oy = y; orad = rad; oreach = reach; opull = pull; hole = 1; if (fresh) for (int v = y - rad - 2; v <= y + rad + 2; v++) for (int u = x - rad - 2; u <= x + rad + 2; u++) if ((u + .5f - x) * (u + .5f - x) + (v + .5f - y) * (v + .5f - y) < (rad + 1.5f) * (rad + 1.5f) && g[v * S + u] == 254) g[v * S + u] = 0; }
/* what the world does to a flying ball in dt: a change of direction, never of speed. Used by the aim preview too */
static void bend(float x, float y, float *vx_, float *vy_, float *ac_, int f, float dt) { float a = 0, b = 0;
  if (windy) { const signed char *w = wind + 2 * (((int)y >> 3) * S8 + ((int)x >> 3)); a = w[0] * (TURN / 127) * dt; b = w[1] * (TURN / 127) * dt; }
  if (hole) { float c = ox - x, d = oy - y, l = c * c + d * d; if (l < oreach * oreach) { float q = SQ(l) + 1e-3f, k = opull * (orad / q) * (1 - q / oreach) * dt; a += c / q * k; b += d / q * k; } }
  if (a == 0 && b == 0) return; if (f & DIR) { *ac_ += AB(*vx_) > AB(*vy_) ? b : a; if (*ac_ > 1 || *ac_ < -1) { float s = *ac_ > 0 ? 1 : -1; if (AB(*vx_) > AB(*vy_)) { *vx_ = 0; *vy_ = s; } else { *vy_ = 0; *vx_ = s; } *ac_ = 0; } return; }
  float p = *vx_ + a, q = *vy_ + b, l = SQ(p * p + q * q); if (l > 1e-4f) { *vx_ = p / l; *vy_ = q / l; } }
API void holeEaten(int t, int n) { eaten[t] = n; }
API int holeOf(int t) { return eaten[t]; }
/* 1 if the pixel broke */
static int damage(int p, int d, int k, int silver) { int v = g[p]; if (!v || v >= 254) return 0; if (v == 229) { wake(p); return 0; } if (v >= 234) return lockHit(p, d, k); if (v >= 230) { if (v >= 232 && !silver) return 0; collect(p, k); return 1; } int h = v > 100 ? v - 100 : v; hitsPix++; if (d >= h) { brk(p, k); return 1; } was = v; g[p] = v - d; push(p, 128 + k); return 0; }
static u8 pj[NPOI]; static float pw[NPOI]; /* jumps left, given away at the first tick; time to the next tick. Measured on the owner's recording: ticks 1 / rate apart, the first one 1 to 1.4 times that after the contact, a clock per pixel */
static void poison(int p, int ticks, int jumps) { int v = g[p]; if (v < 1 || v > 100 || npoi >= NPOI) return; g[p] = v + 100; was = v; push(p, 255); poi[npoi] = p; pw[npoi] = poiEvery * (1 + .4f * rf()); pj[npoi] = jumps > 250 ? 250 : jumps; pot[npoi++] = ticks; }
static const signed char OFF[8][2] = { {1,0},{-1,0},{0,1},{0,-1},{1,1},{-1,1},{1,-1},{-1,-1} };
static int bare(int q) { return !g[q - 1] || !g[q + 1] || !g[q - S] || !g[q + S]; }
static int bare2(int q) { if (bare(q)) return 1; for (int k = 0; k < 4; k++) if (bare(q + OFF[k][0] + OFF[k][1] * S)) return 1; return 0; }
static int seen(int q) { if (bare2(q)) return 1; for (int k = 0; k < 4; k++) if (bare2(q + OFF[k][0] + OFF[k][1] * S)) return 1; return 0; } /* the three visible layers */
/* the poison of a pixel jumps to one visible neighbour, which can jump once less */
static void poisonTick(float dt) { int n = npoi, m = 0, T = 1; for (int i = 0; i < 10; i++) if (P[i][PTICKS] > T) T = P[i][PTICKS];
  for (int i = 0; i < n; i++) { u32 p = poi[i]; int v = g[p]; if (v < 101 || v > 200) continue; if ((pw[i] -= dt) > 0) { poi[m] = p; pj[m] = pj[i]; pw[m] = pw[i]; pot[m++] = pot[i]; continue; } if (pj[i]) { int a = rnd() & 7; for (int k = 0; k < 8; k++) { const signed char *o = OFF[(a + k) & 7]; int q = p + o[0] + o[1] * S, w = g[q]; if (w > 0 && w <= 100 && seen(q)) { poison(q, T, pj[i] - 1); break; } } pj[i] = 0; }
    if (v == 101) { brk(p, 12); continue; } was = v; g[p] = v - 1; if (--pot[i] == 0) g[p] -= 100; push(p, 128 + 12); if (pot[i]) { poi[m] = p; pj[m] = 0; pw[m] = pw[i] + poiEvery; pot[m++] = pot[i]; } } /* kind 12: a poison tick */
  for (int i = n; i < npoi; i++) { poi[m] = poi[i]; pj[m] = pj[i]; pw[m] = pw[i]; pot[m++] = pot[i]; } npoi = m; }
static void boltAdd(float a, float b, float c, float d) { if (nbolt < NBOLT) { float *q = bolt + 4 * nbolt++; q[0] = a; q[1] = b; q[2] = c; q[3] = d; } }
/* lightning: the 8 directions in a random order, the first pixel within reach (in the owner's recordings it never misses when one is) */
static void strike(int i, const float *p) { int a = rnd() & 7; for (int k = 0; k < 8; k++) { const signed char *o = OFF[(a + k * 3) & 7]; int x = bx[i], y = by[i]; for (int s = 0; s < p[LRANGE]; s++) { x += o[0]; y += o[1]; int q = y * S + x, v = g[q]; if (!v) continue; if (v >= 254 || v == 232 || v == 233 || v == 229) break; boltAdd(bx[i], by[i], x + .5f, y + .5f); damage(q, p[LDMG], 3, 0); cl[i] = 0; return; } } }
static void norm(int i) { float l = SQ(vx[i] * vx[i] + vy[i] * vy[i]); if (l < 1e-6f) { vx[i] = 1; vy[i] = 0; } else { vx[i] /= l; vy[i] /= l; } }
/* only the directional ball flies straight along a row or a column */
#define SKEW .009f /* half a degree, at launch only. Measured on the owner's recording: a speed ball shot 0.6 degrees off kept that exact angle over 14 bounces, so bounces are exact */
static void skew(int i) { if (AB(vx[i]) < SKEW) vx[i] = (vx[i] > 0 || (vx[i] == 0 && rnd() & 1) ? SKEW : -SKEW) * (1 + .3f * rf()); else if (AB(vy[i]) < SKEW) vy[i] = (vy[i] > 0 || (vy[i] == 0 && rnd() & 1) ? SKEW : -SKEW) * (1 + .3f * rf()); norm(i); }
#define HITS 3 /* a silver ball bounces off white pixels and disappears at the 3rd in a row; the first ordinary pixel stops it, unless it can go through some */
/* a ball meets a full cell; returns 1 if it goes through */
static int meet(int i, int t, int f, const float *p, int q) { int v = g[q]; if (v >= 254) { hitsWall++; if ((f & (SILV | GOLD)) && ++hy[i] >= HITS) fu[i] = 0; return 0; }
  if (f & (SILV | GOLD)) { if (v == (f & SILV ? 232 : 233)) { damage(q, 200, t, 1); return 1; } if (v >= 232 || v == 229) { if (v == 229) wake(q); return 0; } if (fu[i] <= 1) { fu[i] = 0; return 0; } damage(q, 200, t, 1); fu[i] -= 1; hy[i] = 0; if ((f & SILV) && fu[i] <= 15) { hx[i] = 2 + (hx[i] - 2) * .6f; sl[i] = .5f; } return 1; } /* hx: speed, hy: hits in a row. The golden ball does with the golden pixel what the silver one does with silver pixels */
  if (v == 233) { goldHits++; return 0; } /* an ordinary ball bounces off the golden pixel and earns a golden ball */
  if (v == 229) { wake(q); return 0; } if (v != 232) cl[i] = 0; int h = v >= 234 ? 999 : v >= 230 ? 1 : v > 100 ? v - 100 : v, b = damage(q, p[DMG], t, 0);
  if (f & SMASH) { int n = p[SCOUNT], a = rnd() & 7, d = p[SDMG], hit[8], m = 0; for (int k = 0; k < 8 && m < n; k++) { const signed char *o = OFF[(a + k * 3) & 7]; int w = q + o[0] + o[1] * S; if (g[w] && g[w] < 232 && g[w] != 229) hit[m++] = w; /* covered ones too, seen in the owner's recording */ } for (int k = 0; k < m; k++) damage(hit[k], d, t, 0); }
  if ((f & POISON) && !b) poison(q, p[PTICKS], p[PSPREAD]);
  if (b && (f & PIERCE) && h <= p[PRC]) return 1; return 0; }
static void segAdd(float a, float b, float c, float d, int t) { if (nseg < NSEG) { float *q = seg + 5 * nseg++; q[0] = a; q[1] = b; q[2] = c; q[3] = d; q[4] = t; } }
API int launch(int t, float x, float y, float dx, float dy) { if (nb >= MAXB || x < 1 || y < 1 || x >= S - 1 || y >= S - 1 || g[(int)y * S + (int)x] || (hole && (ox - x) * (ox - x) + (oy - y) * (oy - y) < orad * orad)) return -1; int i = nb++, f = P[t][FLAGS]; float l = SQ(dx * dx + dy * dy); if (l < 1e-6f) { dx = 0; dy = -1; l = 1; } dx /= l; dy /= l; if (f & DIR) { if (AB(dx) > AB(dy)) { dx = dx > 0 ? 1 : -1; dy = 0; y = (int)y + .5f; } else { dy = dy > 0 ? 1 : -1; dx = 0; x = (int)x + .5f; } } /* down the middle of its row or column: it clears one, never two (in the original a ball on the line between two rows clears both; the owner does not want that) */
  bx[i] = px_[i] = x; by[i] = py_[i] = y; vx[i] = hx[i] = dx; vy[i] = hy[i] = dy; bt[i] = t; tm[i] = rf(); fu[i] = P[t][FUEL]; ag[i] = cl[i] = sl[i] = ac[i] = 0; pin[i] = pg ? portAt(x, y) : 0; if (f & (SILV | GOLD)) { hx[i] = P[t][SPD]; hy[i] = 0; } if (!(f & (DIR | SILV | GOLD))) skew(i); if (f & GRAV) { fu[i] = P[t][SPD]; hx[i] = vx[i]; hy[i] = vy[i]; } return i; }
static void drop(int i) { nb--; bx[i] = bx[nb]; by[i] = by[nb]; px_[i] = px_[nb]; py_[i] = py_[nb]; vx[i] = vx[nb]; vy[i] = vy[nb]; hx[i] = hx[nb]; hy[i] = hy[nb]; tm[i] = tm[nb]; fu[i] = fu[nb]; ag[i] = ag[nb]; cl[i] = cl[nb]; sl[i] = sl[nb]; bt[i] = bt[nb]; ac[i] = ac[nb]; pin[i] = pin[nb]; }
/* one ball of a type back: in flight for 2 s at least, the one that has gone longest without taking health from a pixel or a lock or breaking one (the owner's rule: white walls do not count, so a ball stuck between two of them comes back first; the original counts every collision) */
API int recall(int t) { int b = -1; for (int i = 0; i < nb; i++) if (bt[i] == t && ag[i] >= 2 && (b < 0 || cl[i] > cl[b])) b = i; if (b < 0) return 0; event(6, bx[b], by[b], t); drop(b); return 1; }
static int nearest(float x, float y, int type) { int b = -1; float bd = 1e18f; for (int i = 0; i < nspec; i++) if (st[i] == type && ss[i] != 2) { float a = sx[i] - x, c = sy[i] - y, d = a * a + c * c; if (d < bd) { bd = d; b = i; } } return b; }
API void clearFrame(void) { nchg = nbolt = nseg = nopen = nev = over = jumps = 0; hitsWall = hitsPix = 0; }
#define RB .15f
static inline float flt(double v) { float f = v; return f > v && f == (float)(int)f ? f * (1 - 1.2e-7f) : f; } /* never rounded up into the next cell */
static inline int cx_(double v, float d) { return (int)(v + (d > 0 ? RB : -RB)); }
/* pull of the golden pixel on golden balls by distance, and of the nearest silver pixel on silver balls (21 px/s2 measured on the owner's recording, 40 at the pixel itself is an estimate: the wiki gives the curve, not the strength: the wiki only gives the curve) */
#define SEEK_TOP 24
#define SEEK_PULL 18.f /* px/s2 at the pixel. The recording of the original gives 21.4 at about 170 px, so 31 at the pixel, start 11 to 12 px/s, no drag, top 40 (wiki). Softer here, the owner's wish: he plays closer in, where the same speed looks far too fast */
static float pullOf(int f, float d) { if (f & SILV) { float k = 1 - d / 1000; return k > 0 ? SEEK_PULL * k * k : 0; } /* golden: the wiki's curve (5000 at 100 px, 2500, 1000, 100 at 3000) in the unit of the silver one, level under 100 px */ static const float D[5] = { 0, 100, 500, 1000, 3000 }, F[5] = { 1, 1, .5f, .2f, .05f }; for (int k = 0; k < 4; k++) if (d < D[k + 1]) return SEEK_PULL * (F[k] + (F[k + 1] - F[k]) * (d - D[k]) / (D[k + 1] - D[k])); return 0; }
/* a ball enters a portal: same place, same direction at the other end */
static inline void port(int i, int t, int tail, double *x, double *y, float *lx, float *ly) { if (!pg[((int)*y >> 3) * S8 + ((int)*x >> 3)]) { pin[i] = 0; return; } int k = portAt(*x, *y); if (k == pin[i]) return; int o = k ? qo[k - 1] : -1; if (o < 0) { pin[i] = k; return; } if (tail) segAdd(*lx, *ly, *x, *y, t); *x += qx[o] - qx[k - 1]; *y += qy[o] - qy[k - 1]; *lx = *x; *ly = *y; pin[i] = o + 1; jumps++; if (jumps < 40) event(18, *x, *y, t); }
/* the hole closes: every ball it took comes back, the same angle between any two */
static void burstOut(void) { pendAll = 1; }
static void giveBack(void) { int n = 0, left[12], t = 0; for (int k = 0; k < 12; k++) n += left[k] = eaten[k]; hole = 0; pendAll = 0; float a0 = 6.2832f * rf(); for (int j = 0; j < n; j++) { for (int k = 0; k < 12 && !left[t]; k++) t = (t + 5) % 12; left[t]--; float a = a0 + 6.28318f * j / n, dx = cs(a + 1.5707963f), dy = cs(a); int i = launch(t, ox + dx * orad * .5f, oy + dy * orad * .5f, dx, dy); if (i >= 0 && !((int)P[t][FLAGS] & DIR)) { vx[i] = dx; vy[i] = dy; if (!((int)P[t][FLAGS] & (SILV | GOLD))) { hx[i] = dx; hy[i] = dy; } } t = (t + 5) % 12; } for (int k = 0; k < 12; k++) eaten[k] = 0; event(17, ox, oy, n); }
API void update(float dt, int segs) { if (npoi) poisonTick(dt);
  for (int i = nb - 1; i >= 0; i--) { int t = bt[i], f = P[t][FLAGS]; const float *p = P[t]; float n = p[SPD] * dt; double x = px_[i], y = py_[i]; float lx = x, ly = y; int left = segs, tail = p[SPD] > 6.3f; /* slow balls leave no trail */ ag[i] += dt; cl[i] += dt;
    if (windy || hole) { if (hole) { float a = ox - x, b = oy - y; if (a * a + b * b < orad * orad) { eaten[t]++; event(16, x, y, t); drop(i); continue; } } if (!(f & (SILV | GOLD))) bend(x, y, vx + i, vy + i, ac + i, f, dt); }
    if (f & (SILV | GOLD)) { tm[i] += dt; if (fu[i] <= 0 || tm[i] > 240) { event(5, x, y, t); drop(i); continue; } int k = nearest(x, y, f & SILV ? 2 : 3); if (k >= 0) { float a = sx[k] + .5f - x, c = sy[k] + .5f - y, l = SQ(a * a + c * c) + 1e-3f, w = pullOf(f, l) * dt, v0 = hx[i], top_ = SEEK_TOP; vx[i] = vx[i] * v0 + a / l * w; vy[i] = vy[i] * v0 + c / l * w; float v1 = SQ(vx[i] * vx[i] + vy[i] * vy[i]); norm(i); if (sl[i] > 0) { sl[i] -= dt; if (v1 > v0) v1 = v0; } hx[i] = v1 > top_ ? top_ : v1; } n = hx[i] * dt; }
    else { if (f & GRAV) { float v0 = fu[i], w = p[PULL] * dt; vx[i] = vx[i] * v0 + hx[i] * w; vy[i] = vy[i] * v0 + hy[i] * w; float v1 = SQ(vx[i] * vx[i] + vy[i] * vy[i]); norm(i); fu[i] = v1 > p[SPD] ? p[SPD] : v1; n = fu[i] * dt; } /* accelerates towards where it was shot, up to its speed; bounces lose nothing */ if (f & LIGHT) { tm[i] += p[LRATE] * dt; bx[i] = x; by[i] = y; while (tm[i] >= 1) { tm[i] -= 1; strike(i, p); } } }
    while (n > 1e-4f) { float ax = vx[i], ay = vy[i], m = 0; int b = ((int)y >> 3) * S8 + ((int)x >> 3);
      if (!occ[b]) { float X0 = x - (((int)x >> 3) << 3), Y0 = y - (((int)y >> 3) << 3), mx = ax > 1e-4f ? (7.8f - X0) / ax : ax < -1e-4f ? (.2f - X0) / ax : 99, my = ay > 1e-4f ? (7.8f - Y0) / ay : ay < -1e-4f ? (.2f - Y0) / ay : 99; m = mx < my ? mx : my; if (m > n) m = n; }
      int skip = m > .8f; float s = skip ? m : n < .8f ? n : .8f; n -= s;
      if (skip) { x += ax * (double)s; y += ay * (double)s; if (pg) port(i, t, tail, &x, &y, &lx, &ly); continue; }
      int bn = 0; double nx = x + ax * (double)s; int q = (int)y * S + cx_(nx, ax); if (g[q] && !meet(i, t, f, p, q)) { if (vx[i] * ax > 0) vx[i] = -vx[i]; bn = 1; } else x = nx;
      double ny = y + ay * (double)s; q = cx_(ny, ay) * S + (int)x; if (g[q] && !meet(i, t, f, p, q)) { if (vy[i] * ay > 0) vy[i] = -vy[i]; bn = 1; } else y = ny;
      if (pg) port(i, t, tail, &x, &y, &lx, &ly); if (bn && left > 0) { left--; if (tail) segAdd(lx, ly, x, y, t); lx = x; ly = y; } if ((f & (SILV | GOLD)) && fu[i] <= 0) break; }
    px_[i] = x; py_[i] = y; bx[i] = flt(x); by[i] = flt(y); if (tail) segAdd(lx, ly, bx[i], by[i], t); }
  if (pendAll) giveBack();
  for (int i = 0; i < nb; i++) { head[3 * i] = bx[i]; head[3 * i + 1] = by[i]; head[3 * i + 2] = bt[i]; } }
/* path preview: x, y pairs of the first bounces of a ball of type t */
API int trace(int t, float x, float y, float dx, float dy, float len, int bounces) { int f = P[t][FLAGS], n = 0; float l = SQ(dx * dx + dy * dy) + 1e-6f; dx /= l; dy /= l; if (f & DIR) { if (AB(dx) > AB(dy)) { dx = dx > 0 ? 1 : -1; dy = 0; } else { dy = dy > 0 ? 1 : -1; dx = 0; } } tr[n++] = x; tr[n++] = y;
  float ac_ = 0, st_ = .5f / (P[t][SPD] > 1 ? P[t][SPD] : 1); int in_ = pg ? portAt(x, y) : 0, cnt_ = 0;
  while (len > 0) { len -= .5f; int bn = 0; if (windy || hole) { bend(x, y, &dx, &dy, &ac_, f, st_); if (++cnt_ % 6 == 0 && n < 60) { tr[n++] = x; tr[n++] = y; } } if (pg) { int k = portAt(x, y); if (k != in_) { if (k && qo[k - 1] >= 0) { tr[n++] = x; tr[n++] = y; return n / 2; } in_ = k; } } float nx = x + dx * .5f; if (g[(int)y * S + cx_(nx, dx)]) { dx = -dx; bn = 1; } else x = nx; float ny = y + dy * .5f; if (g[cx_(ny, dy) * S + (int)x]) { dy = -dy; bn = 1; } else y = ny; if (bn) { tr[n++] = x; tr[n++] = y; if (--bounces <= 0) return n / 2; } } tr[n++] = x; tr[n++] = y; return n / 2; }
/* nearest empty cell to a point, within r; -1 if none */
API int openNear(float X, float Y, int r) { int x = X, y = Y, best = -1, bd = 1 << 30; if (x >= 0 && y >= 0 && x < S && y < S && !g[y * S + x]) return y * S + x; for (int v = y - r; v <= y + r; v++) for (int u = x - r; u <= x + r; u++) if (u > 0 && v > 0 && u < S && v < S && !g[v * S + u]) { int d = (u - x) * (u - x) + (v - y) * (v - y); if (d < bd) { bd = d; best = v * S + u; } } return bd <= r * r ? best : -1; }
/* ---- terrain: two octaves of value noise bend the hardness, which grows with the distance from the start */
static u32 hh(int x, int y, u32 s) { u32 h = x * 374761393u + y * 668265263u + s * 2246822519u; h = (h ^ (h >> 13)) * 1274126177u; return h ^ (h >> 16); }
static float vn(float x, float y, u32 s) { int a = (int)x, b = (int)y; float u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); float q = (hh(a, b, s) & 65535) * (1 - u) + (hh(a + 1, b, s) & 65535) * u, w = (hh(a, b + 1, s) & 65535) * (1 - u) + (hh(a + 1, b + 1, s) & 65535) * u; return (q * (1 - v) + w * v) / 65535.f; }
/* health as in the original (stitched map of the owner's recordings, see README 0.36): ONE pattern of 1 to 7 everywhere, and regions about 70 px wide that add the same number to every pixel. Close to the start 0 for most regions, else one of three values per map; further out fewer regions stay at 0 and the values grow by `red` * `slope` * distance */
static float tune[8] = { 2.567f, 72, 26, .6f, 8.672f, .983f, .101f, 5 }; /* folds of the noise, size of the regions, how much their borders wander, share of regions that add nothing near the start, size of the bands, share of the large noise, jitter per pixel, width of a border */ API void setTune(int i, float v) { tune[i] = v; }
static float gr(u32 h, float u, float v) { static const float X[8] = { 1, .7071f, 0, -.7071f, -1, -.7071f, 0, .7071f }, Y[8] = { 0, .7071f, 1, .7071f, 0, -.7071f, -1, -.7071f }; return X[h >> 13 & 7] * u + Y[h >> 13 & 7] * v; }
static float gn(float x, float y, u32 s) { int a = (int)x, b = (int)y; float u = x - a, v = y - b, p = u * u * u * (u * (u * 6 - 15) + 10), q = v * v * v * (v * (v * 6 - 15) + 10); float l = gr(hh(a, b, s), u, v) * (1 - p) + gr(hh(a + 1, b, s), u - 1, v) * p, m = gr(hh(a, b + 1, s), u, v - 1) * (1 - p) + gr(hh(a + 1, b + 1, s), u - 1, v - 1) * p; return .5f + .7071f * (l * (1 - q) + m * q); }
/* 0.40: fitted on 14,400 pixels of the second visible layer, stitched from 25 minutes of the owner's own game: one octave of gradient noise, folded (value noise in two octaves before: shares were right, bands broken up). README 0.40 */
static int step_(float t) { return t < .370f ? 2 : t < .718f ? 3 : t < .813f ? 4 : t < .865f ? 5 : 6; }
static int base(float n) { n += 4; n -= (int)n; n = 2 * n - 1; if (n < 0) n = -n; return n < .367f ? 1 : n < .694f ? step_((n - .367f) / .327f) : 7; } /* folded: 1, then 2 to 6, then 7 and back, so that no tier can fill a large area */
static const u8 LV[3][3] = { { 1, 2, 2 }, { 4, 4, 5 }, { 6, 9, 9 } }; /* seen near the start: 9 and 4; 1, 4 and 5; 1, 2 and 4; 2, 4, 5 and 11; 2 and 6 */
static const u8 LF[16] = { 1, 2, 3, 3, 3, 4, 4, 4, 4, 4, 5, 5, 6, 7, 8, 9 }; /* far out, about 1.2 million pixels left: 4 and 3 lead, next to nothing at 0 */
#define KEEP 64 /* a region where a pixel of 1 stays 1 and the others gain: 1 region in 15 near the start, 1 in 4 far out */
/* what the region (gx, gy) adds */
static float level(int gx, int gy, float X, float Y, u32 s, float red, float slope, int *keep) { float c = S / 2.f, px = SQ((X - c) * (X - c) + (Y - c) * (Y - c)), d = px / R; *keep = 0; if (px < 62) return 0; u32 h = hh(gx, gy, s + 61), w = hh(gx, gy, s + 63); float zero = px < 90 ? tune[3] : px < 180 ? tune[3] - .2f * (px - 90) / 90 : px < 560 ? tune[3] - .2f : tune[3] - .2f - (px - 560) / 200 * .33f; if (zero < .07f) zero = .07f; /* 0.41: many regions add nothing until about a million pixels are mined, then hardly any (second layer of the owner's whole game, 220,000 readings) */ if ((h & 1023) / 1023.f < zero) return 0; int k = (h >> 10) % 3; u32 q = px < 260 ? hh(k, 0, s + 62) : h >> 13; float v = px < 260 ? LV[k][q % 3] : LF[(w >> 4) & 15], f = red / 10, far = px < 1000 ? px / 1000 : 1; f = f > 1 ? 1 + (f - 1) * .5f * far : f; v = (int)(v * f + red * slope * d + .5f); float kp = px < 100 ? 0 : px < 400 ? .07f + (px - 100) / 300 * .18f : .25f; if (v > 1 && ((w >> 12) & 1023) / 1023.f < kp) *keep = KEEP; return v; }
static int region(float x, float y, u32 s, float red, float slope) { float C = tune[1], w = tune[2]; x += w * (vn(x / 34 + 3, y / 34 + 3, s + 21) - .5f); y += w * (vn(x / 34 + 80, y / 34 + 9, s + 22) - .5f); int gx = x / C, gy = y / C; float a = 1e9f, b = 1e9f, ax = 0, ay = 0, bx_ = 0, by_ = 0; int ai = 0, aj = 0, bi = 0, bj = 0;
  for (int j = gy - 1; j <= gy + 1; j++) for (int i = gx - 1; i <= gx + 1; i++) { u32 h = hh(i + 9, j + 9, s + 60); float X = (i + .12f + .76f * (h & 1023) / 1023.f) * C, Y = (j + .12f + .76f * ((h >> 10) & 1023) / 1023.f) * C, l = SQ((X - x) * (X - x) + (Y - y) * (Y - y)); if (l < a) { b = a; bx_ = ax; by_ = ay; bi = ai; bj = aj; a = l; ax = X; ay = Y; ai = i; aj = j; } else if (l < b) { b = l; bx_ = X; by_ = Y; bi = i; bj = j; } }
  int keep, k2; float v = level(ai, aj, ax, ay, s, red, slope, &keep), t = (b - a) / tune[7]; if (t < 1) { float o = level(bi, bj, bx_, by_, s, red, slope, &k2); v += (o - v) * .5f * (1 - t); } return (int)(v + .5f) + keep; }
/* what the regions add at a point, so that the page can pick a map of fair difficulty without making it. R must be known */
API int regionAt(float x, float y, u32 seed, int r, float red, float slope) { R = r; return region(x, y, seed, red, slope) & (KEEP - 1); }
/* bits: wall plane then breakable plane. rows y0..y1, so that the page can show progress */
API void gen(const u8 *bits, int y0, int y1, u32 seed, int r, float red, float slope, float stretch) { u32 N = (u32)S * S; const u8 *D = bits + N / 8; R = r; float c = S / 2.f;
#define NOISE(X, Y) (tune[0] * stretch * (gn((X) / tune[4] + 50, (Y) / tune[4] + 50, seed) * tune[5] + gn((X) / (tune[4] * .45f) + 90, (Y) / (tune[4] * .45f) + 50, seed + 7) * (1 - tune[5]))) /* fitted on the clusters of tiers in the owner's recordings, see README */
  for (int y = y0; y < y1; y++) { float n0 = 0, n1 = NOISE(0, y); for (int x = 0; x < S; x += 4) { n0 = n1; float nm = NOISE(x + 2, y); n1 = NOISE(x + 4, y); float dx = x + 2 - c, dy = y - c, px = SQ(dx * dx + dy * dy); int add = px > 36 && px < R * 1.02f ? region(x + 2, y, seed, red, slope) : 0;
    for (int k = 0; k < 4; k++) { u32 p = y * S + x + k; int v = 254; if (bits[p >> 3] >> (p & 7) & 1) v = 255; else if (D[p >> 3] >> (p & 7) & 1) { v = base((k < 2 ? n0 + (nm - n0) * k * .5f : nm + (n1 - nm) * (k - 2) * .5f) + ((hh(x + k, y, seed + 5) & 1023) / 1023.f - .5f) * tune[6]); if (v > 1 || !(add & KEEP)) v += add & (KEEP - 1); } else if (AB(x + k + .5f - c) < 2 && AB(y + .5f - c) < 2) v = 0; g[p] = v; } } } }
static int okAt(int x, int y, int r) { for (int v = -r; v <= r; v++) for (int u = -r; u <= r; u++) { int c = g[(y + v) * S + x + u]; if (c < 1 || c > 100) return 0; } return 1; }
static int spot(float a, float b, int t) { for (int k = 0; k < 4000; k++) { float dx, dy, l; do { dx = rf() * 2 - 1; dy = rf() * 2 - 1; l = dx * dx + dy * dy; } while (l > 1 || l < .01f); l = SQ(l); float d = SQ(a * a + (b * b - a * a) * rf()) * R / l; int x = S / 2 + dx * d, y = S / 2 + dy * d; if (x < 8 || y < 8 || x >= S - 8 || y >= S - 8 || !okAt(x, y, 1)) continue; int near = 0; for (int i = 0; i < nspec && !near; i++) { int p = sx[i] - x, q = sy[i] - y; near = p * p + q * q < (st[i] == t && t == 2 ? 170 * 170 : 30); } if (near) continue;
    sx[nspec] = x; sy[nspec] = y; st[nspec] = t; ss[nspec] = 0; mark(nspec); nspec++; g[y * S + x] = 230 + t; return 1; } return 0; }
/* n special pixels of type t between two distances (parts of the radius) */
API int place(int t, int n, float a, float b) { int k = 0; while (n-- > 0 && nspec < NSPEC) k += spot(a, b, t); return k; }
/* the golden pixel of a world not finished yet (owner, 27 Dec 2026): among the tenth of the pixels furthest from the start, on top of a drawn shape if there is one: its tip, else its top, else beside it. Returns 4, 3, 2, or 1 without any shape, 0 for none. goldFrom: where that tenth begins */
static float goldR; static int solid(int x, int y) { float dx = x + .5f - S / 2.f, dy = y + .5f - S / 2.f; return g[y * S + x] == 255 && dx * dx + dy * dy < (R - 6.f) * (R - 6.f); } /* the rim of the map is no shape */
API float goldFrom(void) { return goldR; }
API int goldEdge(void) { static u32 h[8192]; for (int i = 0; i < 8192; i++) h[i] = 0; double all = 0, a = 0; float c = S / 2.f; for (int y = 0; y < S; y++) for (int x = 0; x < S; x++) { int v = g[y * S + x]; if (v > 0 && v < 240) { float dx = x + .5f - c, dy = y + .5f - c; h[(int)SQ(dx * dx + dy * dy)]++; all++; } }
  int r0 = 8191; while (r0 > 0 && (a += h[r0]) < all * .1) r0--; goldR = ++r0; int n[4] = { 0, 0, 0, 0 }, px[4], py[4];
  for (int y = 12; y < S - 12; y++) for (int x = 12; x < S - 12; x++) { int v = g[y * S + x]; if (v < 1 || v > 100) continue; float dx = x + .5f - c, dy = y + .5f - c, d = dx * dx + dy * dy; if (d < (float)r0 * r0 || d > (R - 10.f) * (R - 10.f)) continue; int L = 0;
    if (solid(x, y + 1)) { int k = 0, top = 0, low = 0; for (int q = 1; q <= 8; q++) for (int u = -4; u <= 4; u++) k += solid(x + u, y + q); for (int u = -8; u <= 8; u++) { top += solid(x + u, y + 1); low += solid(x + u, y + 8); } L = k >= 14 && top <= 5 && low >= top + 4 ? 3 : k >= 34 ? 2 : k >= 14 ? 1 : 0; }
    else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1)) { int k = 0; for (int q = -4; q <= 4; q++) for (int u = -4; u <= 4; u++) k += solid(x + u, y + q); L = k >= 14; }
    int near = 0; if (L) for (int i = 0; i < nspec && !near; i++) { int p = sx[i] - x, q = sy[i] - y; near = p * p + q * q < 30; } else if (!okAt(x, y, 1) || (rnd() & 63)) continue; if (near) continue; if (rnd() % ++n[L] == 0) { px[L] = x; py[L] = y; } }
  int L = n[3] && (!n[2] || rf() < .6f) ? 3 : n[2] ? 2 : n[1] ? 1 : n[0] ? 0 : -1; if (L < 0 || nspec >= NSPEC) return 0; sx[nspec] = px[L]; sy[nspec] = py[L]; st[nspec] = 3; ss[nspec] = 0; mark(nspec); nspec++; g[py[L] * S + px[L]] = 233; return L + 1; }
API void addSpec(int x, int y, int t, int k) { sx[nspec] = x; sy[nspec] = y; st[nspec] = t; ss[nspec] = k; mark(nspec); nspec++; }
/* counters from the grid, after generation or loading */
static int half(int i) { int n = 0; for (int y = qy[i]; y < qy[i] + qs[i]; y++) for (int x = qx[i]; x < qx[i] + qs[i]; x++) n += g[y * S + x] == 229; return n < qs[i] * qs[i]; }
API double recount(int fresh) { remain = 0; for (int i = 0; i < nport; i++) { int o = qo[i]; if (o >= 0 && (half(i) || half(o))) for (int k = 0; k < 2; k++, o = i) for (int y = qy[o]; y < qy[o] + qs[o]; y++) for (int x = qx[o]; x < qx[o] + qs[o]; x++) if (g[y * S + x] == 229) g[y * S + x] = 0; } /* a save written while a portal woke: one end open, the other asleep in its square, and balls would arrive inside it */
  for (int i = 0; i < S8 * S8; i++) occ[i] = dig[i] = 0, lit[i] = 0; npoi = 0; nopen = 0; for (int y = 0; y < S; y++) { u8 *o = occ + (y >> 3) * S8, *d = dig + (y >> 3) * S8, *w = g + y * S; for (int x = 0; x < S; x++) { u8 v = w[x]; if (v) { if (v > 100 && v <= 200) v = w[x] -= 100; o[x >> 3]++; if (v < 254 && v != 229) { d[x >> 3]++; remain++; } } } }
  for (int by_ = 0; by_ < S8; by_++) for (int b = 0; b < S8; b++) { int i = by_ * S8 + b; if (occ[i] < 64) lit[i] = 1; } for (int p = 0; p < S * S; p++) if (!g[p] && near_[((p / S) >> 3) * S8 + ((p % S) >> 3)]) seeAt(p); nev = 0; return remain; }
/* positions of the last pixels, for the highlight: x, y pairs in out */
API int lastOnes(u16 *out, int max) { int n = 0; for (int b = 0; b < S8 * S8 && n < max; b++) if (dig[b]) { int X = (b % S8) * 8, Y = (b / S8) * 8; for (int k = 0; k < 64 && n < max; k++) { int p = (Y + (k >> 3)) * S + X + (k & 7); if (g[p] && g[p] < 254 && g[p] != 229) { out[2 * n] = X + (k & 7); out[2 * n + 1] = Y + (k >> 3); n++; } } } return n; }
API int at(int x, int y) { return x < 0 || y < 0 || x >= S || y >= S ? 255 : g[y * S + x]; }
API int exposed(int i) { int q = sy[i] * S + sx[i]; return !g[q - 1] || !g[q + 1] || !g[q - S] || !g[q + S]; }
/* rows for the picture: health and visibility side by side. Visibility: 3 next to an opening, 2, then 1, then nothing */
API void picture(u8 *o, int y0, int y1) { for (int y = y0; y < y1; y++) for (int x = 0; x < S; x++) { o[2 * ((y - y0) * S + x)] = g[y * S + x]; o[2 * ((y - y0) * S + x) + 1] = 0; }
  int a = y0 - 3 < 3 ? 3 : y0 - 3, b = y1 + 3 > S - 3 ? S - 3 : y1 + 3; for (int y = a; y < b; y++) for (int x = 3; x < S - 3; x++) { const u8 *q = g + y * S + x; if (*q || (!q[1] && !q[-1] && !q[S] && !q[-S])) continue; for (int v = -3; v <= 3; v++) if (y + v >= y0 && y + v < y1) { int w = 3 - (v < 0 ? -v : v); for (int u = -w; u <= w; u++) { int d = (v < 0 ? -v : v) + (u < 0 ? -u : u), l = d ? 85 * (4 - d) : 255; u8 *z = o + 2 * ((y + v - y0) * S + x + u) + 1; if (*z < l) *z = l; } } } }
/* one square of the save, poison removed */
API void tileOut(u8 *o, int t) { int X = (t % ST) << 8, Y = (t / ST) << 8; for (int y = 0; y < 256; y++) for (int x = 0; x < 256; x++) { int v = X + x < S && Y + y < S ? g[(Y + y) * S + X + x] : 0; *o++ = v > 100 && v <= 200 ? v - 100 : v; } dirty[t] = 0; }
API void tileIn(const u8 *o, int t) { int X = (t % ST) << 8, Y = (t / ST) << 8; for (int y = 0; y < 256; y++) for (int x = 0; x < 256; x++, o++) if (X + x < S && Y + y < S) g[(Y + y) * S + X + x] = *o; }
API void dirtyAll(void) { for (int i = 0; i < ST * ST; i++) dirty[i] = 1; }
/* walls at half size, for the far view */
API void wallHalf(u8 *o) { int H = S >> 1; for (int y = 0; y < H; y++) for (int x = 0; x < H; x++) { const u8 *q = g + 2 * y * S + 2 * x; int n = (q[0] == 255) + (q[1] == 255) + (q[S] == 255) + (q[S + 1] == 255); o[y * H + x] = n ? 63 * n + 3 : 0; } }
/* stress test map: a full disc with rings of dots as walls */
API void testBits(u8 *o, int r) { u32 N = (u32)S * S; u8 *D = o + N / 8; float c = S / 2.f; for (int y = 0; y < S; y++) for (int x = 0; x < S; x++) { float a = x - c, b = y - c; u32 p = y * S + x; float d = a * a + b * b; int u = (x % 400) - 200, v = (y % 400) - 200, w = u * u + v * v; if (d > (float)r * r) { if (d < (r + 5.f) * (r + 5.f)) o[p >> 3] |= 1 << (p & 7); } else if (w > 900 && w < 1300 && (x ^ y) & 16) o[p >> 3] |= 1 << (p & 7); else if (w > 4900) D[p >> 3] |= 1 << (p & 7); } }
API void setPoison(float s) { poiEvery = s; }
API void setBall(int i, float x, float y, float a, float b, float c, float d, int t) { if (i >= MAXB) return; bx[i] = px_[i] = x; by[i] = py_[i] = y; vx[i] = a; vy[i] = b; hx[i] = c; hy[i] = d; bt[i] = t; ag[i] = 9; cl[i] = 0; ac[i] = 0; pin[i] = pg ? portAt(x, y) : 0; tm[i] = rf(); fu[i] = P[t][(int)P[t][FLAGS] & GRAV ? SPD : FUEL]; if (i >= nb) nb = i + 1; }
API int count(int t) { int n = 0; for (int i = 0; i < nb; i++) n += bt[i] == t; return n; }
API double num(int k) { switch (k) { case 0: return remain; case 1: return mined; case 2: return nb; case 3: return nchg; case 4: return nopen; case 5: return nbolt; case 6: return nseg; case 7: return nev; case 8: return over; case 9: return npoi; case 10: return nspec; case 11: return hitsWall; case 12: return hitsPix; case 13: return S; case 14: return S8; case 15: return ST; case 16: return goldHits; case 17: return nlock; case 18: return nport; case 19: return hole; case 20: return jumps; } return 0; }
API void *ptr(int k) { switch (k) { case 0: return g; case 1: return P; case 2: return chg; case 3: return opened; case 4: return bolt; case 5: return seg; case 6: return head; case 7: return ev; case 8: return sx; case 9: return sy; case 10: return st; case 11: return ss; case 12: return bx; case 13: return by; case 14: return vx; case 15: return vy; case 16: return hx; case 17: return hy; case 18: return bt; case 19: return lit; case 20: return tr; case 21: return dirty; case 22: return khp; case 23: return kx; case 24: return ky; case 25: return cl; } return 0; }
