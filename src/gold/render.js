// WebGL2 view. The map is one byte per pixel in a texture; changed pixels are drawn into it as points, so 50 million pixels cost no upload.
const GView = (() => {
const VQ = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const H = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
const F = {
scene: H + `uniform sampler2D grid, wall; uniform vec2 res, cam; uniform float zoom, S, t; uniform vec3 ramp[28], bgA, bgB; out vec4 o;
vec3 cell(ivec2 ip, vec2 uv){ vec2 s = texelFetch(grid, ip, 0).rg; int v = int(s.r*255.+.5); float V = s.g > .9 ? 1. : s.g > .5 ? .62 : s.g > .2 ? .2 : 0.;
  if (v == 0) return bgA; if (V == 0.) return bgB; if (v == 230) return vec3(1.,0.,1.); if (v == 231) return vec3(.31,.94,1.); if (v == 232) return mix(bgB, vec3(1.), .4+.6*V); if (v == 233) return mix(bgB, vec3(1.,.80,.16), .4+.6*V);
  if (v >= 254) return mix(bgB, vec3(1.), V > .9 ? 1. : V > .5 ? .80 : .38);
  bool po = v > 100; vec3 c = ramp[clamp((po ? v-100 : v)-1, 0, 27)]; return mix(bgB, c, V); }
void main(){
  vec2 w = cam + (vec2(gl_FragCoord.x, res.y-gl_FragCoord.y) - .5*res)/zoom, uv = w/S; if (w.x < 0. || w.y < 0. || w.x >= S || w.y >= S) { o = vec4(bgB, 1.); return; }
  float cells = 1./zoom; vec3 col; vec2 me = texelFetch(grid, ivec2(w), 0).rg; float lod = max(0., log2(cells*.5));
  if (cells <= 1.01) col = cell(ivec2(w), uv);
  else { int n = cells <= 2.1 ? 2 : cells <= 3.3 ? 3 : 4; float fn = float(n), W = 0.; col = vec3(0.); for (int j = 0; j < n; j++) for (int i = 0; i < n; i++) { ivec2 ip = ivec2(clamp(w + ((vec2(float(i),float(j))+.5)/fn-.5)*cells, vec2(0.), vec2(S-1.))); vec3 c = cell(ip, uv); float g = .22 + 1.8*max(c.r,max(c.g,c.b)); W += g; col += c*g; } col /= W; }
  float gl = textureLod(wall, uv, lod+2.).r*.6 + textureLod(wall, uv, lod+3.4).r*.7; if (me.r < .002) col += vec3(.80,.86,.82)*gl*.34; // light spilling from the drawings
  o = vec4(col, 1.); }`,
fade: H + `uniform sampler2D tex; uniform vec2 res, cam, cam0; uniform float zoom, zoom0, k; out vec4 o;
void main(){ vec2 w = cam + (gl_FragCoord.xy*vec2(1.,-1.)+vec2(-.5,.5)*res)/zoom, q = (w-cam0)*zoom0; q = vec2(q.x, -q.y)/res+.5; vec4 c = (q.x<0.||q.y<0.||q.x>1.||q.y>1.) ? vec4(0.) : texture(tex,q); o = max(c*k-vec4(.004),0.); }`,
blur: H + `uniform sampler2D tex; uniform vec2 d; uniform vec2 res; out vec4 o; void main(){ vec2 u = gl_FragCoord.xy/res; o = texture(tex,u)*.2270; o += (texture(tex,u+d*1.385)+texture(tex,u-d*1.385))*.3162; o += (texture(tex,u+d*3.231)+texture(tex,u-d*3.231))*.0703; }`,
rays: H + `uniform vec2 c, res; uniform float rad, t, al, au; out vec4 o; void main(){ vec2 p = (vec2(gl_FragCoord.x, res.y-gl_FragCoord.y)-c)/rad; float d = length(p), a = atan(p.y,p.x), s = smoothstep(.0,.55,sin(a*36.+t*1.1)); o = vec4(mix(vec3(.105,.13,.14),vec3(.24,.16,.03),au)*s*al*smoothstep(.02,.16,d)*(1.-smoothstep(.35,1.,d)),0.); }`,
flat_: H + `uniform vec4 k; out vec4 o; void main(){ o = k; }`,
mixf: H + `uniform sampler2D a, b; uniform vec2 res; uniform float glow; out vec4 o; void main(){ vec2 u = gl_FragCoord.xy/res; vec3 c = texture(a,u).rgb + texture(b,u).rgb*glow; o = vec4(c,1.); }` };
const PT = { // point programs
grid: [`#version 300 es
in vec2 p; in float v; uniform float S; out float V; void main(){ V = v; gl_Position = vec4((p+.5)/S*2.-1.,0.,1.); gl_PointSize = 1.; }`, H + `in float V; out vec4 o; void main(){ o = vec4(V/255.); }`],
vis: [`#version 300 es
in vec2 p; in float v; uniform float S; void main(){ gl_Position = v > 0. ? vec4(9.) : vec4((p+.5)/S*2.-1.,0.,1.); gl_PointSize = 7.; }`, H + `out vec4 o; void main(){ vec2 d = abs(floor(gl_PointCoord*7.)-3.); float m = d.x+d.y; if (m > 3.) discard; o = vec4(0., m < 1. ? 1. : (4.-m)/3., 0., 0.); }`],
head: [`#version 300 es
in vec3 b; uniform vec2 res, cam; uniform float zoom, sz; uniform vec3 pal[16]; out vec3 C; void main(){ C = pal[int(b.z)]; vec2 q = (b.xy-cam)*zoom/res*2.; gl_Position = vec4(q.x,-q.y,0.,1.); gl_PointSize = sz; }`, H + `in vec3 C; out vec4 o; void main(){ float d = length(gl_PointCoord-.5)*2.; float a = 1.-smoothstep(.80,1.,d); o = vec4(C*a, a); }`],
seg: [`#version 300 es
in vec2 c; in vec4 s; in float k; uniform vec2 res, cam; uniform float zoom, wd; uniform vec3 pal[16]; out vec3 C; out float U; void main(){ C = pal[int(k)&15]; vec2 a = (s.xy-cam)*zoom, b = (s.zw-cam)*zoom, d = b-a; float l = length(d); d = l > .001 ? d/l : vec2(1.,0.); vec2 n = vec2(-d.y,d.x), q = mix(a-d*wd*.5,b+d*wd*.5,c.x) + n*c.y*wd; U = c.y; q = q/res*2.; gl_Position = vec4(q.x,-q.y,0.,1.); }`, H + `in vec3 C; in float U; uniform float al; out vec4 o; void main(){ float a = 1.-abs(U)*2.; o = vec4(C*al*a, 1.); }`],
part: [`#version 300 es
in vec4 a; in float k; uniform vec2 res, cam; uniform float zoom, t; uniform vec3 bg; uniform vec3 pal[16], ramp[28]; out vec4 C; float h(float n){ return fract(sin(n)*43758.5453); } void main(){ float age = (t-a.z)/a.w; if (age < 0. || age > 1.) { gl_Position = vec4(9.); gl_PointSize = 1.; C = vec4(0.); return; } int K = int(k); vec2 w = a.xy; float sz;
  if (K >= 100) { bool br = K >= 200; vec3 c = ramp[clamp(K-(br?200:100)-1,0,27)]; if (br) { sz = zoom*(age < .3 ? 1.36 : mix(1.2,.45,(age-.3)/.7)); C = vec4(mix(c,bg,smoothstep(.2,1.,age)*.9),1.); } else { sz = zoom*(age < .4 ? 1.38 : mix(1.38,1.,(age-.4)/.6)); C = vec4(c,1.); } } // a hit: the pixel swells and settles; broken: it swells, then shrinks away
  else if (K == 18) { sz = max(2.,zoom*(age < .3 ? 1.33+.4*age : mix(1.45,.85,(age-.3)/.7))); C = vec4(mix(vec3(1.,1.,0.),vec3(.30,1.,0.),smoothstep(.55,1.,age)),1.); } // a poison tick
  else if (K == 17) { sz = max(2.,zoom*mix(1.45,1.25,age)); C = vec4(mix(vec3(1.,1.,.80),vec3(1.,.98,.30),age),1.); } // struck by lightning: a pale flash
  else { float n = a.x*1.37+a.y*3.11+a.z*17., an = h(n)*6.283; w += vec2(cos(an),sin(an))*(4.+22.*h(n+1.))*(1.-pow(1.-age,2.5)); sz = max(1.6,zoom*.42)*(1.-.6*age); C = vec4(pal[K&15]*(1.-age),0.); }
  vec2 q = (w-cam)*zoom/res*2.; gl_Position = vec4(q.x,-q.y,0.,1.); gl_PointSize = sz; }`, H + `in vec4 C; out vec4 o; void main(){ o = C; }`],
spr: [`#version 300 es
in vec4 a; in vec4 c; in float k; uniform vec2 res, cam; uniform float zoom; out vec4 C; flat out int K; out float Z; void main(){ C = c; K = int(k); vec2 q = (a.xy-cam)*zoom/res*2.; gl_Position = vec4(q.x,-q.y,0.,1.); gl_PointSize = max(a.z, a.w*zoom); Z = gl_PointSize; }`, H + `in vec4 C; flat in int K; in float Z; out vec4 o; void main(){ vec2 p = gl_PointCoord*2.-1.; float d = length(p), a; if (K==0) { a = max(0.,1.-d); a *= a; } else if (K==1) a = 1.-smoothstep(1.-3./Z,1.,d); else if (K==2) { float w = 3.2/Z; a = smoothstep(1.-w*2.2,1.-w*1.2,d)*(1.-smoothstep(1.-w,1.,d)); } else if (K==4) a = 1.; else { vec2 q = abs(p); float s = pow(q.x,.55)+pow(q.y,.55); a = 1.-smoothstep(.72,1.,s); } o = vec4(C.rgb*a*C.a, a*C.a*(K==1||K==4?1.:0.)); }`] };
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
  VA.grid = vao(() => { on(B.chg); at(P.pgrid.a.p, 2, U, 8, 0); at(P.pgrid.a.v, 1, gl.UNSIGNED_BYTE, 8, 4); }); VA.vis = vao(() => { on(B.chg); at(P.pvis.a.p, 2, U, 8, 0); at(P.pvis.a.v, 1, gl.UNSIGNED_BYTE, 8, 4); });
  VA.head = vao(() => { on(B.head); at(P.phead.a.b, 3, FL, 12, 0); });
  VA.seg = vao(() => { on(strip); at(P.pseg.a.c, 2, FL, 0, 0); on(B.seg); at(P.pseg.a.s, 4, FL, 20, 0, 1); at(P.pseg.a.k, 1, FL, 20, 16, 1); });
  const NPART = 9000, PST = 20; VA.part = vao(() => { on(B.part); gl.bufferData(gl.ARRAY_BUFFER, NPART * PST, gl.DYNAMIC_DRAW); at(P.ppart.a.a, 4, FL, PST, 0); at(P.ppart.a.k, 1, FL, PST, 16); });
  VA.spr = vao(() => { on(B.spr); at(P.pspr.a.a, 4, FL, 36, 0); at(P.pspr.a.c, 4, FL, 36, 16); at(P.pspr.a.k, 1, FL, 36, 32); });
  const tex = (w, h, i, f, t, data, filt, mips) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); if (mips) gl.texStorage2D(gl.TEXTURE_2D, mips, i, w, h); else gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; };
  const fbo = x => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return f; };
  let W = null, M = null, T = {}, scr = null, sw = 0, sh = 0, q = 1, cam0 = [0, 0], zoom0 = 1, pi = 0, tm = 0; const V = { gl, max: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
  const use = (k, va) => { const p = P[k]; gl.useProgram(p.p); gl.bindVertexArray(VA[va || k]); return p.u; }, bindT = (u, i, x) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u, i); };
  // ---- map
  V.pal = p => p.forEach((h, i) => PAL.set(hex(h), 3 * i));
  V.gridTex = () => T.grid.x; V.unload = () => { for (const k in T) { gl.deleteTexture(T[k].x); T[k].f && gl.deleteFramebuffer(T[k].f); } T = {}; W = null; };
  V.load = (E, world, S, R) => { V.unload(); W = { E, world, S, R }; if (S > V.max) throw new Error('The map is larger than this device can draw (' + V.max + ').'); const m = E.memory; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); T.grid = { x: tex(S, S, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, null, gl.NEAREST) }; V.regrid(); T.grid.f = fbo(T.grid.x);
    const h = S >> 1, p = E.scratch(h * h); E.wallHalf(p); T.wall = { x: tex(h, h, gl.R8, 0, 0, null, gl.LINEAR, Math.floor(Math.log2(h)) + 1) }; gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, h, h, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(m.buffer, p, h * h)); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    W.ramp = new Float32Array(GR.RAMP.flatMap(hex)); W.a = hex(world.bg[0]); W.b = hex(world.bg[1]); const e = gl.getError(); if (e) throw new Error('Not enough graphics memory for this map (' + e + ').'); };
  V.regrid = () => { gl.bindTexture(gl.TEXTURE_2D, T.grid.x); const S = W.S, p = W.E.scratch(S * 1024); for (let y = 0; y < S; y += 512) { const n = Math.min(512, S - y); W.E.picture(p, y, y + n); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, S, n, gl.RG, gl.UNSIGNED_BYTE, new Uint8Array(W.E.memory.buffer, p, n * S * 2)); } };
  // changes of the frame, from the engine's buffers: health in the first channel, then what each broken pixel lets you see in the second
  V.apply = (t, over) => { const E = W.E, m = E.memory.buffer, n = E.num(3); tm = t; if (over) V.regrid(); if (!n) return;
    const c = new Uint8Array(m, E.ptr(2), n * 8); on(B.chg); gl.bufferData(gl.ARRAY_BUFFER, c, gl.STREAM_DRAW); gl.bindFramebuffer(gl.FRAMEBUFFER, T.grid.f); gl.viewport(0, 0, W.S, W.S); gl.colorMask(true, false, false, false); let u = use('pgrid', 'grid'); gl.uniform1f(u.S, W.S); gl.drawArrays(gl.POINTS, 0, n);
    gl.colorMask(false, true, false, false); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); u = use('pvis', 'vis'); gl.uniform1f(u.S, W.S); gl.drawArrays(gl.POINTS, 0, n); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const st = Math.max(1, n / 420), a16 = new Uint16Array(m, E.ptr(2), n * 4); for (let i = 0; i < n; i += st) { const j = Math.floor(i), k = c[8 * j + 5], x = a16[4 * j] + .5, y = a16[4 * j + 1] + .5; if (k === 255) continue; if ((k & 127) === 3) { V.spark(x, y, 17, .13); continue; } if ((k & 127) === 12) { V.spark(x, y, 18, .16); continue; } const w = c[8 * j + 6], h = w > 100 ? w - 100 : w; if (c[8 * j + 4] === 0) V.spark(x, y, 200 + Math.max(1, Math.min(28, h)), .17); else if (k >= 128 && c[8 * j + 4] < 201) { const v = c[8 * j + 4]; V.spark(x, y, 100 + Math.min(28, v > 100 ? v - 100 : v), .16); } } };
  let pend = []; V.spark = (x, y, k, life) => { if (pend.length < 5 * 3000) pend.push(x, y, tm, life, k); };
  V.burst = (x, y, k, n, r) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r; V.spark(x + Math.cos(a) * d, y + Math.sin(a) * d, k, .6 + Math.random() * 1.1); } };
  const flushParts = () => { if (!pend.length) return; on(B.part); let a = new Float32Array(pend), n = a.length / 5; pend = []; for (let o = 0; o < n;) { const c = Math.min(n - o, NPART - pi); gl.bufferSubData(gl.ARRAY_BUFFER, pi * PST, a.subarray(o * 5, (o + c) * 5)); pi = (pi + c) % NPART; o += c; } };
  V.resize = (w, h, quality) => { q = quality; const nw = Math.max(2, Math.round(w * q)), nh = Math.max(2, Math.round(h * q)); if (scr && nw === sw && nh === sh) return; sw = nw; sh = nh; cv.width = sw; cv.height = sh; if (scr) for (const k in scr) { gl.deleteTexture(scr[k].x); gl.deleteFramebuffer(scr[k].f); } scr = {}; const half = [Math.ceil(sw / 2), Math.ceil(sh / 2)], qu = [Math.ceil(sw / 6), Math.ceil(sh / 6)]; for (const [k, s] of [['t0', half], ['t1', half], ['b0', qu], ['b1', qu]]) { const x = tex(s[0], s[1], gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR); scr[k] = { x, f: fbo(x), w: s[0], h: s[1] }; gl.viewport(0, 0, s[0], s[1]); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  // cam: map point at the centre of the screen, zoom: device pixels per map pixel at quality 1
  V.draw = (cam, z, t, sprites, opt = {}) => { const E = W.E, m = E.memory.buffer, zoom = z * q; let u; flushParts(); tm = t; const half = scr.t0, hz = zoom * half.w / sw, nb = E.num(2), ns = E.num(6), nbo = E.num(5);
    // trails: last frame moved with the view and dimmed, then this frame's paths on top
    gl.bindFramebuffer(gl.FRAMEBUFFER, scr.t1.f); gl.viewport(0, 0, half.w, half.h); u = use('fade'); bindT(u.tex, 0, scr.t0.x); gl.uniform2f(u.res, half.w, half.h); gl.uniform2f(u.cam, ...cam); gl.uniform2f(u.cam0, ...cam0); gl.uniform1f(u.zoom, hz); gl.uniform1f(u.zoom0, zoom0); gl.uniform1f(u.k, opt.still ? 0 : Math.pow(.56, Math.min(4, Math.max(.4, (t - (V.tl ?? t - .0167)) * 60)))); gl.drawArrays(gl.TRIANGLES, 0, 3); cam0 = [...cam]; zoom0 = hz; V.tl = t; // trails as short as in the original, whatever the frame rate
   
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const crowd = Math.min(1, 26 / Math.sqrt(1 + nb * Math.min(1, .35 / hz)));
    const lines = (data, n, w, al) => { if (!n) return; on(B.seg); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW); const u = use('pseg', 'seg'); gl.uniform2f(u.res, half.w, half.h); gl.uniform2f(u.cam, ...cam); gl.uniform1f(u.zoom, hz); gl.uniform1f(u.wd, w); gl.uniform1f(u.al, al); gl.uniform3fv(u.pal, PAL); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
    if (!opt.still) lines(new Float32Array(m, E.ptr(5), ns * 5), ns, Math.max(1.2, hz * .27), .04 + .42 * crowd);
    if (nbo && !opt.still) { const b = new Float32Array(m, E.ptr(4), nbo * 4), Q = nbo < 60 ? 8 : nbo < 400 ? 4 : 2, o = new Float32Array(nbo * 5 * Q); let z = 0; for (let i = 0; i < nbo; i++) { const a = b[4 * i], c = b[4 * i + 1], d = b[4 * i + 2], e = b[4 * i + 3], l = Math.hypot(d - a, e - c), nx = -(e - c) / (l || 1), ny = (d - a) / (l || 1); let px = a, py = c; for (let q = 1; q <= Q; q++) { const f = q / Q, j = q === Q ? 0 : (q % 2 ? 1 : -1) * (.35 + Math.random() * .6) * Math.min(1.2, l * .3), x = a + (d - a) * f + nx * j, y = c + (e - c) * f + ny * j; o[z++] = px; o[z++] = py; o[z++] = x; o[z++] = y; o[z++] = 3; px = x; py = y; } } lines(o, nbo * Q, Math.max(1.1, hz * .1), .95 * Math.min(1, 14 / Math.sqrt(nbo))); }
    gl.disable(gl.BLEND); [scr.t0, scr.t1] = [scr.t1, scr.t0];
    // glow
    for (const [src, dst, dx, dy] of [[scr.t0, scr.b0, 1.6 / half.w, 0], [scr.b0, scr.b1, 0, 1 / scr.b0.h], [scr.b1, scr.b0, 1.8 / scr.b0.w, 0]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h); u = use('blur'); bindT(u.tex, 0, src.x); gl.uniform2f(u.d, dx, dy); gl.uniform2f(u.res, dst.w, dst.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    // scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, sw, sh); u = use('scene'); bindT(u.grid, 0, T.grid.x); bindT(u.wall, 1, T.wall.x); gl.uniform2f(u.res, sw, sh); gl.uniform2f(u.cam, ...cam); gl.uniform1f(u.zoom, zoom); gl.uniform1f(u.S, W.S); gl.uniform1f(u.t, t % 1000); gl.uniform3fv(u.ramp, W.ramp); gl.uniform3f(u.bgA, ...W.a); gl.uniform3f(u.bgB, ...W.b); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); const dim = opt.dim || 0; if (dim > .01) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = use('flat_'); gl.uniform4f(u.k, 0, .01 * dim, .015 * dim, .66 * dim); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.blendFunc(gl.ONE, gl.ONE); u = use('mixf'); bindT(u.a, 0, scr.t0.x); bindT(u.b, 1, scr.b0.x); gl.uniform2f(u.res, sw, sh); gl.uniform1f(u.glow, .45); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!opt.still) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = use('ppart', 'part'); gl.uniform3f(u.bg, ...W.a); gl.uniform3fv(u.ramp, W.ramp); gl.uniform2f(u.res, sw, sh); gl.uniform2f(u.cam, ...cam); gl.uniform1f(u.zoom, zoom); gl.uniform1f(u.t, t); gl.uniform3fv(u.pal, PAL); gl.drawArrays(gl.POINTS, 0, NPART); }
    for (const [x, y, al, au] of opt.rays || []) { gl.blendFunc(gl.ONE, gl.ONE); u = use('rays'); gl.uniform2f(u.c, (x - cam[0]) * zoom + sw / 2, (y - cam[1]) * zoom + sh / 2); gl.uniform2f(u.res, sw, sh); gl.uniform1f(u.rad, Math.max(26 * zoom, 130 * q * (opt.dpr || 1))); gl.uniform1f(u.t, t % 628); gl.uniform1f(u.al, al); gl.uniform1f(u.au, au ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); } // a found silver pixel shines
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (nb && !opt.still) { on(B.head); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m, E.ptr(6), nb * 3), gl.STREAM_DRAW); u = use('phead', 'head'); gl.uniform2f(u.res, sw, sh); gl.uniform2f(u.cam, ...cam); gl.uniform1f(u.zoom, zoom); gl.uniform1f(u.sz, Math.max((zoom < 1 && nb > 900 ? 1.8 : nb > 3000 ? 2.4 : 3) * q * (opt.dpr || 2) / 2, zoom * .31)); gl.uniform3fv(u.pal, dim > .01 ? PAL.map((v, i) => i < 30 ? v * (1 - .7 * dim) : v) : PAL); gl.drawArrays(gl.POINTS, 0, nb); }
    if (sprites && sprites.length) { const a = new Float32Array(sprites); for (let i = 2; i < a.length; i += 9) a[i] *= q; on(B.spr); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STREAM_DRAW); u = use('pspr', 'spr'); gl.uniform2f(u.res, sw, sh); gl.uniform2f(u.cam, ...cam); gl.uniform1f(u.zoom, zoom); gl.drawArrays(gl.POINTS, 0, a.length / 9); }
    gl.disable(gl.BLEND); gl.bindVertexArray(null); };
  return V; };
})();
