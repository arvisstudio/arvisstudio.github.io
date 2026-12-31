import { LIT, ABC, has, svgPath } from './litery.js';
import { viter } from './viter.js';

const $ = i => document.getElementById(i), root = document.documentElement, all = (s, e = document) => [...e.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || /still/.test(location.search);
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const RED = '#ee3a1c', SUN = '#ffb91d', PINE = '#0b8a5c', ROSE = '#ff8fba', MILK = '#fff6e6';
// тканини: основна, друга, стрічка
const PAL = [[RED, ROSE, SUN], [SUN, MILK, RED], [PINE, SUN, ROSE], [MILK, RED, RED], [ROSE, RED, MILK], [RED, SUN, PINE]];
const DUSK = [[RED, ROSE, SUN], [PINE, SUN, RED], [ROSE, RED, PINE], [SUN, RED, ROSE], [RED, SUN, PINE], [PINE, ROSE, SUN]]; // проти сонця світле губиться
const NAME = { [RED]: 'червона', [SUN]: 'жовта', [PINE]: 'зелена', [ROSE]: 'рожева', [MILK]: 'біла' };
const svgL = (ch, c, a = '') => `<svg viewBox="0 0 ${LIT[ch].w} 100" aria-hidden="true" ${a}>${LIT[ch].p.map(p => `<path d="${svgPath(p.d)}"${c ? ` fill="${c[p.t]}"` : ''}/>`).join('')}</svg>`;
if (still) root.classList.add('still');

/* логотип і гірлянда з тих самих літер */
{ let x = 0; const g = [...'ЛЕГІТ'].map((ch, i) => { const s = `<g transform="translate(${x} ${[0, 7, 1, 9, 3][i]})"><g>${LIT[ch].p.map(p => `<path d="${svgPath(p.d)}" fill="${PAL[i][p.t]}"/>`).join('')}</g></g>`; x += LIT[ch].w + 11; return s; });
  document.querySelector('.logo').innerHTML = `<svg viewBox="0 0 ${x - 11} 109" role="img" aria-label="Легіт">${g.join('')}</svg>`; }
{ const W = 1440, sag = x => 18 + 46 * (1 - ((x - W / 2) / (W / 2)) ** 2); let x = 30, h = ''; const k = .42;
  [...ABC].forEach((ch, i) => { const w = LIT[ch].w * k, y = sag(x + w / 2), a = Math.atan((sag(x + w) - sag(x)) / w) * 57; h += `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><g class="hg" style="--d:${-(i * .37 % 3).toFixed(2)}s">${LIT[ch].p.map(p => `<path d="${svgPath(p.d)}" fill="${PAL[(i * 5 + 1) % 6][p.t]}"/>`).join('')}</g></g>`; x += w + 13; });
  const s = W / (x + 17); $('gar').innerHTML = `<svg viewBox="0 0 ${W} 150" preserveAspectRatio="xMidYMin meet"><path d="M-40 ${sag(-40)}Q${W / 2} ${sag(W / 2) * 2 - 18} ${W + 40} ${sag(W + 40)}" fill="none" stroke="#fff" stroke-width="1.6"/><g transform="translate(${(W - (x + 17) * Math.min(1, s)) / 2} 0) scale(${Math.min(1, s)} 1)">${h}</g></svg>`; }

/* ───── небо ───── */
const cv = $('sky'), stage = $('stage'), says = all('.say'), vs = $('viter'), kr = $('kriy'), fin = $('slovo'), cta = $('cta'), desk = $('desk');
const phone = () => innerWidth < 900;
const E = viter(cv, { dpr: Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.5) }), S = E && E.S;
if (!E) root.classList.add('nogl');
let sayB = 0, sayR = 0, topY = 110, W = 0, H = 0, sh = 0, scene = '', word = '', tex = {}, seed = 1, q = 1, mixN = 0, ownU = .38;
const DW = 1.523, SW = 1.6; // пропорції фото дюни й вечора

const img = s => new Promise((r, n) => { let k = 0; const i = new Image(); i.onload = () => r(i); i.onerror = () => k++ < 3 ? setTimeout(() => i.src = s + '?' + k, 500 * k) : n(s); i.src = s; });

function rows(w) { // на вузькому екрані слово лягає у два ряди
  if (w.includes(' ')) return w.split(' ').map(x => [...x]); const a = [...w]; if (W / H > .95 || a.length < 4) return [a]; const m = Math.floor(a.length / 2); return [a.slice(0, m), a.slice(m)]; }
