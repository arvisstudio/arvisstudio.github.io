// Банка меду: промінь заломлюється у скло, йде крізь мед, відбивається від граней. Без бібліотек.
(() => {
const H = 1.9, R = .8, PL = [];
const add = (x, y, z, d) => PL.push([x, y, z, d]);
for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3; add(Math.cos(a), 0, Math.sin(a), R); }
for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3, t = .92, c = Math.cos(t), s = Math.sin(t); add(Math.cos(a) * c, s, Math.sin(a) * c, R * c + 1.66 * s); }
for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + i * Math.PI / 3, t = .8, c = Math.cos(t), s = Math.sin(t); add(Math.cos(a) * c, -s, Math.sin(a) * c, R * c - .07 * s); }
add(0, 1, 0, H); add(0, -1, 0, 0);
const f = n => { const s = (+n).toFixed(5); return s; };
const COMMON = `#version 300 es
precision highp float; precision highp int;

${[0, 1, 2, 3].map(k => [0, 1, 2, 3, 4].map(g => `const vec4 ${'XYZW'[k]}${g} = vec4(${PL.slice(g * 4, g * 4 + 4).map(p => f(p[k]))});`).join('\n')).join('\n')}
uniform int uBn;
const vec3 C = vec3(0., 1.08, 0.);
uniform vec4 uJ[5];   // місце, розмір
uniform mat3 uM[5];   // оберт
uniform vec4 uK[5];   // цукрування, підйом межі, етикетка, плитка світла
uniform vec3 uSig[5]; // поглинання
uniform vec3 uCre[5]; // колір густого меду
uniform vec4 uB[5];   // бульбашка: x y z радіус
uniform int uN;
vec2 hull(vec3 o, vec3 d, float w) {
  vec4 a = vec4(-1e5), b = vec4(1e5), n, t, s; // грані рахуються по чотири
  ${[0, 1, 2, 3, 4].map(g => `n = X${g} * d.x + Y${g} * d.y + Z${g} * d.z; n += vec4(lessThan(abs(n), vec4(1e-5))) * 2e-5; t = (W${g} - w - X${g} * o.x - Y${g} * o.y - Z${g} * o.z) / n; s = step(0., n); a = max(a, mix(t, vec4(-1e5), s)); b = min(b, mix(vec4(1e5), t, s));`).join('\n  ')}
  return vec2(max(max(a.x, a.y), max(a.z, a.w)), min(min(b.x, b.y), min(b.z, b.w)));
}
vec3 nrm(vec3 p, float k) { vec3 n = vec3(0.); vec4 e;
  ${[0, 1, 2, 3, 4].map(g => `e = exp(-max(W${g} - X${g} * p.x - Y${g} * p.y - Z${g} * p.z, 0.) * k); n += vec3(dot(X${g}, e), dot(Y${g}, e), dot(Z${g}, e));`).join('\n  ')}
  return normalize(n); }
bool onLabel(vec3 p) { vec2 q = abs(vec2(p.x, p.y - .86)) - vec2(.36, .52); return p.z > R0 - .02 && max(q.x, q.y) < 0.; }
float cry(vec3 p, vec4 k) { // густіє знизу вгору
  float w = sin(p.x * 5. + p.z * 3.) * .035 + sin(p.z * 7. - p.x * 4.) * .025;
  return k.x * smoothstep(k.y + w + .16, k.y + w - .1, p.y);
}
vec2 ell(vec3 o, vec3 d, vec3 c, vec3 r) { o = (o - c) / r; d /= r; float a = dot(d, d), b = dot(o, d), q = b * b - a * (dot(o, o) - 1.); if (q < 0.) return vec2(1e5, -1e5); q = sqrt(q); return vec2(-b - q, -b + q) / a; }
`.replace(/R0/g, f(R));

