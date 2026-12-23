(() => {
const $ = i => document.getElementById(i), root = document.documentElement;
const still = !root.classList.contains('js'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mixv = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const lin = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => (v / 255) ** 2.2); };
// колір між двома барвами йде по колу відтінків, а не через сіре
const lch = c => { const l = Math.cbrt(.4122 * c[0] + .5363 * c[1] + .0515 * c[2]), m = Math.cbrt(.2119 * c[0] + .6807 * c[1] + .1074 * c[2]), s = Math.cbrt(.0883 * c[0] + .2817 * c[1] + .6300 * c[2]), a = 1.978 * l - 2.4286 * m + .4506 * s, b = .0259 * l + .7828 * m - .8087 * s; return [.2105 * l + .7936 * m - .0041 * s, Math.hypot(a, b), Math.atan2(b, a)]; };
const unlch = ([L, C, h]) => { const a = C * Math.cos(h), b = C * Math.sin(h), l = (L + .3963 * a + .2158 * b) ** 3, m = (L - .1056 * a - .0639 * b) ** 3, s = (L - .0895 * a - 1.2915 * b) ** 3; return [4.0768 * l - 3.3077 * m + .2310 * s, -1.2685 * l + 2.6098 * m - .3413 * s, -.0042 * l - .7034 * m + 1.7076 * s].map(v => cl(v)); };
const hue = (a, b) => { const d = lch(b)[2] - lch(a)[2]; return d - Math.PI * 2 * Math.round(d / Math.PI / 2); };
// r — поворот відтінку в тла: слово йде тим самим боком кола, щоб не збочити у фіолетове
const mixc = (a, b, t, r) => { if (t <= 0) return a; if (t >= 1) return b; const p = lch(a), q = lch(b); let d = hue(a, b); if (r !== undefined) d += Math.PI * 2 * Math.round((r - d) / Math.PI / 2); return unlch([mix(p[0], q[0], t), mix(p[1], q[1], t), p[2] + d * t]); };
const css = c => 'rgb(' + c.map(v => Math.round(255 * v ** (1 / 2.2))) + ')';

const SORT = {
  akac: { s: 'Акація', n: 'Акацієвий мед', t: 'Світлий і мʼякий, майже без гіркоти. Рідким стоїть найдовше, рік і більше.', p: 260, w: ['АКАЦІЯ'], m: ['АКА', 'ЦІЯ'], pg: '#F7DF84', wc: '#EBC957', sig: [.09, .30, 1.5], cre: '#FFF3CC', card: [1, .95, .82], c: '#F9D25E', k: [15.5, 27] },
  lyp: { s: 'Липа', n: 'Липовий мед', t: 'Бурштиновий, із легкою мʼятною ноткою. Той самий, який тримають до чаю.', p: 230, w: ['ЛИПА'], m: ['ЛИ', 'ПА'], pg: '#CFE05A', wc: '#B4CB34', sig: [.08, .50, 2.9], cre: '#F6E3A0', card: [1, .94, .78], c: '#EFB92E', k: [4.5, 9] },
  son: { s: 'Соняшник', n: 'Соняшниковий мед', t: 'Яскравий, із ледь помітною кислинкою. Густіє першим: за кілька тижнів уже тримає ложку.', p: 170, w: ['СОНЯХ'], m: ['СО', 'НЯХ'], pg: '#FFC21A', wc: '#F4A800', sig: [.05, .66, 4.6], cre: '#F9CC55', card: [1, .93, .78], c: '#F59A00', k: [.4, 1.5] },
  hrech: { s: 'Гречка', n: 'Гречаний мед', t: 'Темний і терпкий, пахне солодом. Його або люблять одразу, або не люблять зовсім.', p: 210, w: ['ГРЕЧКА'], m: ['ГРЕ', 'ЧКА'], pg: '#F27E63', wc: '#DD5C3E', sig: [.75, 2.5, 7], cre: '#B9784A', card: [1, .9, .74], c: '#5A1E08', l: 1, k: [1, 2.6] },
  lug: { s: 'Різнотравʼя', q: 'Трави', n: 'Мед із різнотравʼя', t: 'Усе, що цвіло навколо пасіки. Тому щороку смак інший.', p: 200, w: ['ТРАВИ'], m: ['ТРА', 'ВИ'], pg: '#8CC9EC', wc: '#63AFDB', sig: [.12, .75, 3.6], cre: '#EBC27A', card: [1, .92, .76], c: '#DB8218', k: [3, 5.6] }
};
const IDS = Object.keys(SORT), ROW = ['son', 'hrech', 'lug', 'lyp', 'akac'], INK = '#1f1204';
for (const k of IDS) { const s = SORT[k]; s.pl = lin(s.pg); s.wl = lin(s.wc); s.cr = lin(s.cre); }

/* ---------- стан ---------- */
const now0 = /[?&]s=(\w+)/.exec(location.search), st = { id: now0 && SORT[now0[1]] ? now0[1] : 'son', tri: ['son', 'lyp', 'hrech'], sel: 0, txt: '' };
const rot = Object.fromEntries(IDS.map(k => [k, .36])), brot = [.3, -.05, -.4], blend = [0, 1, 2].map(i => ({ sig: [...SORT[st.tri[i]].sig], cr: [...SORT[st.tri[i]].cr], up: 0, pg: [...SORT[st.tri[0]].pl], wl: [...SORT[st.tri[0]].wl] }));

/* ---------- кнопки-соти ---------- */
const comb = (el, on) => { IDS.forEach(k => { const b = document.createElement('button'), s = SORT[k]; b.type = 'button'; b.dataset.k = k; b.innerHTML = `<span class="a">${s.s}</span><span class="b">${s.q || s.s}</span>`; b.style.setProperty('--c', s.c); b.style.setProperty('--t', s.l ? '#ffe9c4' : INK); b.onclick = () => on(k); b.onpointerdown = e => e.stopPropagation(); el.append(b); }); };
const press = (el, k) => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === String(k)));
comb($('pick'), k => pour(k)); comb($('pick2'), k => { st.tri[st.sel] = k; spin(st.sel); box(); });
[0, 1, 2].forEach(i => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = i; b.innerHTML = '<span></span><output></output>'; b.onclick = () => { st.sel = i; box(); }; $('slots').append(b); });
function box() {
  press($('slots'), st.sel); press($('pick2'), st.tri[st.sel]); let t = 0;
  $('slots').querySelectorAll('button').forEach((b, i) => { const s = SORT[st.tri[i]]; t += s.p; b.firstChild.textContent = s.s; b.lastChild.textContent = s.p + ' грн'; });
  $('tot').textContent = t + ' грн'; $('done').textContent = ''; atlasKey = ''; kick();
}
$('txt').oninput = e => { st.txt = e.target.value.trim(); $('done').textContent = ''; atlasKey = ''; kick(); };
$('panel').onsubmit = e => { e.preventDefault(); document.activeElement?.blur?.(); const t = st.tri.map(k => SORT[k].s.toLowerCase()).join(', '); $('done').textContent = `Трійка готова: ${t}${st.txt ? `, з написом «${st.txt}»` : ''}. Це концепт: на справжньому сайті заявка прийде в Telegram.`; };
const spins = [0, 0, 0]; const spin = i => { if (!calm) spins[i] = Math.PI * 2; };

