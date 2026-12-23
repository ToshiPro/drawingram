# App icon: a controller on the dark background of iOS dark icons. python3 icon.py writes ../icon-*.png; then raise ?v= in build.js, gold/page.html and the manifest
import cairocffi as C, math
BG=('#1F1F20','#0D0D0E')
hx=lambda h:[int(h[i:i+2],16)/255 for i in (1,3,5)]
def grad(x0,y0,x1,y1,st):
    g=C.LinearGradient(x0,y0,x1,y1); [g.add_color_stop_rgb(o,*hx(c)) for o,c in st]; return g
def body(c): # half outline mirrored; origin at the centre, units of a 512 icon
    R=[((0,-84),),((40,-84),(52,-84),(70,-92)),((96,-104),(134,-100),(152,-72)),((182,-24),(206,52),(202,98)),((199,132),(160,142),(136,112)),((118,88),(106,62),(76,62)),((50,62),(26,62),(0,62))]
    c.move_to(*R[0][0]); [c.curve_to(*[v for p in s for v in p]) for s in R[1:]]
    pts=[(0,-84)]+[p for s in R[1:] for p in s]; L=[(-x,y) for x,y in pts][::-1]
    for i in range(1,len(L),3): c.curve_to(*L[i],*L[i+1],*L[i+2])
    c.close_path()
def draw(n):
    s=C.ImageSurface(C.FORMAT_ARGB32,n,n); c=C.Context(s); c.scale(n/512,n/512); c.set_source(grad(0,0,0,512,[(0,BG[0]),(1,BG[1])])); c.paint(); c.translate(256,250); c.scale(1.02,1.02)
    body(c); c.set_source(grad(0,-100,0,135,[(0,'#4A4B54'),(1,'#2C2D34')])); c.fill()
    body(c); c.save(); c.clip(); g=C.LinearGradient(0,-104,0,40); g.add_color_stop_rgba(0,1,1,1,.26); g.add_color_stop_rgba(1,1,1,1,0); c.set_source(g); c.paint(); c.restore()
    ink='#141416'; c.set_source_rgb(*hx(ink)); w,L=30,46
    c.new_path(); c.set_line_cap(C.LINE_CAP_ROUND)
    def rr(x,y,a,b,r): c.new_sub_path(); c.arc(x+a-r,y+r,r,-math.pi/2,0); c.arc(x+a-r,y+b-r,r,0,math.pi/2); c.arc(x+r,y+b-r,r,math.pi/2,math.pi); c.arc(x+r,y+r,r,math.pi,1.5*math.pi); c.close_path()
    dx,dy=-96,-14; rr(dx-L,dy-w/2,2*L,w,7); c.fill(); rr(dx-w/2,dy-L,w,2*L,7); c.fill()
    for x,y,k in ((0,-31,'#FFD23F'),(31,0,'#FF5F57'),(0,31,'#43D17A'),(-31,0,'#4DA3FF')): c.arc(96+x,-14+y,16.5,0,7); c.set_source_rgb(*hx(k)); c.fill()
    return s
if __name__=='__main__':
    for n in (180,192,512): draw(n).write_to_png(f'../icon-{n}.png')