const VS = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const FS = COMMON + `
out vec4 o;
uniform vec2 uR, uOff; uniform vec3 uCam, uTgt; uniform float uF, uWall, uTile, uWA, uDark;
uniform vec3 uPage, uWord, uCard; uniform vec4 uWR; uniform vec2 uLod; uniform vec3 uLid, uSun; uniform int uSS;
uniform sampler2D tW, tL, tF;
const float LR = .71, L0 = 1.80, L1 = 2.17;
float word(vec2 p, float bias) { vec2 q = (p - uWR.xy) / uWR.zw * .5 + .5; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 0.; return textureLod(tW, q, uLod.x + bias).r * uWA; }
float box(vec3 d, vec3 c, vec3 r, vec2 s, float e) { float z = dot(d, c); if (z <= .02) return 0.; vec3 u = cross(c, r); vec2 q = abs(vec2(dot(d, r), dot(d, u)) / z) - s; return smoothstep(e, -e, q.x) * smoothstep(e, -e, q.y); }
vec3 env(vec3 d) { // студія: велике вікно зліва, вузька лампа справа, світло згори, темні прапори з боків
  float up = d.y * .5 + .5;
  vec3 c = uPage * mix(.42, 1.02, smoothstep(.1, .75, up));
  c *= mix(1., .34, smoothstep(.55, .95, abs(d.x)) * smoothstep(.55, .1, abs(d.y)));
  float w = box(d, normalize(vec3(-.74, .42, .52)), normalize(vec3(.575, 0., .818)), vec2(.36, .62), .03);
  float bars = 1. - .85 * (smoothstep(.02, .012, abs(dot(d, normalize(vec3(.575, 0., .818))) / max(dot(d, normalize(vec3(-.74, .42, .52))), .05))));
  c += vec3(1., .985, .95) * w * bars * 13.;
  c += vec3(1., .97, .9) * box(d, normalize(vec3(.93, .16, .34)), normalize(vec3(-.34, 0., .94)), vec2(.07, .85), .02) * 12.;
  c += vec3(1.) * box(d, normalize(vec3(.1, .97, .1)), vec3(1., 0., 0.), vec2(.55, .3), .08) * 5.;
  return c;
}
int gJ; // банка, крізь яку дивимось
vec3 floor1(vec2 p) { vec2 q = (p - uJ[gJ].xz - vec2(.75, .9) * uJ[gJ].w) / (2.7 * uJ[gJ].w), a = abs(q); vec2 t = q * .5 + .5; t = vec2((t.x + uK[gJ].w) * uTile, t.y * (uN == 1 ? 1. : uTile * 2.)); return mix(vec3(1.), textureLod(tF, t, 0.).rgb, smoothstep(1., .82, max(a.x, a.y))); }
vec3 floorL(vec2 p) {
  vec3 l = vec3(1.);
  for (int i = 0; i < uN; i++) {
    float s = uJ[i].w; vec2 q = (p - uJ[i].xz - vec2(.75, .9) * s) / (2.7 * s); vec2 a = abs(q);
    if (max(a.x, a.y) > 1.) continue;
    vec2 t = (q * .5 + .5); t = vec2((t.x + uK[i].w) * uTile, t.y * (uN == 1 ? 1. : uTile * 2.));
    float e = smoothstep(1., .82, max(a.x, a.y));
    l += (textureLod(tF, t, 0.).rgb - 1.) * e;
  }
  return max(l, 0.);
}
float sun(vec2 p) { // дві шибки вікна навскоси
  vec2 q = vec2(p.x + p.y * .62 - uSun.x, p.y - uSun.y) / uSun.z; float a = 0.;
  for (int i = 0; i < 2; i++) { vec2 e = abs(q - vec2(float(i) * 1.12 - .56, 0.)) - vec2(.5, 1.25); a += smoothstep(.10, -.10, e.x) * smoothstep(.16, -.16, abs(abs(e.y + 1.25) - .64) - .60); }
  return mix(1., mix(.94, 1.06, a), smoothstep(.0, 1.5, p.y));
}
vec3 bg(vec3 p, vec3 d) { // сцена без банок
  float tf = d.y < -1e-4 ? -p.y / d.y : 1e5, tw = d.z < -1e-4 ? (uWall - p.z) / d.z : 1e5;
  if (tf < tw) { vec3 q = p + d * tf; vec3 l = floorL(q.xz); return uPage * mix(vec3(.60), vec3(1.), l); }
  if (tw < 1e4) { vec3 q = p + d * tw; return sun(q.xy) * mix(uPage, uWord, word(q.xy, 0.)); }
  return uPage;
}
vec3 thru(vec3 p, vec3 d) { // що видно крізь мед: світла картка за банкою
  float tf = d.y < -1e-4 ? -p.y / d.y : 1e5, tw = d.z < -1e-4 ? (uWall - p.z) / d.z : 1e5;
  if (tf < tw && tf < 1e4) { vec3 q = p + d * tf; float r = length(q.xz - p.xz); vec3 l = floor1(q.xz); return uCard * mix(vec3(.5), vec3(1.), l) * mix(.55, 1., smoothstep(0., 1.4, r)); }
  if (tw < 1e4) { vec3 q = p + d * tw; float v = smoothstep(4.6, .4, length((q.xy - vec2(.2, 1.7)) * vec2(.8, 1.))); return uCard * mix(vec3(.42), vec3(1.22), v) * mix(vec3(1.), uWord / max(uPage, vec3(.02)) * .55, word(q.xy, 2.5)); }
  return min(env(d), vec3(1.7)) * .9;
}
vec3 lidShade(vec3 p, vec3 n, vec3 d, mat3 M) {
  vec3 N = M * n, D = M * d, r = reflect(D, N); float f = .05 + .95 * pow(1. - max(dot(-D, N), 0.), 5.);
  vec3 e = env(r), e2 = env(normalize(r + N * .35));
  float k = max(dot(N, normalize(vec3(-.5, .7, .55))), 0.);
  return uLid * (.22 + .9 * k) + (e * .6 + e2 * .4) * (f * .9 + .03);
}
float grain(vec3 p) { vec3 i = floor(p * 90.); return fract(sin(dot(i, vec3(12.98, 78.23, 37.7))) * 43758.5); }

vec4 jar(int j, vec3 ro, vec3 rd, float px) {
  gJ = j;
  vec4 J = uJ[j]; mat3 M = uM[j]; vec4 K = uK[j];
  vec3 a = transpose(M) * ((ro - J.xyz) / J.w - C) + C, d = transpose(M) * rd; // простір банки
  vec2 h = hull(a, d, 0.); float t = h.x < h.y && h.y > 0. ? h.x : 1e5; float cov = clamp((h.y - h.x) / (px * 5.) , 0., 1.);
  // кришка: циліндр із заокругленим краєм
  float tl = 1e5; vec3 nl = vec3(0.); float cl = 0.;
  { float A = dot(d.xz, d.xz), B = dot(a.xz, d.xz), Q = B * B - A * (dot(a.xz, a.xz) - LR * LR);
    if (Q > 0.) { float q = sqrt(Q), t0 = (-B - q) / A, t1 = (-B + q) / A; float ya = (L0 - a.y) / d.y, yb = (L1 - a.y) / d.y; float i0 = max(t0, min(ya, yb)), i1 = min(t1, max(ya, yb));
      if (i0 < i1 && i1 > 0.) { tl = i0; vec3 p = a + d * i0; vec3 s = vec3(p.xz / LR, 0.).xzy; float ry = smoothstep(.055, 0., L1 - p.y), rr = smoothstep(LR - .055, LR, length(p.xz)), rb = smoothstep(.04, 0., p.y - L0);
        bool top = i0 > t0 + 1e-5;
        float ang = atan(p.z, p.x); float rib = sin(ang * 90.);
        vec3 side = normalize(s + vec3(-s.z, 0., s.x) * rib * .3 * smoothstep(L1 - .07, L1 - .1, p.y) * smoothstep(L0 + .03, L0 + .06, p.y));
        nl = top ? normalize(mix(vec3(0., sign(p.y - L0 - .1), 0.), s, rr * .7)) : normalize(mix(side, vec3(0., 1., 0.), ry * .7) - vec3(0., rb * .6, 0.));
        if (top && p.y > L1 - .05) { float rad = length(p.xz); nl = normalize(nl + vec3(p.x, 0., p.z) / max(rad, .01) * (smoothstep(.55, .57, rad) - smoothstep(.59, .61, rad)) * .5); }
        cl = clamp((i1 - i0) / (px * 5.), 0., 1.); } } }
  if (tl < t) { vec3 p = a + d * tl; vec4 r = vec4(lidShade(p, nl, d, M), cl); if (cl < 1. && t < 1e4) r.a = 1.; return r; }
  if (t > 1e4) return vec4(0.);
  vec3 p = a + d * t, n = nrm(p, 46.), D = rd;
  vec3 N = M * n; float ci = max(dot(-d, n), 0.);
  // етикетка
  if (onLabel(p)) {
    vec2 q = (vec2(p.x, p.y - .86) / vec2(.36, .52)) * .5 + .5; vec3 L = textureLod(tL, vec2((q.x + K.z) / 5., q.y), log2(max(px * uLod.y / max(ci, .2), 1.))).rgb; L *= L;
    float k = .74 + .34 * max(dot(N, normalize(vec3(-.55, .5, .65))), 0.); vec2 e = min(q, 1. - q) * vec2(.72, 1.04); float ed = smoothstep(0., .012, min(e.x, e.y));
    return vec4(L * k * mix(.72, 1., ed) + env(reflect(D, N)) * .012, 1.);
  }
  float F = .04 + .96 * pow(1. - ci, 5.);
  vec3 col = env(reflect(D, N)) * F, T = vec3(1. - F);
  // тінь від етикетки на меді поруч
  vec3 v = refract(d, n, 1. / 1.5), q = p - n * 1e-3; vec3 sig = uSig[j], cre = uCre[j];
  vec3 Lk = normalize(vec3(-.55, .55, .6));
  float c0 = cry(p, K);
  for (int b = 0; b < uBn; b++) {
    vec2 e = hull(q, v, 0.); float te = max(e.y, 1e-3); vec2 bi = uB[j].w > 0. ? ell(q, v, uB[j].xyz, uB[j].w * vec3(1., .82, 1.)) : vec2(1e5, -1e5); bool bub = bi.x > 1e-3 && bi.x < te && bi.x < bi.y;
    float tx = bub ? bi.x : te;
    vec2 in_ = hull(q, v, .055); float hy = (.1 - q.y) / v.y; if (v.y > 0.) in_.x = max(in_.x, hy); else in_.y = min(in_.y, hy);
    float l = max(0., min(in_.y, tx) - max(in_.x, 0.));
    vec3 mid = q + v * (max(in_.x, 0.) + min(l * .5, .12)); float c = cry(mid, K);
    float be = .10 + 26. * c; float sc = 1. - exp(-be * l);
    // розсіяне світло: ззаду тепле, спереду мʼяке
    vec3 g = mix(exp(-sig * .8) * uCard * .9, cre * (.50 + .42 * max(dot(M * n, Lk), 0.) + .16 * (mid.y / H0)) * (.97 + .06 * grain(p)), smoothstep(.02, .3, c));
    col += T * sc * g; T *= (1. - sc) * exp(-sig * l * (1. - .7 * c));
    if (max(T.r, max(T.g, T.b)) < .02) break;
    q += v * tx;
    if (bub) {
      vec3 bn = normalize((q - uB[j].xyz) / vec3(1., .67, 1.)); vec3 r = refract(v, bn, 1.49); float bf = r == vec3(0.) ? 1. : .03 + .97 * pow(1. - max(dot(r, -bn), 0.), 5.);
      if (bf > .6) { v = reflect(v, bn); q += bn * 2e-3; continue; }
      col += T * bf * env(M * reflect(v, bn)); T *= 1. - bf; vec2 o2 = ell(q - bn * 2e-3, r, uB[j].xyz, uB[j].w * vec3(1., .82, 1.)); q += r * o2.y; bn = -normalize((q - uB[j].xyz) / vec3(1., .67, 1.)); vec3 r2 = refract(r, bn, 1. / 1.49); v = r2; q += v * 2e-3; continue;
    }
    if (onLabel(q)) { vec2 u = (vec2(q.x, q.y - .86) / vec2(.36, .52)); col += T * vec3(.86, .83, .76) * .62; T *= 0.; break; }
    vec3 m = nrm(q, 46.); vec3 r = refract(v, -m, 1.5);
    float cr = dot(v, m); float ff = r == vec3(0.) ? 1. : .04 + .96 * pow(1. - max(dot(r, m), 0.), 5.);
    if (q.y > L0 - .02) { col += T * uLid * .25; break; }
    if (ff < 1.) { vec3 wp = M * (q - C) * J.w + C * J.w + J.xyz; vec3 wd = M * r; col += T * (1. - ff) * thru(wp, wd); }
    T *= ff; if (max(T.r, T.g) < .03) break; v = reflect(v, m); q -= m * 1e-3;
  }
  col += T * uCard * exp(-sig * .6) * .35;
  return vec4(col, cov);
}
vec3 shade(vec2 fc) {
  vec2 s = (fc * 2. - uR) / uR.y - uOff;
  vec3 w = normalize(uTgt - uCam), u = normalize(cross(w, vec3(0., 1., 0.))), v = cross(u, w);
  vec3 d = normalize(w * uF + u * s.x + v * s.y); float px = 2. / uR.y / uF;
  vec3 c = bg(uCam, d);
  for (int k = 0; k < uN; k++) { // дальні спершу
    int i = uN - 1 - k; vec3 o_ = uCam - uJ[i].xyz - vec3(0., 1.08, 0.) * uJ[i].w; float b = dot(o_, d), q = b * b - dot(o_, o_) + 1.62 * uJ[i].w * uJ[i].w; if (q < 0.) continue;
    vec4 r = jar(i, uCam, d, px * -b / uJ[i].w); c = mix(c, r.rgb, r.a);
  }
  c = mix(c, c / (1. + max(max(c.r, max(c.g, c.b)) - 1., 0.) * .55), .8);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}
void main() {
  vec3 c = vec3(0.);
  for (int i = 0; i < uSS; i++) c += shade(gl_FragCoord.xy + (uSS == 1 ? vec2(0.) : vec2(float(i) + .5, fract(float(i) * .618 + .25) * float(uSS)) / float(uSS) - .5));
  o = vec4(c / float(uSS), 1.);
}
`.replace(/H0/g, f(H));