/* ---------- квіти й бджоли ---------- */
const FL = { akac: ['akac', 'akac', 'akac', 'akac'], lyp: ['lyp', 'lyp2', 'lyp', 'lyp2'], son: ['son', 'son', 'son', 'son'], hrech: ['hrech', 'hrech', 'hrech', 'hrech'], lug: ['vol', 'vol', 'hrech', 'vol'] };
// x, y у частках екрана, розмір у меншій стороні, поворот, глибина, розмиття
const PLACE = { wide: [[.985, .20, .52, -20, 1.9, 5], [.155, .30, .27, 14, 1.15, 0], [.755, .245, .20, 38, .8, 0], [.30, .635, .105, -30, .45, 1.2]], tall: [[1.0, .155, .56, -18, 1.9, 4], [.07, .25, .36, 14, 1.15, 0], [.93, .435, .27, 40, .8, 0], [.12, .47, .15, -30, .45, .8]] };
const BEE = [{ f: 'bdzhola', dir: 1, w: .15, x: .58, y: .20, ax: .065, ay: .05, v: .55 }, { f: 'bdzhola2', dir: -1, w: .105, x: .29, y: .42, ax: .05, ay: .08, v: .42 }, { f: 'bdzhola3', dir: -1, w: .085, x: .72, y: .50, ax: .06, ay: .05, v: .68 }], TB = [[.60, .15], [.14, .40], [.86, .56]];
const fly = $('fly'), mk = s => { const d = document.createElement('div'), i = new Image(); i.alt = ''; i.decoding = 'async'; i.onload = () => { d.style.opacity = ''; }; i.onerror = () => { d.style.opacity = 0; if (!i.again) { i.again = 1; const q = i.src; setTimeout(() => { i.src = ''; i.src = q; }, 900); } }; if (s) i.src = `f/${s}.webp`; d.append(i); fly.append(d); return { d, i }; };
const petals = [0, 1, 2, 3].map(() => mk()), bees = BEE.map(b => Object.assign(mk(b.f), b, { fx: b.dir, px: 0, py: 0, ox: 0, oy: 0 }));

/* ---------- текстури: слово на стіні, етикетки ---------- */
const wc = document.createElement('canvas'), ac = document.createElement('canvas'); let wordKey = '', atlasKey = '', wordAsp = .34;
const BIG = '"Climate Crisis", "Arial Black", sans-serif', TXT = '"Commissioner", system-ui, sans-serif';
function drawWord(rows, asp, tight) { if (!G) return;
  const w = wc.width = lite ? 1024 : 2048, h = wc.height = Math.round(w * asp), x = wc.getContext('2d'), n = rows.length, gap = h * .035, foot = h * .09, rh = (h - foot - gap * (n - 1) - 6) / n; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = `300px ${BIG}`;
  const cap = x.measureText('Н').actualBoundingBoxAscent; rows.forEach((r, i) => { const m = x.measureText(r), a = -m.actualBoundingBoxLeft, b = m.actualBoundingBoxRight, sy = rh / cap; let sx = (w - 12) / (b - a); if (tight) sx = Math.min(sx, sy * tight); x.setTransform(sx, 0, 0, sy, w / 2 - sx * (a + b) / 2, 3 + rh * (i + 1) + gap * i); x.fillText(r, 0, 0); }); x.setTransform(1, 0, 0, 1, 0, 0); G.word(wc);
}
function drawAtlas(list) { if (!G) return; // пʼять етикеток поруч
  const W = 360, H = 520; ac.width = W * 5; ac.height = H; const x = ac.getContext('2d');
  list.forEach(([k, t], i) => { const s = SORT[k], fit = (str, w, h, y) => { x.font = `200px ${BIG}`; const m = x.measureText(str), a = -m.actualBoundingBoxLeft, b = m.actualBoundingBoxRight, c = x.measureText('Н').actualBoundingBoxAscent, sy = h / c, sx = Math.min(w / (b - a), sy * 1.25); x.save(); x.translate(W / 2 - sx * (a + b) / 2, y); x.scale(sx, sy); x.fillText(str, 0, 0); x.restore(); };
    x.save(); x.beginPath(); x.rect(i * W, 0, W, H); x.clip(); x.translate(i * W, 0); x.fillStyle = '#FFF8E6'; x.fillRect(0, 0, W, H);
    x.fillStyle = s.pg; for (const q of [-1, 1]) { x.beginPath(); x.ellipse(W / 2 + q * 82, 108, 96, 46, q * -.62, 0, 7); x.fill(); } // крила: «Ж» — це бджола
    x.fillStyle = INK; fit('Ж', 250, 176, 262); fit(s.w[0], 304, 62, 356); x.textAlign = 'center'; const line = t || 'мед із пасіки'; let z = 46; do x.font = `700 ${z}px ${TXT}`; while (x.measureText(line).width > 312 && --z > 20); x.fillText(line, W / 2, 422); x.font = `400 36px ${TXT}`; x.fillText('500 г', W / 2, 482); x.restore(); });
  G.label(ac);
}