function layout(w, box, rise, z = 1) { // якщо літера торкається тексту, усе слово трохи меншає й опускається
  const R = rows(w), gap = 15, wd = r => r.reduce((s, c) => s + LIT[c].w + gap, -gap), bw = box[2] - box[0], bh = box[3] - box[1], n = R.length;
  const s = Math.min(bw / Math.max(...R.map(wd)), (bh - rise) / (100 * n + 34 * (n - 1)), W < 700 ? 1.75 : H * .0031) * z, out = [];
  R.forEach((r, j) => { let x = (box[0] + box[2]) / 2 - wd(r) * s / 2; const cy = (box[1] + box[3]) / 2 + (j - (n - 1) / 2) * 132 * s;
    r.forEach((c, i) => { const f = r.length > 1 ? i / (r.length - 1) : .5, lw = LIT[c].w * s; out.push({ x: x + lw / 2, y: cy + (.5 - f ** 1.25) * rise + (i % 2 ? 7 : -7) * Math.min(1.2, s), z: j < n - 1 ? -60 : 0, l: j < n - 1 ? .5 : 1, s, r: (i % 2 ? .025 : -.03) }); x += lw + gap * s; }); });
  if (scene == 'sky' && R.length < 2) { // не торкатися ні тексту ліворуч, ні меню вгорі, навіть на пориві
    let hit = topY + s * 8 + 4 - Math.min(...out.map(o => o.y - 50 * s)); out.forEach((o, i) => { if (o.x - LIT[R[0][i]].w * s / 2 - 12 < sayR) hit = Math.max(hit, sayB + 16 - (o.y - 52 * s)); });
    if (hit > 0) { const low = box[3] - Math.max(...out.map(o => o.y + 50 * s)); if (low >= hit || z <= .66) out.forEach(o => o.y += Math.min(hit, Math.max(low, 0))); else return layout(w, box, rise, z * .97); } }
  return out;
}
function boxNow() {
  if (scene == 'sunset') { const f = fin.getBoundingClientRect(), a = fin.querySelector('.hd').getBoundingClientRect().bottom - f.top + 26, b = desk.getBoundingClientRect().top - f.top - (phone() ? 70 : 96); return [[W * (phone() ? .03 : .05), a, W * (phone() ? .88 : .81), Math.max(b, a + 120)], phone() ? 0 : 40]; }
  const wide = W / H > .95; if (H < 500 && wide) return [[sayR + 12, 70, W * .9, H * .68], H * .13]; if (wide) return [[W * .05, H * .13, W * .95, H * .74], H * .26];
  return [[W * .06, sayB + 24, W * .94, H * .745], 0];
}
let mine = -1; // тканина, яку людина сама обрала у викрійці
const dusk = i => mine < 0 ? DUSK[(i + mixN) % 6] : PAL[mine], pal = i => scene == 'sunset' ? dusk(i) : PAL[(i + mixN) % 6];
let queue = []; // нове слово шиємо по літері за кадр, щоб прокрутка не спотикалась
function setWord(w, instant) {
  word = w; queue = []; const live = E.kites.filter(k => !k.leave); live.forEach(k => { k.leave = .001; k.to = { ...k.to, x: k.pos[0] + W * .9, y: k.pos[1] - H * .7, r: .5 }; });
  if (instant) { E.kites.splice(0).forEach(k => k.free()); }
  const [b, r] = boxNow(), L = layout(w, b, r);
  const make = (c, i) => { const k = new E.Kite(c, pal(i), seed++ * 1.37 % 9 + .3); if (instant) k.place(L[i]); else { k.place({ ...L[i], x: L[i].x - W * .55 - i * 40, y: L[i].y + H * .75 }); k.to = L[i]; k.vel = [W * .5, -H * .9, 0]; } E.kites.push(k); };
  [...w.replace(' ', '')].forEach((c, i) => instant ? make(c, i) : queue.push(() => make(c, i)));
}
function replace() { const [b, r] = boxNow(), L = layout(word, b, r); E.kites.filter(k => !k.leave).forEach((k, i) => { if (L[i]) k.to = L[i]; }); }
function size() {
  root.style.setProperty('--pl', document.querySelector('.plate').offsetHeight + 'px'); W = innerWidth; sh = stage.clientHeight; sayB = Math.max(...says.map(e => e.offsetTop + e.offsetHeight)); sayR = Math.max(...all('.say h1, .say .t').map(e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().right; })); H = cv.clientHeight || innerHeight; topY = Math.max(110, document.querySelector('.top').offsetTop + document.querySelector('.top').offsetHeight); if (!E) return;
  E.size(W, H, Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.5) * q); place(); if (word) replace();
}
function place() {
  const wide = W / H > .95;
  if (scene == 'sunset') { // знімок віддзеркалено: трава праворуч, ліворуч чисте небо для заголовка
    const hz = H * (H < 640 ? .82 : wide ? .6 : .56), ph = Math.max(wide ? W * 1.34 / SW : 0, hz / .44, (H - hz) / .53), pw = ph * SW; S.rect = [wide ? Math.max(W * 1.02, Math.min(pw - 2, W * (1.31 + cl(1.6 - W / H, 0, .5) * .7))) : W * .36 + pw * .69, hz - ph * .455, -pw, ph]; S.sun = [S.rect[0] - pw * .72, S.rect[1] + ph * .41]; S.top = -1e5; S.floor = desk.getBoundingClientRect().top - fin.getBoundingClientRect().top + 4; }
  else { const pw = wide ? W * 1.1 : H * .62 * DW, ph = pw / DW, hz = sh * (wide ? .705 : .725); let k = Math.max(1, (H - hz) / (ph * .575) * 1.02); S.rect = [W * .5 - pw * k * .475, hz - ph * k * .425, pw * k, ph * k];
    const x = S.rect[0] + S.rect[2] * .477, y = S.rect[1] + S.rect[3] * .53, m = wide ? .36 : .42; S.shade = [x, y, m, m * .34]; S.top = topY; S.floor = Math.min(S.rect[1] + S.rect[3] * .62, cta.offsetTop - 14); }
}
function toScene(s) { if (scene == s || !E || (s == 'sunset' && !tex.v)) return; scene = s; S.sunset = s == 'sunset'; S.plate = S.sunset ? tex.v : tex.d; S.warm = S.sunset ? 1 : 0; place(); setWord(S.sunset ? own : 'ЛЕГІТ', true); if (still) for (let i = 0; i < 90; i++) E.step(1 / 60); }

