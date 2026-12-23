/* Вітер: жива тканина, стрічки, леєри й фото, яке хилить вітер. Чистий WebGL2, без бібліотек.
   Світ у css-пікселях: x праворуч, y донизу, z до глядача. */
import { LIT } from './litery.js';

const VS_FULL = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;

const NOISE = `
float h1(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }`;

/* Фото: небо, море, дюни. K=1 — другий прохід, лише трава й пісок поверх зміїв */
const FS_PLATE = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D A, B; uniform vec2 R; uniform vec4 P; uniform float T, U, D, C, K, S, G;
${NOISE}
float sway(vec2 q){
  if (S > .5) { float h = clamp((1.02-q.y)/.95, 0., 1.); return h*h*(1.-smoothstep(.44,.6,q.x)*.55); }
  float r = pow(clamp((.72-q.y)/.5,0.,1.),1.5)*smoothstep(.47,.64,q.x);
  float l = pow(clamp((.72-q.y)/.44,0.,1.),1.5)*(1.-smoothstep(.33,.47,q.x));
  float f = pow(clamp((1.02-q.y)/.72,0.,1.),1.6)*(1.-smoothstep(.16,.3,q.x));
  return max(r, max(l,f)); }
void main(){
  vec2 px = v*R, q = (px-P.xy)/P.zw;
  float w = sway(q), g = vn(vec2(q.x*3.-T*(.5+U*1.6), T*.25));
  float a = U*(.35+.9*g)+ (sin(q.x*31.-T*(2.2+U*5.))*.3+sin(q.x*73.-T*(3.1+U*8.)+q.y*9.)*.16)*(.25+U*.9);
  vec2 d = vec2(-w*a*.036, w*a*a*.006);
  float hz = S > .5 ? .455 : .425;
  float sea = smoothstep(hz,hz+.004,q.y)*(1.-smoothstep(hz+.05,hz+.062,q.y))*(1.-smoothstep(.0,.03,w));
  d.x += sea*sin(q.y*1500.+T*(2.+U*4.)+q.x*40.)*.0007*(1.+U*2.);
  vec2 s = q+d; float up = smoothstep(.03,.0,s.y);
  vec3 c = texture(A, clamp(s,.002,.998)).rgb;
  if (up > 0.) c = mix(c, textureLod(A, vec2(clamp(s.x,.02,.98),.02), 6.).rgb, up);
  float key;
  if (S > .5) key = max(1.-smoothstep(.34,.6,dot(c,vec3(.35,.5,.15))), smoothstep(hz+.07,hz+.1,q.y))*(1.-up);
  else key = 1.-smoothstep(.02,.2,c.b-c.r);
  if (K > .5) { if (key < .01) discard; }
  float sky = 1.-smoothstep(hz-.002,hz+.002,q.y);
  if (S < .5) {
    c = mix(c, vec3(min(c.r,1.), c.g, min(c.b, max(c.r,c.g)*1.05)), (1.-key)*key*3.*D);
    vec3 base = c*mix(vec3(1.05,1.04,1.02), vec3(1.), sky);
    // чисте небо: трохи яскравіше вгорі, без сірості
    float hgt = clamp((hz*P.w+P.y-px.y)/R.y,0.,1.);
    vec3 clear = mix(vec3(.70,.87,.96), vec3(.36,.68,.92), pow(hgt,.8));
    // хмари з грозового фото: світлі пасма для вітру, усе небо для бурі
    float bw = min(.9,(R.x/R.y)*.6); vec2 bq = vec2((px.x/R.x-.5)*bw+.5+(.49-bw*.5)*sin(T*.021+1.), .93-hgt*.93);
    vec3 st = texture(B, bq).rgb;
    float wisp = smoothstep(.42,.86,dot(st,vec3(.4,.4,.2)));
    clear = mix(clear, vec3(.97,.99,1.), wisp*C*.85);
    vec3 storm = st*vec3(.92,.95,.98)+.02;
    vec3 sk = mix(clear, storm, D);
    c = mix(base, sk, sky*(1.-key));
    vec3 land = c*vec3(.50,.60,.66)+vec3(.0,.012,.02);
    c = mix(c, land, D*max(key,1.-sky));
  } else {
    c = mix(c, c*vec3(1.06,1.,.93), .6);
  }
  c = mix(c, c*c*(3.-2.*c), .18);
  o = K > .5 ? vec4(c,1.)*key : vec4(c,1.); o *= G; }`;

/* Полотнище: рипстоп, складки, підшитий край. E — скільки екрана накрито */
const FS_CLOTH = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform vec2 R; uniform float T, U, E, Y; uniform vec3 Q;
${NOISE}
float hf(vec2 p){ vec2 q = p; q.x -= T*(.12+U*.5); q += .35*vec2(vn(p*1.3+T*.1), vn(p*1.1-T*.13));
  return vn(q*vec2(1.5,.75))*.62 + vn(q*vec2(3.1,1.3)+7.)*.27 + vn(q*vec2(6.5,2.2)+3.)*.1*(.4+U); }
void main(){
  vec2 px = v*R; float m = min(R.x,R.y); vec2 p = px/m;
  float front = mix(-.35, 1.45, E)*R.x/m;
  float edge = front - (p.x + (p.y-.5*R.y/m)*.32 + (vn(vec2(p.y*2.2, T*.9))-.5)*.32*(1.-E*.4) + (vn(vec2(p.y*6., T*1.7))-.5)*.08);
  if (edge < 0.) discard;
  float loose = 1.-E;
  vec2 pp = p + vec2(0., Y/m);
  float e = .02, h = hf(pp), hx = hf(pp+vec2(e,0.))-h, hy = hf(pp+vec2(0.,e))-h;
  float amp = mix(.32, 1.5, loose);
  vec3 n = normalize(vec3(-hx/e*amp, -hy/e*amp, 1.));
  float dl = dot(n, normalize(vec3(-.55,-.7,.62)));
  vec3 c = Q*(.60+.52*dl);
  c += pow(Q,vec3(1.6))*.22*smoothstep(.55,1.,vn(pp*1.1+vec2(-T*.06,0.)));
  // рипстоп: дрібна клітинка, нитка трохи світліша
  vec2 gx = (px+vec2(0.,Y))/9. + n.xy*1.2, gw = fwidth(gx);
  vec2 gl = 1.-smoothstep(vec2(0.), vec2(.13)+gw*.8, abs(fract(gx)-.5)*-1.+.5);
  c *= 1.+.075*max(gl.x,gl.y);
  c *= 1.+.03*(h1(floor(px*.5))-.5);
  float hem = edge*m; float inH = 1.-smoothstep(18.,20.,hem);
  c *= 1.-.16*inH;
  float stitch = (1.-smoothstep(.8,1.8,abs(hem-14.)))*step(.35,fract((p.y*m)/11.));
  c = mix(c, vec3(1.,.93,.84), stitch*.85);
  c *= mix(.8,1.,smoothstep(0.,60.,hem));
  float a = smoothstep(0.,1.5,hem);
  o = vec4(c*a,a); }`;

