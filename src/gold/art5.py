# World 5, "Portals": a hall of doors in the middle and six closed lands around it, joined by portals only
from draw import *
from art2 import sunface, watch
WALL = 6.2
def rect(s, x, y, w, h, t=None): s.line([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], t, True)
def door(s, x, y, k, kind=0, rot=0):
    with s.at(x, y, k, rot):
        if kind == 0: rect(s, -70, -130, 140, 270); rect(s, -56, -116, 112, 256); [rect(s, a, b, 38, 78) for a in (-44, 6) for b in (-100, 20)]; s.circ(40, 8, 7)
        elif kind == 1: s.line([(-70, 140), (-70, -60)]); s.line([(70, 140), (70, -60)]); s.circ(0, -60, 70, None, pi, 2 * pi); s.circ(0, -60, 52, None, pi, 2 * pi); s.line([(-52, -60), (52, -60)]); [s.line([(0, -60), (52 * cos(a), -60 + 52 * sin(a))]) for a in (-.8, -1.57, -2.34)]; s.line([(-70, 140), (70, 140)]); [s.line([(q, -40), (q, 130)]) for q in (-36, -12, 12, 36)]; s.circ(46, 40, 7)
        else: s.ell(0, 0, 74, 138); s.ell(0, 0, 58, 120); s.spl([(-20, -70), (10, -30), (-16, 0), (14, 40), (-10, 80)]); s.star(26, -50, 16, 4, .3); s.star(-24, 44, 12, 4, .3)
def stairs(s, x, y, k, n=7, flip=False):
    with s.at(x, y, k, 0, flip):
        p = [(0, 0)]
        for i in range(n): p += [(i * 44, -(i + 1) * 34), ((i + 1) * 44, -(i + 1) * 34)]
        s.line(p + [(n * 44, 30), (0, 30)], None, True); [s.line([(i * 44 + 22, -(i + 1) * 34), (i * 44 + 22, -(i + 1) * 34 - 70)]) for i in range(0, n, 2)]; s.line([(22, -104), ((n - 1) * 44 + 22, -(n) * 34 - 70)])
def pine(s, x, y, k):
    with s.at(x, y, k): s.line([(-14, 150), (-14, 110), (14, 110), (14, 150)], None, True); s.line([(-100, 110), (-60, 40), (-78, 40), (-40, -30), (-56, -30), (0, -130), (56, -30), (40, -30), (78, 40), (60, 40), (100, 110)], None, True); s.spl([(-50, 84), (-10, 96), (40, 80)]); s.spl([(-36, 10), (0, 22), (34, 6)]); s.spl([(-20, -56), (0, -48), (18, -58)])
def shroom(s, x, y, k):
    with s.at(x, y, k): s.body([(-26, 10), (26, 10), (34, 100), (-34, 100)]); s.body([(-100, 14), (-80, -60), (0, -100), (80, -60), (100, 14), (0, 28)]); s.circ(-40, -30, 16); s.circ(20, -54, 20); s.circ(54, -10, 12); s.circ(-6, -4, 9)
def tent(s, x, y, k):
    with s.at(x, y, k): s.line([(-150, 90), (0, -110), (150, 90)], None, True); s.line([(0, -110), (-36, 90)]); s.line([(0, -110), (36, 90)]); s.line([(0, -110), (-14, -134)]); s.line([(0, -110), (14, -134)]); s.line([(-150, 90), (-180, 110)]); s.line([(150, 90), (180, 110)])
def fox(s, x, y, k, flip=False):
    with s.at(x, y, k, 0, flip):
        s.body([(-60, 60), (-70, 0), (-30, -40), (30, -40), (50, 20), (44, 90), (-40, 94)]); s.body([(-70, 70), (-140, 60), (-190, 0), (-170, -60), (-130, -30), (-110, 10), (-60, 30)]); s.spl([(-186, -20), (-160, -8), (-138, -30)])
        s.line([(0, -60), (-14, -130), (30, -104), (62, -104), (104, -132), (92, -62), (46, -10)], None, True); s.dot(26, -72, 5); s.dot(66, -72, 5); s.dot(46, -18, 6); s.spl([(4, -58), (30, -48), (46, -12)]); s.spl([(88, -58), (64, -48), (46, -12)])
