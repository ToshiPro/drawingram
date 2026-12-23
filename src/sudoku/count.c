// Counts solutions (up to 2) by plain search, sharing no code with gen.c. Input (from count.js), one puzzle per line:
// <id> <81 givens> <n peer pairs> a b … <n clues> then per clue: type value ncells cells…   types: 0 thermo 1 whispers 2 renban 3 arrow 4 cage 5 diagonal sum 6 white dot 7 black dot 8 sandwich 9 queen (not both 9)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
static int g[81], np[81], pe[81][80], nc, ty[600], va[600], n[600], ce[600][12], no[81], on[81][60]; static long nodes; static int found;
static int fits(int q) { int f = 0, s = 0, e = 0, k = n[q], *c = ce[q], lo = 10, hi = 0, m = 0; (void)f; switch (ty[q]) {
  case 0: { int p = 0, gap = 0; for (int i = 0; i < k; i++) { gap++; if (g[c[i]]) { if (g[c[i]] < p + gap) return 0; p = g[c[i]]; gap = 0; } } return p + gap <= 9; }
  case 1: for (int i = 1; i < k; i++) if (g[c[i]] && g[c[i - 1]] && abs(g[c[i]] - g[c[i - 1]]) < 5) return 0; return 1;
  case 2: for (int i = 0; i < k; i++) { int v = g[c[i]]; if (!v) continue; if (m >> v & 1) return 0; m |= 1 << v; if (v < lo) lo = v; if (v > hi) hi = v; } return !hi || hi - lo < k;
  case 3: for (int i = 1; i < k; i++) g[c[i]] ? (s += g[c[i]]) : e++; return g[c[0]] ? s + e <= g[c[0]] && s + 9 * e >= g[c[0]] : s + e <= 9;
  case 4: { for (int i = 0; i < k; i++) { int v = g[c[i]]; if (!v) { e++; continue; } if (m >> v & 1) return 0; m |= 1 << v; s += v; } int a = 0, b = 0, x = e; for (int d = 1; d <= 9 && x; d++) if (!(m >> d & 1)) a += d, x--; x = e; for (int d = 9; d && x; d--) if (!(m >> d & 1)) b += d, x--; return s + a <= va[q] && s + b >= va[q]; }
  case 5: for (int i = 0; i < k; i++) g[c[i]] ? (s += g[c[i]]) : e++; return s + e <= va[q] && s + 9 * e >= va[q];
  case 6: return !g[c[0]] || !g[c[1]] || abs(g[c[0]] - g[c[1]]) == 1;
  case 7: return !g[c[0]] || !g[c[1]] || g[c[0]] == 2 * g[c[1]] || g[c[1]] == 2 * g[c[0]];
  case 9: return g[c[0]] != 9 || g[c[1]] != 9;
  default: { int a = -1, b = -1; for (int i = 0; i < 9; i++) { if (g[c[i]] == 1) a = i; if (g[c[i]] == 9) b = i; }
    // some placement of the 1 and the 9 must still allow the sum
    for (int x = 0; x < 9; x++) for (int y = 0; y < 9; y++) { if (x == y || (a >= 0 && x != a) || (b >= 0 && y != b) || (a < 0 && g[c[x]]) || (b < 0 && g[c[y]])) continue; int l = x < y ? x : y, h = x < y ? y : x, S = 0, E = 0, M = 0, all = 0; for (int i = 0; i < 9; i++) { int v = g[c[i]]; if (v) all |= 1 << v; if (i > l && i < h) { if (v) S += v; else E++; } } (void)M; int A = 0, B = 0, z = E; for (int d = 2; d <= 8 && z; d++) if (!(all >> d & 1)) A += d, z--; if (z) continue; z = E; for (int d = 8; d >= 2 && z; d--) if (!(all >> d & 1)) B += d, z--; if (S + A <= va[q] && S + B >= va[q]) return 1; } return 0; } } }
static int hs[27][9];
static int can(int i, int d) { for (int k = 0; k < np[i]; k++) if (g[pe[i][k]] == d) return 0; g[i] = d; int r = 1; for (int k = 0; k < no[i] && r; k++) r = fits(on[i][k]); g[i] = 0; return r; }
static void go(void) { if (++nodes > 60000000 || found > 1) return; uint16_t m[81]; int b = -1, bn = 10; for (int i = 0; i < 81; i++) { m[i] = 0; if (g[i]) continue; int k = 0; for (int d = 1; d <= 9; d++) if (can(i, d)) m[i] |= 1 << d, k++; if (!k) return; if (k < bn) bn = k, b = i; } if (b < 0) { found++; return; }
  int hh = -1, hd = 0; if (bn > 1) for (int h = 0; h < 27; h++) for (int d = 1; d <= 9; d++) { int k = 0, in = 0; for (int j = 0; j < 9; j++) { if (g[hs[h][j]] == d) in = 1; k += m[hs[h][j]] >> d & 1; } if (in) continue; if (!k) return; if (k < bn) bn = k, hh = h, hd = d; }
  if (hh >= 0) { for (int j = 0; j < 9; j++) { int i = hs[hh][j]; if (m[i] >> hd & 1) { g[i] = hd; go(); g[i] = 0; } } } else for (int d = 1; d <= 9; d++) if (m[b] >> d & 1) { g[b] = d; go(); g[b] = 0; } }
int main(void) { for (int i = 0; i < 9; i++) for (int j = 0; j < 9; j++) hs[i][j] = i * 9 + j, hs[9 + i][j] = j * 9 + i, hs[18 + i][j] = (i / 3 * 3 + j / 3) * 9 + i % 3 * 3 + j % 3; char id[40], s[90]; int bad = 0, un = 0, ok = 0; while (scanf("%39s %89s", id, s) == 2) { memset(np, 0, sizeof np); memset(no, 0, sizeof no); for (int i = 0; i < 81; i++) g[i] = s[i] == '.' ? 0 : s[i] - '0'; int k; if (scanf("%d", &k) != 1) return 1; while (k--) { int a, b; if (scanf("%d %d", &a, &b) != 2) return 1; pe[a][np[a]++] = b; } if (scanf("%d", &nc) != 1) return 1; for (int q = 0; q < nc; q++) { if (scanf("%d %d %d", &ty[q], &va[q], &n[q]) != 3) return 1; for (int j = 0; j < n[q]; j++) { if (scanf("%d", &ce[q][j]) != 1) return 1; int c = ce[q][j]; on[c][no[c]++] = q; } }
    nodes = 0; found = 0; go(); if (found == 1 && nodes <= 60000000) ok++; else if (nodes > 60000000 && found < 2) { un++; printf("%s unsettled after %ld positions, %d found\n", id, nodes, found); } else { bad++; printf("%s has %d solutions\n", id, found); } fflush(stdout); }
  printf("%d single-solution, %d bad, %d unsettled\n", ok, bad, un); return bad; }