const VS_MESH = `#version 300 es
in vec3 p; in vec3 n; in vec2 t; in vec4 c; uniform vec3 S; out vec3 N; out vec2 v; out vec4 k; out vec3 W;
void main(){ N=n; v=t; k=c; W=p; float w=(1500.-p.z)/1500.;
  gl_Position = vec4((p.x-S.x*.5)/(S.x*.5), -(p.y+S.z*w-S.y*.5)/(S.y*.5), 0., w); }`;

const LIGHT = `
vec3 lit(vec3 c, vec3 n){
  vec3 L = normalize(mix(vec3(-.5,-.74,-.46), vec3(-.5,-.05,-.86), E));
  n = normalize(vec3(n.xy*2.3, n.z));
  float f = max(dot(n,L),0.), b = smoothstep(-.5,1.1,dot(-n,L));
  vec3 r = c*(.2+.25*f) + pow(c,vec3(1.08))*b*.98;
  vec3 H = normalize(vec3(-.35,-.8,.55)+vec3(0.,0.,1.));
  r += pow(max(dot(n,H),0.),26.)*.2*(1.-D*.7);
  float m = max(r.r,max(r.g,r.b)); if (m > .93) r *= (.93+.07*(1.-exp(-(m-.93)*4.)))/m;
  r = mix(r, r*vec3(.86,.89,.93), D);
  r = mix(r, r*vec3(1.04,.94,.86)+vec3(.02,.006,0.), E); r = min(r, vec3(1.));
  return r; }`;

