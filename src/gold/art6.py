# World 6, "Black hole": deep space around one black hole; three anchors, far from it, hold it open
from draw import *
from art2 import planet, comet, stars, moon
WALL = 6.2
def rocket(s, x, y, k, rot=0):
    with s.at(x, y, k, rot):
        s.body([(0, -260), (56, -170), (74, -40), (62, 110), (-62, 110), (-74, -40), (-56, -170)]); s.circ(0, -90, 34); s.circ(0, -90, 22, 2.6); s.spl([(-56, -166), (0, -150), (56, -166)]); s.body([(-72, 10), (-140, 80), (-150, 180), (-62, 110)]); s.body([(72, 10), (140, 80), (150, 180), (62, 110)]); s.line([(-40, 110), (-50, 140), (50, 140), (40, 110)]); s.spl([(-46, 144), (-56, 200), (-24, 190), (0, 270), (24, 190), (56, 200), (46, 144)]); s.spl([(-22, 146), (0, 200), (22, 146)]); s.spl([(-70, 40), (0, 54), (70, 40)])
def astro(s, x, y, k, rot=0, flip=False):
    with s.at(x, y, k, rot, flip):
        s.circ(0, -110, 74); s.body([(-46, -120), (-34, -154), (20, -160), (52, -130), (44, -86), (-20, -78)]); s.spl([(-20, -134), (4, -144), (24, -138)], 2.6); s.line([(-58, -62), (-66, 70), (66, 70), (58, -62)]); rect(s, -34, -20, 68, 44); s.circ(-16, 2, 7); s.circ(16, 2, 7); s.spl([(-62, -40), (-124, -10), (-150, -70), (-122, -92), (-104, -52), (-64, -66)]); s.spl([(62, -40), (130, 10), (120, 80), (90, 70), (92, 26), (64, 0)]); s.spl([(-66, 70), (-80, 150), (-110, 170), (-60, 184), (-34, 150), (-10, 74)]); s.spl([(66, 70), (74, 150), (100, 172), (50, 184), (28, 150), (10, 74)]); s.spl([(66, 40), (180, 90), (220, 10), (330, 60), (420, -20)])
def rect(s, x, y, w, h): s.line([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], None, True)
def sat(s, x, y, k, rot=0):
    with s.at(x, y, k, rot):
        rect(s, -44, -60, 88, 120)
        for f in (-1, 1):
            s.line([(f * 44, 0), (f * 76, 0)]); s.line([(f * 76, -46), (f * 250, -46), (f * 250, 46), (f * 76, 46)], None, True); s.line([(f * 76, 0), (f * 250, 0)]); [s.line([(f * q, -46), (f * q, 46)]) for q in (111, 146, 181, 216)]
        s.circ(0, -108, 56, None, .25, pi - .25); s.line([(-54, -94), (54, -94)]); s.line([(0, -94), (0, -140)]); s.circ(0, -146, 7); s.circ(0, 0, 22); s.line([(-30, 40), (30, 40)])
def ufo(s, x, y, k, rot=0):
    with s.at(x, y, k, rot): s.body([(-190, 0), (-110, -40), (0, -50), (110, -40), (190, 0), (110, 40), (0, 52), (-110, 40)]); s.circ(0, -44, 82, None, pi + .1, 2 * pi - .1); s.circ(0, -78, 24); s.ell(-9, -82, 5, 8); s.ell(9, -82, 5, 8); [s.circ(q, 8 - abs(q) * .06, 12) for q in (-120, -60, 0, 60, 120)]; [s.line([(q * .5, 56), (q, 210)]) for q in (-110, -40, 40, 110)]
def galaxy(s, x, y, r, n=2, tilt=.5, rot=0, turns=1.55):
    c, z = cos(rot), sin(rot); P = lambda u, v: (x + u * c - v * tilt * z, y + u * z + v * tilt * c); s.line([P(r * .1 * cos(t), r * .13 * sin(t)) for t in np.linspace(0, 2 * pi, 30)], None, True)
    for i in range(n):
        for off, w in ((0, None), (.34, 2.6)):
            q = [P(r * (.17 + .83 * (t / (turns * 2 * pi / 2))) * cos(t + i * 2 * pi / n + off), r * (.17 + .83 * (t / (turns * 2 * pi / 2))) * sin(t + i * 2 * pi / n + off)) for t in np.linspace(0, turns * pi, 60)]; s.dash(q, r * (.5 if off == 0 else .16), r * .1, w)
def rock(s, x, y, r, seed):
    g = random.Random(seed); n = 9; s.line([(x + r * g.uniform(.78, 1.12) * cos(i * 2 * pi / n), y + r * g.uniform(.78, 1.12) * sin(i * 2 * pi / n)) for i in range(n)], None, True); s.circ(x - r * .3, y - r * .2, r * .2); s.circ(x + r * .28, y + r * .24, r * .26); r > 40 and s.circ(x + r * .2, y - r * .44, r * .12)