/* бали Бофорта за швидкістю */
const BF = [[.3, 'штиль'], [1.6, 'тихий вітер'], [3.4, 'легіт'], [5.5, 'легіт'], [8, 'помірний вітер'], [10.8, 'свіжий вітер'], [13.9, 'сильний вітер'], [17.2, 'міцний вітер'], [20.8, 'буря'], [99, 'шторм']];
const met = v => { const b = BF.findIndex(x => v < x[0]), w = b == 1 ? 'бал' : b > 1 && b < 5 ? 'бали' : 'балів'; $('ms').textContent = v.toFixed(1).replace('.', ','); $('bal').textContent = `${BF[b][1]}, ${b} ${w}`; };

const vt = CSS.supports('animation-timeline', 'view()');
let cur = 0, tm = 0, lastY = scrollY, gustS = 0, own = 'МРІЯ';
function state(now, dt) { // що показувати за прокруткою
  const r = vs.getBoundingClientRect(), p = still ? 0 : cl(-r.top / Math.max(1, r.height - sh)), k = kr.getBoundingClientRect(), f = fin.getBoundingClientRect();
  const sky = r.bottom > 0 || k.bottom > 0, fv = f.top < innerHeight && f.bottom > 0;
  if (!E) return false; if (fv) toScene('sunset'); else if (sky) toScene('sky'); else return false;
  if (scene == 'sky') {
    const n = p < .13 ? 0 : p < .33 ? 1 : p < .57 ? 2 : 3; if (n != cur) { says[cur].classList.remove('on'); says[n].classList.add('on'); cur = n; stage.classList.toggle('dark', n == 3); } stage.classList.toggle('cov', p > .85);
    const w = n < 2 ? 'ЛЕГІТ' : n == 2 ? 'ВІТЕР' : 'БУРЯ'; if (w != word) setWord(w);
    const U = p < .33 ? .33 + p * .2 : p < .57 ? mix(.55, .66, ss(.33, .57, p)) : mix(.8, 1, ss(.57, .7, p)), a = 1 - Math.exp(-dt * 2.2);
    S.U += (U - S.U) * a; S.storm += ((n == 3 ? 1 : 0) - S.storm) * a * .9; S.clouds += ((n == 2 ? 1 : n == 3 ? .6 : .28) - S.clouds) * a;
    if (!vt && !still) kr.style.setProperty('--u', cl((p - .86) / .14).toFixed(4)); // Firefox і старі iPhone: полотно веде скрипт
    S.cover = k.top <= 0 ? 1 : ss(.86, 1, p) * .98 + (p >= 1 ? .02 : 0); S.clothY = -k.top; S.lines = 1 - ss(.84, .9, p);
    root.style.setProperty('--w', cl((S.U - .3) / .7).toFixed(2)); cta.style.visibility = p > .93 ? 'hidden' : '';
    if (now - tm > 160) { tm = now; met(S.U <= .36 ? 3.4 + Math.sin(now / 1900) * .4 : S.U < .72 ? mix(3.9, 9.4, ss(.36, .66, S.U)) + Math.sin(now / 900) * .5 : mix(11, 19.2, ss(.72, 1, S.U)) + Math.sin(now / 600) * .8); }
    const c = cta.getBoundingClientRect(); S.anchor = [c.left + c.width / 2, c.top + 1, .05]; if (k.top < 0 && k.bottom > 0) S.U = mix(S.U, .3, a);
    fade(0);
  } else {
    S.cover = 0; S.lines = 1; S.storm = 0; S.clouds = 0; S.U += (ownU - S.U) * (1 - Math.exp(-dt * 3)); const d = desk.getBoundingClientRect(); S.anchor = [d.left + d.width / 2, d.top + 10, .07]; fade(f.top, f.bottom);
  }
  return true;
}
/* полотно стоїть на місці, а вечірня сцена їде разом із розділом; якщо розділ вищий за екран, небо чекає, а слово їде */
let shift = 0; const fade = (top, bot) => { const y = top > 0 ? top : bot < H ? Math.max(top, bot - H) : 0, v = Math.round(y * 10) / 10; if (v != shift) { shift = v; cv.style.transform = v ? `translate3d(0,${v}px,0)` : ''; } S.oy = top - v; S.anchor[1] -= top; };

