// WebGL2 view. The map is one byte per pixel in a texture; changed pixels are drawn into it as points, so 50 million pixels cost no upload.
const GView = (() => {
const VQ = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const H = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
const F = {
scene: H + `uniform sampler2D grid, wall, lit, heat; uniform vec2 res, cam; uniform float zoom, S, R, hpm, t, dim; uniform vec3 ramp[9], bgA, bgB, ink; out vec4 o;
float h21(vec2 p){ p = fract(p*vec2(.1031,.1030)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
vec3 rampAt(float x){ x = clamp(x,0.,1.)*8.; int i = int(min(x,7.)); return mix(ramp[i], ramp[i+1], smoothstep(0.,1.,x-float(i))); }
void main(){
  vec2 w = cam + (vec2(gl_FragCoord.x, res.y-gl_FragCoord.y) - .5*res)/zoom, c = w - .5*S; float d = length(c)/R; vec2 uv = w/S;
  float r01 = length(gl_FragCoord.xy/res-.5); vec3 far = bgB*.55*(1.-.5*r01);
  if (d > 1.02 || w.x < 0. || w.y < 0. || w.x >= S || w.y >= S) { vec2 g = floor(gl_FragCoord.xy/3.); float s = step(.9985, h21(g+floor(cam*zoom*.02))); o = vec4(far + s*.22*ink*(.6+.4*sin(t*1.3+h21(g.yx)*40.)), 1.); return; }
  float L = texture(lit, uv).r; vec3 hx = texture(heat, uv).rgb; float hl = dot(hx, vec3(.334)); vec3 heatc = mix(rampAt(.12+d*.55), hx/(hl+.02), .25)*hl; float WL = smoothstep(0.,.45,L)*(.45+.55*L); vec3 open = mix(bgA, bgB, smoothstep(0.,1.05,d)); 
  float rim = smoothstep(1.6/zoom+3.5, 3., abs(length(c)-R-2.)); 
  vec3 dark = far*1.15 + rampAt(d)*.012; if (L < .002) { o = vec4(dark + ink*rim*.55, 1.); return; }
  float cells = 1./zoom; int n = cells <= 1.01 ? 1 : cells <= 2.1 ? 2 : cells <= 3.3 ? 3 : 4; vec3 sum = vec3(0.); float fn = float(n);
  for (int j = 0; j < n; j++) for (int i = 0; i < n; i++) {
    vec2 q = w + ((vec2(float(i),float(j))+.5)/fn-.5)*cells*(n>1?1.:0.); ivec2 ip = ivec2(clamp(q,vec2(0.),vec2(S-1.))); int v = int(texelFetch(grid, ip, 0).r*255.+.5); vec3 col;
    if (v == 0) { col = open + heatc*.8; }
    else if (v == 254) col = mix(far*1.15, open*.62 + ink*.012, smoothstep(0.,.3,L));
    else if (v == 255) col = zoom >= 1. ? ink*WL : open;
    else if (v >= 230) { float pu = .75+.25*sin(t*4.+float(ip.x+ip.y)); col = (v == 230 ? vec3(.86,.38,1.) : v == 231 ? vec3(.40,.90,1.) : v == 232 ? vec3(.93,.96,1.) : vec3(1.,.80,.22))*pu*(.25+.75*L); }
    else { bool po = v > 100; float h = float(po ? v-100 : v), hr = h21(vec2(ip)); vec3 b = rampAt((h-1.)/(hpm-1.)+hr*.05-.025); b *= .74+.42*hr; if (po) b = mix(b, vec3(.42,.95,.22), .55+.2*sin(t*5.+hr*6.));
      float k = L*(.09+.91*L); if (zoom > 5.) { vec2 f = fract(q); float e = min(min(f.x,1.-f.x),min(f.y,1.-f.y))*zoom; k *= .62+.38*smoothstep(.0,1.6,e); k *= 1.+.22*(1.-f.y-.5); } col = b*k + heatc*.35*b; }
    sum += col; }
  vec3 col = sum/float(n*n);
  if (zoom < 1.) { float lod = log2(cells*.5), a = textureLod(wall, uv, max(0.,lod)).r; a = clamp(a*(1.+max(0.,lod)*1.1)*1.25, 0., 1.); col = mix(col, ink*WL, a*smoothstep(0.,.2,L)); }
  col = mix(dark, col, smoothstep(0.,.28,L)); o = vec4(col*dim, 1.); }`,
fade: H + `uniform sampler2D tex; uniform vec2 res, cam, cam0; uniform float zoom, zoom0, k; out vec4 o;
void main(){ vec2 w = cam + (gl_FragCoord.xy*vec2(1.,-1.)+vec2(-.5,.5)*res)/zoom, q = (w-cam0)*zoom0; q = vec2(q.x, -q.y)/res+.5; vec4 c = (q.x<0.||q.y<0.||q.x>1.||q.y>1.) ? vec4(0.) : texture(tex,q); o = max(c*k-vec4(.004),0.); }`,
blur: H + `uniform sampler2D tex; uniform vec2 d; uniform vec2 res; out vec4 o; void main(){ vec2 u = gl_FragCoord.xy/res; o = texture(tex,u)*.2270; o += (texture(tex,u+d*1.385)+texture(tex,u-d*1.385))*.3162; o += (texture(tex,u+d*3.231)+texture(tex,u-d*3.231))*.0703; }`,
flat_: H + `uniform float k; out vec4 o; void main(){ o = vec4(k,k,k,0.); }`,
mixf: H + `uniform sampler2D a, b; uniform vec2 res; uniform float glow; out vec4 o; void main(){ vec2 u = gl_FragCoord.xy/res; vec3 c = texture(a,u).rgb + texture(b,u).rgb*glow; o = vec4(c,1.); }` };
const PT = { // point programs
grid: [`#version 300 es
in vec2 p; in float v; uniform float S; out float V; void main(){ V = v; gl_Position = vec4((p+.5)/S*2.-1.,0.,1.); gl_PointSize = 1.; }`, H + `in float V; out vec4 o; void main(){ o = vec4(V/255.); }`],
lit: [`#version 300 es
in vec2 p; uniform float S; uniform float sz; void main(){ gl_Position = vec4((p+.5)/S*2.-1.,0.,1.); gl_PointSize = sz; }`, H + `out vec4 o; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = 1.-smoothstep(.16,1.,d); o = vec4(a); }`],
heat: [`#version 300 es
in vec2 p; in float k; uniform float S; uniform vec3 pal[16]; out vec3 C; void main(){ C = pal[int(k)&15]; gl_Position = vec4((p+.5)/S*2.-1.,0.,1.); gl_PointSize = 5.; }`, H + `in vec3 C; out vec4 o; void main(){ float d = length(gl_PointCoord-.5)*2.; o = vec4(C*.055*max(0.,1.-d),1.); }`],
head: [`#version 300 es
in vec3 b; uniform vec2 res, cam; uniform float zoom, sz; uniform vec3 pal[16]; out vec3 C; void main(){ C = pal[int(b.z)]; vec2 q = (b.xy-cam)*zoom/res*2.; gl_Position = vec4(q.x,-q.y,0.,1.); gl_PointSize = sz; }`, H + `in vec3 C; out vec4 o; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = 1.-smoothstep(.72,1.,d); o = vec4(mix(C,vec3(1.),.55*(1.-smoothstep(0.,.7,d)))*a, a); }`],
seg: [`#version 300 es
in vec2 c; in vec4 s; in float k; uniform vec2 res, cam; uniform float zoom, wd; uniform vec3 pal[16]; out vec3 C; out float U; void main(){ C = pal[int(k)&15]; vec2 a = (s.xy-cam)*zoom, b = (s.zw-cam)*zoom, d = b-a; float l = length(d); d = l > .001 ? d/l : vec2(1.,0.); vec2 n = vec2(-d.y,d.x), q = mix(a-d*wd*.5,b+d*wd*.5,c.x) + n*c.y*wd; U = c.y; q = q/res*2.; gl_Position = vec4(q.x,-q.y,0.,1.); }`, H + `in vec3 C; in float U; uniform float al; out vec4 o; void main(){ float a = 1.-abs(U)*2.; o = vec4(C*al*a, 1.); }`],
part: [`#version 300 es
in vec4 a; in float k; uniform vec2 res, cam; uniform float zoom, t; uniform vec3 pal[16]; out vec4 C; float h(float n){ return fract(sin(n)*43758.5453); } void main(){ float age = (t-a.z)/a.w; if (age < 0. || age > 1.) { gl_Position = vec4(9.); gl_PointSize = 1.; C = vec4(0.); return; } float n = a.x*1.37+a.y*3.11+a.z*17., an = h(n)*6.283, sp = 10.+34.*h(n+1.); vec2 w = a.xy + vec2(cos(an),sin(an))*sp*(1.-pow(1.-age,2.5))*.55; vec2 q = (w-cam)*zoom/res*2.; gl_Position = vec4(q.x,-q.y,0.,1.); gl_PointSize = max(1.4, zoom*.95)*(1.-.6*age); C = vec4(mix(pal[int(k)&15],vec3(1.),.35),1.)*(1.-age)*(1.-age); }`, H + `in vec4 C; out vec4 o; void main(){ o = C; }`],
spr: [`#version 300 es
in vec4 a; in vec4 c; in float k; uniform vec2 res, cam; uniform float zoom; out vec4 C; flat out int K; out float Z; void main(){ C = c; K = int(k); vec2 q = (a.xy-cam)*zoom/res*2.; gl_Position = vec4(q.x,-q.y,0.,1.); gl_PointSize = max(a.z, a.w*zoom); Z = gl_PointSize; }`, H + `in vec4 C; flat in int K; in float Z; out vec4 o; void main(){ vec2 p = gl_PointCoord*2.-1.; float d = length(p), a; if (K==0) { a = max(0.,1.-d); a *= a; } else if (K==1) a = 1.-smoothstep(1.-3./Z,1.,d); else if (K==2) { float w = 3.2/Z; a = smoothstep(1.-w*2.2,1.-w*1.2,d)*(1.-smoothstep(1.-w,1.,d)); } else { vec2 q = abs(p); float s = pow(q.x,.55)+pow(q.y,.55); a = 1.-smoothstep(.72,1.,s); } o = vec4(C.rgb*a*C.a, a*C.a*(K==1?1.:0.)); }`] };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), lin = a => a;
return function (cv, pal) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) throw new Error('This device has no WebGL2.');
  const P = {}, mk = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h) + s.slice(0, 80)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, a = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); } return { p, u, a }; };
  for (const k in F) P[k] = mk(VQ, F[k]); for (const k in PT) P['p' + k] = mk(...PT[k]);
  const PAL = new Float32Array(48); pal.forEach((h, i) => PAL.set(hex(h), 3 * i));
  const buf = (d, u) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (d) gl.bufferData(gl.ARRAY_BUFFER, d, u || gl.STATIC_DRAW); return b; };
  const quad = buf(new Float32Array([-1, -1, 3, -1, -1, 3])), strip = buf(new Float32Array([0, -.5, 0, .5, 1, -.5, 1, .5]));
  const vao = f => { const v = gl.createVertexArray(); gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; }, at = (l, n, t, st, off, div, norm) => { if (l === undefined || l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, !!norm, st, off); if (div) gl.vertexAttribDivisor(l, div); };
  const B = { chg: buf(), open: buf(), head: buf(), seg: buf(), bolt: buf(), part: buf(), spr: buf() }, U = gl.UNSIGNED_SHORT, FL = gl.FLOAT, on = b => gl.bindBuffer(gl.ARRAY_BUFFER, b), VA = {};
  for (const k in F) VA[k] = vao(() => { on(quad); at(P[k].a.p, 2, FL, 0, 0); });
  VA.grid = vao(() => { on(B.chg); at(P.pgrid.a.p, 2, U, 8, 0); at(P.pgrid.a.v, 1, gl.UNSIGNED_BYTE, 8, 4); }); VA.heat = vao(() => { on(B.chg); at(P.pheat.a.p, 2, U, 8, 0); at(P.pheat.a.k, 1, gl.UNSIGNED_BYTE, 8, 5); });
  VA.lit = vao(() => { on(B.open); at(P.plit.a.p, 2, U, 4, 0); }); VA.head = vao(() => { on(B.head); at(P.phead.a.b, 3, FL, 12, 0); });
  VA.seg = vao(() => { on(strip); at(P.pseg.a.c, 2, FL, 0, 0); on(B.seg); at(P.pseg.a.s, 4, FL, 20, 0, 1); at(P.pseg.a.k, 1, FL, 20, 16, 1); });
  const NPART = 6000, PST = 20; VA.part = vao(() => { on(B.part); gl.bufferData(gl.ARRAY_BUFFER, NPART * PST, gl.DYNAMIC_DRAW); at(P.ppart.a.a, 4, FL, PST, 0); at(P.ppart.a.k, 1, FL, PST, 16); });
  VA.spr = vao(() => { on(B.spr); at(P.pspr.a.a, 4, FL, 36, 0); at(P.pspr.a.c, 4, FL, 36, 16); at(P.pspr.a.k, 1, FL, 36, 32); });
  const tex = (w, h, i, f, t, data, filt, mips) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); if (mips) gl.texStorage2D(gl.TEXTURE_2D, mips, i, w, h); else gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; };
  const fbo = x => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return f; };
  let W = null, M = null, T = {}, scr = null, sw = 0, sh = 0, q = 1, cam0 = [0, 0], zoom0 = 1, pi = 0, tm = 0; const V = { gl, max: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
  const use = (k, va) => { const p = P[k]; gl.useProgram(p.p); gl.bindVertexArray(VA[va || k]); return p.u; }, bindT = (u, i, x) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u, i); };
  // ---- map
  V.pal = p => p.forEach((h, i) => PAL.set(hex(h), 3 * i));
  V.gridTex = () => T.grid.x; V.unload = () => { for (const k in T) { gl.deleteTexture(T[k].x); T[k].f && gl.deleteFramebuffer(T[k].f); } T = {}; W = null; };
  V.load = (E, world, S, R) => { V.unload(); W = { E, world, S, R, S8: S >> 3 }; if (S > V.max) throw new Error('The map is larger than this device can draw (' + V.max + ').'); const m = E.memory; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); T.grid = { x: tex(S, S, gl.R8, gl.RED, gl.UNSIGNED_BYTE, null, gl.NEAREST) }; V.regrid(); T.grid.f = fbo(T.grid.x);
    const h = S >> 1, p = E.scratch(h * h); E.wallHalf(p); T.wall = { x: tex(h, h, gl.R8, 0, 0, null, gl.LINEAR, Math.floor(Math.log2(h)) + 1) }; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, h, h, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(m.buffer, p, h * h)); gl.generateMipmap(gl.TEXTURE_2D);
    T.lit = { x: tex(W.S8, W.S8, gl.R8, gl.RED, gl.UNSIGNED_BYTE, null, gl.LINEAR) }; T.lit.f = fbo(T.lit.x); gl.viewport(0, 0, W.S8, W.S8); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); T.heat = { x: tex(W.S8, W.S8, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR) }; T.heat.f = fbo(T.heat.x); gl.clear(gl.COLOR_BUFFER_BIT); V.relight(); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    W.ramp = new Float32Array(world.ramp.flatMap(hex)); W.a = hex(world.bg[0]); W.b = hex(world.bg[1]); W.ink = hex(world.line); const e = gl.getError(); if (e) throw new Error('Not enough graphics memory for this map (' + e + ').'); };
  V.regrid = () => { gl.bindTexture(gl.TEXTURE_2D, T.grid.x); const S = W.S; for (let y = 0; y < S; y += 512) { const n = Math.min(512, S - y); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, S, n, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(W.E.memory.buffer, W.E.ptr(0) + y * S, n * S)); } };
  const litPts = (data, n) => { on(B.open); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW); gl.bindFramebuffer(gl.FRAMEBUFFER, T.lit.f); gl.viewport(0, 0, W.S8, W.S8); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); const u = use('plit', 'lit'); gl.uniform1f(u.S, W.S8); gl.uniform1f(u.sz, 8); gl.drawArrays(gl.POINTS, 0, n); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); };
  V.relight = () => { const L = new Uint8Array(W.E.memory.buffer, W.E.ptr(19), W.S8 * W.S8), S8 = W.S8, o = []; for (let i = 0; i < L.length; i++) if (L[i]) o.push(i % S8, i / S8 | 0); if (o.length) for (let k = 0; k < o.length; k += 400000) { const a = new Uint16Array(o.slice(k, k + 400000)); litPts(a, a.length / 2); } };
  // changes of the frame, from the engine's buffers
  V.apply = (t, over) => { const E = W.E, m = E.memory.buffer, n = E.num(3), no = E.num(4); tm = t; if (over) { V.regrid(); V.relight(); }
    if (n) { on(B.chg); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(m, E.ptr(2), n * 8), gl.STREAM_DRAW); gl.bindFramebuffer(gl.FRAMEBUFFER, T.grid.f); gl.viewport(0, 0, W.S, W.S); let u = use('pgrid', 'grid'); gl.uniform1f(u.S, W.S); gl.drawArrays(gl.POINTS, 0, n); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.heat.f); gl.viewport(0, 0, W.S8, W.S8); gl.enable(gl.BLEND); if ((V.hf = (V.hf | 0) + 1) % 2 === 0) { gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT); gl.blendFunc(gl.ONE, gl.ONE); const u = use('flat_'); gl.uniform1f(u.k, .0118); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.blendEquation(gl.FUNC_ADD); }
    if (n) { gl.blendFunc(gl.ONE, gl.ONE); const u = use('pheat', 'heat'); gl.uniform1f(u.S, W.S); gl.uniform3fv(u.pal, PAL); const c = new Uint8Array(m, E.ptr(2), n * 8), out = V.tmp || (V.tmp = new Uint8Array(8 * 4000)); let k = 0; const parts = [], st = Math.max(1, Math.floor(n / 6000)); for (let i = 0; i < n && k < 4000; i += st) if (c[8 * i + 5] !== 255) { for (let j = 0; j < 8; j++) out[8 * k + j] = c[8 * i + j]; k++; } if (k) { on(B.chg); gl.bufferData(gl.ARRAY_BUFFER, out.subarray(0, 8 * k), gl.STREAM_DRAW); gl.drawArrays(gl.POINTS, 0, k); const s2 = Math.max(1, k / 90), a16 = new Uint16Array(out.buffer); for (let i = 0; i < k; i += s2) { const j = Math.floor(i); V.spark(a16[4 * j] + .5, a16[4 * j + 1] + .5, out[8 * j + 5], .45 + Math.random() * .4); } } }
    gl.disable(gl.BLEND); if (no) litPts(new Uint16Array(m, E.ptr(3), no * 2), no); };
  let pend = []; V.spark = (x, y, k, life) => { if (pend.length < 5 * 2500) pend.push(x, y, tm, life, k); };
  V.burst = (x, y, k, n, r) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r; V.spark(x + Math.cos(a) * d, y + Math.sin(a) * d, k, .6 + Math.random() * 1.1); } };
  const flushParts = () => { if (!pend.length) return; on(B.part); let a = new Float32Array(pend), n = a.length / 5; pend = []; for (let o = 0; o < n;) { const c = Math.min(n - o, NPART - pi); gl.bufferSubData(gl.ARRAY_BUFFER, pi * PST, a.subarray(o * 5, (o + c) * 5)); pi = (pi + c) % NPART; o += c; } };
  V.resize = (w, h, quality) => { q = quality; const nw = Math.max(2, Math.round(w * q)), nh = Math.max(2, Math.round(h * q)); if (scr && nw === sw && nh === sh) return; sw = nw; sh = nh; cv.width = sw; cv.height = sh; if (scr) for (const k in scr) { gl.deleteTexture(scr[k].x); gl.deleteFramebuffer(scr[k].f); } scr = {}; const half = [Math.ceil(sw / 2), Math.ceil(sh / 2)], qu = [Math.ceil(sw / 6), Math.ceil(sh / 6)]; for (const [k, s] of [['t0', half], ['t1', half], ['b0', qu], ['b1', qu]]) { const x = tex(s[0], s[1], gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR); scr[k] = { x, f: fbo(x), w: s[0], h: s[1] }; gl.viewport(0, 0, s[0], s[1]); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  // cam: map point at the centre of the screen, zoom: device pixels per map pixel at quality 1
  V.draw = (cam, z, t, sprites, opt = {}) => { const E = W.E, m = E.memory.buffer, zoom = z * q; let u; flushParts(); tm = t; const half = scr.t0, hz = zoom * half.w / sw, nb = E.num(2), ns = E.num(6), nbo = E.num(5);
    // trails: last frame moved with the view and dimmed, then this frame's paths on top
    gl.bindFramebuffer(gl.FRAMEBUFFER, scr.t1.f); gl.viewport(0, 0, half.w, half.h); u = use('fade'); bindT(u.tex, 0, scr.t0.x); gl.uniform2f(u.res, half.w, half.h); gl.uniform2f(u.cam, ...cam); gl.uniform2f(u.cam0, ...cam0); gl.uniform1f(u.zoom, hz); gl.uniform1f(u.zoom0, zoom0); gl.uniform1f(u.k, opt.still ? 0 : opt.trail ?? .86); gl.drawArrays(gl.TRIANGLES, 0, 3); cam0 = [...cam]; zoom0 = hz;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const crowd = Math.min(1, 26 / Math.sqrt(1 + nb * Math.min(1, .35 / hz)));
    const lines = (data, n, w, al) => { if (!n) return; on(B.seg); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW); const u = use('pseg', 'seg'); gl.uniform2f(u.res, half.w, half.h); gl.uniform2f(u.cam, ...cam); gl.uniform1f(u.zoom, hz); gl.uniform1f(u.wd, w); gl.uniform1f(u.al, al); gl.uniform3fv(u.pal, PAL); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
    if (!opt.still) lines(new Float32Array(m, E.ptr(5), ns * 5), ns, Math.max(1.3, hz * .8), .035 + .5 * crowd);
    if (nbo && !opt.still) { const b = new Float32Array(m, E.ptr(4), nbo * 4), o = new Float32Array(nbo * 10); for (let i = 0; i < nbo; i++) { const a = b[4 * i], c = b[4 * i + 1], d = b[4 * i + 2], e = b[4 * i + 3], l = Math.hypot(d - a, e - c) * .22, mx = (a + d) / 2 + (Math.random() - .5) * l, my = (c + e) / 2 + (Math.random() - .5) * l; o.set([a, c, mx, my, 3, mx, my, d, e, 3], 10 * i); } lines(o, nbo * 2, Math.max(1.2, hz * .5), .75 * Math.min(1, 60 / Math.sqrt(nbo * 40))); }
    gl.disable(gl.BLEND); [scr.t0, scr.t1] = [scr.t1, scr.t0];
    // glow
    for (const [src, dst, dx, dy] of [[scr.t0, scr.b0, 1.6 / half.w, 0], [scr.b0, scr.b1, 0, 1 / scr.b0.h], [scr.b1, scr.b0, 1.8 / scr.b0.w, 0]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h); u = use('blur'); bindT(u.tex, 0, src.x); gl.uniform2f(u.d, dx, dy); gl.uniform2f(u.res, dst.w, dst.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    // scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, sw, sh); u = use('scene'); bindT(u.grid, 0, T.grid.x); bindT(u.wall, 1, T.wall.x); bindT(u.lit, 2, T.lit.x); bindT(u.heat, 3, T.heat.x); gl.uniform2f(u.res, sw, sh); gl.uniform2f(u.cam, ...cam); gl.uniform1f(u.zoom, zoom); gl.uniform1f(u.S, W.S); gl.uniform1f(u.R, W.R); gl.uniform1f(u.hpm, W.world.hp * 1.25); gl.uniform1f(u.t, t % 1000); gl.uniform1f(u.dim, 1); gl.uniform3fv(u.ramp, W.ramp); gl.uniform3f(u.bgA, ...W.a); gl.uniform3f(u.bgB, ...W.b); gl.uniform3f(u.ink, ...W.ink); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); u = use('mixf'); bindT(u.a, 0, scr.t0.x); bindT(u.b, 1, scr.b0.x); gl.uniform2f(u.res, sw, sh); gl.uniform1f(u.glow, .85); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!opt.still) { u = use('ppart', 'part'); gl.uniform2f(u.res, sw, sh); gl.uniform2f(u.cam, ...cam); gl.uniform1f(u.zoom, zoom); gl.uniform1f(u.t, t); gl.uniform3fv(u.pal, PAL); gl.drawArrays(gl.POINTS, 0, NPART); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (nb && !opt.still) { on(B.head); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m, E.ptr(6), nb * 3), gl.STREAM_DRAW); u = use('phead', 'head'); gl.uniform2f(u.res, sw, sh); gl.uniform2f(u.cam, ...cam); gl.uniform1f(u.zoom, zoom); gl.uniform1f(u.sz, Math.max((zoom < 1 && nb > 900 ? 1.9 : nb > 3000 ? 2.6 : nb > 800 ? 3.4 : 4.6) * q * (opt.dpr || 2) / 2, zoom * 1.35)); gl.uniform3fv(u.pal, PAL); gl.drawArrays(gl.POINTS, 0, nb); }
    if (sprites && sprites.length) { const a = new Float32Array(sprites); for (let i = 2; i < a.length; i += 9) a[i] *= q; on(B.spr); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STREAM_DRAW); u = use('pspr', 'spr'); gl.uniform2f(u.res, sw, sh); gl.uniform2f(u.cam, ...cam); gl.uniform1f(u.zoom, zoom); gl.drawArrays(gl.POINTS, 0, a.length / 9); }
    gl.disable(gl.BLEND); gl.bindVertexArray(null); };
  return V; };
})();
