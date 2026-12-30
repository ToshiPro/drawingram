# Icons of Golden Pixel, drawn on a grid of 21 x 21 pixels (a tile has 42), solid, a large sign and a small badge at the bottom right. Our own drawings. Writes icons.js; python3 icons.py show = picture in /tmp/icons.png
import math, sys, json
N = 21; hyp = math.hypot
class I:
    def __init__(s, n=N): s.n = n; s.p = set()
    def at(s, f, off=(0, 0), on=True):
        for y in range(s.n):
            for x in range(s.n):
                if f(x + .5 - off[0], y + .5 - off[1]): (s.p.add if on else s.p.discard)((x, y))
        return s
    def cut(s, f, off=(0, 0)): return s.at(f, off, False)
    def rows(s, x, y, t):
        for j, r in enumerate(t):
            for i, c in enumerate(r):
                if c == '#': s.p.add((x + i, y + j))
                elif c == '-': s.p.discard((x + i, y + j))
        return s
    def room(s, x, y): # clear space for a badge, so that the two never touch
        s.p = {q for q in s.p if q[0] < x - 1 or q[1] < y - 1}; return s
disc = lambda cx, cy, r: lambda x, y: hyp(x - cx, y - cy) < r
def seg(ax, ay, bx, by, w):
    L = hyp(bx - ax, by - ay); u, v = (bx - ax) / L, (by - ay) / L
    return lambda x, y: -.01 <= (x - ax) * u + (y - ay) * v <= L + .01 and abs(-(x - ax) * v + (y - ay) * u) < w / 2
def poly(P):
    def f(x, y):
        r = False
        for (a, b), (c, d) in zip(P, P[1:] + P[:1]):
            if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a: r = not r
        return r
    return f
# badges, 8 x 8 or so
PICK = ['.#####...', '...####..', '.....###.', '....####.', '...##.###', '..##...##', '.##....##', '##......#', '#.......#']
CLOCK = ['..####..', '.##..##.', '##.#..##', '##.#..##', '##.##.##', '##....##', '.##..##.', '..####..']
badge = lambda i, t: i.room(N - len(t[0]), N - len(t)).rows(N - len(t[0]), N - len(t), t)
def pick(): # damage: a pickaxe
    i = I(); i.at(seg(1.2, 19.8, 18.2, 2.8, 2.9)); c = lambda x, y: abs(math.atan2(19 - y, x - 2) - math.pi / 4) / (math.pi / 4); i.at(lambda x, y: 14.4 + .9 * c(x, y) < hyp(x - 2, y - 19) < 18.6 - 1.4 * c(x, y) and c(x, y) < 1.02); return i
def speed(): # a ball and its wake
    i = I(); i.at(disc(14.5, 10.5, 5)); return i.rows(0, 6, ['...#####', '........', '........', '######..', '######..', '........', '........', '...#####', ])
def newball(): i = I(); i.at(disc(8.5, 12.5, 7.4)); i.cut(lambda x, y: x > 11 and y < 8.6); return i.rows(13, 0, ['...##...', '...##...', '...##...', '########', '########', '...##...', '...##...', '...##...'])
def recall(): i = I(); i.at(lambda x, y: 5.6 < hyp(x - 11, y - 10.5) < 8.9 and not (math.pi * .52 < math.atan2(y - 10.5, x - 11) < math.pi * 1.0)); i.at(poly([(-.2, 9), (9.2, 9), (4.5, 14.6)])); return i
def pierce(): # an arrow right through a block
    i = I(); i.at(lambda x, y: 6 < x < 14 and 3 < y < 18); i.cut(lambda x, y: abs(y - 10.5) < 2.6); i.at(lambda x, y: x < 16 and abs(y - 10.5) < 1.5); i.at(poly([(15, 5.4), (15, 15.6), (21, 10.5)])); return i
def drop(k=1, cx=10.5): i = I(); i.at(disc(cx, 13 * k + (1 - k) * 2, 6.6 * k)); i.at(poly([(cx, -.2), (cx + 5.9 * k, 10.4 * k + (1 - k) * 2), (cx - 5.9 * k, 10.4 * k + (1 - k) * 2)])); i.cut(lambda x, y: 3.2 * k < hyp(x - cx, y - (13 * k + (1 - k) * 2)) < 4.7 * k and x < cx - .5 and y > 13 * k); return i
def spread():
    i = drop(.62); i.p = {(x, y + 3) for x, y in i.p}
    for a, b in [(0, 9), (18, 9), (2, 2), (16, 2), (2, 16), (16, 16), (9, 18)]: i.rows(a, b, ['###', '###', '###'])
    return i
