# World 2, "Clockwork": a night observatory. Broken orbits around the start, machines and night animals farther out
from draw import *
def gear(s, x, y, r, n, w=None, spokes=5, rot=0, hub=.22):
    p = []
    for i in range(n):
        a = rot + 2 * pi * i / n; q = 2 * pi / n
        for f, k in ((-.30, .88), (-.20, 1), (.20, 1), (.30, .88)): p.append((x + r * k * cos(a + f * q), y + r * k * sin(a + f * q)))
    s.erase(p); s.line(p, w, True); s.circ(x, y, r * .74); s.circ(x, y, r * hub); s.dot(x, y, r * .06)
    for i in range(spokes): a = rot + 2 * pi * i / spokes; [s.line([(x + r * hub * 1.02 * cos(a + f), y + r * hub * 1.02 * sin(a + f)), (x + r * .74 * cos(a + f * .42), y + r * .74 * sin(a + f * .42))]) for f in (-.28, .28)]
def planet(s, x, y, r, kind, rot=.4):
    s.erase([(x + r * cos(a), y + r * sin(a)) for a in np.linspace(0, 6.28, 50)]); s.circ(x, y, r, 4)
    if kind == 1: [s.line([(x - math.sqrt(r * r - (r * f) ** 2) * .98, y + r * f), (x + math.sqrt(r * r - (r * f) ** 2) * .98, y + r * f)], 3) for f in (-.5, -.15, .25, .6)]
    if kind == 2: [s.circ(x + r * a, y + r * b, r * c, 3) for a, b, c in ((-.35, -.3, .22), (.3, .1, .3), (-.25, .45, .16), (.35, -.5, .13))]
    if kind == 3:
        for a, b in ((1.75, .5), (2.1, .62)): s.ell(x, y, r * a, r * b, 3.4, rot, -.25 * pi - .55, pi + .25 * pi + .55 - 0) if 0 else s.ell(x, y, r * a, r * b, 3.4, rot, -.42, pi + .42)
    if kind == 4: s.spl([(x - r * .9, y + r * .3), (x - r * .3, y - r * .1), (x + r * .3, y + r * .35), (x + r * .93, y)], 3); s.spl([(x - r * .7, y - r * .6), (x, y - r * .45), (x + r * .75, y - r * .55)], 3)
def moon(s, x, y, r, ph): # ph -1 (thin, left) .. 1 (full)
    s.circ(x, y, r)
    if abs(ph) < 1: s.line([(x + r * cos(a) * ph, y + r * sin(a)) for a in np.linspace(-pi / 2, pi / 2, 30)])
def hourglass(s, x, y, k, rot=0):
    with s.at(x, y, k, rot):
        for f in (1, -1): s.line([(-120, f * 210), (120, f * 210), (120, f * 180), (-120, f * 180)], 4, True); s.sym([(96, f * 180), (98, f * 120), (60, f * 50), (12, f * 10), (10, 0)])
        for a in (-108, 108): s.line([(a, -180), (a, 180)], 4); [s.circ(a, q, 9, 3) for q in (-90, 0, 90)] if 0 else None
        s.spl([(-74, -86), (-30, -74), (30, -80), (74, -88)], 3); s.spl([(-94, 170), (-50, 128), (0, 96), (50, 128), (94, 170)], 3); [s.dot(0, q, 3.4) for q in range(-30, 90, 16)]