def rover(s, x, y, k, flip=False):
    with s.at(x, y, k, 0, flip): [s.circ(q, 60, 34) for q in (-110, -10, 100)]; [s.circ(q, 60, 14) for q in (-110, -10, 100)]; s.line([(-150, 10), (140, 10), (120, -34), (-140, -34)], None, True); s.line([(80, -34), (80, -130)]); rect(s, 46, -170, 70, 40); s.circ(98, -150, 10); s.line([(-150, -34), (-60, -70), (20, -34)]); s.spl([(-120, -34), (-130, -90), (-110, -130)]); s.circ(-108, -138, 8); s.line([(140, 0), (190, 30), (200, 60)]); s.spl([(-200, 96), (-60, 100), (60, 96), (210, 100)])
def station(s, x, y, k, rot=0):
    with s.at(x, y, k, rot):
        s.circ(0, 0, 210); s.circ(0, 0, 168); s.circ(0, 0, 62); s.circ(0, 0, 36)
        for i in range(4): a = i * pi / 2 + .4; [s.line([(62 * cos(a + f), 62 * sin(a + f)), (168 * cos(a + f * .4), 168 * sin(a + f * .4))]) for f in (-.2, .2)]
        for i in range(16): a = i * pi / 8; s.circ(189 * cos(a), 189 * sin(a), 9)
        s.line([(0, -210), (0, -270)]); s.line([(-30, -250), (30, -250)])
def ray(s, x, y, k, rot=0): # a space whale
    with s.at(x, y, k, rot): s.body([(-260, 10), (-220, -70), (-100, -110), (60, -80), (190, -20), (260, -70), (320, -80), (290, -20), (330, 40), (260, 26), (190, 14), (60, 60), (-100, 84), (-220, 60)]); s.spl([(-256, 16), (-190, 6), (-130, 20)]); s.circ(-170, -24, 8); [s.spl([(-240 + 24 * i, 30 + 6 * i), (-160 + 22 * i, 50 + 4 * i), (-70 + 26 * i, 54 - 4 * i)], 2.6) for i in range(4)]; s.body([(-90, 60), (-60, 140), (10, 180), (0, 110), (-30, 56)]); [s.star(q, r, 10, 4, .3) for q, r in ((-60, -60), (20, -40), (100, -20), (-10, 10))]
def shrine(s, x, y, k, rot): # around an anchor: a broken ring of chains
    for i in range(8): a = rot + i * pi / 4; s.circ(x, y, 170 * k, WALL, a + .12, a + pi / 4 - .12); s.circ(x + 230 * k * cos(a), y + 230 * k * sin(a), 24 * k); s.star(x + 110 * k * cos(a + .39), y + 110 * k * sin(a + .39), 24 * k, 4, .32)
    for f in range(9): q = 300 + 62 * f; c, z = cos(rot), sin(rot); s.ell(x + q * k * c, y + q * k * z, 42 * k, (22 if f % 2 == 0 else 9) * k, None, rot)