/* ---------- сцена ---------- */
const cv = $('c'); let G = null, W = 1, H = 1, SH = 1, asp = 1, tall = false, lite = false, M = {}, qm = 1, dirty = true, shown = 0, sharp = false, nLast = 0; const lit = {};
const wantGL = !/nogl/.test(location.search);
const mat = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; }, LIGHT = (() => { const v = [.55, -1, .62], n = Math.hypot(...v); return v.map(t => t / n); })();
function measure() {
  W = innerWidth; H = cv.clientHeight || innerHeight; SH = $('hero').clientHeight; asp = W / H; const pl = $('plate').offsetHeight; root.style.setProperty('--pl', pl + 'px'); const say = $('say'); root.style.setProperty('--sayh', say.offsetHeight + 'px');
  tall = matchMedia('(max-width: 900px), (max-aspect-ratio: 1/1)').matches && !matchMedia('(min-aspect-ratio: 1/1) and (max-height: 560px)').matches; const o = i => $(i).offsetTop, cap = document.querySelector('.cap');
  M = { pl, rT: o('rik'), rH: $('rik').offsetHeight, fT: o('film'), bT: o('box'), bH: $('box').offsetHeight, qT: o('faq'), panel: $('panel').offsetWidth, vh: document.querySelector('#rik .stick').clientHeight, capTop: SH - cap.offsetHeight - 24, pickTop: $('pick').offsetTop, sayTop: say.offsetTop };
  const ps = PLACE[tall ? 'tall' : 'wide'], u = Math.min(W, SH) * (tall ? 1 : .92); petals.forEach((p, i) => { const [, , z, , , bl] = ps[i]; p.s = z * u; p.d.style.width = p.d.style.height = p.s + 'px'; p.i.style.filter = bl ? `blur(${bl}px)` : ''; }); bees.forEach(b => { b.s = b.w * u * (tall ? 1.35 : 1); b.d.style.width = b.d.style.height = b.s + 'px'; }); rects(); wordKey = ''; kick();
}
const kick = () => { dirty = true; sharp = false; };
let sy = scrollY, px = 0, py = 0, tx = 0, ty = 0, intro = still || calm || scrollY > 200 ? 1 : 0, jarIn = intro, t0 = 0; const born = performance.now();

