# Line-art helpers for the maps of Golden Pixel. Everything is drawn as unbreakable lines on a 1-bit sheet, origin at the centre, y down.
import cairocffi as cairo, numpy as np, math, random
pi, sin, cos = math.pi, math.sin, math.cos
class Sheet:
    def __init__(s, R, pad=8):
        s.R = R; s.S = (2 * R + 2 * pad + 7) // 8 * 8; s.surf = cairo.ImageSurface(cairo.FORMAT_A8, s.S, s.S); c = s.c = cairo.Context(s.surf)
        c.translate(s.S / 2, s.S / 2); c.set_antialias(cairo.ANTIALIAS_GRAY); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); s.w = 2.3; s.wk = .68
    def at(s, x, y, k=1, rot=0, flip=False):
        class A:
            def __enter__(a): s.c.save(); s.c.translate(x, y); s.c.rotate(rot); s.c.scale(-k if flip else k, k); s.kk = getattr(s, 'kk', 1) * k; a.old = k; return s
            def __exit__(a, *e): s.c.restore(); s.kk /= a.old
        return A()
    def lw(s, w): s.c.set_line_width(max(1.9, w * s.wk if w else s.w) / getattr(s, 'kk', 1)) # lines about 2 pixels thick, as thin as a wall can be without gaps
    def ink(s, w=None): s.lw(w); s.c.stroke()
    def line(s, pts, w=None, close=False):
        s.c.new_path(); s.c.move_to(*pts[0]); [s.c.line_to(*p) for p in pts[1:]]
        if close: s.c.close_path()
        s.ink(w)
    def curve(s, pts, close=False): # points of a Catmull-Rom spline through pts
        n = len(pts); out = []; g = (lambda i: pts[i % n]) if close else (lambda i: pts[max(0, min(n - 1, i))])
        for i in range(n if close else n - 1):
            a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
            for k in range(14):
                t = k / 14; out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
        if not close: out.append(tuple(pts[-1]))
        return out
    def spl(s, pts, w=None, close=False): p = s.curve(pts, close); s.line(p, w, close); return p
    def sym(s, pts, w=None, close=False): s.spl(pts, w, close); s.spl([(-x, y) for x, y in pts], w, close)
    def fill(s, pts): s.c.new_path(); s.c.move_to(*pts[0]); [s.c.line_to(*p) for p in pts[1:]]; s.c.close_path(); s.c.fill()
    def erase(s, pts): s.c.set_operator(cairo.OPERATOR_CLEAR); s.fill(pts); s.c.set_operator(cairo.OPERATOR_OVER) # hides what is behind a shape
    def body(s, pts, w=None): p = s.curve(pts, True); s.erase(p); s.line(p, w, True); return p
    def circ(s, x, y, r, w=None, a0=0, a1=2 * pi): s.c.new_path(); s.c.arc(x, y, r, a0, a1); s.ink(w)
    def dot(s, x, y, r): s.c.new_path(); s.c.arc(x, y, r, 0, 2 * pi); s.c.fill()
    def ell(s, x, y, a, b, w=None, rot=0, a0=0, a1=2 * pi): s.line([(x + a * cos(t) * cos(rot) - b * sin(t) * sin(rot), y + a * cos(t) * sin(rot) + b * sin(t) * cos(rot)) for t in np.linspace(a0, a1, 60)], w)
    def ribbon(s, pts, w0, w1, w=None, cuts=0, dots=0, tip=True, pw=1): # a tapering tentacle along a spline: outline, optional rings and suckers
        p = s.curve(pts); n = len(p); L, Rr = [], []
        for i in range(n):
            a, b = p[max(0, i - 1)], p[min(n - 1, i + 1)]; d = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; nx, ny = -(b[1] - a[1]) / d, (b[0] - a[0]) / d; h = w0 + (w1 - w0) * (i / (n - 1)) ** pw
            L.append((p[i][0] + nx * h, p[i][1] + ny * h)); Rr.append((p[i][0] - nx * h, p[i][1] - ny * h))
        s.erase(L + Rr[::-1]); s.line(L + (Rr[::-1] if tip else []), w); tip or s.line(Rr, w)
        if cuts:
            for i in range(cuts, n - 2, cuts): s.line([L[i], Rr[i]], (w or s.w) * .8)
        if dots:
            for i in range(dots, n - dots, dots):
                h = math.hypot(L[i][0] - Rr[i][0], L[i][1] - Rr[i][1]) / 2; k = .45
                if h * getattr(s, 'kk', 1) > 9: s.circ(p[i][0] + (L[i][0] - p[i][0]) * k, p[i][1] + (L[i][1] - p[i][1]) * k, h * .28, (w or s.w) * .75)
        return p
    def dash(s, pts, on, off, w=None):
        d, seg, up = 0, [pts[0]], True
        for a, b in zip(pts, pts[1:]):
            l = math.hypot(b[0] - a[0], b[1] - a[1]); d += l
            if up: seg.append(b)
            if up and d > on: s.line(seg, w); up = False; d = 0
            elif not up and d > off: up = True; d = 0; seg = [b]
        if up and len(seg) > 1: s.line(seg, w)
    def star(s, x, y, r, n=4, q=.28, w=None, solid=True, rot=-pi / 2):
        p = [(x + (r if i % 2 == 0 else r * q) * cos(rot + i * pi / n), y + (r if i % 2 == 0 else r * q) * sin(rot + i * pi / n)) for i in range(2 * n)]
        s.fill(p) if solid else s.line(p, w, True)
    def px(s, x, y, w=1, h=1): s.c.new_path(); s.c.rectangle(round(x), round(y), w, h); s.c.fill() # whole pixels
    def bits(s): s.surf.flush(); a = np.frombuffer(s.surf.get_data(), np.uint8).reshape(s.S, s.surf.get_stride())[:, :s.S]; return (a > 110)