def tower(s, x, y, w, h, kind):
    s.erase([(x, y), (x + w, y), (x + w, y - h), (x, y - h)]); rect(s, x, y - h, w, h)
    if kind == 0: [rect(s, x + 14 + i * (w - 14) / 3, y - h + 20 + j * 46, (w - 14) / 3 - 14, 26) for i in range(3) for j in range(int((h - 50) // 46))]
    elif kind == 1: [s.line([(x, y - h + 30 + j * 26), (x + w, y - h + 30 + j * 26)]) for j in range(int((h - 60) // 26))]; s.line([(x + w / 2, y - h), (x + w / 2, y - h - 90)]); s.line([(x + w / 2 - 16, y - h - 50), (x + w / 2 + 16, y - h - 50)])
    elif kind == 2: s.line([(x, y - h), (x + w / 2, y - h - w * .7), (x + w, y - h)]); s.circ(x + w / 2, y - h - w * .24, w * .13); [s.line([(x + w * q, y - h + 20), (x + w * q, y - 20)]) for q in (.25, .5, .75)]
    else: s.circ(x + w / 2, y - h, w / 2, None, pi, 2 * pi); [s.circ(x + w * q, y - h + 50 + j * 60, 13) for q in (.28, .72) for j in range(int((h - 80) // 60))]
def flake(s, x, y, r, n=6, v=0):
    for i in range(n):
        a = i * 2 * pi / n; P = lambda u, w=0: (x + r * (u * cos(a) - w * sin(a)), y + r * (u * sin(a) + w * cos(a))); s.line([P(.12), P(1)])
        for u, w in (((.45, .2), (.72, .24)) if v == 0 else ((.35, .16), (.6, .3), (.85, .12))): s.line([P(u + w * .8, w), P(u), P(u + w * .8, -w)])
        if v == 1: s.circ(*P(1.06), r * .06)
    s.circ(x, y, r * .12)
def snowman(s, x, y, k):
    with s.at(x, y, k): s.circ(0, 90, 84); s.circ(0, -30, 58); s.circ(0, -118, 40); rect(s, -32, -206, 64, 54); s.line([(-52, -152), (52, -152)]); s.dot(-14, -126, 5); s.dot(14, -126, 5); s.line([(0, -114), (38, -106), (0, -104)]); [s.dot(0, q, 6) for q in (-46, -18, 60, 96)]; s.line([(-54, -44), (-124, -90), (-140, -84)]); s.line([(-124, -90), (-130, -112)]); s.line([(54, -44), (124, -90), (140, -84)]); s.line([(124, -90), (130, -112)])
def igloo(s, x, y, k):
    with s.at(x, y, k): s.circ(0, 90, 170, None, pi, 2 * pi); s.line([(-170, 90), (60, 90)]); s.line([(150, 90), (170, 90)]); [s.circ(0, 90, q, None, pi + .1, 2 * pi - .75 + q / 900) for q in (124, 78)]; [s.line([(124 * cos(a), 90 + 124 * sin(a)), (170 * cos(a), 90 + 170 * sin(a))]) for a in np.linspace(pi + .3, 2 * pi - .7, 6)]; s.circ(106, 90, 46, None, pi, 2 * pi); s.circ(106, 90, 28, None, pi, 2 * pi)
def penguin(s, x, y, k):
    with s.at(x, y, k): s.body([(0, -110), (44, -84), (60, 0), (56, 70), (0, 96), (-56, 70), (-60, 0), (-44, -84)]); s.body([(0, -50), (34, 0), (34, 60), (0, 80), (-34, 60), (-34, 0)]); s.dot(-14, -78, 4); s.dot(14, -78, 4); s.line([(-10, -66), (0, -50), (10, -66)], None, True); s.spl([(58, -30), (92, 10), (62, 40)]); s.spl([(-58, -30), (-92, 10), (-62, 40)]); s.spl([(-44, 92), (-26, 108), (-8, 94)]); s.spl([(8, 94), (26, 108), (44, 92)])
def cactus(s, x, y, k, flip=False):
    with s.at(x, y, k, 0, flip):
        s.body([(-30, 150), (-32, -90), (-20, -130), (0, -142), (20, -130), (32, -90), (30, 150)]); s.body([(30, 50), (80, 40), (84, -20), (100, -34), (116, -18), (112, 60), (80, 84), (30, 88)]); s.body([(-30, 0), (-70, -6), (-74, -60), (-90, -74), (-106, -58), (-102, 14), (-70, 36), (-30, 38)]); [s.line([(q, r), (q, r + 26)]) for q in (-12, 10) for r in (-90, -40, 10, 60, 104)]; s.star(0, -152, 16, 6, .5, None, False)
def skull(s, x, y, k):
    with s.at(x, y, k): s.body([(-60, 10), (-74, -50), (-40, -100), (40, -100), (74, -50), (60, 10), (36, 24), (34, 60), (-34, 60), (-36, 24)]); s.circ(-28, -34, 19); s.circ(28, -34, 19); s.line([(0, -10), (-9, 10), (9, 10)], None, True); [s.line([(q, 34), (q, 58)]) for q in (-18, 0, 18)]
def camel(s, x, y, k, flip=False):
    with s.at(x, y, k, 0, flip): s.body([(-150, 10), (-130, -50), (-90, -100), (-50, -56), (-20, -56), (20, -110), (60, -52), (90, -40), (112, -110), (130, -160), (176, -160), (206, -140), (190, -124), (156, -122), (146, -60), (120, 20), (60, 40), (-90, 40)]); s.dot(164, -146, 4); [s.line([(q, 38 if q < 100 else 20), (q - 4, 150), (q + 16, 150), (q + 18, 38 if q < 90 else 16)]) for q in (-130, -96, 50, 86)]; s.spl([(-150, 10), (-172, 40), (-164, 70)])
def vinyl(s, x, y, r): [s.circ(x, y, r * q) for q in (1, .34, .06)]; [s.circ(x, y, r * q, 2.4, a, a + 1.9) for q, a in ((.84, .3), (.84, 3.4), (.68, 1.2), (.68, 4.3), (.52, .6), (.52, 3.7))]
def note(s, x, y, k, two=0):
    with s.at(x, y, k):
        s.ell(0, 0, 26, 18, None, -.4); s.line([(24, -6), (24, -130)])
        if two: s.ell(96, -14, 26, 18, None, -.4); s.line([(120, -20), (120, -146)]); s.line([(24, -130), (120, -146), (120, -120), (24, -104)], None, True)
        else: s.spl([(24, -130), (34, -96), (66, -76), (58, -40)])
def clef(s, x, y, k): 
    with s.at(x, y, k): s.spl([(20, 40), (-16, 36), (-26, 0), (10, -26), (52, -4), (44, 48), (0, 66), (-56, 40), (-62, -30), (0, -100), (34, -170), (14, -216), (-14, -170), (6, -60), (26, 80), (20, 130), (-14, 140), (-26, 112)], 4.4); s.circ(-14, 116, 11)
def guitar(s, x, y, k, rot):
    with s.at(x, y, k, rot):
        s.body([(-190, 0), (-170, -70), (-110, -92), (-50, -62), (0, -60), (40, -40), (52, 0), (40, 40), (0, 60), (-50, 62), (-110, 92), (-170, 70)]); s.circ(-50, 0, 30); s.line([(50, -13), (300, -11), (300, 11), (50, 13)]); s.line([(300, -20), (372, -26), (384, 0), (372, 26), (300, 20)], None, True); [s.line([(q, -12), (q, 12)]) for q in range(80, 300, 34)]; s.line([(-140, -26), (-140, 26)], 4); [s.line([(-140, q), (-84, q)]) for q in (-7, 7)]; [s.circ(q, r, 7) for q in (322, 350) for r in (-36, 36)]
def drum(s, x, y, k):
    with s.at(x, y, k): s.ell(0, -50, 110, 34); s.line([(-110, -50), (-110, 50)]); s.line([(110, -50), (110, 50)]); s.ell(0, 50, 110, 34, None, 0, 0, pi); s.line([(-110, -40), (-70, 76), (-30, -18), (0, 84), (30, -18), (70, 76), (110, -40)]); s.line([(-20, -60), (110, -150)]); s.circ(118, -156, 9); s.line([(20, -60), (-100, -156)]); s.circ(-108, -162, 9)
def cone(s, x, y, k):
    with s.at(x, y, k): s.line([(-60, 0), (0, 170), (60, 0)], None, True); [s.line([(-60 + q, 0), (-60 + q + (120 - q) * .5, 170 * (120 - q) / 120 * .5 * 2 * .5)]) for q in (30, 60, 90)]; s.circ(-34, -30, 40, None, 2.4, 6.5); s.circ(34, -30, 40, None, 2.9, 7.1); s.circ(0, -84, 42, None, 2.6, 6.8); s.circ(0, -138, 13); s.spl([(-70, -4), (-40, 14), (-14, -2), (14, 14), (44, 0), (68, -4)])
def donut(s, x, y, r): s.circ(x, y, r); s.circ(x, y, r * .32); s.line([(x + r * (.78 + .08 * sin(7 * a)) * cos(a), y + r * (.78 + .08 * sin(7 * a)) * sin(a)) for a in np.linspace(0, 2 * pi, 70)]); [s.line([(x + r * q * cos(a) - 6 * cos(3 * a), y + r * q * sin(a) - 6 * sin(3 * a)), (x + r * q * cos(a) + 6 * cos(3 * a), y + r * q * sin(a) + 6 * sin(3 * a))], 4) for a, q in ((.2, .5), (1, .6), (1.8, .48), (2.7, .6), (3.4, .5), (4.2, .62), (5, .5), (5.7, .6))]
def lolly(s, x, y, k, rot=0):
    with s.at(x, y, k, rot): s.circ(0, 0, 80); s.spl([(q * 3.4 * cos(q * .62), q * 3.4 * sin(q * .62)) for q in range(1, 23)]); s.line([(-6, 80), (-6, 260), (6, 260), (6, 80)])
def cup(s, x, y, k):
    with s.at(x, y, k): s.line([(-80, 0), (-54, 110), (54, 110), (80, 0)], None, True); [s.line([(q, 2), (q * .7, 108)]) for q in (-48, -16, 16, 48)]; s.spl([(-90, 0), (-104, -40), (-66, -58), (-70, -96), (-26, -108), (0, -146), (26, -108), (70, -96), (66, -58), (104, -40), (90, 0)]); s.spl([(-60, -54), (0, -36), (62, -54)]); s.spl([(-40, -100), (0, -86), (40, -100)]); s.circ(0, -160, 14)
def candy(s, x, y, k, rot=0):
    with s.at(x, y, k, rot): s.circ(0, 0, 40); s.spl([(-20, -34), (6, 0), (-20, 34)]); s.spl([(12, -38), (32, 0), (12, 38)]); s.line([(-38, -10), (-90, -40), (-78, 0), (-90, 40), (-38, 10)]); s.line([(38, -10), (90, -40), (78, 0), (90, 40), (38, 10)])
def car(s, x, y, k, flip=False):
    with s.at(x, y, k, 0, flip): s.body([(-84, 26), (-88, -4), (-54, -14), (-30, -46), (26, -46), (52, -14), (84, -6), (88, 26)]); s.circ(-46, 28, 17); s.circ(48, 28, 17); s.line([(-40, -14), (40, -14)]); s.line([(0, -44), (0, -14)])
def build(R):
    s = Sheet(R); K = R / 3680; s.ports = []; IN, OUT = 1230 * K, 1290 * K; mid = lambda i: i * pi / 3 + pi / 6; r = random.Random(5)
    def port(x, y, n=10): s.ports.append([int(round(x + s.S / 2)) - n // 2, int(round(y + s.S / 2)) - n // 2, n, -1, -1, 0]); return len(s.ports) - 1
    def two(a, b, n=64): i, j = port(*a, n), port(*b, n); s.ports[i][3:] = [j, j, 0]; s.ports[j][3:] = [i, i, 1]
    def one(a, b, n=64): i, j = port(*a, n), port(*b, n); s.ports[i][3] = j; s.ports[j][4] = i
    pol = lambda q, a: (q * cos(a), q * sin(a)); at = lambda i, q, o=0: pol(q * K, mid(i) + o)
    # the start: two mirrored spirals, about 4 % white
    for f in (0, pi):
        for a0, n in ((.2, 4), (1.3, 3), (2.3, 5), (3.3, 2), (4.0, 5), (5.0, 3), (5.9, 4), (6.9, 5), (8.0, 3), (8.9, 5)): [s.px((5 + 2.9 * (a0 + q * 1.1 / (5 + 2.9 * a0))) * cos(a0 + q * 1.1 / (5 + 2.9 * a0) + f) - .5, (5 + 2.9 * (a0 + q * 1.1 / (5 + 2.9 * a0))) * sin(a0 + q * 1.1 / (5 + 2.9 * a0) + f) - .5) for q in range(n)]
    for i in range(22): a = i * pi / 11; [s.px(48 * cos(a + q * .021), 48 * sin(a + q * .021)) for q in range(1 + i % 3)]
    # walls: the hall, and the six lands
    s.circ(0, 0, IN, WALL); s.circ(0, 0, OUT, WALL)
    for i in range(6):
        a = i * pi / 3
        for f in (-1, 1): d = 26 * K; s.line([(OUT * cos(a) * 1.0 - f * d * sin(a), OUT * sin(a) + f * d * cos(a)), (R * cos(a) - f * d * sin(a), R * sin(a) + f * d * cos(a))], WALL)
    # the hall of doors
    for i in range(6): a = mid(i); door(s, *pol(860 * K, a + .27), .62 * K, i % 3); door(s, *pol(860 * K, a - .27), .62 * K, (i + 1) % 3); door(s, *pol(520 * K, a + .5), .5 * K, (i + 2) % 3)
    for i in range(12): a = i * pi / 6; s.star(*pol(1090 * K, a), 34 * K, 4, .3)
    s.circ(0, 0, 330 * K, None, .3, 2.7); s.circ(0, 0, 330 * K, None, 3.45, 5.85); stairs(s, -170 * K, 250 * K, .5 * K); stairs(s, 190 * K, -90 * K, .5 * K, 7, True); watch(s, 640 * K, -210 * K, .4 * K, .2); watch(s, -640 * K, 230 * K, .4 * K, -.3)
    # links. In the hall, close to the start, a pair to learn with
    two(pol(120, .5), pol(690 * K, .5 + pi), 12); two(pol(225, 3.9), pol(700 * K, 1.0), 24)
    for i in (0, 2, 4): # gates wide enough for stray balls to find: 10 px were too small in the bot's games
        two(at(i, 1000), at(i, 1480, -.12)); two(at(i, 640, -.32), at(i, 2950, .12)); one(at(i, 3150, .24), at(i + 1, 1720, .16)); one(at(i, 2050, -.12), at(i + 1, 2950, .3)); one(at(i + 1, 3200, -.2), at(i + 1, 1000)); one(at(i + 1, 1560, -.2), at(i + 1, 620, .3)); one(at(i + 1, 640, -.36), at(i + 1, 2560, .02)); two(at(i, 2600, -.34), at((i + 3) % 6, 2620, .34))
    # little closed rooms, one per land
    for i in range(6): c = at(i, 2350, .24 if i % 2 else -.05); s.circ(*c, 128 * K, WALL); two(at(i, 1950, -.22 if i % 2 else .3), (c[0] + 34 * K, c[1]), 28); s.star(c[0] - 70 * K, c[1], 26 * K, 5, .45, None, False)
    P = lambda i, q, o: at(i, q, o)
    # 0 forest (lower right), 1 city (bottom), 2 winter (lower left), 3 desert (upper left), 4 music (top), 5 sweets (upper right)
    for q, o, k in ((1500, .3, .9), (1640, -.36, 1), (2150, .36, 1.2), (2100, -.42, .9), (2750, .1, 1.5), (3050, -.12, 1.3), (2900, .4, 1.1), (3380, -.38, 1.1), (3420, .08, .9), (2560, -.16, .8), (3300, .42, .8)): pine(s, *P(0, q, o), k * K)
    fox(s, *P(0, 2450, .2), 1.0 * K); tent(s, *P(0, 1800, .02), 1.0 * K); shroom(s, *P(0, 2300, -.27), .9 * K); shroom(s, *P(0, 3180, -.3), 1.1 * K); shroom(s, *P(0, 1540, .1), .6 * K); shroom(s, *P(0, 3050, .28), .8 * K); fox(s, *P(0, 3330, -.13), .8 * K, True)
    x0, y0 = P(1, 3060, 0)
    for j, (w, h, kd) in enumerate(((150, 420, 0), (120, 620, 1), (170, 520, 2), (140, 760, 0), (180, 560, 3), (130, 680, 1), (160, 480, 0), (150, 380, 2))): tower(s, x0 + (-680 + 172 * j) * K, y0 + 120 * K, w * K, h * K, kd)
    x0, y0 = P(1, 1900, -.1)
    for j, (w, h, kd) in enumerate(((120, 220, 3), (130, 330, 0), (110, 260, 2))): tower(s, x0 + (-200 + 145 * j) * K, y0 + 150 * K, w * K, h * K, kd)
    door(s, *P(1, 3420, .02), .7 * K, 1)
    for q, o, r_, v in ((1520, .28, 90, 0), (1660, -.33, 130, 1), (2050, .05, 170, 0), (2420, .4, 120, 1), (2750, -.13, 210, 1), (3130, .35, 150, 0), (3400, -.02, 130, 0), (3330, -.36, 110, 1), (2500, -.45, 80, 0), (3000, .12, 90, 0)): flake(s, *P(2, q, o), r_ * K, 6, v)
    snowman(s, *P(2, 2430, .17), .9 * K); igloo(s, *P(2, 3050, -.3), 1.0 * K); penguin(s, *P(2, 2130, -.36), .9 * K); penguin(s, *P(2, 2200, -.29), .7 * K); penguin(s, *P(2, 3420, .24), .8 * K); snowman(s, *P(2, 1600, .02), .6 * K)
    for q, o, k, f in ((1560, .33, .8, 0), (1700, -.05, .9, 1), (2150, -.4, 1.1, 0), (2700, .1, 1.3, 1), (3150, -.35, 1.2, 0), (3200, .37, 1, 1), (3420, .05, .9, 0), (2480, -.16, .7, 1)): cactus(s, *P(3, q, o), k * K, bool(f))
    sunface(s, *P(3, 3080, .0), .62 * K); camel(s, *P(3, 2130, .05), 1.0 * K); camel(s, *P(3, 2950, -.17), .8 * K, True); skull(s, *P(3, 1600, .16), .7 * K); skull(s, *P(3, 3380, .22), .9 * K); skull(s, *P(3, 2700, -.38), .8 * K)
    for q, o, r_ in ((1640, .1, 130), (2130, -.36, 170), (2830, .12, 260), (3300, -.33, 150), (3280, .38, 130)): vinyl(s, *P(4, q, o), r_ * K)
    guitar(s, *P(4, 2700, -.24), 1.1 * K, -.7); guitar(s, *P(4, 1680, -.3), .6 * K, .5); clef(s, *P(4, 2080, .16), 1.0 * K); clef(s, *P(4, 3380, -.1), .9 * K); drum(s, *P(4, 2150, .42), .9 * K); drum(s, *P(4, 3400, .13), .9 * K)
    for q, o, k, t in ((1500, -.1, .8, 0), (1560, .33, .8, 1), (1900, -.08, .9, 1), (2450, .2, .9, 0), (2500, -.07, 1, 1), (3080, -.05, .9, 0), (2650, .36, .9, 1), (3080, .27, .8, 0), (3080, -.42, .8, 1)): note(s, *P(4, q, o), k * K, t)
    for q, o, r_ in ((1600, .32, 90), (2100, -.02, 160), (2800, -.3, 200), (3330, .3, 150), (3400, -.38, 90)): donut(s, *P(5, q, o), r_ * K)
    for q, o, k in ((1620, -.35, .8), (2750, .05, 1.3), (3350, -.2, 1.1)): cone(s, *P(5, q, o), k * K)
    for q, o, k in ((1900, .4, 1), (2150, -.4, 1.1), (3050, .4, 1.1)): cup(s, *P(5, q, o), k * K)
    lolly(s, *P(5, 1700, .02), .7 * K, .2); lolly(s, *P(5, 2500, -.13), 1.0 * K, -.3); lolly(s, *P(5, 3150, .13), 1.0 * K, .2)
    s.surf.flush(); m = np.frombuffer(s.surf.get_data(), np.uint8).reshape(s.S, s.surf.get_stride()).copy()
    for p in s.ports: # a portal never lies on a drawing: the nearest clear place
        n = p[2] + (8 if p[2] == 28 else 20); best = min(((dx * dx + dy * dy, dx, dy) for dx in range(-400, 401, 8) for dy in range(-400, 401, 8) if not m[p[1] + dy - n + p[2]:p[1] + dy + n, p[0] + dx - n + p[2]:p[0] + dx + n].any() and not any(q is not p and abs(q[0] - p[0] - dx) < 110 and abs(q[1] - p[1] - dy) < 110 for q in s.ports)), default=None); assert best and best[0] < 380 ** 2, (p, best); p[0] += best[1]; p[1] += best[2]
    small = [lambda x, y, a: pine(s, x, y, .35 * K), lambda x, y, a: car(s, x, y, .5 * K, a > 1.55), lambda x, y, a: flake(s, x, y, 42 * K, 6, 0), lambda x, y, a: s.star(x, y, 34 * K, 5, .45, None, False), lambda x, y, a: note(s, x, y, .45 * K), lambda x, y, a: candy(s, x, y, .5 * K, a)]
    for _ in range(420):
        a, d = r.uniform(0, 2 * pi), math.sqrt(r.uniform(.14, .95)) * R; x, y = d * cos(a), d * sin(a); i = int(a // (pi / 3)); s.surf.flush(); m = np.frombuffer(s.surf.get_data(), np.uint8).reshape(s.S, s.surf.get_stride()); u, v = int(x + s.S / 2), int(y + s.S / 2)
        if m[v - 88:v + 88, u - 88:u + 88].any() or any(abs(p[0] + p[2] / 2 - u) < 110 and abs(p[1] + p[2] / 2 - v) < 110 for p in s.ports): continue
        small[i](x, y, a)
    s.circ(0, 0, R + 1.5, 5); s.extra = {'ports': s.ports}; return s