// кадрувати так, щоб предмет заввишки h і завширшки w став у прямокутник екрана
const frame = (D, w, h, x0, x1, y0, y1) => ({ f: Math.min((x1 - x0) * 2 / H * D / w, (y1 - y0) * 2 / H * D / h), off: [((x0 + x1) - W) / H, 1 - (y0 + y1) / H] });
// прямокутник екрана — у місце на стіні
const basis = (c, t) => { let w = [t[0] - c[0], t[1] - c[1], t[2] - c[2]]; const l = Math.hypot(...w); w = w.map(v => v / l); const u = [-w[2], 0, w[0]], ul = Math.hypot(u[0], u[2]); u[0] /= ul; u[2] /= ul; return [w, u, [-u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1]]]; };
const onWall = (P, x0, x1, y0, y1) => { const [w, u, v] = basis(P.cam, P.tgt), at = (x, y) => { const nx = (x * 2 - W) / H - P.off[0], ny = 1 - y * 2 / H - P.off[1], d = [0, 1, 2].map(i => w[i] * P.f + u[i] * nx + v[i] * ny), k = (P.wall - P.cam[2]) / d[2]; return [P.cam[0] + d[0] * k, P.cam[1] + d[1] * k]; }; const m = (y0 + y1) / 2, a = at(x0, m), b = at(x1, m), c = at((x0 + x1) / 2, y0), e = at((x0 + x1) / 2, y1); return [(a[0] + b[0]) / 2, (c[1] + e[1]) / 2, (b[0] - a[0]) / 2, (c[1] - e[1]) / 2]; };
function poses() {
  const cam = [tx * .32, 1.75 + ty * .16, 6.6], top = M.pl + 62;
  const A = tall ? frame(6.6, 2.75, 2.95, 0, W, top, M.pickTop) : frame(6.6, 2.7, 3.12, 0, W, M.pl + H * .06, SH * .985);
  const D = tall ? 9.4 : 9.6, B = tall ? frame(D, 3.95, 4.3, 0, W, M.pl + 100, M.capTop + 6) : frame(D, 8.35, 3.1, W * .03, W * .97, M.pl + H * .12, M.capTop + H * .03);
  return { A: { cam, tgt: [0, 1.02, 0], wall: -1.6, ...A }, B: { cam: [tx * .3, tall ? 4.1 : 2.35, D], tgt: [0, tall ? .55 : .82, tall ? -.35 : 0], wall: tall ? -3.4 : -2.3, ...B } };
}
function rects() { // де стоїть слово: раз на розмір екрана
  const a = tx, b = ty; tx = ty = 0; const { A, B } = poses(), C = boxPose(), g = W * .022, t = M.pl + (tall ? 62 : 14); tx = a; ty = b; const R = (P, x0, x1, y0, y1) => Object.assign(onWall(P, x0, x1, y0, y1), { a: (y1 - y0) / (x1 - x0) });
  M.wA = tall ? R(A, g, W - g, t, Math.min(M.pickTop - 8, t + W * 1.15)) : R(A, g, W - g, t, t + Math.min(H * .60, W * .42)); M.wB = tall ? R(B, W * .05, W * .95, M.pl + 52, M.pl + 52 + Math.min(W * .62, (M.capTop - M.pl) * .5)) : R(B, W * .16, W * .84, M.pl + 58, M.pl + 58 + H * .5);
  M.wC = tall ? R(C, g, W - g, M.pl + 14, M.pl + 14 + SH * .21) : R(C, g, W - M.panel * 1.2, M.pl + 26, M.pl + 26 + H * .42);
}
function boxPose() {
  const D = 8.2, c = tall ? frame(D, 5.75, 2.8, 0, W, M.pl + SH * .07, SH * .45) : frame(D, 5.95, 3.5, 0, W - M.panel * 1.1, M.pl + SH * .1, SH * .97);
  return { cam: [tx * .25, 2.05, D], tgt: [0, .95, 0], wall: -1.9, ...c };
}
const SLOT = i => tall ? [[-1.22, -1.25], [0, -1.45], [1.22, -1.25], [-.68, .55], [.68, .55]][i] : [(i - 2) * 1.68, i % 2 ? -.35 : .1];
const MONTHS = [[0, 'Свіжий мед увесь рідкий і прозорий.'], [1, 'Соняшник загус першим, за кілька тижнів.'], [2, 'Гречка взялася дрібним зерном.'], [4, 'Різнотравʼя щороку поводиться інакше: у ньому інші квіти.'], [6, 'Липа біліє знизу вгору.'], [9, 'Густий мед не зіпсований. Це та сама банка, тільки пізніше.'], [13, 'Минув рік. Рідкою лишилася тільки акація.']];
const mword = n => n % 10 === 1 && n !== 11 ? 'місяць' : n % 10 > 1 && n % 10 < 5 && (n < 11 || n > 14) ? 'місяці' : 'місяців';
const SEASON = [[0, '#FFC21A', '#F4A800'], [3, '#F6903D', '#DE6F1C'], [6, '#9CCFEA', '#74B7DC'], [8.5, '#9CCFEA', '#74B7DC'], [10.5, '#BFDC5E', '#A3C63A'], [12, '#FFD23F', '#F2B300'], [15, '#FFB62E', '#F19700']].map(a => [a[0], lin(a[1]), lin(a[2])]);
const season = m => { let i = 0; while (i < SEASON.length - 2 && m > SEASON[i + 1][0]) i++; const a = SEASON[i], b = SEASON[i + 1], t = sst(a[0], b[0], m); return [mixc(a[1], b[1], t), mixc(a[2], b[2], t, hue(a[1], b[1]))]; };
const cryst = c => c <= 0 ? [0, 3] : [sst(0, .12, c), mix(-.15, 2.35, c)];
const tags = Object.fromEntries(ROW.map(k => { const e = document.createElement('span'); e.innerHTML = `<b>${SORT[k].s}</b><i></i>`; $('tags').append(e); return [k, e]; }));
const set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
let S = null, mode = '';
function scene() {
  const t1 = sst(.12, .98, sy / SH), p = cl((sy - M.rT) / Math.max(1, M.rH - M.vh)), fp = cl((sy - (M.fT - SH * .55)) / (SH * 1.15)), inBox = fp >= 1;
  const mon = cl(p / .82) * 15, heat = sst(.86, .99, p); let P, jars, key, pg, wl, wa = 1, sun;
  if (inBox) {
    P = boxPose(); mode = 'box'; /* на телефоні банки їдуть разом із розділом */ if (tall) P.off = [P.off[0], P.off[1] + cl((scrollY - M.bT) / H, -1.1, 1.6) * 2]; const rows = st.txt ? (/\s/.test(st.txt) && st.txt.length > 6 ? (() => { const a = st.txt.split(/\s+/); let i = 1; while (i < a.length - 1 && a.slice(0, i).join(' ').length < st.txt.length / 2 - 1) i++; return [a.slice(0, i).join(' '), a.slice(i).join(' ')]; })() : [st.txt]) : ['ТРІЙКА']; key = rows.join('|').toUpperCase();
    jars = [0, 1, 2].map(i => { const b = blend[i], on = b.up; return { id: 'b' + i, pos: [(i - 1) * 1.72, on * .10, mix(-.12, .42, on), .92], m: mat(brot[i] + spins[i]), k: [0, 3, i, i], sig: b.sig, cre: b.cr, bub: [.28, 1.3, .12, .06] }; }); pg = blend[0].pg; wl = blend[0].wl; sun = [-.6, 2.3, 1.7]; P.r = M.wC; if (wordKey !== 'b' + key) { drawWord(key.split('|'), P.r.a, 1.7); wordKey = 'b' + key; }
    const ak = 'b' + st.tri + st.txt; if (atlasKey !== ak) { drawAtlas(st.tri.map(k => [k, st.txt])); atlasKey = ak; }
  } else {
    const { A, B } = poses(), s = SORT[st.id], se = season(mon); P = { cam: mixv(A.cam, B.cam, t1), tgt: mixv(A.tgt, B.tgt, t1), f: mix(A.f, B.f, t1), off: mixv(A.off, B.off, t1), wall: mix(A.wall, B.wall, t1) }; mode = t1 > .5 ? 'rik' : 'hero'; P.r = t1 > .5 ? M.wB : M.wA;
    pg = mixc(s.pl, se[0], t1); wl = mixc(s.wl, se[1], t1, hue(s.pl, se[0])); wa = t1 > .5 ? sst(.55, .95, t1) : 1 - sst(.0, .42, t1); sun = [mix(-.2, -1.2 + mon * .16, t1), 2.3, 1.6];
    const list = t1 < .002 ? [st.id] : IDS, home = ROW.indexOf(st.id);
    jars = list.map(k => { const i = ROW.indexOf(k), sl = SLOT(i), c = cl((mon - SORT[k].k[0]) / (SORT[k].k[1] - SORT[k].k[0])) * (1 - heat), me = k === st.id, a = me ? [0, 0, 0] : [(i - home) * 5 + Math.sign(i - home) * 3, 0, .3]; const e = me ? t1 : sst(.0, 1, t1 * 1.1 - .05), sc = tall ? .66 : .78; const cr = cryst(c); return { id: k, pos: [mix(a[0], sl[0], e), 0, mix(a[2], sl[1], e), mix(1, sc, t1)], m: mat(rot[k] + (me ? (1 - jarIn) * (1 - jarIn) * -2.6 : 0) + t1 * (me ? -.3 : (i - 2) * -.16)), k: [cr[0], cr[1], IDS.indexOf(k), t1 < .002 ? 0 : IDS.indexOf(k)], c, sig: SORT[k].sig, cre: SORT[k].cr, bub: [.3 - i * .1, 1.35 - (i % 3) * .3, .1, .05 + (i % 2) * .02] }; });
    if (t1 > .5) { const n = Math.round(mon), w = 'n' + n; if (wordKey !== w) { drawWord([String(n)], P.r.a, 1.25); wordKey = w; } } else { const w = 'h' + st.id; if (wordKey !== w) { drawWord(tall ? s.m : s.w, P.r.a); wordKey = w; } }
    if (atlasKey !== 'a') { drawAtlas(IDS.map(k => [k, ''])); atlasKey = 'a'; }
  }
  jars.sort((a, b) => b.pos[2] - a.pos[2]);
  S = { jars, light: LIGHT, off: P.off, cam: P.cam, tgt: P.tgt, f: P.f, wall: P.wall, wa, page: pg, wordc: wl, card: SORT[inBox ? st.tri[st.sel] : st.id].card, wr: P.r, lid: lin('#FFF6E2'), sun, wt: wc.width, mon, heat, t1, p, fp, inBox };
}
const proj = (x, y, z) => { const { cam: c, tgt: t, f, off } = S, [w, u, v] = basis(c, t), d = [x - c[0], y - c[1], z - c[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], q = dot(d, w), nx = dot(d, u) * f / q + off[0], ny = dot(d, v) * f / q + off[1]; return [W / 2 + nx * H / 2, H / 2 - ny * H / 2]; };

function size(q) { const w = Math.round(W * q), h = Math.round(H * q); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
let sig = '', bad = 0, good = 0, up = 0, qTop = 1, last = 0, moved = 0;
function paint(now) {
  if (!G || (S.fp >= 1 && sy > M.fT - 10 && sy < M.fT + SH * .25) || sy > M.qT + 40) return;
  const g = [...S.cam, S.f, ...S.off, S.wa, ...S.page, ...S.wr, S.sun[0], ...S.jars.flatMap(j => [...j.pos, j.m[0], j.m[2], j.k[0], j.k[1], ...j.sig])].map(v => v.toFixed(4)).join() + wordKey + atlasKey;
  if (g !== sig) { sig = g; dirty = true; sharp = false; moved = now; }
  if (nLast !== S.jars.length) { nLast = S.jars.length; for (const k in lit) delete lit[k]; }
  const need = []; S.jars.forEach((j, i) => { const v = [j.m[0].toFixed(3), j.m[2].toFixed(3), j.k[0].toFixed(2), j.k[1].toFixed(2), j.pos[1].toFixed(2), j.sig[1].toFixed(2), j.k[3]].join(); if (lit[j.id] !== v) need.push([i, j.id, v]); });
  const miss = need.filter(n => !lit[n[1]]), todo = [...miss, ...need.filter(n => lit[n[1]]).slice(0, lite ? 1 : 2)]; if (todo.length) { G.light(S, todo.map(t => t[0])); todo.forEach(t => lit[t[1]] = t[2]); dirty = true; sharp = false; }
  if (dirty) { size(qm); G.draw(S, 1); dirty = false; if (!shown) { shown = 1; cv.style.opacity = 1; $('ph').hidden = true; } const dt = now - last; if (dt > 0 && dt < 120) { if (dt > 23) { bad++; good = 0; } else { bad = Math.max(0, bad - .3); good++; } if (bad > 6 && qm > .5) { qm = Math.max(.5, qm * .85); bad = 0; if (up && now - up < 1500) qTop = qm; } else if (good > 100 && qm < qTop - .01) { qm = Math.min(qTop, qm * 1.1); good = 0; up = now; } } }
  else if (!sharp && now - moved > 160) { const q = Math.min(devicePixelRatio || 1, lite ? 1.75 : 2); size(q); G.draw(S, q > 1.4 ? 2 : 4); sharp = true; }
  last = now;
}

/* ---------- текст, що залежить від прокрутки ---------- */
const cap = document.querySelector('.cap'), fade = document.querySelectorAll('#hero > .say, #hero > .comb, #hero > .top');
function words() {
  if (mode === 'rik' && sy < M.fT + SH) {
    const n = Math.round(S.mon); set($('rM'), S.heat > .02 ? 'банка постояла в теплі' : n ? `${n} ${mword(n)} у банці` : 'щойно відкачали'); let t = ''; for (const [m, s] of MONTHS) if (S.mon >= m - .4) t = s; if (S.heat > .02) t = 'Поставте банку в теплу воду, до 40 градусів, і мед знову потече.'; set($('rT'), t);
  }
  const gone = 1 - sst(.06, .34, sy / SH); if (words.g !== gone) { words.g = gone; for (const e of fade) { e.style.opacity = gone; e.style.visibility = gone ? '' : 'hidden'; } }
  const show = sst(.8, 1, S.t1) * (1 - sst(.02, .30, (sy - (M.fT - SH)) / SH)); if (words.s !== show) { words.s = show; for (const e of [$('tags'), $('rM'), cap]) e.style.opacity = show; } if (show) for (const j of S.jars) { const e = tags[j.id]; if (!e) continue; const back = tall && j.pos[2] < 0, a = back ? proj(j.pos[0], 2.2 * j.pos[3], j.pos[2]) : proj(j.pos[0], 0, j.pos[2] + .9 * j.pos[3]); e.style.transform = `translate(${a[0].toFixed(1)}px, ${(a[1] + (back ? W < 350 ? j.id === 'hrech' ? -56 : -30 : -54 : 6)).toFixed(1)}px) translateX(-50%)`; set(e.lastChild, j.c > .97 ? 'густий' : j.c > .04 ? 'густіє' : 'рідкий'); }
  if (S.fp > 0 !== words.v && !calm) { words.v = S.fp > 0; if (words.v) { if (vA.src) vA.play().catch(() => {}); } else if (vA.src) { vA.pause(); vA.currentTime = 0; } } // сота завжди відкривається на стільниках
  const hx = $('hex'); if (root.classList.contains('js') && !calm) { const r = S.fp ** 1.7 * Math.hypot(W, SH) * .66, cx = W / 2, cy = SH / 2, k = .866 * r; if (S.fp >= 1) hx.style.clipPath = 'none'; else hx.style.clipPath = `polygon(${[[0, -r], [k, -r / 2], [k, r / 2], [0, r], [-k, r / 2], [-k, -r / 2]].map(a => `${(cx + a[0]).toFixed(1)}px ${(cy + a[1]).toFixed(1)}px`).join()})`; } else hx.style.clipPath = 'none';
  const ft = calm || still ? 1 : sst(.86, 1, S.fp); if (words.f !== ft) { words.f = ft; const e = $('filmT').style; hx.style.setProperty('--g', ft); e.opacity = ft; e.transform = `translateY(${((1 - ft) * 40).toFixed(1)}px)`; }
  const c = css(S.page); if (words.c !== c) { words.c = c; root.style.setProperty('--page', c); }
}

/* ---------- політ ---------- */
function flight(now) {
  const t = now / 1000, ps = PLACE[tall ? 'tall' : 'wide'], out = cl(sy / SH, 0, 1.4), vis = out < 1.3, still_ = calm || still;
  petals.forEach((p, i) => { p.d.style.visibility = vis ? '' : 'hidden'; if (!vis) return; const [x, y, , r, z] = ps[i], q = out * out * 1.1 + out * z * .3, b = still_ ? 0 : 1, a = 1 - (1 - intro) ** 3; const X = x * W + (x < .5 ? -1 : 1) * q * W * .62 - tx * z * 22 + Math.sin(t * .5 + i * 2) * 5 * z * b + (1 - a) * (x - .5) * W * .5, Y = (tall ? y * SH : i === 0 ? Math.max(y * SH, M.pl + 62 + p.s * .2) : i === 3 ? Math.min(y * SH, M.sayTop - p.s * .6) : y * SH) + (y - .75) * q * SH * .7 - ty * z * 14 + Math.sin(t * .62 + i * 1.7) * 7 * z * b; p.d.style.transform = `translate3d(${(X - p.s / 2).toFixed(1)}px, ${(Y - p.s / 2).toFixed(1)}px, 0) rotate(${(r + Math.sin(t * .4 + i) * 4 * b + q * 30 * (i % 2 ? 1 : -1)).toFixed(2)}deg) scale(${(1 + q * .55).toFixed(3)})`; });
  const hide = sy > M.fT - SH * .1; bees.forEach((b, i) => { b.d.style.visibility = hide ? 'hidden' : ''; if (hide) return; const T = still_ ? i * 2.1 : t * b.v + i * 2.1, k = out > .5 ? 1 : 0, g = sst(.3, 1, out), h = tall ? TB[i] : [b.x, b.y], bx = mix(h[0], [.80, .16, .52][i], g), by = mix(h[1], [.20, .24, .13][i], g); let X = (bx + Math.sin(T) * b.ax + Math.sin(T * 2.3 + 1) * b.ax * .3) * W, Y = (by + Math.cos(T * 1.3) * b.ay + Math.sin(T * 3.1) * b.ay * .25) * SH;
    const dx = X - mx, dy = Y - my, r = Math.hypot(dx, dy), R = 130; const push = r < R && !still_ ? (R - r) * 1.3 : 0; b.ox = mix(b.ox, push * dx / (r || 1), .12); b.oy = mix(b.oy, push * dy / (r || 1), .12); X += b.ox; Y += b.oy; const vx = X - b.px; b.px = X; if (Math.abs(vx) > .3 && Math.abs(vx) < 60) b.to = Math.sign(vx) * b.dir; b.fx = mix(b.fx, b.to || 1, .22); const j = still_ ? 0 : 1; b.d.style.transform = `translate3d(${(X - b.s / 2 + Math.sin(now * .09 + i) * 1.1 * j).toFixed(1)}px, ${(Y - b.s / 2 + Math.cos(now * .11 + i) * 1.3 * j).toFixed(1)}px, 0) scaleX(${(Math.abs(b.fx) < .3 ? .3 * Math.sign(b.fx || 1) : b.fx).toFixed(3)}) rotate(${(Math.sin(T * 1.7) * 7).toFixed(1)}deg) scale(${mix(1, tall ? .6 : .72, sst(.3, 1, out)).toFixed(3)})`; });
}

/* ---------- мед заливає екран ---------- */
const flood = (() => {
  const el = $('flood'), gl = wantGL && el.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `precision highp float;
uniform vec2 R; uniform float T, Z; uniform vec3 A, B;
float h(float n) { return fract(sin(n * 127.1 + Z) * 43758.5453); }
float smin(float a, float b, float k) { float q = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, q) - k * q * (1. - q); }
float map(vec2 p) { float w = R.x / R.y, F = min(T, 1.) * 1.75 - .42, d = p.y - F - .035 * sin(p.x * 5. + Z) - .02 * sin(p.x * 11.);
  float U = max(T - 1., 0.) * 2.05 - .55, u = U - p.y + .03 * sin(p.x * 6. + Z * 2.);
  float m = min(1., w * .75);
  for (int i = 0; i < 9; i++) { float f = float(i), c = (f + .5 + .9 * (h(f) - .5)) / 9. * w, z = h(f + 20.), r = (.010 + .046 * z * z) * m, L = F + (.03 + .10 * h(f + 40.) + .34 * z * h(f + 41.)) * min(T * 1.6, 1.);
    vec2 q = p - vec2(c + .004 * sin(p.y * 9. + f * 2.), min(p.y, L)); d = smin(d, length(q) - r * (1. + .38 * smoothstep(.13 * m, 0., abs(p.y - L + r * .4))), .075 * m);
    float c2 = (f + .1 + .8 * h(f + 60.)) / 9. * w, L2 = U - (.10 + .42 * h(f + 80.)); q = p - vec2(c2 + .006 * sin(p.y * 14. + f), max(p.y, L2)); u = smin(u, length(q) - max(r, .014 * m) * mix(.12, .75, smoothstep(L2, U, p.y)), .05); }
  return max(d, u); }
float hh(vec2 p) { float e = clamp(-map(p) / .062, 0., 1.); e = 1. - e; return sqrt(1. - e * e); }
void main() { vec2 p = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y) / R.y; float d = map(p); if (d > .03) { gl_FragColor = vec4(0.); return; }
  float s = .22 * smoothstep(.03, -.004, map(p - vec2(-.004, .012))); if (d > 0.) { gl_FragColor = vec4(A * .1 * s, s); return; }
  vec2 e = vec2(.004, 0.); float a = hh(p); vec2 g = vec2(hh(p + e.xy) - hh(p - e.xy), hh(p + e.yx) - hh(p - e.yx)) / .008 * .05; float fl = p.y - T * .9; g += .10 * vec2(cos(p.x * 9. + sin(fl * 5.) * 1.4), .5 * sin(fl * 7. + p.x * 4.));
  vec3 n = normalize(vec3(-g, 1.)), r = reflect(vec3(0., 0., -1.), n); float th = smoothstep(.0, .22, -d); vec3 c = mix(B, A, clamp(a * .55 + th * .42 + .10 * sin(p.x * 3. + fl * 4.), 0., 1.)); c += B * .9 * pow(max(n.y, 0.), 1.5) * (1. - a * .5);
  float w1 = smoothstep(.17, .05, abs(r.x + .50)) * smoothstep(.75, .35, abs(r.y + .15)), rim = smoothstep(.25, .9, r.x) * .16; float al = smoothstep(0., .10, a) * mix(.84, 1., smoothstep(.01, .10, -d));
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); vec3 o = c * al + vec3(1., .98, .92) * (w1 * .62 + rim) * al * smoothstep(.12, .5, a); gl_FragColor = vec4(min(o, 1.), al); }`)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); const par = gl.getExtension('KHR_parallel_shader_compile'); let u = null;
  const init = () => { gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); u = Object.fromEntries(['R', 'T', 'Z', 'A', 'B'].map(k => [k, gl.getUniformLocation(p, k)])); };
  return { get ready() { return !!u; }, on(k) { const q = lite ? .75 : 1, s = SORT[k]; el.width = W * q; el.height = H * q; gl.viewport(0, 0, el.width, el.height); gl.uniform2f(u.R, el.width, el.height); gl.uniform1f(u.Z, Math.random() * 6); const card = [1.25, 1.15, .9]; gl.uniform3fv(u.A, s.sig.map((v, i) => Math.exp(-v * 1.7) * card[i] * .9)); gl.uniform3fv(u.B, s.sig.map((v, i) => Math.exp(-v * .75) * card[i])); el.style.display = 'block'; }, at(t) { gl.uniform1f(u.T, t); gl.drawArrays(gl.TRIANGLES, 0, 3); }, off() { el.style.display = 'none'; }, warm() { if (par && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) return setTimeout(() => this.warm(), 120); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return; init(); el.width = el.height = 8; gl.viewport(0, 0, 8, 8); gl.uniform2f(u.R, 8, 8); this.at(.5); } };
})();
let busy = false, next = null, pours = 0; // хвиля меду щоразу коротша: перша для краси, далі вже заважала б
function apply(k) {
  st.id = k; const s = SORT[k]; press($('pick'), k); set($('sN'), s.n); set($('sT'), s.t); set($('sP'), s.p + ' грн'); rot[k] = .36; petals.forEach((p, i) => p.i.src = `f/${FL[k][i]}.webp`); const tc = document.querySelector('[name=theme-color]'); tc.content = s.pg; if (root.classList.contains('nogl')) { root.style.setProperty('--page', s.pg); poster(); } root.style.setProperty('--sayh', $('say').offsetHeight + 'px'); M.pickTop = $('pick').offsetTop; kick();
}
function pour(k) {
  press($('pick'), k); if (k === st.id && !busy) return; if (busy) { next = k; return; } if (!flood?.ready || calm || still) return apply(k); busy = true; flood.on(k); const a = performance.now(), z = Math.max(.36, .74 ** pours++); let done = false;
  const f = n => { const e = (n - a) / z, D = 760, U = 900; if (e < D) flood.at(.02 + .98 * (e / D) ** 1.35); else { if (!done) { done = true; if (next && next !== k) { k = next; } next = null; apply(k); } flood.at(1 + cl((e - D - 70) / U) ** 1.25); if (e > D + 70 + U) { flood.off(); busy = false; if (next && next !== st.id) { const q = next; next = null; pour(q); } return; } } requestAnimationFrame(f); }; requestAnimationFrame(f);
}