def bolt(): return I().at(poly([(11, 0), (3, 12), (8.6, 12), (5.4, 21), (17, 8.4), (11, 8.4), (15.4, 0)]))
def bolt_s(): i = I(); return i.at(poly([(9, 0), (1.5, 10.5), (6.5, 10.5), (3.5, 19), (14, 7.4), (8.6, 7.4), (13, 0)]))
def count():
    i = I(); i.at(lambda x, y: 6.5 < x < 14.5 and 6.5 < y < 14.5)
    for a in (0, 8, 16):
        for b in (0, 8, 16):
            if a != 8 or b != 8: i.rows(a, b, ['.....', '.###.', '.###.', '.###.', '.....'] if a % 16 or b % 16 else ['#####', '#####', '#####', '#####', '#####'])
    return i
def burst():
    i = I()
    for k in range(8): a = k * math.pi / 4; r = 10.4 if k % 2 == 0 else 11.6; i.at(poly([(10.5 + r * math.cos(a), 10.5 + r * math.sin(a)), (10.5 + 6.2 * math.cos(a + .52), 10.5 + 6.2 * math.sin(a + .52)), (10.5 + 6.2 * math.cos(a - .52), 10.5 + 6.2 * math.sin(a - .52))]))
    i.at(disc(10.5, 10.5, 6)); i.cut(disc(10.5, 10.5, 3)); return i
def drill():
    i = I(); i.at(poly([(1, 5), (14, 5), (21, 10.5), (14, 16), (1, 16)])); i.at(lambda x, y: x < 4 and 2 < y < 19)
    for k in range(3): i.cut(seg(6.2 + 4 * k, 3, 9 + 4 * k, 18, 1.3))
    return i
def soft(): # a block that falls to pieces
    i = I(); i.at(lambda x, y: x < 13 and 5 < y < 18); i.cut(seg(6, 4, 8.2, 11, 1.5)); i.cut(seg(8.2, 11, 4.5, 19, 1.5)); i.cut(seg(8, 10.6, 14, 12, 1.4))
    for x, y in [(14, 4), (18, 8), (14, 13), (18, 15), (16, 0)]: i.rows(x, y, ['###', '###', '###'])
    return i
def grav(): i = I(); i.at(disc(10.5, 5.5, 5.4)); i.at(lambda x, y: abs(x - 10.5) < 1.6 and 12 < y < 16); i.at(poly([(4.2, 14.8), (16.8, 14.8), (10.5, 21)])); return i
def four():
    i = I(); i.at(disc(10.5, 10.5, 3.1))
    for k in range(4):
        a = k * math.pi / 2; c, s = round(math.cos(a)), round(math.sin(a)); i.at(poly([(10.5 + 10.4 * c, 10.5 + 10.4 * s), (10.5 + 5 * c - 5.2 * s, 10.5 + 5 * s + 5.2 * c), (10.5 + 5 * c + 5.2 * s, 10.5 + 5 * s - 5.2 * c)]))
    return i
def merge(): i = I(); i.at(disc(7, 10.5, 6.9)); i.at(disc(14, 10.5, 6.9)); i.cut(lambda x, y: hyp(x - 7, y - 10.5) < 6.9 and hyp(x - 14, y - 10.5) < 6.9 and not (hyp(x - 7, y - 10.5) < 5.2 and hyp(x - 14, y - 10.5) < 5.2)); return i
def merge2(): i = merge(); i.p = {(x, y - 3) for x, y in i.p}; return badge(i, ['.####.', '##..##', '....##', '..###.', '.##...', '##....', '######'])
def close(): # an enclosure: a ring closed around the middle
    i = I(); i.at(lambda x, y: 8.2 < hyp(x - 10.5, y - 10.5) < 10.6); i.at(lambda x, y: 4.2 < hyp(x - 10.5, y - 10.5) < 6.2); i.at(disc(10.5, 10.5, 2)); return i
def cannon(): i = I(); i.at(seg(2.4, 11.6, 15, 4.4, 7)); i.at(disc(4.8, 10.6, 4)); i.cut(disc(8, 15, 6)); i.at(disc(8, 15, 4.9)); i.cut(disc(8, 15, 2)); i.at(disc(18.8, 1.9, 2.1)); return i
def stream():
    i = I()
    for x, y, r in ((3, 15, 2.9), (8.5, 9.5, 2.9), (14.5, 3.6, 2.9)): i.at(disc(x, y, r))
    return badge(i, CLOCK)
def star(): i = I(); i.at(lambda x, y: (abs(x - 10.5) / 10.4) ** .62 + (abs(y - 10.5) / 10.4) ** .62 < 1.02); return i
def gold():
    i = I(); i.at(lambda x, y: abs(x - 10.5) < 5 and abs(y - 10.5) < 5); i.cut(lambda x, y: abs(x - 10.5) < 2 and abs(y - 10.5) < 2)
    for k in range(4): i.at(lambda x, y, k=k: [abs(x - 10.5) < 1.6 and y < 3, abs(x - 10.5) < 1.6 and y > 18, abs(y - 10.5) < 1.6 and x < 3, abs(y - 10.5) < 1.6 and x > 18][k])
    return i
