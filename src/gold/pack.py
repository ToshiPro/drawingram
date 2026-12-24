# Packs a drawn map: walls, unreachable voids, exact number of breakable pixels. Usage: python3 pack.py 1 10000000
import sys, importlib, zlib, cv2, numpy as np, math
def pack(w, target):
    A = importlib.import_module('art%d' % w); R = int(math.sqrt(target / math.pi)); best = None
    while True:
        s = A.build(R); S = s.S; ink = s.bits(); y, x = np.ogrid[:S, :S]; c = (S - 1) / 2; d2 = (x - c) ** 2 + (y - c) ** 2; inside = d2 <= R * R
        free = (~ink & inside).astype(np.uint8)
        k = np.ones((3, 3), np.uint8); wide = cv2.morphologyEx(free, cv2.MORPH_OPEN, k); wide[d2 < 66 ** 2] = free[d2 < 66 ** 2] # (not around the start, where single white pixels stand close together) cracks narrower than 3 pixels become wall: no pixel can hide where balls hardly ever go
        n, lab = cv2.connectedComponents(wide, connectivity=4, ltype=cv2.CV_32S); main = lab == lab[S // 2, S // 2]
        wall = ink | ((free == 1) & (wide == 0)); wall |= ~inside & (d2 <= (R + 5) ** 2); void = (wide == 1) & ~main # closed shapes: left empty, never counted
        c0 = S // 2; start = np.zeros((S, S), bool); start[c0 - 1:c0 + 2, c0 - 1:c0 + 2] = True # nine pixels open at the start, never counted
        cnt = int((main & ~start).sum())
        if cnt >= target: break
        R += max(1, int((target - cnt) / (2.1 * math.pi * R)))
    dig = main & ~start; extra = cnt - target; ys, xs = np.nonzero(dig & (d2 > (R - 40) ** 2)); o = np.argsort(-d2[ys, xs], kind='stable'); assert len(o) > extra
    cut = o[:extra]; dig[ys[cut], xs[cut]] = False; wall[ys[cut], xs[cut]] = True # the surplus thickens the outer wall
    assert start[c0, c0] and not wall[c0 - 1:c0 + 2, c0 - 1:c0 + 2].any()
    n, lab = cv2.connectedComponents((dig | start).astype(np.uint8), connectivity=4, ltype=cv2.CV_32S); lost = dig & (lab != lab[c0, c0]); assert not lost.any(), int(lost.sum()) # every breakable pixel is linked to the start, side to side
    assert dig.sum() == target
    raw = np.packbits(wall, bitorder='little').tobytes() + np.packbits(dig, bitorder='little').tobytes()
    z = zlib.compressobj(9, zlib.DEFLATED, -15); z = z.compress(raw) + z.flush(); open('../../gold/w%d.bin' % w, 'wb').write(z)
    print('world %d: R %d, S %d, breakable %d, wall %d, closed %d, file %d KB' % (w, R, S, dig.sum(), wall.sum(), void.sum(), len(z) // 1024)); return s, wall, dig
if __name__ == '__main__':
    import os; os.makedirs('../../gold', exist_ok=True); w = int(sys.argv[1]); s, wall, dig = pack(w, int(sys.argv[2])); im = np.full(wall.shape, 22, np.uint8); im[wall] = 235; im[~wall & ~dig] = 60; cv2.imwrite('/tmp/g/p%d.png' % w, cv2.resize(im, (1500, 1500), interpolation=cv2.INTER_AREA)); cv2.imwrite('/tmp/g/z%d.png' % w, im[im.shape[0] // 2 - 450:im.shape[0] // 2 + 450, im.shape[0] // 2 - 750:im.shape[0] // 2 + 750])