let last = 0, slow = 0, good = 0, ups = 3, n = 0, busy = false, ready = false;
function frame(now) {
  requestAnimationFrame(frame); if (!ready || document.hidden) return; const raw = now - last, dt = cl(raw / 1000, 0, .05); last = now;
  const v = scrollY - lastY; lastY = scrollY; gustS += (cl(Math.abs(v) / 160) * .3 - gustS) * .08; S.gust = gustS;
  if (!state(now, dt)) return; if (queue.length) queue.shift()();
  S.pv[0] *= .9; S.pv[1] *= .9;
  if (raw > 0 && raw < 120) { slow += raw; if (++n >= 50) { const a = slow / n; if (a > 23 && q > .68) { q *= .82; good = 0; size(); } else if (a < 18.5 && q < 1 && ups && ++good > 5) { q = Math.min(1, q / .82); ups--; good = 0; size(); } n = slow = 0; } } // розмір міняємо до малювання, бо зміна стирає полотно на чорне
  E.step(dt); E.draw();
}
let sq = 0; const redraw = () => { if (sq) return; sq = requestAnimationFrame(now => { sq = 0; if (state(now, 1)) E.draw(); }); };

if (E) (async () => {
  const s = innerWidth < 900 ? '-m' : '';
  const [d, b] = await Promise.all([img(`f/dyuna${s}.webp`), img('f/burya.webp')]); tex.d = E.tex(d); S.plateB = tex.b = E.tex(b); S.plate = tex.d;
  size(); toScene(fin.getBoundingClientRect().top < innerHeight && tex.v ? 'sunset' : 'sky');
  for (let i = 0; i < 70; i++) E.step(1 / 60);
  last = performance.now(); if (state(last, .05)) E.draw(); ready = true; root.classList.add('live', 'on');
  if (still) { redraw(); addEventListener('scroll', redraw, { passive: true }); } else requestAnimationFrame(frame);
  const ahead = [...'ЛЕГІТВРБУЯМ'], next = () => { if (ahead.length) { E.warm(ahead.shift()); setTimeout(next, 50); } }; setTimeout(next, 300); // рельєф наступних слів заздалегідь
  img(`f/vechir${s}.webp`).then(i => { tex.v = E.tex(i); if (still) redraw(); });
})().catch(() => root.classList.add('nogl'));
addEventListener('resize', () => { size(); line(); if (!ready) return; if (still) redraw(); else if (state(performance.now(), 0)) E.draw(); });
addEventListener('pointermove', e => { if (!E) return; const y = e.clientY - shift - S.oy; if (S.px > -9e3) { S.pv[0] = cl(S.pv[0] + (e.clientX - S.px) * 9, -1100, 1100); S.pv[1] = cl(S.pv[1] + (y - S.py) * 9, -1100, 1100); } S.px = e.clientX; S.py = y; }, { passive: true });
addEventListener('pointerup', e => { if (e.pointerType != 'mouse' && E) S.px = -1e4; }, { passive: true });
const tug = () => { if (E) E.kites.forEach(k => { const x = S.anchor[0] - k.pos[0], y = S.anchor[1] - k.pos[1], d = Math.hypot(x, y) || 1; k.vel[0] += x / d * 620; k.vel[1] += y / d * 620; }); };
cta.addEventListener('pointerdown', tug); desk.querySelector('.go').addEventListener('pointerdown', tug);