// Світло з лампи крізь мед на стіл: тисячі променів, кожен рахується чесно
const CV = COMMON + `
uniform vec3 uL; uniform ivec2 uG; uniform float uTile, uPS; uniform int uJi; out vec3 vC;
float h1(int n) { n = (n << 13) ^ n; n = n * (n * n * 15731 + 789221) + 1376312589; return float(n & 0x7fffffff) / 2147483647.; }
void main() {
  int i = gl_VertexID, j = uJi; vec2 g = (vec2(i % uG.x, i / uG.x) + .5) / vec2(uG) * 2. - 1.;
  vec3 tg = vec3(.75 + g.x * 3.6, 0., .9 + g.y * 3.6); vec2 jt = (vec2(h1(i * 2 + 1), h1(i * 2 + 7)) - .5) * .045; vec3 L = normalize(uL + vec3(jt.x, 0., jt.y));
  mat3 M = uM[j]; vec4 K = uK[j]; float lift = uJ[j].y / uJ[j].w; vec3 T = vec3(1.); vec3 land = tg; vec3 o0 = tg - L * (6. / -L.y);
  vec3 a = transpose(M) * (o0 - vec3(0., lift, 0.) - C) + C, d = transpose(M) * L; vec2 h = hull(a, d, 0.);
  // кришка
  { float A = dot(d.xz, d.xz), B = dot(a.xz, d.xz), Q = B * B - A * (dot(a.xz, a.xz) - .5); if (Q > 0.) { float q = sqrt(Q); float ya = (1.80 - a.y) / d.y, yb = (2.17 - a.y) / d.y; if (max((-B - q) / A, min(ya, yb)) < min((-B + q) / A, max(ya, yb))) T = vec3(0.); } }
  if (T.r > 0. && h.x < h.y) {
    vec3 p = a + d * h.x; vec3 n = nrm(p, 60.); if (onLabel(p)) T *= 0.; float ci = max(dot(-d, n), 0.); T *= 1. - (.04 + .96 * pow(1. - ci, 5.)); vec3 v = refract(d, n, 1. / 1.5), q = p - n * 1e-3; bool out_ = false;
    for (int b = 0; b < uBn - 2; b++) {
      float l = hull(q, v, 0.).y; float c = cry(q + v * l * .5, K); T *= exp(-uSig[j] * max(l - .1, 0.) * .8) * exp(-c * 7. * l); q += v * l; if (onLabel(q)) { T *= 0.; break; }
      vec3 m = nrm(q, 60.), r = refract(v, -m, 1.5); if (r != vec3(0.)) { T *= .93; v = r; out_ = true; break; } v = reflect(v, m); q -= m * 1e-3;
    }
    if (!out_) T *= 0.; vec3 wp = M * (q - C) + C + vec3(0., lift, 0.), wd = M * v; if (wd.y < -.03) land = wp + wd * (max(wp.y, 0.) / -wd.y); else if (wp.y > .05) T *= 0.; else land = wp;
  }
  vec2 q = (land.xz - vec2(.75, .9)) / 2.7; vC = land == tg ? T : T * 2.4;
  gl_Position = vec4(q, 0., max(T.r, T.g) > .004 && max(abs(q.x), abs(q.y)) < 1.1 ? 1. : 0.); if (gl_Position.w == 0.) gl_Position = vec4(9., 9., 9., 1.); gl_PointSize = uPS;
}`;
const CF = `#version 300 es
precision highp float; in vec3 vC; out vec4 o; uniform float uNo; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; float k = (1. - r) * (1. - r); o = vec4(vC * k * uNo, 1.); }`;