const FS_LETTER = `#version 300 es
precision highp float; in vec3 N; in vec2 v; in vec4 k; in vec3 W; out vec4 o;
uniform sampler2D A; uniform float D, E, T, X; ${NOISE}
${LIGHT}
void main(){ vec4 c = texture(A, v); if (c.a < .02) discard;
  vec3 n = normalize(N); if (!gl_FrontFacing) n = n;
  vec2 q = W.xy*.045; float e=.5;
  q = vec2(q.x*1.3+q.y*.5, q.y*.45); float h = vn(q+vec2(-T*.8,0.)), hx = vn(q+vec2(e-T*.8,0.))-h, hy = vn(q+vec2(-T*.8,e))-h;
  n = normalize(n+vec3(-hx,-hy*.6,0.)*.26*X);
  vec3 r = lit(c.rgb/c.a, n); o = vec4(r,1.)*c.a*k.a; }`;

const FS_FLAT = `#version 300 es
precision highp float; in vec3 N; in vec2 v; in vec4 k; in vec3 W; out vec4 o; uniform float D, E;
${LIGHT}
void main(){ vec4 c = k;
  if (v.y >= 0.) { // стрічка: виріз ластівкою на кінці
    float cut = v.y-1.+(.5-abs(v.x-.5))*.16; if (cut > 0.) discard;
    c.rgb = mix(c.rgb*.9, lit(c.rgb, normalize(N))*1.12, .62); c.rgb *= 1.-.12*smoothstep(.36,.5,abs(v.x-.5));
  } else c.a *= 1.-smoothstep(.15,.5,abs(v.x-.5));
  o = vec4(c.rgb,1.)*c.a; }`;

export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