/* ───── викрійка ───── */
let ch = 'Ж', col = 1, cm = 160, sewn = 0;
const area = d => Math.abs(d.reduce((s, p, i) => { const q = d[(i + 1) % d.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const inside = (d, x, y) => { let c = false; for (let i = 0, j = d.length - 1; i < d.length; j = i++) if ((d[i][1] > y) != (d[j][1] > y) && x < (d[j][0] - d[i][0]) * (y - d[i][1]) / (d[j][1] - d[i][1]) + d[i][0]) c = !c; return c; };
const edge = (d, x, y) => Math.min(...d.map((a, i) => { const b = d[(i + 1) % d.length], dx = b[0] - a[0], dy = b[1] - a[1], t = cl(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); }));
const heart = d => { let b = [0, d[0][0], d[0][1]]; const xs = d.map(p => p[0]), ys = d.map(p => p[1]); for (let y = Math.min(...ys) + 2; y < Math.max(...ys); y += 3) for (let x = Math.min(...xs) + 2; x < Math.max(...xs); x += 3) if (inside(d, x, y)) { const e = edge(d, x, y); if (e > b[0] + .01) b = [e, x, y]; } return b.slice(1); };
function calc() {
  const l = LIT[ch], k = cm / 100, m2 = l.p.reduce((s, p) => s + area(p.d), 0) * k * k / 1e4, rail = (l.w + 2 * Math.hypot(100, l.w * .44)) * k / 100, g = m2 * 1.18 * 42 + rail * 13 + 45;
  return { m2, rail, g, v: Math.sqrt(2 * g / 1000 * 9.81 / (1.2 * .55 * m2)), pull: .5 * 1.2 * 64 * m2 * .8 / 9.81, price: Math.round((290 + m2 * 260 + rail * 38) / 10) * 10 };
}
const n1 = (x, d = 1) => x.toFixed(d).replace('.', ',');
function pattern(fresh) {
  const l = LIT[ch], c = PAL[col], M = 20, w = l.w, ox = (118 - w) / 2, vb = [-M, -15, 118 + M * 1.4, 142], cx = w / 2, L = Math.round(w * cm / 100);
  const pcs = l.p.map((p, i) => { const h = heart(p.d), mx = p.d.reduce((s, q) => s + q[0], 0) / p.d.length, my = p.d.reduce((s, q) => s + q[1], 0) / p.d.length, dx = (mx - cx) / 40, dy = (my - 50) / 40, D = svgPath(p.d);
    return `<g class="pc" style="--x:${dx.toFixed(2)};--y:${dy.toFixed(2)};--a:${i % 2 ? 9 : -8}deg;transform-box:fill-box;transform-origin:center"><path d="${D}" fill="${c[p.t]}"/><path d="${D}" fill="${i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(40,0,20,.06)'}"/><path d="${D}" fill="none" stroke="rgba(15,34,51,.55)" stroke-width=".35" stroke-dasharray="1.5 1.1" transform="translate(${h[0]} ${h[1]}) scale(.9) translate(${-h[0]} ${-h[1]})"/><g filter="url(#kreyda)"><path class="k dr" pathLength="1" d="${D}" stroke-width="1"/></g><text x="${h[0]}" y="${h[1] + 2.6}" text-anchor="middle" font-size="7.4" font-weight="900" style="fill:#0f2233">${i + 1}</text></g>`; }).join('');
  $('sheet').innerHTML = `<svg viewBox="${vb.join(' ')}" role="img" aria-label="Викрійка літери ${ch}: ${l.p.length} ${['', 'клапоть', 'клапті', 'клапті', 'клапті'][l.p.length] || 'клаптів'}, ${cm} на ${L} см"><g transform="translate(${ox} 0)">${pcs}<g filter="url(#kreyda)"><path class="k" stroke-width=".7" d="M-9 -1V101M-12 -1H-6M-12 101H-6M-1 111H${w + 1}M-1 108V114M${w + 1} 108V114"/></g><text transform="translate(-12.5 50) rotate(-90)" text-anchor="middle" font-size="5.4" font-weight="700">${cm} см</text><text x="${cx}" y="120.5" text-anchor="middle" font-size="5.4" font-weight="700">${L} см</text></g></svg>`;
  const sh = $('sheet'); sh.classList.toggle('sewn', !!sewn); if (fresh && !still) { sh.classList.add('new'); sh.getBoundingClientRect(); requestAnimationFrame(() => requestAnimationFrame(() => sh.classList.remove('new'))); }
  const r = calc(); $('r1').textContent = n1(r.m2, 2) + ' м²'; $('r2').textContent = n1(r.rail) + ' м'; $('r3').textContent = Math.round(r.g / 5) * 5 + ' г'; $('r4').textContent = n1(r.v) + ' м/с'; $('r3t').textContent = `важить літера, а за свіжого вітру тягне як ${n1(r.pull, r.pull < 2 ? 1 : 0)} кг`;
}
$('abc').innerHTML = [...ABC].map(c => `<button type="button" aria-label="Літера ${c}" aria-pressed="${c == ch}" data-c="${c}">${svgL(c)}</button>`).join('');
$('abc').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ch = b.dataset.c; all('button', $('abc')).forEach(x => x.setAttribute('aria-pressed', x == b)); pattern(true); });
$('sw').innerHTML = PAL.map((p, i) => `<button type="button" style="--a:${p[0]};--b:${p[1]}" aria-label="${NAME[p[0]]} і ${NAME[p[1]]}" aria-pressed="${i == col}"></button>`).join('');
$('sw').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const a = all('button', $('sw')); col = a.indexOf(b); a.forEach(x => x.setAttribute('aria-pressed', x == b)); pattern(); });
$('siz').addEventListener('input', e => { cm = +e.target.value; $('sizv').textContent = cm + ' см'; pattern(); });
$('sheet').addEventListener('pointerenter', () => $('sheet').classList.add('sewn')); $('sheet').addEventListener('pointerleave', () => $('sheet').classList.remove('sewn'));
$('fly').addEventListener('click', () => { own = ch; $('w').value = ch; mixN = 0; mine = col; hint(''); desk.querySelector('[value="Зшити свою"]').checked = true; flat(); if (scene == 'sunset') setWord(own); $('sheet').classList.add('sewn'); setTimeout(() => fin.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }), still ? 0 : 420); });

