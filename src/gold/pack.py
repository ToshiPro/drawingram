# Packs a drawn map: walls, unreachable voids, exact number of breakable pixels. Usage: python3 pack.py 1 10000000
import sys, importlib, zlib, cv2, numpy as np, math
def pack(w, target):
    A = importlib.import_module('art%d' % w); R = int(math.sqrt(target / math.pi)); best = None
    while True:
        s = A.build(R); S = s.S; ink = s.bits(); y, x = np.ogrid[:S, :S]; c = (S - 1) / 2; d2 = (x - c) ** 2 + (y - c) ** 2; inside = d2 <= R * R
        free = (~ink & inside).astype(np.uint8)
        k = np.ones((3, 3), np.uint8); wide = cv2.morphologyEx(free, cv2.MORPH_OPEN, k) # cracks narrower than 3 pixels become wall: no pixel can hide where balls hardly ever go
        n, lab = cv2.connectedComponents(wide, connectivity=4, ltype=cv2.CV_32S); main = lab == lab[S // 2, S // 2]
        wall = ink | ((free == 1) & (wide == 0)); wall |= ~inside & (d2 <= (R + 5) ** 2); void = (wide == 1) & ~main # closed shapes: left empty, never counted
        start = d2 <= 34 ** 2; cnt = int((main & ~start).sum())
        if cnt >= target: break
        R += max(1, int((target - cnt) / (2.1 * math.pi * R)))
    dig = main & ~start; extra = cnt - target; ys, xs = np.nonzero(dig & (d2 < 120 ** 2)); o = np.argsort(d2[ys, xs], kind='stable')[:extra]; dig[ys[o], xs[o]] = False # the start clearing takes the surplus
    assert dig.sum() == target and d2[ys[o], xs[o]].max() < 76 ** 2, (extra,)
    n, lab = cv2.connectedComponents((main).astype(np.uint8), connectivity=4); assert n == 2 and not (dig & ~main).any() # every breakable pixel is linked to the start, side to side
    raw = np.packbits(wall, bitorder='little').tobytes() + np.packbits(dig, bitorder='little').tobytes()
    z = zlib.compressobj(9, zlib.DEFLATED, -15); z = z.compress(raw) + z.flush(); open('../../gold/w%d.bin' % w, 'wb').write(z)
    print('world %d: R %d, S %d, breakable %d, wall %d, closed %d, file %d KB' % (w, R, S, dig.sum(), wall.sum(), void.sum(), len(z) // 1024)); return s, wall, dig
if __name__ == '__main__':
    import os; os.makedirs('../../gold', exist_ok=True); w = int(sys.argv[1]); s, wall, dig = pack(w, int(sys.argv[2])); im = np.full(wall.shape, 22, np.uint8); im[wall] = 235; im[~wall & ~dig] = 60; cv2.imwrite('/tmp/g/p%d.png' % w, cv2.resize(im, (1500, 1500), interpolation=cv2.INTER_AREA)); cv2.imwrite('/tmp/g/z%d.png' % w, im[im.shape[0] // 2 - 450:im.shape[0] // 2 + 450, im.shape[0] // 2 - 750:im.shape[0] // 2 + 750])
