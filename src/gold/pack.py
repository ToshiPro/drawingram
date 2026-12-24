# Packs a drawn map: walls, unreachable voids, exact number of breakable pixels. Usage: python3 pack.py 1 10000000
import sys, importlib, zlib, cv2, numpy as np, math
# the locks must really close something, and each one must be reachable from outside once the ones before it are open
def vaults(free, L, S):
    m = free.astype(np.uint8).copy()
    for x, y, w, h in L: assert free[y:y + h, x:x + w].all(), ('lock over a wall', x, y); m[y:y + h, x:x + w] = 0
    n, lab = cv2.connectedComponents(m, connectivity=4, ltype=cv2.CV_32S); area = np.bincount(lab.ravel()); got = {int(lab[S // 2, S // 2])}; left = list(range(len(L))); order = []; bad = []
    touch = []
    for x, y, w, h in L: e = np.concatenate([lab[y - 1, x:x + w], lab[y + h, x:x + w], lab[y:y + h, x - 1], lab[y:y + h, x + w]]); touch.append({int(v) for v in np.unique(e) if v})
    [bad.append(i) for i in left if len(touch[i]) < 2]
    while left:
        go = [i for i in left if touch[i] & got]; assert go, ('unreachable locks', [L[i] for i in left])
        for i in go: got |= touch[i]; left.remove(i); order.append(i)
    print('locks', len(L), 'closed rooms', len(got) - 1, 'of', n - 1, 'closed share %.1f%%' % (100 * (1 - area[lab[S // 2, S // 2]] / area[1:].sum())), 'locks that close nothing:', [(L[i][0] - S // 2, L[i][1] - S // 2) for i in bad])
# the areas that can be reached: from the start, then through each portal whose near end touches one
def links(lab, T, S):
    touch = []
    for x, y, n in [t[:3] for t in T]: e = np.concatenate([lab[y - 1, x:x + n], lab[y + n, x:x + n], lab[y:y + n, x - 1], lab[y:y + n, x + n]]); touch.append({int(v) for v in np.unique(e) if v})
    got = {int(lab[S // 2, S // 2])}
    while True:
        new = [t[3] for i, t in enumerate(T) if t[3] >= 0 and touch[i] & got and not touch[t[3]] <= got]
        if not new: break
        for o in new: got |= touch[o]
    dead = [i for i, t in enumerate(T) if not touch[i] & got]; print('areas reached', len(got), 'portals', len(T), 'dead', dead); return np.isin(lab, list(got))
def save(w, d): # what the game needs besides the pixels: maps.js, read by rules.js
    import json, os; f = 'maps.js'; m = json.loads(open(f).read().split('=', 1)[1].rsplit(';', 2)[0].rsplit(';if', 1)[0]) if os.path.exists(f) else {}
    m[str(w)] = d; open(f, 'w').write('const MAPS=' + json.dumps(m, separators=(',', ':')) + ';if(typeof module!=="undefined")module.exports=MAPS;')
def pack(w, target):
    A = importlib.import_module('art%d' % w); R = int(math.sqrt(target / math.pi)); best = None
    while True:
        s = A.build(R); S = s.S; ink = s.bits().copy(); L = getattr(s, 'locks', []);
        T_ = getattr(s, 'ports', [])
        for x_, y_, n_ in [t[:3] for t in T_]: assert not ink[y_ - 3:y_ + n_ + 3, x_ - 3:x_ + n_ + 3].any(), ('portal over a line', x_ - S // 2, y_ - S // 2); ink[y_:y_ + n_, x_:x_ + n_] = True # portals: solid here, taken out of the wall below
        for x_, y_, w_, h_ in L: ink[y_:y_ + h_, x_:x_ + w_] = False # a lock is a hole in the wall, filled with its plate by the game
        y, x = np.ogrid[:S, :S]; c = (S - 1) / 2; d2 = (x - c) ** 2 + (y - c) ** 2; inside = d2 <= R * R
        free = (~ink & inside).astype(np.uint8); H_ = getattr(s, 'hole', None); hd = (x + .5 - H_[0]) ** 2 + (y + .5 - H_[1]) ** 2 < H_[2] ** 2 if H_ else None
        if H_: assert not (ink & hd).any(); free[hd] = 0 # the hole itself is empty: no wall, nothing to break
        k = np.ones((3, 3), np.uint8); wide = cv2.morphologyEx(free, cv2.MORPH_OPEN, k); wide[d2 < 66 ** 2] = free[d2 < 66 ** 2] # (not around the start, where single white pixels stand close together) cracks narrower than 3 pixels become wall: no pixel can hide where balls hardly ever go
        
        for x_, y_, w_, h_ in L: wide[y_:y_ + h_, x_:x_ + w_] = 1
        n, lab = cv2.connectedComponents(wide, connectivity=4, ltype=cv2.CV_32S); main = links(lab, T_, S) if T_ else lab == lab[S // 2, S // 2]
        wall = ink | ((free == 1) & (wide == 0)); wall |= ~inside & (d2 <= (R + 5) ** 2); void = (wide == 1) & ~main # closed shapes: left empty, never counted
        c0 = S // 2; start = np.zeros((S, S), bool); start[c0 - 1:c0 + 2, c0 - 1:c0 + 2] = True # nine pixels open at the start, never counted
        cnt = int((main & ~start).sum())
        if cnt >= target: break
        R += max(1, int((target - cnt) / (2.1 * math.pi * R)))
    dig = main & ~start; extra = cnt - target; ys, xs = np.nonzero(dig & (d2 > (R - 40) ** 2)); o = np.argsort(-d2[ys, xs], kind='stable'); assert len(o) > extra
    cut = o[:extra]; dig[ys[cut], xs[cut]] = False; wall[ys[cut], xs[cut]] = True # the surplus thickens the outer wall
    assert start[c0, c0] and not wall[c0 - 1:c0 + 2, c0 - 1:c0 + 2].any()
    n, lab = cv2.connectedComponents((dig | start).astype(np.uint8), connectivity=4, ltype=cv2.CV_32S); lost = dig & (~links(lab, T_, S) if T_ else lab != lab[c0, c0]); assert not lost.any(), int(lost.sum()) # every breakable pixel is linked to the start, side to side
    assert dig.sum() == target
    for x_, y_, n_ in [t[:3] for t in T_]: wall[y_:y_ + n_, x_:x_ + n_] = False
    if H_: wall &= ~hd
    if L and not H_: vaults(dig | start, L, S)
    raw = np.packbits(wall, bitorder='little').tobytes() + np.packbits(dig, bitorder='little').tobytes()
    z = zlib.compressobj(9, zlib.DEFLATED, -15); z = z.compress(raw) + z.flush(); open('../../gold/w%d.bin' % w, 'wb').write(z)
    save(w, dict(R=R, S=S, **({'locks': [list(t) for t in L]} if L else {}), **getattr(s, 'extra', {})))
    print('world %d: R %d, S %d, breakable %d, wall %d, closed %d, file %d KB' % (w, R, S, dig.sum(), wall.sum(), void.sum(), len(z) // 1024)); return s, wall, dig
if __name__ == '__main__':
    import os; os.makedirs('../../gold', exist_ok=True); w = int(sys.argv[1]); s, wall, dig = pack(w, int(sys.argv[2])); im = np.full(wall.shape, 22, np.uint8); im[wall] = 235; im[~wall & ~dig] = 60; cv2.imwrite('/tmp/g/p%d.png' % w, cv2.resize(im, (1500, 1500), interpolation=cv2.INTER_AREA)); cv2.imwrite('/tmp/g/z%d.png' % w, im[im.shape[0] // 2 - 450:im.shape[0] // 2 + 450, im.shape[0] // 2 - 750:im.shape[0] // 2 + 750])