const saved = b => { const t = b.dataset.t || (b.dataset.t = b.textContent); if (!b.style.minWidth) b.style.cssText = `min-width:${Math.ceil(b.getBoundingClientRect().width)}px;text-align:left`; b.textContent = 'Збережено'; clearTimeout(b.tm); b.tm = setTimeout(() => b.textContent = t, 2400); };
const dl = (c, name, btn) => c.toBlob(b => { saved(btn); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3); }, 'image/png');
$('save').addEventListener('click', async () => { // аркуш А4: клапті, розміри, що взяти з собою
  await document.fonts.ready; const c = document.createElement('canvas'); c.width = 1240; c.height = 1754; const g = c.getContext('2d'), l = LIT[ch], r = calc(), p = PAL[col], F = 'Roboto Flex, sans-serif', k = Math.min(9.4, 960 / l.w);
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1240, 1754); g.fillStyle = '#0f2233'; g.font = `900 54px ${F}`; g.fillText(`Літера ${ch}, викрійка`, 90, 130); g.font = `500 27px ${F}`; g.fillText(`Висота ${cm} см. На шов додайте 1,5 см з кожного боку.`, 90, 178);
  g.save(); g.translate(620 - l.w * k / 2, 250); l.p.forEach((q, i) => { g.beginPath(); q.d.forEach((a, j) => g[j ? 'lineTo' : 'moveTo'](a[0] * k, a[1] * k)); g.closePath(); g.fillStyle = p[q.t]; g.fill(); g.lineWidth = 3; g.strokeStyle = '#0f2233'; g.stroke(); const h = heart(q.d); g.fillStyle = '#0f2233'; g.textAlign = 'center'; g.font = `900 42px ${F}`; g.fillText(i + 1, h[0] * k, h[1] * k + 14); });
  g.font = `600 22px ${F}`; l.p.forEach(q => q.d.forEach((a, j) => { const b = q.d[(j + 1) % q.d.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 13) return; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; let an = Math.atan2(b[1] - a[1], b[0] - a[0]); const t = n1(d * cm / 100, 0); let nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; if (!inside(q.d, mx + nx * 2, my + ny * 2)) { nx = -nx; ny = -ny; } g.save(); g.translate((mx + nx * 2.6) * k, (my + ny * 2.6) * k); if (Math.abs(an) > Math.PI / 2 + .01) an += Math.PI; g.rotate(an); g.fillText(t, 0, 7); g.restore(); })); g.restore();
  g.textAlign = 'left'; g.font = `800 34px ${F}`; g.fillText('Що взяти', 90, 1330); g.font = `450 28px ${F}`; [`Тканина рипстоп: ${n1(r.m2 * 1.18, 2)} м² разом із запасом на шви`, `Карбонові рейки 4 мм: ${n1(r.rail)} м (одна поперек, дві навскоси)`, `Стрічка на два хвости: ${n1(cm / 100 * 3.4)} м`, `Нитка: 40 м, витримує від ${Math.max(15, Math.ceil(r.pull * 4 / 5) * 5)} кг`, `Злетить з вітру ${n1(r.v)} м/с, готова важить близько ${Math.round(r.g / 5) * 5} г`].forEach((t, i) => g.fillText(t, 90, 1382 + i * 46));
  g.font = `450 23px ${F}`; g.fillText('Розрахунок приблизний. Легіт, концепт-сайт від Arvis. Розміри сторін на клаптях у сантиметрах.', 90, 1690); dl(c, `Викрійка-${ch}-${cm}см.png`, $('save'));
});
pattern();

/* ───── берег: тіні літер ───── */
const sea = $('sea'), vid = sea.querySelector('video'), shs = [...'СЛОВО'].map((c, i) => { const d = document.createElement('div'); d.innerHTML = svgL(c); const s = d.firstChild; s.classList.add('sh'); sea.append(s); return s; });
const pins = all('.pin'); pins.forEach((p, i) => p.style.rotate = [-4, 3, -3][i] + 'deg');
function shadows(t, any) {
  const r = $('bereh').getBoundingClientRect(); if (!any && (r.top > innerHeight || r.bottom < 0)) return; const w = innerWidth, h = r.height, ph = w < 700, s = ph ? w * .178 : w * .112, pr = any ? .5 : cl((innerHeight - r.top) / (innerHeight + h));
  shs.forEach((e, i) => { e.style.width = s * LIT['СЛОВО'[i]].w / 76 + 'px'; const f = i / 4, x = (ph ? .05 : .13) * w + i * s * (ph ? .96 : 1.32) + (pr - .5) * w * .16 + Math.sin(t * .7 + i) * 7, y = h * ((ph ? .34 : .36) - f * .03) + (pr - .5) * -h * .1 + Math.sin(t * .9 + i * 1.7) * 9; e.style.transform = `translate3d(${x}px,${y}px,0) rotate(${-7 + Math.sin(t * .8 + i * 2) * 3.4}deg) skewX(${-9 + Math.sin(t * 1.1 + i) * 3}deg)`; });
}
const lay = () => { const m = innerWidth < 700; pins.forEach(p => { const a = p.dataset.p.split(',').map(Number); p.style.left = a[m ? 2 : 0] + '%'; p.style.top = a[m ? 3 : 1] + '%'; }); }; lay(); addEventListener('resize', lay);
new IntersectionObserver(([e]) => { if (!vid.src && e.isIntersecting) { vid.src = innerWidth < 700 ? 'v/bereh-m.mp4' : 'v/bereh.mp4'; } if (still) return; e.isIntersecting ? vid.play().catch(() => {}) : vid.pause(); }, { rootMargin: '300px' }).observe($('bereh'));