/* ---------- рука ---------- */
let mx = -999, my = -999, drag = null, vel = 0, vWho = null;
const who = x => { if (!S?.inBox) return st.id; let b = 0, d = 1e9; S.jars.forEach(j => { const a = proj(j.pos[0], 1, j.pos[2]), q = Math.abs(a[0] - x); if (q < d) { d = q; b = +j.id[1]; } }); return b; };
const turn = (w, d) => { if (typeof w === 'number') brot[w] += d; else rot[w] += d; };
for (const id of ['hero', 'box']) { const e = $(id); e.addEventListener('pointerdown', v => { if (v.target.closest('a, button, input, label, .panel') || v.button) return; if (id === 'box' && !S?.inBox) return; drag = { x: v.clientX, x0: v.clientX, y0: v.clientY, w: who(v.clientX) }; vel = 0; e.setPointerCapture?.(v.pointerId); });
  e.addEventListener('pointermove', v => { if (!drag) return; const d = (v.clientX - drag.x) * .0085; drag.x = v.clientX; turn(drag.w, d); vel = mix(vel, d, .55); vWho = drag.w; drag.t = v.timeStamp; }); const up = v => { if (!drag) return; if (v.timeStamp - (drag.t || 0) > 90) vel = 0; if (id === 'box' && v.type === 'pointerup' && Math.hypot(v.clientX - drag.x0, v.clientY - drag.y0) < 8) { st.sel = drag.w; box(); } drag = null; }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); }
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; if (e.pointerType === 'mouse') { px = e.clientX / W * 2 - 1; py = e.clientY / H * 2 - 1; } }, { passive: true });
addEventListener('pointerout', e => { if (!e.relatedTarget) mx = my = -999; }, { passive: true });