/* Малюємо літеру: клапті, шви, нитка, рейки крізь тканину */
const PAD = 5, PX = 6.2;
function sew(l, cols) {
  const c = document.createElement('canvas'), k = PX; c.width = Math.ceil((l.w + PAD * 2) * k); c.height = Math.ceil((100 + PAD * 2) * k);
  const g = c.getContext('2d'); g.scale(k, k); g.translate(PAD, PAD); g.lineJoin = 'round';
  const path = d => { g.beginPath(); d.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
  const all = new Path2D(); l.p.forEach(p => { p.d.forEach((q, i) => i ? all.lineTo(q[0], q[1]) : all.moveTo(q[0], q[1])); all.closePath(); });
  l.p.forEach((p, n) => {
    path(p.d); g.fillStyle = cols[p.t]; g.fill(); g.lineWidth = .5; g.strokeStyle = cols[p.t]; g.stroke();
    g.save(); path(p.d); g.clip();
    // клапті кроєні під різним кутом, тому світяться по-різному
    g.fillStyle = n % 2 ? 'rgba(255,255,255,.09)' : 'rgba(40,0,20,.07)'; g.fillRect(-9, -9, 200, 130);
    g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = .22; g.beginPath();
    for (let x = -10; x < l.w + 10; x += 2.6) { g.moveTo(x, -9); g.lineTo(x, 110); } for (let y = -9; y < 110; y += 2.6) { g.moveTo(-9, y); g.lineTo(l.w + 9, y); } g.stroke();
    path(p.d); g.strokeStyle = 'rgba(40,0,20,.2)'; g.lineWidth = 4.2; g.stroke();
    path(p.d); g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = .42; g.setLineDash([1.5, 1]);
    g.scale(1, 1); g.stroke(); g.setLineDash([]); g.restore();
  });
  // рейки видно на просвіт
  g.save(); g.clip(all); g.strokeStyle = 'rgba(30,5,20,.2)'; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath();
  g.moveTo(0, 5); g.lineTo(l.w, 5); g.moveTo(l.w * .06, 97); g.lineTo(l.w * .5, 2); g.lineTo(l.w * .94, 97); g.stroke(); g.restore();
  return c;
}

export function viter(cv, { dpr = 1.5, preserve = false } = {}) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: preserve, powerPreference: 'high-performance' });
  if (!gl) return null;
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); }
    ['p', 'n', 't', 'c'].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const pPlate = prog(VS_FULL, FS_PLATE), pCloth = prog(VS_FULL, FS_CLOTH), pLet = prog(VS_MESH, FS_LETTER), pFlat = prog(VS_MESH, FS_FLAT);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (img, pre) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pre); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
  const meshVAO = (bytes, idx) => { const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW);
    [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 4, 32]].forEach(([i, n, of]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, of); });
    let e = null; if (idx) { e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); } gl.bindVertexArray(null); return { a, b, e }; };

  let W = 1, H = 1, R = 1;
  const S = { oy: 0, t: 0, U: .3, gust: 0, storm: 0, clouds: 0, warm: 0, cover: 0, clothY: 0, clothCol: hex('#ee3a1c'), plate: null, plateB: null, sunset: false, rect: [0, 0, 1, 1], anchor: [0, 0, .04], lines: 1, px: -1e4, py: -1e4, pv: [0, 0], fade: 1 };
  const kites = []; // усі змії в небі, і нові, і ті, що відлітають

  class Kite {
    constructor(ch, cols, seed) {
      const l = this.l = LIT[ch]; this.ch = ch; this.cols = cols; this.seed = seed; this.alpha = 1; this.leave = 0;
      const nx = this.nx = Math.max(4, Math.round(l.w / 7)), ny = this.ny = 15, N = this.N = (nx + 1) * (ny + 1);
      this.hw = l.w / 2 + PAD; this.hh = 50 + PAD; this.p = new Float32Array(N * 3); this.o = new Float32Array(N * 3); this.r = new Float32Array(N * 2); this.k = new Float32Array(N); this.v = new Float32Array(N * 12);
      this.sx = this.hw * 2 / nx; this.sy = this.hh * 2 / ny;
      for (let j = 0, n = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, n++) {
        const x = -this.hw + i * this.sx, y = -this.hh + j * this.sy; this.r[n * 2] = x; this.r[n * 2 + 1] = y;
        this.p[n * 3] = this.o[n * 3] = x; this.p[n * 3 + 1] = this.o[n * 3 + 1] = y;
        // верхня рейка тримає міцно, дві косі слабше, краї вільні
        const top = Math.exp(-(((y + 48) / 9) ** 2)), yy = (y + 50) / 100, rail = Math.exp(-(((Math.abs(x) - l.w * .44 * yy) / 7) ** 2)) * (1 - yy * .7);
        this.k[n] = Math.min(.5, top * .4 + rail * .1);
        this.v[n * 12 + 6] = i / nx; this.v[n * 12 + 7] = j / ny;
      }
      const idx = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      this.ni = idx.length; this.m = meshVAO(this.v.byteLength, new Uint16Array(idx)); this.tex = tex(sew(l, cols), true);
      // звідки звисають хвости: дві крайні нижні точки літери
      const low = l.p.flatMap(p => p.d).filter(q => q[1] > 94).map(q => q[0]), a = Math.min(...low), b = Math.max(...low);
      this.feet = [a + 4, b - 4].map(x => x - l.w / 2);
      // вуздечка: дві точки на верхній рейці, одна нижче; тільки там, де справді є тканина
      const on = (x, y) => l.p.some(({ d }) => { let c = false; for (let i = 0, j = d.length - 1; i < d.length; j = i++) if ((d[i][1] > y) != (d[j][1] > y) && x < (d[j][0] - d[i][0]) * (y - d[i][1]) / (d[j][1] - d[i][1]) + d[i][0]) c = !c; return c; });
      const xs = y => { const r = []; for (let x = 2; x < l.w; x += 2) if (on(x, y)) r.push(x); return r; }, tp = xs(26).length ? xs(9).concat(xs(26)) : xs(30), md = xs(66).length ? xs(66) : xs(70), mid = md.reduce((a, b) => Math.abs(b - l.w / 2) < Math.abs(a - l.w / 2) ? b : a, md[0] ?? l.w / 2);
      this.hold = [[Math.min(...tp) + 4 - l.w / 2, -40], [Math.max(...tp) - 4 - l.w / 2, -40], [mid - l.w / 2, 16]]; this.br = [(mid - l.w / 2) * .5, -14];
      this.pos = [0, 0, 0]; this.vel = [0, 0, 0]; this.rot = [0, 0, 0]; this.rv = [0, 0, 0]; this.to = { x: 0, y: 0, z: 0, s: 1, r: 0 }; this.s = 1;
      const rc = cols[2] ? [cols[2], cols[1]] : [cols[1], cols[0]];
      this.tails = this.feet.map((_, i) => ({ n: 20, p: null, o: null, c: hex(rc[i]), len: 1.35 + ((seed * 7.3 + i * 3.1) % 1) * .55 }));
    }
    place(t) { this.to = t; this.s = t.s; this.pos = [t.x, t.y, t.z || 0]; this.vel = [0, 0, 0]; this.tails.forEach(q => q.p = null); }
    recolor(cols) { this.cols = cols; gl.deleteTexture(this.tex); this.tex = tex(sew(this.l, cols), true); const rc = cols[2] ? [cols[2], cols[1]] : [cols[1], cols[0]]; this.tails.forEach((q, i) => q.c = hex(rc[i])); }
    free() { gl.deleteTexture(this.tex); gl.deleteBuffer(this.m.b); gl.deleteBuffer(this.m.e); gl.deleteVertexArray(this.m.a); }
    step(dt, U, t) {
      const { p, o, r, k, nx, ny, N, seed: q } = this, T = this.to, W1 = nx + 1;
      // уся літера: пружина до свого місця, пориви, нахил
      const g1 = Math.sin(t * .9 + q * 5) * .6 + Math.sin(t * 1.7 + q * 9) * .4, g2 = Math.sin(t * .7 + q * 3.3) * .6 + Math.sin(t * 2.3 + q * 7) * .4, sc = T.s * 100;
      const near = Math.exp(-(((S.px - this.pos[0]) / (sc * .8)) ** 2) - (((S.py - this.pos[1]) / (sc * .8)) ** 2));
      const tx = T.x + g1 * sc * (.03 + .07 * U), ty = T.y + g2 * sc * (.03 + .06 * U), tz = (T.z || 0) + g1 * 30 * U, K = this.leave ? 5 : 16, C = this.leave ? 2.2 : 5.2;
      const f = [(tx - this.pos[0]) * K + S.pv[0] * near * 7, (ty - this.pos[1]) * K + S.pv[1] * near * 7, (tz - this.pos[2]) * K - near * Math.hypot(...S.pv) * 2];
      for (let i = 0; i < 3; i++) { this.vel[i] += (f[i] - this.vel[i] * C) * dt; this.pos[i] += this.vel[i] * dt; }
      this.s += (T.s - this.s) * Math.min(1, dt * 4);
      const rt = [-.16 - .2 * U + g2 * .1 * (.4 + U), .2 + .16 * U + g1 * .17 * (.4 + U), (T.r || 0) + g1 * .035 * (.5 + U * 1.6) + this.vel[0] / sc * .05];
      for (let i = 0; i < 3; i++) { this.rv[i] += ((rt[i] - this.rot[i]) * 22 - this.rv[i] * 5) * dt; this.rot[i] += this.rv[i] * dt; }
      // тканина у власних координатах літери
      const dd = dt * dt, gu = .55 + .45 * Math.sin(t * 1.3 + q * 4) * Math.sin(t * .47 + q), Z = U * 2700, push = near * Math.hypot(...S.pv) * 1.3, vx = this.vel[0] / sc * 160;
      for (let n = 0; n < N; n++) {
        const a = n * 3, x = r[n * 2], y = r[n * 2 + 1], ph = x * .085 + y * .045 - t * (5 + U * 7) + q * 6;
        const w = Math.sin(ph) * .5 + Math.sin(ph * 2.13 + y * .07 + q) * .32 + Math.sin(y * .11 - t * (7 + U * 6) + x * .02 + q * 2) * .3;
        const az = -Z * (.24 + w * .8 * gu) - push, ax = U * 160 * (.3 + w * .4) - vx, ay = 150 * (1 - U * .5) + w * 60 * U;
        const vX = (p[a] - o[a]) * .965, vY = (p[a + 1] - o[a + 1]) * .965, vZ = (p[a + 2] - o[a + 2]) * .955;
        o[a] = p[a]; o[a + 1] = p[a + 1]; o[a + 2] = p[a + 2];
        p[a] += vX + ax * dd; p[a + 1] += vY + ay * dd; p[a + 2] += vZ + az * dd;
      }
      const lx = this.sx, ly = this.sy, ld = Math.hypot(lx, ly);
      const con = (a, b, L) => { a *= 3; b *= 3; const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.sqrt(x * x + y * y + z * z) || 1, m = (d - L) / d * .5; p[a] += x * m; p[a + 1] += y * m; p[a + 2] += z * m; p[b] -= x * m; p[b + 1] -= y * m; p[b + 2] -= z * m; };
      for (let it = 0; it < 3; it++) for (let j = 0, n = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, n++) {
        if (i < nx) con(n, n + 1, lx); if (j < ny) con(n, n + W1, ly);
        if (i < nx && j < ny) { con(n, n + W1 + 1, ld); con(n + 1, n + W1, ld); }
      }
      for (let n = 0; n < N; n++) { const a = n * 3, h = k[n], kx = .07 + h; p[a] += (r[n * 2] - p[a]) * kx; p[a + 1] += (r[n * 2 + 1] - p[a + 1]) * kx; p[a + 2] -= p[a + 2] * (.022 + h); }
      this.tail(dt, U, t);
    }
    mat() { const [a, b, c] = this.rot, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
      return [cc * cb, cc * sb * sa - sc * ca, cc * sb * ca + sc * sa, sc * cb, sc * sb * sa + cc * ca, sc * sb * ca - cc * sa, -sb, cb * sa, cb * ca]; }
    world(x, y, z) { const m = this.M, s = this.s; return [this.pos[0] + (m[0] * x + m[1] * y + m[2] * z) * s, this.pos[1] + (m[3] * x + m[4] * y + m[5] * z) * s, this.pos[2] + (m[6] * x + m[7] * y + m[8] * z) * s]; }
    at(x, y) { // точка тканини: x від центра, y від центра
      const i = Math.max(0, Math.min(this.nx, Math.round((x + this.hw) / this.sx))), j = Math.max(0, Math.min(this.ny, Math.round((y + this.hh) / this.sy))), a = (j * (this.nx + 1) + i) * 3; return this.world(this.p[a], this.p[a + 1], this.p[a + 2]); }
    tail(dt, U, t) {
      this.M = this.mat(); const q = this.seed, sc = this.s * 100;
      this.tails.forEach((T, ti) => {
        const h = this.at(this.feet[ti], 49), n = T.n, L = sc * T.len * (this.to.l || 1) / n;
        if (!T.p) { T.p = new Float32Array(n * 3); T.o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const d = i * L; T.p.set([h[0] + d * (.25 + U * .6), h[1] + d * (.95 - U * .5), h[2] - d * .1], i * 3); } T.o.set(T.p); }
        const { p, o } = T, dd = dt * dt; const wx = (U * 2600 + 60) * sc / 260, gy = 1050 * sc / 260;
        for (let i = 1; i < n; i++) {
          const a = i * 3, s = i / n, ph = t * (6 + U * 9) - s * (7 + U * 5) + q * 9 + ti * 2.4;
          const w = Math.sin(ph) * .7 + Math.sin(ph * 1.7 + 1) * .4, x = p[a], y = p[a + 1], z = p[a + 2], dr = .985;
          p[a] += (x - o[a]) * dr + (wx * (.75 + .3 * Math.sin(t * .8 + q)) + w * 300 * U) * dd; p[a + 1] += (y - o[a + 1]) * dr + (gy * (1 - U * .35) + w * wx * .85) * dd; p[a + 2] += (z - o[a + 2]) * dr + Math.cos(ph * .9 + ti) * wx * .6 * dd;
          o[a] = x; o[a + 1] = y; o[a + 2] = z;
        }
        for (let it = 0; it < 7; it++) { p[0] = h[0]; p[1] = h[1]; p[2] = h[2]; for (let i = 1; i < n; i++) { const a = i * 3, b = a - 3, x = p[a] - p[b], y = p[a + 1] - p[b + 1], z = p[a + 2] - p[b + 2], d = Math.hypot(x, y, z) || 1, m = (d - L) / d, k = i == 1 ? 1 : .55; p[a] -= x * m * k; p[a + 1] -= y * m * k; p[a + 2] -= z * m * k; if (i > 1) { p[b] += x * m * (1 - k); p[b + 1] += y * m * (1 - k); p[b + 2] += z * m * (1 - k); } } }
      });
    }
    fill() {
      const { p, v, nx, ny, N } = this, M = this.M = this.mat(), W1 = nx + 1, al = this.alpha;
      for (let j = 0, n = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, n++) {
        const a = n * 3, w = this.world(p[a], p[a + 1], p[a + 2]);
        const l = (i ? n - 1 : n) * 3, r = (i < nx ? n + 1 : n) * 3, u = (j ? n - W1 : n) * 3, d = (j < ny ? n + W1 : n) * 3;
        const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2];
        let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const q = Math.hypot(x, y, z) || 1; x /= q; y /= q; z /= q;
        v.set(w, n * 12); v[n * 12 + 3] = M[0] * x + M[1] * y + M[2] * z; v[n * 12 + 4] = M[3] * x + M[4] * y + M[5] * z; v[n * 12 + 5] = M[6] * x + M[7] * y + M[8] * z; v[n * 12 + 11] = al;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.m.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, v);
    }
  }

  // стрічки й леєри в одному буфері
  const FM = 26000, fb = new Float32Array(FM * 12), fm = meshVAO(fb.byteLength); let fn = 0;
  const push = (x, y, z, nx, ny, nz, u, v, c, a) => { if (fn >= FM) return; const i = fn++ * 12; fb[i] = x; fb[i + 1] = y; fb[i + 2] = z; fb[i + 3] = nx; fb[i + 4] = ny; fb[i + 5] = nz; fb[i + 6] = u; fb[i + 7] = v; fb[i + 8] = c[0]; fb[i + 9] = c[1]; fb[i + 10] = c[2]; fb[i + 11] = a; };
  function ribbon(k, T, ti, t) {
    const { p, n } = T, wd = k.s * 100 * .058, U = S.U; let pr = null;
    for (let i = 0; i < n; i++) {
      const a = i * 3, b = Math.min(n - 1, i + 1) * 3, c = Math.max(0, i - 1) * 3; let x = p[b] - p[c], y = p[b + 1] - p[c + 1], z = p[b + 2] - p[c + 2]; const d = Math.hypot(x, y, z) || 1; x /= d; y /= d; z /= d;
      const tw = Math.sin(i * .42 - t * (3 + U * 4) + k.seed * 8 + ti * 2) * (.35 + U * .75) * Math.min(1, i / 4), ct = Math.cos(tw), st = Math.sin(tw);
      let sx = y * ct, sy = -x * ct, sz = st; const q = sx * x + sy * y + sz * z; sx -= q * x; sy -= q * y; sz -= q * z; const m = Math.hypot(sx, sy, sz) || 1; sx /= m; sy /= m; sz /= m;
      const nx = y * sz - z * sy, ny = z * sx - x * sz, nz = x * sy - y * sx, cur = [[p[a] - sx * wd, p[a + 1] - sy * wd, p[a + 2] - sz * wd], [p[a] + sx * wd, p[a + 1] + sy * wd, p[a + 2] + sz * wd], nx, ny, nz, i / (n - 1)];
      if (pr) for (const [s, e] of [[pr, 0], [cur, 0], [pr, 1], [pr, 1], [cur, 0], [cur, 1]]) push(...s[e], s[2], s[3], s[4], e, s[5], T.c, k.alpha);
      pr = cur;
    }
  }
  function cord(a, b, sag, w, col, al) {
    const n = 22; let pr = null;
    for (let i = 0; i <= n; i++) { const f = i / n, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f + Math.sin(f * Math.PI) * sag, z = a[2] + (b[2] - a[2]) * f, dx = b[0] - a[0], dy = b[1] - a[1] + Math.cos(f * Math.PI) * Math.PI * sag, d = Math.hypot(dx, dy) || 1, cur = [x, y, z, -dy / d * w, dx / d * w];
      if (pr) for (const [s, e] of [[pr, -1], [cur, -1], [pr, 1], [pr, 1], [cur, -1], [cur, 1]]) push(s[0] + s[3] * e, s[1] + s[4] * e, s[2], 0, 0, 1, e * .5 + .5, -1, col, al); pr = cur; }
  }

  const bind = (p, vao) => { gl.useProgram(p.p); gl.bindVertexArray(vao); };
  function plate(key) {
    const u = pPlate.u; bind(pPlate, quad); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, S.plateB || S.plate); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.plate);
    gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1); gl.uniform2f(u.R, W, H); gl.uniform4f(u.P, ...S.rect); gl.uniform1f(u.T, S.t); gl.uniform1f(u.U, S.U); gl.uniform1f(u.D, S.storm); gl.uniform1f(u.C, S.clouds); gl.uniform1f(u.K, key ? 1 : 0); gl.uniform1f(u.S, S.sunset ? 1 : 0); gl.uniform1f(u.G, S.fade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function draw() {
    gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST);
    if (S.cover < 1 && S.plate) {
      gl.disable(gl.BLEND); plate(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const ord = kites.slice().sort((a, b) => a.pos[2] - b.pos[2]); ord.forEach(k => k.fill());
      fn = 0; const marks = [];
      ord.forEach(k => { k.tails.forEach((T, i) => T.p && ribbon(k, T, i, S.t)); marks.push(fn); });
      const cf = fn;
      if (S.lines > .01) ord.forEach(k => { if (k.leave) return; const [bx, by] = k.br, b = k.world(bx, by, 30), c = [1, 1, 1], al = .85 * S.lines * k.alpha; k.hold.forEach(h => cord(k.at(h[0], h[1]), b, 0, .75, c, al)); cord(b, [S.anchor[0] + (k.pos[0] - W / 2) * S.anchor[2], S.anchor[1], 0], 30 - S.U * 24, .95, c, al); });
      gl.bindBuffer(gl.ARRAY_BUFFER, fm.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fb, 0, fn * 12);
      let from = 0;
      ord.forEach((k, i) => {
        bind(pFlat, fm.a); gl.uniform3f(pFlat.u.S, W, H, S.oy); gl.uniform1f(pFlat.u.D, S.storm); gl.uniform1f(pFlat.u.E, S.warm); gl.drawArrays(gl.TRIANGLES, from, marks[i] - from); from = marks[i];
        bind(pLet, k.m.a); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, k.tex); gl.uniform1i(pLet.u.A, 0); gl.uniform3f(pLet.u.S, W, H, S.oy); gl.uniform1f(pLet.u.D, S.storm); gl.uniform1f(pLet.u.E, S.warm); gl.uniform1f(pLet.u.T, S.t); gl.uniform1f(pLet.u.X, .6 + S.U); gl.drawElements(gl.TRIANGLES, k.ni, gl.UNSIGNED_SHORT, 0);
      });
      plate(true);
      if (fn > cf) { bind(pFlat, fm.a); gl.uniform3f(pFlat.u.S, W, H, S.oy); gl.drawArrays(gl.TRIANGLES, cf, fn - cf); }
    }
    if (S.cover > 0) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const u = pCloth.u; bind(pCloth, quad); gl.uniform2f(u.R, W, H); gl.uniform1f(u.T, S.t); gl.uniform1f(u.U, S.U); gl.uniform1f(u.E, S.cover); gl.uniform1f(u.Y, S.clothY); gl.uniform3f(u.Q, ...S.clothCol); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  }
  let acc = 0;
  return {
    S, kites, gl, tex, Kite, draw,
    size(w, h, r = dpr) { W = w; H = h; R = r; const a = Math.round(w * r), b = Math.round(h * r); if (cv.width != a || cv.height != b) { cv.width = a; cv.height = b; } },
    step(dt) {
      acc = Math.min(acc + dt, .05); const h = 1 / 60;
      while (acc >= h) { acc -= h; S.t += h; const U = Math.min(1.25, S.U + S.gust); for (const k of kites) k.step(h, U, S.t); }
      for (let i = kites.length; i--;) { const k = kites[i]; if (k.leave) { k.leave += dt; if (k.leave > 2.6) { k.free(); kites.splice(i, 1); } } }
    },
  };
}
