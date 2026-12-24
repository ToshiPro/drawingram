# Pixel digits of the interface (5x7, own drawing): python3 digits.py -> digits.woff2
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
G = {'0': '.###. #...# #..## #.#.# ##..# #...# .###.', '1': '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.', '2': '.###. #...# ....# ..##. .#... #.... #####', '3': '.###. #...# ....# ..##. ....# #...# .###.', '4': '...#. ..##. .#.#. #..#. ##### ...#. ...#.', '5': '##### #.... ####. ....# ....# #...# .###.', '6': '.###. #.... ####. #...# #...# #...# .###.', '7': '##### #...# ....# ...#. ..#.. ..#.. ..#..', '8': '.###. #...# #...# .###. #...# #...# .###.', '9': '.###. #...# #...# #...# .#### ....# .###.',
 ',': '. . . . . . # #', '.': '. . . . . . #', '/': '...# ...# ..#. ..#. .#.. .#.. #...', '+': '..... ..#.. ..#.. ##### ..#.. ..#.. .....', 'K': '#...# #..#. #.#.. ##... #.#.. #..#. #...#', 'M': '#...# ##.## #.#.# #.#.# #...# #...# #...#', ' ': '.. .. .. .. .. .. ..'}
U = 125; names = ['.notdef']; cm = {}; gl = {'.notdef': TTGlyphPen(None).glyph()}; me = {'.notdef': (6 * U, 0)}
for ch, a in G.items():
    n = 'u%04X' % ord(ch); rows = a.split(' '); w = len(rows[0]); p = TTGlyphPen(None)
    for y, r in enumerate(rows):
        x = 0
        while x < w:
            if r[x] == '#':
                e = x
                while e < w and r[e] == '#': e += 1
                a0, a1, b0, b1 = x * U, e * U, (6 - y) * U, (7 - y) * U; p.moveTo((a0, b0)); p.lineTo((a0, b1)); p.lineTo((a1, b1)); p.lineTo((a1, b0)); p.closePath(); x = e
            else: x += 1
    names.append(n); cm[ord(ch)] = n; gl[n] = p.glyph(); me[n] = ((w + (1 if ch != ' ' else 1)) * U, 0)
f = FontBuilder(1000, isTTF=True); f.setupGlyphOrder(names); f.setupCharacterMap(cm); f.setupGlyf(gl); f.setupHorizontalMetrics({n: (me[n][0], gl[n].xMin if hasattr(gl[n], 'xMin') else 0) for n in names}); f.setupHorizontalHeader(ascent=875, descent=-125); f.setupNameTable({'familyName': 'PixNum', 'styleName': 'Regular'}); f.setupOS2(sTypoAscender=875, sTypoDescender=-125, usWinAscent=875, usWinDescent=125); f.setupPost(); f.font.flavor = 'woff2'; f.save('digits.woff2')