window.makeJar = async (cv, opt = {}) => {
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep }); if (!gl) return null;
  const hf = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const par = gl.getExtension('KHR_parallel_shader_compile'); // збірка у фоні, сторінка не завмирає
  const begin = (v, fr) => { const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, fr); gl.attachShader(p, a); gl.attachShader(p, b); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return [p, a, b]; };
  const end = async ([p, a, b]) => { while (par && !gl.isContextLost() && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) await new Promise(r => setTimeout(r, 40)); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) + gl.getShaderInfoLog(a) + gl.getShaderInfoLog(b)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[q] = gl.getUniformLocation(p, q); } return { p, u }; };
  const a0 = begin(VS, FS), b0 = begin(CV, CF), A = await end(a0), B = await end(b0);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const none = gl.createVertexArray();
  const tex = (u, mip) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const tW = tex(0, 1), tL = tex(1, 1), tF = tex(2); const an = gl.getExtension('EXT_texture_filter_anisotropic');
  const FW = opt.hi ? 2048 : 1024, FH = FW / 2; gl.texImage2D(gl.TEXTURE_2D, 0, hf ? gl.RGBA16F : gl.RGBA8, FW, FH, 0, gl.RGBA, hf ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tF, 0); const okF = hf && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  const up = (u, t, c) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); };
  const flat = (S, k, n) => { const o = new Float32Array(5 * n); S.jars.forEach((j, i) => o.set(j[k], i * n)); return o; };
  const common = (u, S) => { gl.uniform1i(u.uBn, 6); gl.uniform4fv(u.uJ, flat(S, 'pos', 4)); gl.uniformMatrix3fv(u.uM, false, flat(S, 'm', 9)); gl.uniform4fv(u.uK, flat(S, 'k', 4)); gl.uniform3fv(u.uSig, flat(S, 'sig', 3)); if (u.uCre) gl.uniform3fv(u.uCre, flat(S, 'cre', 3)); if (u.uB) gl.uniform4fv(u.uB, flat(S, 'bub', 4)); };
  const api = {
    gl, okF, word: c => up(0, tW, c), label: c => up(1, tL, c),
    // світло на столі; which — які банки перерахувати
    light(S, which) {
      if (!okF) return; const n = S.jars.length, tile = n === 1 ? FH : Math.floor(FW / n), grid = Math.round(tile * (opt.hi ? .3 : .31)); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.useProgram(B.p); gl.bindVertexArray(none); common(B.u, S); gl.uniform3fv(B.u.uL, S.light); gl.uniform2i(B.u.uG, grid, grid); gl.enable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
      const sp = 7.2 / grid / 5.4 * tile, ps = sp * (opt.hi ? 3.8 : 4.6); gl.uniform1f(B.u.uPS, ps); gl.uniform1f(B.u.uNo, sp * sp / (Math.PI / 3 * (ps / 2) ** 2)); gl.clearColor(0, 0, 0, 1);
      for (const j of which) { const q = S.jars[j].k[3] * tile; gl.viewport(q, 0, tile, tile); gl.scissor(q, 0, tile, tile); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform1i(B.u.uJi, j); gl.drawArrays(gl.POINTS, 0, grid * grid); gl.disable(gl.BLEND); }
      gl.disable(gl.SCISSOR_TEST);
    },
    draw(S, ss = 1) {
      const u = A.u, n = S.jars.length; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(A.p); gl.bindVertexArray(vao); common(u, S); gl.uniform1i(u.uN, n);
      gl.uniform2f(u.uR, cv.width, cv.height); gl.uniform2fv(u.uOff, S.off); gl.uniform3fv(u.uCam, S.cam); gl.uniform3fv(u.uTgt, S.tgt); gl.uniform1f(u.uF, S.f); gl.uniform1f(u.uWall, S.wall); gl.uniform1f(u.uTile, n === 1 ? .5 : Math.floor(FW / n) / FW); gl.uniform1f(u.uWA, S.wa);
      gl.uniform3fv(u.uPage, S.page); gl.uniform3fv(u.uWord, S.wordc); gl.uniform3fv(u.uCard, S.card); gl.uniform4fv(u.uWR, S.wr); gl.uniform3fv(u.uLid, S.lid); gl.uniform3fv(u.uSun, S.sun); gl.uniform1i(u.uSS, ss); gl.uniform2f(u.uLod, Math.max(0, Math.log2(S.wt * 2 / cv.height * (S.cam[2] - S.wall) / S.f / (S.wr[2] * 2))), 500); gl.uniform1i(u.tW, 0); gl.uniform1i(u.tL, 1); gl.uniform1i(u.tF, 2); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
  return api;
};
})();