/* ---------- кадр ---------- */
let raf = 0; const alive = () => sy < M.qT + 60 || scrollY < M.qT + 60;
function tick(now) {
  raf = 0; const dt = Math.min(50, now - (tick.l || now)); tick.l = now; const k = 1 - Math.exp(-dt / 70); const jump = Math.abs(scrollY - sy) > SH * 1.6; sy = calm || still || jump ? scrollY : Math.abs(scrollY - sy) < .3 ? scrollY : mix(sy, scrollY, k);
  if (!calm) { tx = Math.abs(px - tx) < .002 ? px : mix(tx, px, k * .5); ty = Math.abs(py - ty) < .002 ? py : mix(ty, py, k * .5); }
  if (intro < 1) intro = cl((now - born) / 1500); if (jarIn < 1 && t0) jarIn = cl((now - t0) / 1700); if (!drag && Math.abs(vel) > .0004) { turn(vWho, vel * dt / 16.7); vel *= Math.exp(-dt / 330); }
  for (let i = 0; i < 3; i++) { spins[i] = spins[i] > .004 ? spins[i] * Math.exp(-dt / 190) : 0; const b = blend[i], s = SORT[st.tri[i]], q = calm ? 1 : 1 - Math.exp(-dt / 160), to = (a, c) => a.forEach((v, n) => a[n] = Math.abs(c[n] - v) < .0015 ? c[n] : mix(v, c[n], q)); to(b.sig, s.sig); to(b.cr, s.cr); const u = +(i === st.sel); b.up = Math.abs(u - b.up) < .003 ? u : mix(b.up, u, q); if (!i) { const g = SORT[st.tri[st.sel]], n = (a, c) => a.every((v, i) => Math.abs(v - c[i]) < .004) ? [...c] : mixc(a, c, q, h), h = hue(b.pg, g.pl); b.pg = n(b.pg, g.pl); b.wl = n(b.wl, g.wl); } }
  scene(); words(); flight(now); paint(now); if (alive()) raf = requestAnimationFrame(tick);
}
const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
addEventListener('scroll', wake, { passive: true }); let rt = 0, rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw && 'ontouchstart' in window && Math.abs(cv.clientHeight - H) < 2) return; rw = innerWidth; clearTimeout(rt); rt = setTimeout(() => { measure(); wake(); }, 60); });
document.addEventListener('visibilitychange', () => { tick.l = 0; if (!document.hidden) wake(); });

