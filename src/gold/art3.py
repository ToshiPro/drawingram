# World 3, "Vaults": a treasury. Closed chambers with a lock in the wall; everything outside them is reached as usual
from draw import *
WALL = 6.2 # chamber walls are thicker than the drawings (4 pixels)
def lock(s, x, y, n=8): s.locks.append((int(round(x + s.S / 2)) - n // 2, int(round(y + s.S / 2)) - n // 2, n, n))
def room(s, pts, at=None, w=WALL): s.line(pts, w, True); at and lock(s, *at)
def ringroom(s, x, y, r, a): s.circ(x, y, r, WALL); lock(s, x + r * cos(a), y + r * sin(a))
def coin(s, x, y, r): s.circ(x, y, r); s.circ(x, y, r * .72, 2.4); s.star(x, y, r * .42, 4, .4)
def key(s, x, y, k, rot=0):
    with s.at(x, y, k, rot):
        for i in range(3): a = i * 2 * pi / 3 + pi; s.circ(-150 + 34 * cos(a), 34 * sin(a), 27)
        s.circ(-150, 0, 14); s.line([(-104, -9), (150, -9), (150, 9), (-104, 9)], None, True); s.line([(-84, -18), (-84, 18)]); s.line([(-70, -18), (-70, 18)])
        for a, b in ((92, 46), (118, 30), (140, 52)): s.line([(a, 9), (a, b), (a + 14, b), (a + 14, 9)])
def safe(s, x, y, k, rot=0): # a square safe with its dial; the inside is one chamber, the dial hides a second
    q = 200 * k; c = 34 * k; P = lambda a, b: (x + a * cos(rot) - b * sin(rot), y + a * sin(rot) + b * cos(rot))
    s.erase([P(-q, -q), P(q, -q), P(q, q), P(-q, q)]); room(s, [P(-q + c, -q), P(q - c, -q), P(q, -q + c), P(q, q - c), P(q - c, q), P(-q + c, q), P(-q, q - c), P(-q, -q + c)], P(0, -q)); ringroom(s, x, y, 92 * k, rot + pi / 2)
    for i in range(12): a = rot + i * pi / 6; s.line([(x + 108 * k * cos(a), y + 108 * k * sin(a)), (x + (132 if i % 3 else 150) * k * cos(a), y + (132 if i % 3 else 150) * k * sin(a))])
    for i in range(4): a = rot + pi / 4 + i * pi / 2; s.circ(x + 215 * k * cos(a), y + 215 * k * sin(a), 15 * k)
    s.star(x, y, 46 * k, 4, .3, None, False, rot)
    for sy in (-1, 1): s.line([P(-q, sy * 110 * k - 26 * k), P(-q - 22 * k, sy * 110 * k - 26 * k), P(-q - 22 * k, sy * 110 * k + 26 * k), P(-q, sy * 110 * k + 26 * k)])
def chest(s, x, y, k, rot=0, flip=False):
    with s.at(x, y, k, rot, flip):
        s.erase([(-150, -40), (-130, -110), (0, -135), (130, -110), (150, -40), (150, 90), (-150, 90)])
        s.spl([(-150, -34), (-138, -88), (-90, -122), (0, -132), (90, -122), (138, -88), (150, -34)]); s.line([(-150, -30), (150, -30)])
        for q in (-96, 96): s.spl([(q - 12, -30), (q * .94 - 12, -84), (q * .8 - 8, -124)]); s.spl([(q + 12, -30), (q * .94 + 12, -84), (q * .8 + 8, -124)]); s.line([(q - 12, -30), (q - 12, 90)]); s.line([(q + 12, -30), (q + 12, 90)])
        s.body([(-26, -44), (26, -44), (30, 6), (0, 26), (-30, 6)]); s.circ(0, -16, 8); s.line([(0, -8), (0, 8)])
    c, z = cos(rot), sin(rot); P = lambda a, b: (x + k * ((-a if flip else a) * c - b * z), y + k * ((-a if flip else a) * z + b * c)); s.line([P(-150, -30), P(-150, 90), P(150, 90), P(150, -30)], WALL, True); lock(s, *P(0, 90))
def hexes(s, x, y, r, rings):
    H = {}
    for q in range(-rings, rings + 1):
        for t in range(-rings, rings + 1):
            if abs(q + t) <= rings: H[(q, t)] = (x + r * 1.5 * q, y + r * math.sqrt(3) * (t + q / 2))
    for (q, t), (cx, cy) in H.items(): s.line([(cx + r * cos(i * pi / 3), cy + r * sin(i * pi / 3)) for i in range(6)], WALL, True)
    rnd = random.Random(7); D = [(1, 0), (0, 1), (-1, 1), (-1, 0), (0, -1), (1, -1)]
    for (q, t), (cx, cy) in H.items(): # every cell opens outwards, or into a cell nearer to the edge
        d = lambda a, b: max(abs(a), abs(b), abs(a + b)); o = [e for e in D if d(q + e[0], t + e[1]) > d(q, t)]; e = rnd.choice(o); a, b = r * 1.5 * e[0], r * math.sqrt(3) * (e[1] + e[0] / 2); lock(s, cx + a / 2, cy + b / 2)
        k = (q * 3 + t * 5) % 5
        if k == 0: coin(s, cx, cy, r * .36)
        elif k == 1: s.star(cx, cy, r * .5, 6, .5, None, False)
        elif k == 2: gem(s, cx, cy, r * .011)
        elif k == 3: s.circ(cx, cy, r * .4); s.circ(cx, cy, r * .2)
        else: s.star(cx, cy, r * .45, 4, .3)
def gem(s, x, y, k, rot=0):
    with s.at(x, y, k, rot): s.line([(-40, -14), (-22, -34), (22, -34), (40, -14), (0, 40)], None, True); s.line([(-40, -14), (40, -14)]); s.line([(-22, -34), (-12, -14), (0, 40), (12, -14), (22, -34)]); s.line([(-12, -14), (0, -34), (12, -14)])
def pyramid(s, x, y, k):
    T = lambda h, b: [(x, y - h * k), (x + b * k, y + 260 * k), (x - b * k, y + 260 * k)]
    s.line(T(520, 640), WALL, True); [s.line([(x - (640 * (260 - q) / 780 * -1 + 0) * 0 - (520 + q) / 780 * 640 * k, y + q * k), (x + (520 + q) / 780 * 640 * k, y + q * k)], WALL) for q in (-250, -20)]
    s.line([(x - 150 * k, y - 20 * k), (x - 150 * k, y + 260 * k)], WALL); s.line([(x + 210 * k, y - 20 * k), (x + 210 * k, y + 260 * k)], WALL)
    lock(s, x - 330 * k, y + 260 * k); lock(s, x - 150 * k, y + 120 * k); lock(s, x + 210 * k, y + 170 * k); lock(s, x + 30 * k, y - 20 * k); lock(s, x - 40 * k, y - 250 * k)
    s.ell(x, y - 340 * k, 46 * k, 22 * k); s.circ(x, y - 340 * k, 14 * k); [s.line([(x + 58 * k * cos(a), y + (-340 + 40 * sin(a)) * k), (x + 86 * k * cos(a), y + (-340 + 66 * sin(a)) * k)]) for a in np.linspace(pi * 1.1, pi * 1.9, 7)]
    with s.at(x + 30 * k, y + 130 * k, k): s.body([(-110, 60), (-120, 10), (-70, -20), (60, -16), (118, 20), (110, 60)]); s.circ(-74, 18, 24); s.line([(-40, 20), (90, 24)]); s.line([(-40, 40), (90, 44)]); [s.line([(q, 2), (q, 58)]) for q in (-10, 26, 62)]
    urn(s, x - 400 * k, y + 170 * k, k * .8); urn(s, x - 300 * k, y + 180 * k, k * .6); urn(s, x + 380 * k, y + 170 * k, k * .8); key(s, x - 20 * k, y - 130 * k, .8 * k)
    for i, a in enumerate((-520, -430, -330, 300, 400, 500)): s.spl([(x + a * k, y + 290 * k), (x + (a + 30) * k, y + 278 * k), (x + (a + 60) * k, y + 290 * k)])
def urn(s, x, y, k):
    with s.at(x, y, k): s.body([(-26, -70), (26, -70), (20, -50), (52, -10), (44, 44), (20, 72), (-20, 72), (-44, 44), (-52, -10), (-20, -50)]); s.spl([(-50, -14), (0, -6), (50, -14)]); s.spl([(-50, 16), (0, 24), (50, 16)]); s.spl([(24, -60), (58, -50), (50, -16)]); s.spl([(-24, -60), (-58, -50), (-50, -16)])
def rings(s, x, y, r, n): # one chamber inside the other, the locks on turning sides
    for i in range(n): q = r * (n - i) / n; ringroom(s, x, y, q, .6 + i * 2.1)
    for i in range(1, n):
        q = r * (n - i + .5) / n
        for j in range(3 + n - i): a = j * 2 * pi / (3 + n - i) + i; s.star(x + q * cos(a), y + q * sin(a), 15, 4, .3)
    gem(s, x, y, r / n * .013)
def castle(s, x, y, k):
    X = lambda a: x + a * k; Y = lambda b: y + b * k
    def tower(a, w, top, bot, at):
        m = 5; p = [(X(a - w), Y(bot)), (X(a - w), Y(top))]
        for i in range(m): q = 2 * w / (2 * m - 1); u = a - w + 2 * i * q; p += [(X(u), Y(top - 26)), (X(u + q), Y(top - 26)), (X(u + q), Y(top))] + ([(X(u + 2 * q), Y(top))] if i < m - 1 else [])
        p += [(X(a + w), Y(top)), (X(a + w), Y(bot))]; s.erase(p); room(s, p, (X(at[0]), Y(at[1])))
        for h in range(int(top) + 60, int(bot) - 60, 130): s.spl([(X(a - 14), Y(h + 40)), (X(a - 14), Y(h + 6)), (X(a), Y(h - 12)), (X(a + 14), Y(h + 6)), (X(a + 14), Y(h + 40))]); s.line([(X(a - 14), Y(h + 40)), (X(a + 14), Y(h + 40))])
    hall = [(-430, 330), (-430, -40)] + [q for i in range(-10, 11) for q in ((i * 41 - 20.5 + (0 if i % 2 else 0), -40 if i % 2 else -70), (i * 41 + 20.5, -40 if i % 2 else -70))] + [(430, -40), (430, 330)]
    room(s, [(X(a), Y(b)) for a, b in hall], (X(-250), Y(330)))
    s.line([(X(-430), Y(120)), (X(430), Y(120))], WALL); lock(s, X(230), Y(120))
    tower(-470, 105, -230, 330, (-575, 230)); tower(470, 105, -230, 330, (575, 100)); tower(-210, 90, -330, 60, (-300, -190)); tower(210, 90, -330, 60, (300, -190)); tower(0, 100, -520, 10, (-100, -300))
    s.spl([(X(-90), Y(330)), (X(-90), Y(220)), (X(0), Y(150)), (X(90), Y(220)), (X(90), Y(330))], WALL); lock(s, X(0), Y(330)); [s.line([(X(q), Y(200 if abs(q) < 40 else 230)), (X(q), Y(318))]) for q in (-54, -18, 18, 54)]; [s.line([(X(-80), Y(q)), (X(80), Y(q))]) for q in (250, 290)]
    for a, t in ((-470, -256), (470, -256), (-210, -356), (210, -356), (0, -546)): s.line([(X(a), Y(t)), (X(a), Y(t - 90))]); s.spl([(X(a), Y(t - 90)), (X(a + 34), Y(t - 100)), (X(a + 62), Y(t - 84)), (X(a + 90), Y(t - 90))]); s.spl([(X(a), Y(t - 50)), (X(a + 34), Y(t - 60)), (X(a + 62), Y(t - 44)), (X(a + 90), Y(t - 50))]); s.line([(X(a + 90), Y(t - 90)), (X(a + 90), Y(t - 50))])
def dragon(s, x, y, k, flip=False): # asleep around its gold
    with s.at(x, y, k, 0, flip):
        s.ribbon([(330, 150), (420, 60), (380, -60), (220, -120), (20, -110), (-160, -70), (-260, 20), (-240, 120), (-120, 170), (40, 180), (170, 150)], 74, 6, None, 6)
        s.body([(300, 210), (330, 150), (400, 120), (470, 140), (540, 170), (548, 200), (470, 224), (380, 232)]); s.spl([(400, 176), (418, 184), (438, 176)]); s.circ(526, 178, 5); s.spl([(392, 124), (360, 80), (330, 70)]); s.spl([(420, 122), (404, 76), (380, 56)])
        s.body([(60, -170), (110, -330), (240, -430), (250, -330), (330, -330), (300, -250), (350, -210), (240, -160)]); s.spl([(110, -330), (160, -250), (170, -180)]); s.spl([(240, -430), (240, -300), (230, -180)])
        for i in range(14): a = i * 2.4; q = 18 + 26 * math.sqrt(i); coin(s, -20 + q * 1.5 * cos(a), 40 + q * .8 * sin(a), 17)
def bat(s, x, y, k): s.sym([(0, 0)], None) if 0 else None; [s.spl([(x, y + 14 * k), (x + f * 26 * k, y - 8 * k), (x + f * 74 * k, y - 26 * k), (x + f * 100 * k, y + 8 * k), (x + f * 72 * k, y + 2 * k), (x + f * 52 * k, y + 20 * k), (x + f * 30 * k, y + 10 * k), (x, y + 34 * k)]) for f in (1, -1)]; s.sym if 0 else None; s.line([(x - 9 * k, y + 10 * k), (x - 11 * k, y - 10 * k), (x, y), (x + 11 * k, y - 10 * k), (x + 9 * k, y + 10 * k)])
def torch(s, x, y, k):
    with s.at(x, y, k): s.line([(-16, 0), (16, 0), (8, 90), (-8, 90)], None, True); s.line([(-22, -14), (22, -14), (16, 0), (-16, 0)], None, True); s.spl([(-18, -16), (-28, -56), (-6, -84), (2, -124), (24, -78), (28, -46), (18, -16)]); s.spl([(-6, -18), (-10, -44), (4, -66), (12, -42), (8, -18)])
def build(R):
    s = Sheet(R); s.locks = []; K = R / 3280
    # the start: a loose keyhole of short strokes, about 4 % white
    for i in range(11):
        if i % 11 in (2, 3): continue
        a = i * 2 * pi / 11 + .1; [s.px((13 + (q == 1) * .4) * cos(a + q * .085) - .5, -3 + 13 * sin(a + q * .085) - .5) for q in range((3, 4, 2)[i % 3])]
    for f in (-1, 1): [s.px(f * (5 + q * .55), 12 + q) for q in (0, 1, 2, 5, 6, 9, 10, 11, 12, 16, 17)]
    [s.px(q, 31) for q in (-10, -9, -8, -4, -3, 1, 2, 3, 7, 8, 9)]; [s.px(6.2 * cos(a), -3 + 6.2 * sin(a)) for a in (.4, 1.7, 3.0, 4.2, 5.3)]
    for i in range(26): a = i * pi / 13; [s.px(50 * cos(a + q * .02), 50 * sin(a + q * .02)) for q in range(1 + i % 3)]
    # first ring: eight small safes, then the great door around, open between its bolts
    for i in range(8): a = i * pi / 4 + .39; q = 176 + 22 * (i % 2); ringroom(s, q * cos(a), q * sin(a), 34, a + pi); s.star(q * cos(a), q * sin(a), 15, 4, .35)
    for i in range(16): a = i * pi / 8; s.circ(0, 0, 330, None, a + .05, a + pi / 8 - .05)
    for i in range(12): a = i * pi / 6 + .13; s.circ(0, 0, 520, WALL, a + .05, a + pi / 6 - .05); s.line([(400 * cos(a), 400 * sin(a)), (480 * cos(a), 480 * sin(a))], 5); coin(s, 440 * cos(a + pi / 12), 440 * sin(a + pi / 12), 34)
    for i in range(6): a = i * pi / 3 + .4; key(s, 660 * cos(a), 660 * sin(a), .52, a)
    # the big pieces
    hexes(s, 1350 * K, -1130 * K, 158 * K, 2); rings(s, -1330 * K, -1290 * K, 620 * K, 5); pyramid(s, -1700 * K, 330 * K, 1.0 * K); castle(s, 150 * K, 1700 * K, 1.12 * K); safe(s, 1500 * K, 480 * K, 1.65 * K, .0); safe(s, 60 * K, -1450 * K, 1.05 * K, .12); dragon(s, 1330 * K, 1420 * K, .95 * K); dragon(s, -1500 * K, 1420 * K, .8 * K, True)
    # smaller ones
    for x, y, k, a in ((-900, -330, .8, -.1), (960, -360, .75, .15), (-700, 900, .8, .1), (930, 960, .7, -.12), (-60, 960, .6, 0), (2250, -60, .8, .3), (-560, -1000, .55, .1), (-2350, -420, .75, -.25), (640, -900, .6, -.2)): chest(s, x * K, y * K, k * K, a)
    for x, y, k in ((-1060, 1000, 1.1), (1020, 620, .8), (-340, 760, .8), (560, 900, .8), (-960, 120, 1), (820, 40, .9), (-2250, 1050, 1.1), (2300, 840, 1.1), (460, -1900, 1.1), (-480, -1900, 1.1)): torch(s, x * K, y * K, k * K)
    for x, y, k in ((-260, -850, .8), (260, -980, 1), (-2230, -800, 1), (2350, -560, 1), (-400, 1180, .8), (700, 1250, .9), (-820, -640, .7), (1000, -1750, 1.1), (-1000, -1960, 1), (0, -2080, 1.2)): bat(s, x * K, y * K, k * K)
    for x, y, k, a in ((2060, 980, .9, .5), (-1000, 1800, .9, -.6), (-2200, 60, 0, 0), (1100, -480, 0, 0), (420, -560, 0, 0)): k and key(s, x * K, y * K, k * K, a)
    # the rim: long closed galleries, open passages between them
    for i in range(12):
        a, b = i * pi / 6 + .06, (i + 1) * pi / 6 - .06; q0, q1 = R - 760 * K, R - 330 * K
        if i % 2: q0 += 90 * K
        P = [(q1 * cos(t), q1 * sin(t)) for t in np.linspace(a, b, 40)] + [(q0 * cos(t), q0 * sin(t)) for t in np.linspace(b, a, 40)]; s.line(P, WALL, True); m = (a + b) / 2; lock(s, q0 * cos(m), q0 * sin(m)); c = a + (b - a) * (.36 if i % 2 else .64); s.line([(q0 * cos(c), q0 * sin(c)), (q1 * cos(c), q1 * sin(c))], WALL); lock(s, (q0 + q1) / 2 * cos(c), (q0 + q1) / 2 * sin(c))
        for j in range(7):
            if j == (2 if i % 2 else 4): continue
            t = a + (b - a) * (j + .5) / 7; q = (q0 + q1) / 2 + (60 if j % 2 else -60) * K; (gem(s, q * cos(t), q * sin(t), 1.1 * K, t + pi / 2) if (i + j) % 3 == 0 else urn(s, q * cos(t), q * sin(t), .8 * K) if (i + j) % 3 == 1 else coin(s, q * cos(t), q * sin(t), 38 * K))
    for i in range(48): a = i * pi / 24 + .065; q = R - 165 * K; (coin(s, q * cos(a), q * sin(a), 44 * K) if i % 4 == 0 else s.star(q * cos(a), q * sin(a), 40 * K, 4, .3, None, i % 2 == 0, a))
    s.circ(0, 0, R + 1.5, 5); return s