def owl(s, x, y, k):
    with s.at(x, y, k):
        s.body([(-120, -200), (-150, -90), (-150, 60), (-100, 190), (0, 230), (100, 190), (150, 60), (150, -90), (120, -200), (60, -170), (0, -160), (-60, -170)]); s.sym([(120, -200), (128, -258), (74, -208), (40, -170)])
        for f in (1, -1): s.circ(f * 58, -100, 52, 4); s.circ(f * 58, -100, 34, 3); s.dot(f * 58, -100, 18); [s.line([(f * 58 + 38 * cos(a), -100 + 38 * sin(a)), (f * 58 + 49 * cos(a), -100 + 49 * sin(a))], 2.8) for a in np.linspace(0, 2 * pi, 17)[:16]]
        s.line([(-16, -82), (16, -82), (0, -38)], 4, True)
        for j in range(5):
            for i in range(-(3 - j // 3), 4 - j // 3): q = i * 30 + (15 if j % 2 else 0); s.spl([(q - 14, 6 + j * 36), (q, 24 + j * 36), (q + 14, 6 + j * 36)], 2.8) if abs(q) < 88 - j * 4 else None
        s.sym([(146, -60), (188, 20), (180, 130), (128, 196), (112, 120), (118, 20), (130, -50)]); [s.sym([(134, 0 + 40 * i), (156, 18 + 40 * i), (178, 6 + 40 * i)], 2.8) for i in range(3)]
        s.line([(-260, 246), (260, 246)], 5); s.line([(-260, 262), (260, 262)], 5); [s.sym([(20 + 24 * i, 222), (24 + 24 * i, 250), (36 + 24 * i, 256)], 4) for i in range(3)]
def moth(s, x, y, k, rot=0):
    with s.at(x, y, k, rot):
        s.sym([(12, -60), (90, -150), (210, -200), (300, -190), (290, -110), (240, -20), (150, 30), (40, 20), (12, 0)]); s.sym([(14, 10), (90, 36), (170, 60), (200, 130), (150, 200), (90, 190), (40, 120), (12, 60)])
        for f in (1, -1): s.circ(f * 196, -112, 30); s.circ(f * 196, -112, 14, 3); s.circ(f * 122, 112, 24); s.dot(f * 122, 112, 8)
        s.sym([(40, -70), (120, -120), (230, -168), (286, -170)], 3); s.sym([(40, -14), (120, -10), (200, -40), (262, -110)], 3); s.sym([(40, 60), (90, 160), (140, 180)], 3)
        s.body([(0, -96), (18, -80), (16, -40), (20, 20), (14, 100), (0, 140), (-14, 100), (-20, 20), (-16, -40), (-18, -80)]); [s.line([(-17 + i, 0 + 22 * i), (17 - i, 0 + 22 * i)], 2.8) for i in range(5)]
        s.sym([(6, -94), (30, -140), (70, -168)], 3); [s.sym([(12 + 9 * i, -106 - 9 * i), (26 + 9 * i, -100 - 10 * i)], 2.6) for i in range(5)]
def telescope(s, x, y, k, flip=False):
    with s.at(x, y, k, 0, flip):
        with s.at(0, -120, 1, -.6):
            s.line([(-150, -34), (60, -40), (60, 40), (-150, 34)], 4, True); s.line([(60, -52), (240, -58), (240, 58), (60, 52)], 4, True); s.line([(240, -70), (270, -70), (270, 70), (240, 70)], 4, True); s.line([(-150, -22), (-210, -20), (-210, 20), (-150, 22)], 4, True); s.line([(-210, -30), (-226, -30), (-226, 30), (-210, 30)], 3.4, True); s.line([(-60, -37), (-60, 37)], 3); s.line([(150, -55), (150, 55)], 3)
        s.circ(0, -86, 24); s.line([(-14, -64), (-150, 210)], 4); s.line([(-2, -60), (-130, 214)], 4); s.line([(14, -64), (150, 210)], 4); s.line([(2, -60), (130, 214)], 4); s.line([(-6, -60), (-6, 230)], 3.4); s.line([(6, -60), (6, 230)], 3.4); s.line([(-88, 96), (88, 96)], 3)
def key(s, x, y, k, rot=0):
    with s.at(x, y, k, rot):
        for a in range(3): t = -pi / 2 + a * 2 * pi / 3; s.circ(44 * cos(t), -160 + 44 * sin(t), 40, 4); s.circ(44 * cos(t), -160 + 44 * sin(t), 24, 3)
        s.line([(-11, -86), (-11, 200), (11, 200), (11, -86)], 4); s.line([(-20, -84), (20, -84), (20, -66), (-20, -66)], 3.4, True); s.line([(11, 110), (70, 110), (70, 140), (46, 140), (46, 156), (70, 156), (70, 190), (11, 190)], 4)
def balloon(s, x, y, k):
    with s.at(x, y, k):
        s.body([(0, -260), (110, -226), (166, -130), (150, -20), (80, 80), (36, 130), (-36, 130), (-80, 80), (-150, -20), (-166, -130), (-110, -226)]); s.sym([(6, -258), (60, -200), (84, -110), (64, 0), (16, 128)], 3); s.spl([(-164, -106), (-80, -76), (0, -68), (80, -76), (164, -106)], 3); s.spl([(-158, -50), (-80, -20), (0, -12), (80, -20), (158, -50)], 3)
        [s.line([(q, 132), (q * .9, 196)], 3) for q in (-34, 34)]; s.line([(-38, 196), (38, 196), (30, 250), (-30, 250)], 4, True); s.line([(-35, 214), (35, 214)], 3); s.line([(-33, 232), (33, 232)], 3)
def comet(s, x, y, k, rot): 
    with s.at(x, y, k, rot):
        s.star(0, 0, 60, 8, .55, 4, False); s.circ(0, 0, 18, 3)
        for i, (a, L) in enumerate(((-34, 330), (-18, 470), (0, 560), (18, 450), (34, 300))): s.spl([(66 - abs(a) * .3, a), (190, a * 1.5 + 14 * sin(i)), (L, a * 2.4)])
def watch(s, x, y, k, rot=0):
    with s.at(x, y, k, rot):
        s.circ(0, 0, 170, 5); s.circ(0, 0, 148, 3); s.line([(-20, -170), (-20, -200), (20, -200), (20, -170)], 4); s.circ(0, -232, 30, 5)
        for i in range(12): a = i * pi / 6; s.line([(132 * cos(a), 132 * sin(a)), ((104 if i % 3 == 0 else 116) * cos(a), (104 if i % 3 == 0 else 116) * sin(a))], 6 if i % 3 == 0 else 4)
        s.line([(0, 0), (-46, -56)], 6); s.line([(0, 0), (62, -72)], 4); s.dot(0, 0, 9); s.circ(0, 62, 30, 3); s.line([(0, 62), (12, 44)], 3)
        for i in range(16): s.ell(36 + i * 30, -250 - 40 * sin(i * .45), 19, 9, 3.4, .55 * (-1) ** i)
def sunface(s, x, y, k):
    with s.at(x, y, k):
        s.circ(0, 0, 130, 5); s.circ(0, 0, 112, 3)
        for i in range(16):
            a = i * pi / 8
            if i % 2: s.spl([(140 * cos(a - .1), 140 * sin(a - .1)), (176 * cos(a + .06), 176 * sin(a + .06)), (206 * cos(a - .05), 206 * sin(a - .05)), (240 * cos(a + .03), 240 * sin(a + .03)), (206 * cos(a + .07), 206 * sin(a + .07)), (170 * cos(a + .17), 170 * sin(a + .17)), (140 * cos(a + .1), 140 * sin(a + .1))])
            else: s.line([(140 * cos(a - .12), 140 * sin(a - .12)), (232 * cos(a), 232 * sin(a)), (140 * cos(a + .12), 140 * sin(a + .12))])
        s.sym([(20, -26), (42, -42), (66, -26), (42, -16), (20, -26)]); s.sym([(18, -58), (44, -72), (72, -54)], 4); s.spl([(0, -40), (-12, 16), (0, 26), (14, 18)]); s.spl([(-42, 48), (-16, 44), (0, 50), (16, 44), (42, 48), (0, 72), (-42, 48)]); s.dot(42, -28, 6); s.dot(-42, -28, 6); s.sym([(62, 26), (74, 36), (66, 48)], 3)
def cat(s, x, y, k, flip=False):
    with s.at(x, y, k, 0, flip):
        s.ribbon([(96, 120), (190, 110), (230, 20), (190, -60), (220, -110)], 16, 7, None); s.body([(-60, -70), (-20, -50), (50, -10), (110, 80), (110, 150), (40, 166), (-70, 166), (-60, 60)])
        s.body([(-110, -150), (-104, -206), (-70, -176), (-30, -178), (8, -206), (12, -140), (-10, -88), (-50, -70), (-94, -92)]); s.dot(-72, -132, 7); s.dot(-26, -132, 7); s.line([(-54, -114), (-44, -114), (-49, -106)], 3, True); [s.line([(-56, -104 + 6 * i), (-124, -112 + 14 * i)], 2.6) for i in (0, 1)]; [s.line([(-42, -104 + 6 * i), (26, -112 + 14 * i)], 2.6) for i in (0, 1)]; s.spl([(-20, 60), (-26, 120), (-24, 164)], 3); s.spl([(40, 60), (90, 90), (76, 150)], 3)
def tower(s, x, y, k):
    with s.at(x, y, k):
        s.line([(-90, 420), (-74, -60), (74, -60), (90, 420)], 4, True); s.line([(-100, -60), (100, -60), (100, -240), (-100, -240)], 4, True); s.line([(-118, -240), (0, -420), (118, -240)], 4, True); s.line([(0, -420), (0, -490)], 4); s.star(0, -506, 24, 4); s.circ(0, -150, 68, 4); s.circ(0, -150, 56, 3); [s.line([(50 * cos(i * pi / 6), -150 + 50 * sin(i * pi / 6)), (40 * cos(i * pi / 6), -150 + 40 * sin(i * pi / 6))], 3) for i in range(12)]; s.line([(0, -150), (0, -188)], 5); s.line([(0, -150), (26, -134)], 5)
        for q in (20, 130, 240): s.spl([(-22, q + 60), (-22, q + 10), (0, q - 14), (22, q + 10), (22, q + 60)], 3.4); s.line([(-22, q + 60), (22, q + 60)], 3.4)
        s.spl([(-34, 418), (-34, 360), (0, 334), (34, 360), (34, 418)], 4); [s.line([(-86 - (q - 100) * .004, q), (-60, q)], 3) for q in (60, 180, 300, 380)]; [s.line([(62, q), (86, q)], 3) for q in (110, 230, 340)]
def stars(s, pts, links, r=16):
    for a, b in links:
        (x, y), (u, v) = pts[a], pts[b]; d = math.hypot(u - x, v - y); f = (r + 14) / d; s.dash([(x + (u - x) * t, y + (v - y) * t) for t in np.linspace(f, 1 - f, 60)], 30, 30, 3)
    for i, (x, y) in enumerate(pts): s.star(x, y, r * (1.3 if i % 3 == 0 else 1), 4)
def arcs(s, r, gaps, w=5, off=0): # an orbit in pieces: the openings are the way out
    n = len(gaps); a = off
    for g in gaps: s.circ(0, 0, r, w, a + g / 2, a + 2 * pi / n - g / 2) if 2 * pi / n > g else None; a += 2 * pi / n
def build(R):
    s = Sheet(R, 7); K = R / 2560
    # around the start: a clock face and small gears, met from the first seconds
    for i in range(12):
        a = i * pi / 6
        s.px(6.6 * cos(a), 6.6 * sin(a))
        for q in range(12, 15 if i % 3 else 17): s.px(q * cos(a), q * sin(a))
    for i in range(48): a = i * pi / 24; s.px(20.5 * cos(a), 20.5 * sin(a))
    for q in range(5): s.px(8.5 * cos(.8) + q * cos(.8) * 2.2, -8.5 * sin(.8) - q * sin(.8) * 2.2); s.px(-8.5 * cos(.3) - q * cos(.3) * 2.2, -8.5 * sin(.3) - q * sin(.3) * 2.2)
    for i in range(5):
        a = i * pi / 2.5 + .2; x, y = 33 * cos(a), 33 * sin(a)
        for t in range(12):
            b = t * pi / 6
            for q in ((5, 6) if t % 2 else (5,)): s.px(x + q * cos(b), y + q * sin(b))
    for i in range(60): a = i * pi / 30; s.px(47 * cos(a), 47 * sin(a), 1 + (i % 5 == 0), 1 + (i % 5 == 0))
    # start: a sun with orbits
    for i in range(12): a = i * pi / 6; (s.circ(0, 0, 76, 3, a + .13, a + pi / 6 - .13) if i % 2 else None); s.star(118 * cos(a), 118 * sin(a), 20 if i % 3 == 0 else 11, 4, .3, 3, True, a)
    arcs(s, 300, [.5] * 5, 5, .3); arcs(s, 470, [.42] * 7, 5, .9); arcs(s, 690, [.4] * 8, 5, .2)
    planet(s, 300 * cos(1.0), 300 * sin(1.0), 34, 2); planet(s, 470 * cos(-2.1), 470 * sin(-2.1), 52, 3, -.35); planet(s, 470 * cos(.55), 470 * sin(.55), 30, 4); planet(s, 690 * cos(2.75), 690 * sin(2.75), 66, 1); planet(s, 690 * cos(-.75), 690 * sin(-.75), 44, 2); planet(s, 690 * cos(1.45), 690 * sin(1.45), 40, 4)
    # sky
    for i in range(9): a = -pi / 2 + (i - 4) * .135; moon(s, 2310 * K * cos(a), 2310 * K * sin(a), 74 if i == 4 else 60 - 3 * abs(i - 4), (-.75, -.4, 0, .5, 1, -.5, 0, .4, .75)[i])
    sunface(s, 0, -1560, 1.0); balloon(s, -760, -1500, 1.05); balloon(s, -1180, -1240, .55); comet(s, 760, -1330, 1.05, -.55)
    stars(s, [(-1700, -1080), (-1560, -930), (-1390, -960), (-1290, -820), (-1420, -690), (-1610, -720)], [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 1)]); stars(s, [(1500, -1330), (1640, -1200), (1580, -1020), (1740, -880), (1900, -960), (1820, -730)], [(0, 1), (1, 2), (2, 3), (3, 4), (3, 5)])
    moth(s, 1390, -430, 1.12, .3); moth(s, 1080, -90, .5, -.35); owl(s, -1560, -120, 1.25)
    # machines
    gear(s, 1500, 700, 270, 24); gear(s, 1500 + 452, 700 - 88, 200, 18, rot=.08); gear(s, 1250, 1062, 185, 16, spokes=4, rot=.1); gear(s, 1690, 1110, 178, 16, spokes=4); gear(s, 1010, 1250, 120, 11, spokes=3, rot=.2)
    hourglass(s, -960, 660, 1.15, .16); watch(s, -1650, 880, 1.05, -.2); tower(s, 0, 1590, 1.1); telescope(s, -760, 1690, 1.1, True); cat(s, 620, 1870, 1.0); key(s, 560, 1130, .85, .5); key(s, -430, 1230, .55, -.4)
    stars(s, [(-1500, 1420), (-1340, 1500), (-1240, 1640), (-1080, 1600), (-1120, 1440)], [(0, 1), (1, 2), (2, 3), (3, 4), (4, 1)]); stars(s, [(1080, 1700), (1200, 1580), (1340, 1660), (1480, 1560)], [(0, 1), (1, 2), (2, 3)])
    s.spl([(-1080, 1990), (-820, 1966), (-560, 1990), (-300, 2030), (0, 2056), (320, 2050), (620, 2042), (860, 2010), (1000, 1960)])
    r = random.Random(4)
    for _ in range(60):
        a, d = r.uniform(0, 6.28), math.sqrt(r.uniform(.12, .94)) * R; x, y = d * cos(a), d * sin(a); s.surf.flush(); m = np.frombuffer(s.surf.get_data(), np.uint8).reshape(s.S, s.surf.get_stride()); u, v = int(x + s.S / 2), int(y + s.S / 2)
        if m[v - 70:v + 70, u - 70:u + 70].size and not m[v - 70:v + 70, u - 70:u + 70].any(): s.star(x, y, r.choice((7, 9, 14)), 4, .3)
    # small things along the rim: the golden pixel of a world not finished yet sits on one of them (goldEdge in engine.c)
    for i in range(18):
        u = math.radians(20 * i + 7 + 4 * sin(i * 2.4)); x, y = (R - 62) * cos(u), (R - 62) * sin(u)
        if i % 3 == 0: s.fill([(x + 24 * cos(t), y + 24 * sin(t)) for t in np.linspace(.9, 5.4, 24)] + [(x + 9 + 19 * cos(t), y + 19 * sin(t)) for t in np.linspace(5.2, 1.1, 24)]) # crescent
        else: s.star(x, y, 32 if i % 3 == 1 else 24, 4 if i % 3 == 1 else 5, .34 if i % 3 == 1 else .44)
    s.circ(0, 0, R + 1.5, 5); return s