/* ---------- відео ---------- */
const vA = $('vA'), nar = innerWidth < 700 && innerHeight > innerWidth; if (nar) vA.poster = 'v/a-m.jpg'; const io = new IntersectionObserver(l => l.forEach(({ target: v, isIntersecting: on }) => { if (on && !calm) { if (!v.src) { v.preload = 'auto'; v.src = nar ? 'v/a-m.mp4' : 'v/a.mp4'; } if (v !== vA || S?.fp > 0) v.play().catch(() => {}); } else v.pause(); }), { rootMargin: '30% 0px' }); io.observe(vA); io.observe($('vB'));

/* ---------- старт ---------- */
lite = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const poster = () => { $('ph').src = `f/p-${st.id}${innerWidth < innerHeight ? '-m' : ''}.jpg`; }; poster();
apply(st.id); press($('pick2'), st.tri[0]); measure(); wake();

const start = async () => {
  try { G = wantGL ? await makeJar(cv, { hi: !lite, keep: still }) : null; } catch (e) { console.warn(e); G = null; }
  if (!G) { root.classList.add('nogl'); poster(); root.style.setProperty('--page', SORT[st.id].pg); }
  qm = qTop = lite ? 1.2 : Math.min(1.25, devicePixelRatio || 1); if (!G) { drawWord = drawAtlas = () => {}; }
  measure(); box(); t0 = performance.now(); if (performance.now() - born > 1500) jarIn = 1; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; root.classList.add('nogl'); $('ph').hidden = false; poster(); }); root.classList.add('live'); wake();
};
const fonts = Promise.all([document.fonts.load(`100px "Climate Crisis"`, 'АЖ1'), document.fonts.load(`700 40px "Commissioner"`, 'аї'), document.fonts.load(`400 40px "Commissioner"`, 'а')]).catch(() => {}); Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).then(start); fonts.then(() => { wordKey = atlasKey = ''; kick(); if (root.classList.contains('live')) { measure(); wake(); } });
if (flood && !calm && !still) setTimeout(() => flood.warm(), 400);
addEventListener('load', () => setTimeout(() => [...new Set(Object.values(FL).flat())].forEach(f => { new Image().src = `f/${f}.webp`; }), 1500));
})();