/* ───── день на кривій вітру ───── */
const WV = [1.7, 2.1, 2.7, 3.5, 4.6, 5.7, 6.7, 7.5, 7.9, 7.6, 6.7, 5.5, 4.4, 3.4, 2.6, 2, 1.7]; // м/с від 7:00
const at = h => { const x = cl(h - 7, 0, 15.99), i = Math.floor(x), f = x - i, a = WV[Math.max(0, i - 1)], b = WV[i], c = WV[i + 1], d = WV[Math.min(16, i + 2)]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
const EV = [[8, '8:00', 'Розкрій', 'Ножиці, нитки й тканина чекають у шатрі.', RED], [10.5, '10:30', 'Малий вітер', 'Діти пробують ромби на коротких нитках.', SUN], [13, '13:00', 'Перші літери', 'Піднімаємо по одній, вчимося стояти рівно.', PINE], [15.4, '15:30', 'Велика тяга', 'Найдужчий вітер дня. Виходять скати.', MILK], [19.3, '19:20', 'Слово дня', 'Усі літери разом. На десять хвилин берег замовкає.', RED], [21.4, '21:20', 'Ліхтарі', 'Вогники на хвостах, коли вже темно.', SUN]];
const T0 = 6.6, T1 = 23; let lp = null, nowEl;
function line() {
  const el = $('line'), v = innerWidth < 1180; el.classList.toggle('col', v); const w = el.clientWidth; let h, pt;
  if (v) { // на телефоні час іде вниз, а позначки стоять рівно навпроти своїх подій
    const Y = [[T0, 0], ...EV.map((e, i) => [e[0], 34 + i * 118]), [T1, 700]]; h = 720; pt = t => { const i = Math.max(1, Y.findIndex(q => t <= q[0] + 1e-6)), a = Y[i - 1], b = Y[i] || Y[7]; return [10 + at(t) * 11, a[1] + (t - a[0]) / (b[0] - a[0]) * (b[1] - a[1])]; }; } else { h = Math.max(520, w * .4); pt = t => [(t - T0) / (T1 - T0) * w, h * .56 - (at(t) - 1.7) / 6.2 * h * .47]; }
  el.style.height = h + 'px'; let d = ''; for (let t = T0; t <= T1 + .01; t += .1) { const p = pt(t); d += (d ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
  let fl = '', ev = ''; const ys = v ? null : [];
  EV.forEach(([t, s, n, x, c], i) => { const [a, b] = pt(t); let ty = b;
    if (v) { const prev = i ? pt(EV[i - 1][0])[1] : -99; ty = b; fl += `<path d="M${a} ${b}l26 5-22 13z" fill="${c}"/>`; ev += `<div class="ev" style="left:118px;right:0;top:${b - 14}px"><time>${s}</time><h3>${n}</h3><p>${x}</p></div>`; }
    else { const L = [70, 92, 128, 150, 96, 70][i] * h / 540; fl += `<path d="M${a} ${b}V${b + L}" stroke="#0f2233" stroke-width="1.5"/><path d="M${a - 15} ${b - 1}h30L${a} ${b + 36}z" fill="${c}"/>`; ev += `<div class="ev" style="left:${Math.min(i == 4 ? a - 118 : a - 2, w - 168)}px;top:${b + L + 8}px"><time>${s}</time><h3>${n}</h3><p>${x}</p></div>`; } });
  el.innerHTML = `<svg aria-hidden="true"><path d="${d}" fill="none" stroke="#0f2233" stroke-width="2.5"/>${fl}</svg>${ev}<div class="now" aria-hidden="true"><svg width="44" height="58" viewBox="0 0 44 58" style="position:absolute;left:-22px;top:-50px;overflow:visible"><path d="M22 0L42 20 22 50 2 20z" fill="${RED}"/><path d="M22 0L42 20H2z" fill="${MILK}"/><path d="M22 0V50M2 20H42" stroke="#0f2233" stroke-width="1.4"/></svg><span class="num"></span></div>`;
  nowEl = el.querySelector('.now'); lp = { pt, v, w, h }; mark(tcur);
}
let tcur = 15, tgoal = 15, over = false;
const mark = t => { if (!lp) return; const [x, y] = lp.pt(t), s = nowEl.lastChild; nowEl.style.transform = `translate(${x}px,${y}px)`; const m = Math.round(t * 60 / 10) * 10; s.textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}, ${n1(at(t))} м/с`; s.style.left = !lp.v && x > lp.w - 200 ? '-176px' : '30px'; };
$('line').addEventListener('pointermove', e => { if (e.pointerType == 'touch') return; over = true; const r = $('line').getBoundingClientRect(); tgoal = lp.v ? T0 + (e.clientY - r.top) / r.height * (T1 - T0) : T0 + (e.clientX - r.left) / r.width * (T1 - T0); });
$('line').addEventListener('pointerleave', () => over = false);
line(); document.fonts.ready.then(() => { size(); line(); });

function slowLoop(ms) {
  requestAnimationFrame(slowLoop); if (document.hidden) return; const t = ms / 1000; shadows(t);
  const r = $('line').getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) { if (!over) tgoal = lp.v ? T0 + cl((innerHeight * .5 - r.top) / r.height) * (T1 - T0) : mix(7.4, 22.4, ss(.1, .95, (innerHeight - r.top) / (innerHeight * .75 + r.height * .5))); const g = cl(tgoal, T0 + .3, T1 - .3); if (Math.abs(g - tcur) > .004) { tcur += (g - tcur) * .12; mark(tcur); } }
}
shadows(1, 1); if (still) addEventListener('resize', () => shadows(1, 1)); else requestAnimationFrame(slowLoop);

/* ───── своє слово ───── */
const clean = s => { const a = s.toUpperCase().replace(/Ё/g, 'Є').replace(/Ы/g, 'И').replace(/Э/g, 'Е').split(/\s+/).map(w => [...w].filter(has).join('')).filter(Boolean); return a.length > 1 ? a[0].slice(0, 7) + ' ' + a.slice(1).join('').slice(0, 7) : (a[0] || '').slice(0, 9); };
const flat = () => { if (!E) $('flat').innerHTML = own.split(' ').map(w => `<span>${[...w].map((c, i) => svgL(c, dusk(i))).join('')}</span>`).join(''); }; flat();
const hint = t => { if ($('wh').textContent == t) return; $('wh').textContent = t; if (E && scene == 'sunset' && word) replace(); };
const check = () => { const raw = [...$('w').value].filter(c => /[\p{L}\p{N}]/u.test(c)).length, v = clean($('w').value); hint(raw && !v ? 'Шиємо лише українські літери' : raw > v.replace(' ', '').length ? 'Влізло не все: до 9 літер або два слова по\u00a07' : /['’ʼ`]/.test($('w').value) ? 'Апостроф не шиємо, слово летить без нього' : ''); return v; };
let wt = 0; const apply = () => { clearTimeout(wt); const v = check(); if (!v || v == own) return; own = v; mine = -1; flat(); if (scene == 'sunset') { setWord(own, still); if (still) { for (let i = 0; i < 90; i++) E.step(1 / 60); redraw(); } } };
$('w').addEventListener('input', () => { clearTimeout(wt); wt = setTimeout(apply, 380); });
$('wf').addEventListener('submit', e => { e.preventDefault(); $('w').blur(); });
$('w').addEventListener('blur', () => { apply(); $('w').value = own; });
$('mix').addEventListener('click', () => { mixN++; mine = -1; flat(); if (E) E.kites.filter(k => !k.leave).forEach((k, i) => k.recolor(pal(i))); if (still) redraw(); });
$('wnd').addEventListener('input', e => { ownU = e.target.value / 100; });
$('card').addEventListener('click', async () => {
  if (!E) return; await document.fonts.ready; E.size(W, H, W < 700 ? 3 : 2); E.draw(); // знімок неба без інтерфейсу, трохи чіткіший за екран
  const k = cv.width / W, hb = fin.querySelector('.hd').getBoundingClientRect().bottom - shift, bot = Math.max(H * .5, Math.min(H, S.anchor[1] + S.oy - 2)) * k, top = cl(hb - 30, 0, H * .3) * k, c = document.createElement('canvas'), w = cv.width, m = w * .03, iw = w - m * 2, ih = (bot - top) * iw / w, f = w * (W < 700 ? .052 : .034); c.width = w; c.height = Math.round(m + ih + f * 2.3); const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, c.height); g.drawImage(cv, 0, top, w, bot - top, m, m, iw, ih); g.fillStyle = '#0f2233'; g.font = `900 ${f}px Roboto Flex, sans-serif`; g.fillText(own + '. Легіт, свято слів у небі', m, m + ih + f * 1.5, iw); size(); dl(c, `Листівка-${own.replace(' ', '-')}.png`, $('card'));
});
desk.addEventListener('submit', e => { e.preventDefault(); apply(); const t = new FormData(desk).get('t'); $('dh').textContent = t == 'Дивитися' ? 'Чекаємо на березі' : `Місце для «${own}» є`; $('dt').textContent = `Це концепт, тому заявка нікуди не пішла. На справжньому сайті вона впаде організаторам у Telegram: квиток «${t}», слово «${own}».`; $('dlg').showModal(); });
$('dlg').addEventListener('click', e => { if (e.target == $('dlg')) $('dlg').close(); });
if (/dbg/.test(location.search)) window.L = { E, S, state, setWord, get q() { return q; }, get scene() { return scene; }, get word() { return word; } };