def build(R):
    s = Sheet(R); K = R / 4150; s.locks = []; hx, hy, hr = 1650 * K, -520 * K, 250 * K
    # the start: a small ringed planet of strokes, about 4 % white
    for i in range(9): a = i * 2 * pi / 9 + .2; [s.px(9.5 * cos(a + q * .11) - .5, 9.5 * sin(a + q * .11) - .5) for q in range((3, 2, 4)[i % 3])]
    for i in range(16):
        a = i * pi / 8 + .1; [s.px(27 * cos(a + q * .04) * cos(-.4) - 11 * sin(a + q * .04) * sin(-.4) - .5, 27 * cos(a + q * .04) * sin(-.4) + 11 * sin(a + q * .04) * cos(-.4) - .5) for q in range((2, 4, 3, 1)[i % 4]) if abs(sin(a)) < .97]
    for i in range(24): a = i * pi / 12; [s.px(49 * cos(a + q * .021), 49 * sin(a + q * .021)) for q in range(1 + (i * 2) % 3)]
    for i in range(6): a = i * pi / 3 + .3; s.star(130 * cos(a), 130 * sin(a), 14, 4, .3)
    for i in range(5): a0 = i * 2 * pi / 5; s.circ(0, 0, 230, 5, a0, a0 + .95)
    planet(s, 230 * cos(1.1), 230 * sin(1.1), 26, 2); planet(s, 380 * cos(3.7), 380 * sin(3.7), 44, 1); [s.circ(0, 0, 380, 5, a, a + .8) for a in (.2, 1.5, 2.6, 4.1, 5.3)]
    # the hole: swirls that end at its edge, the game draws the rest
    for i in range(7):
        a0 = i * 2 * pi / 7
        for f, g in ((.0, .55), (.8, 1.25), (1.5, 2.0)): s.line([((hx + (hr + 90 * K + 230 * K * t) * cos(a0 - t * 1.25)), (hy + (hr + 90 * K + 230 * K * t) * sin(a0 - t * 1.25))) for t in np.linspace(f, g, 16)], 5)
    # the anchors
    A = [(-2480, 1330), (-560, -2960), (2330, 2380)]
    for x, y in A: rot = math.atan2(hy - y * K, hx - x * K); shrine(s, x * K, y * K, 1.0 * K, rot); s.locks.append((int(round(x * K + s.S / 2)) - 7, int(round(y * K + s.S / 2)) - 7, 14, 14))
    # everything else
    galaxy(s, -1750 * K, -1450 * K, 760 * K, 2, .62, -.5); galaxy(s, 420 * K, 2350 * K, 620 * K, 3, .8, .3, 1.2); galaxy(s, 2950 * K, 760 * K, 430 * K, 2, .5, 1.0); galaxy(s, -3130 * K, -500 * K, 420 * K, 2, .55, .8); galaxy(s, 1200 * K, -3150 * K, 420 * K, 3, .7, -.2, 1.2)
    planet(s, -880 * K, 900 * K, 210 * K, 2, .4); planet(s, 900 * K, 900 * K, 130 * K, 1); planet(s, -2650 * K, -2050 * K, 190 * K, 3, -.4); planet(s, 2560 * K, -2130 * K, 230 * K, 2, -.3); planet(s, 3350 * K, -1050 * K, 130 * K, 4); planet(s, -1600 * K, 2850 * K, 180 * K, 1); planet(s, -700 * K, -780 * K, 100 * K, 4); planet(s, 1500 * K, 3200 * K, 150 * K, 3, .4)
    rocket(s, 700 * K, -1500 * K, 1.05 * K, .9); rocket(s, -2700 * K, 420 * K, .9 * K, -.5); rocket(s, 1750 * K, 1400 * K, .9 * K, 2.4); astro(s, -330 * K, 1500 * K, 1.0 * K, -.2); astro(s, 2950 * K, -400 * K, .9 * K, .4, True); astro(s, -1400 * K, -2550 * K, .9 * K, .3)
    station(s, 1560 * K, 620 * K, .95 * K, .2); station(s, -2000 * K, 2150 * K, .85 * K, -.3); sat(s, -1330 * K, 120 * K, .9 * K, .5); sat(s, 480 * K, -720 * K, .7 * K, -.4); sat(s, 1900 * K, -2700 * K, .9 * K, .3); sat(s, 700 * K, 3500 * K, .8 * K, -.2); sat(s, -3400 * K, 900 * K, .8 * K, 1.2)
    ufo(s, -130 * K, -1800 * K, .95 * K, .15); ufo(s, 1150 * K, 1850 * K, .8 * K, -.2); ufo(s, -3050 * K, -1350 * K, .8 * K, -.1); rover(s, -900 * K, 2150 * K, .9 * K); rover(s, 2750 * K, 1500 * K, .8 * K, True); ray(s, -2300 * K, -250 * K, 1.1 * K, .15); ray(s, 250 * K, -2350 * K, .9 * K, -.2); ray(s, -700 * K, 3400 * K, 1.0 * K, .1)
    comet(s, 2500 * K, -2640 * K, .7 * K, -.5); comet(s, -2050 * K, 800 * K, .7 * K, .4); comet(s, 1000 * K, 250 * K, .5 * K, -.7); comet(s, 2950 * K, 1850 * K, .7 * K, .8)
    for ox, oy, k, f in ((-1500, -650, 1.0, 1), (-60, 850, .8, -1), (2000, -1500, 1.0, 1), (-3000, 2050, .9, -1), (3300, 200, .7, 1), (-300, -3750, .8, 1), (900, -2450, .8, -1)):
        q = [(-220, 60), (-120, -40), (-10, 10), (70, -80), (190, -50), (230, 70), (90, 90)]; stars(s, [((ox + f * a * k) * K, (oy + b * k) * K) for a, b in q], [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 2)])
    for i in range(6): a = 1.9 + i * .1; moon(s, 3780 * K * cos(a), 3780 * K * sin(a), 64 * K, (-.6, -.2, .3, .8, 1, .4)[i])
    r = random.Random(9)
    for i in range(420): # belts of rocks, and stars in the rest
        if i < 150: a = r.uniform(0, 2 * pi); d = (3520 + r.uniform(-110, 110) if i % 3 else 1880 + r.uniform(-60, 60)) * K; b = 1
        else: a = r.uniform(0, 2 * pi); d = math.sqrt(r.uniform(.02, .95)) * R; b = 0
        x, y = d * cos(a), d * sin(a); s.surf.flush(); m = np.frombuffer(s.surf.get_data(), np.uint8).reshape(s.S, s.surf.get_stride()); u, v = int(x + s.S / 2), int(y + s.S / 2); h = 62
        if math.hypot(x - hx, y - hy) < hr + 330 * K or m[v - h:v + h, u - h:u + h].size == 0 or m[v - h:v + h, u - h:u + h].any() or any(math.hypot(x - p * K, y - q * K) < 260 * K for p, q in A): continue
        rock(s, x, y, r.uniform(20, 46) * K, i) if b else s.star(x, y, r.choice((12, 16, 24, 34)) * K, 4, .3, 3, i % 2 == 0)
    s.circ(0, 0, R + 1.5, 5); s.hole = (hx + s.S / 2, hy + s.S / 2, hr); s.extra = {'hole': [round(hx + s.S / 2, 1), round(hy + s.S / 2, 1), round(hr, 1), round(1900 * K, 1), .32]}; return s