def cross(): i = I(); i.at(seg(3, 3, 18, 18, 3.4)); i.at(seg(18, 3, 3, 18, 3.4)); return i
def menu(): i = I(); return i.at(lambda x, y: 2 < x < 19 and (3 < y < 6 or 9 < y < 12 or 15 < y < 18))
def back(): i = I(); i.at(poly([(0, 7), (8, -.5), (8, 14.5)])); i.at(lambda x, y: 7 < x < 14 and 5 < y < 9); i.at(lambda x, y: 5 < hyp(x - 13, y - 12) < 7.2 + .01 and x > 13); i.cut(lambda x, y: False); i.at(lambda x, y: 8 < x < 14 and 16.8 < y < 19.2); i.cut(lambda x, y: x > 13 and y < 4.8); return i
ALL = dict(dmg=pick(), spd=speed(), on=newball(), recall=recall(), prc=pierce(), poison=drop(), ticks=badge(drop(.86, 8), PICK), rate=badge(drop(.86, 8), CLOCK), spread=spread(), light=bolt(), lrate=badge(bolt_s(), CLOCK), ldmg=badge(bolt_s(), PICK), count=count(), sdmg=burst(), drill=drill(), soft=soft(), grav=grav(), dir=four(), merge=merge(), merge2=merge2(), close=close(), hold=cannon(), stream=stream(), sil=star(), gol=gold(), x=cross(), menu=menu(), back=back())
def path(p): # one rectangle per run, runs of equal width below each other joined
    out = []; left = set(p)
    for y, x in sorted((y, x) for x, y in p):
        if (x, y) not in left: continue
        w = 1
        while (x + w, y) in left: w += 1
        h = 1
        while all((x + k, y + h) in left for k in range(w)) and (x - 1, y + h) not in left and (x + w, y + h) not in left: h += 1
        for a in range(w):
            for b in range(h): left.discard((x + a, y + b))
        out.append('M%d %dh%dv%dh-%dz' % (x, y, w, h, w))
    return ''.join(out)
# frames of 42 x 45: a tile with its corners off, a ring; each with the lower edge in the dark
def frames():
    n = 42; tile = lambda x, y: not ((x in (0, 41)) and (y in (0, 41)) or (x in (0, 41) and y in (1, 40)) or (x in (1, 40) and y in (0, 41)))
    T = {(x, y) for x in range(n) for y in range(n) if tile(x, y)}; C = {(x, y) for x in range(n) for y in range(n) if hyp(x + .5 - 21, y + .5 - 21) < 21}
    edge = lambda A: {q for q in A if any((q[0] + a, q[1] + b) not in A for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))}; o = {}
    for k, A in (('tile', T), ('ring', C)): e = edge(A); o[k] = path(e); o[k + 'In'] = path(A - e); o[k + 'Lo'] = path({(x, y + d) for x, y in A for d in (1, 2, 3)} - A)
    o['stuck'] = 'M1 3h3v16h-3zM18 3h3v16h-3zM9 7h4v1h-4zM8 8h6v1h-6zM7 9h8v4h-8zM8 13h6v1h-6zM9 14h4v1h-4z'
    A = {(x, y) for x in range(10) for y in range(10) if hyp(x - 4.5, y - 4.5) < 5}; o['soon'] = path((A - {(x, y) for x, y in A if hyp(x - 4.5, y - 4.5) < 3.9}) | {(4, 4), (5, 4), (4, 5), (5, 5)}); return o
if __name__ == '__main__':
    F = frames(); open('icons.js', 'w').write('// written by icons.py\nconst PIX = ' + json.dumps({**{k: path(v.p) for k, v in ALL.items()}, **F}, separators=(',', ':')) + ';\n')
    if len(sys.argv) > 1:
        from PIL import Image
        k = 7; im = Image.new('RGB', (9 * 42 * 4 + 10, 3 * 46 * 4 + 10), (5, 12, 10)); cols = [(255, 113, 2), (0, 219, 255), (72, 254, 0), (255, 228, 0), (229, 25, 24), (241, 22, 232)]
        for j, (nm, ic) in enumerate(ALL.items()):
            X, Y = (j % 9) * 168 + 8, (j // 9) * 184 + 6; c = cols[j % 6]; q = Image.new('RGB', (42, 42), tuple(v // 4 for v in c))
            for x in range(42):
                for y in range(42):
                    if x in (0, 41) or y in (0, 41): q.putpixel((x, y), c)
            for x, y in ic.p: q.putpixel((x + 10, y + 10), c)
            im.paste(q.resize((152, 152), 0), (X, Y))
        im.save('/tmp/icons.png')
