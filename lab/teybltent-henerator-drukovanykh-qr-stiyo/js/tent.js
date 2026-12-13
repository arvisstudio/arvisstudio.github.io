/*
 * ТейблТент — логіка без DOM: вміст QR, розміри сторінки, розкладка
 * і збирання SVG-макета. Працює в браузері (window.TT) і в Node.
 * Усі розміри — у міліметрах (viewBox SVG = мм).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./qr.js'));
  else root.TT = factory(root.TTQR);
})(typeof self !== 'undefined' ? self : this, function (QR) {
  'use strict';

  // Кольори системи Arvis. У SVG-файлі потрібні буквальні значення,
  // бо експортований макет живе окремо від CSS сторінки.
  var C = {
    paper: '#f4f0e6', sheet: '#fffdf8', ink: '#12141a',
    teal: '#12c2b0', sun: '#ffcf3f', coral: '#ff5a3c',
    muted: '#57534b', faint: '#8d877b', soft: '#d8d2c4'
  };
  var ACCENTS = ['teal', 'sun', 'coral', 'ink'];
  var TEMPLATES = {
    minimal: 'Мінімалізм',
    dark: 'Темний',
    kraft: 'Теплий крафт',
    accent: 'Яскравий акцент'
  };
  var PAPER = { A5: { w: 148, h: 210 }, A6: { w: 105, h: 148 }, A4: { w: 210, h: 297 } };
  var TYPES = {
    wifi: { tag: 'WI-FI', caption: 'Безкоштовний Wi-Fi' },
    google: { tag: 'ВІДГУК', caption: 'Залиште відгук у Google' },
    instagram: { tag: 'INSTAGRAM', caption: 'Ми в Instagram' },
    tips: { tag: 'ЧАЙОВІ', caption: 'Чайові для бариста' },
    url: { tag: 'ПОСИЛАННЯ', caption: 'Наш сайт' }
  };
  var BLEED = 3;      // виліт фону за лінію різу, мм
  var MARK_GAP = 3;   // відступ мітки від кута, мм
  var MARK_LEN = 5;   // довжина мітки, мм

  // ---------- вміст QR ----------
  function escapeWifi(s) {
    return String(s == null ? '' : s).replace(/([\\;,:"])/g, '\\$1');
  }

  function wifiPayload(ssid, password, security, hidden) {
    var t = security === 'WEP' ? 'WEP' : security === 'nopass' ? 'nopass' : 'WPA';
    var out = 'WIFI:T:' + t + ';S:' + escapeWifi(ssid) + ';';
    if (t !== 'nopass') out += 'P:' + escapeWifi(password) + ';';
    if (hidden) out += 'H:true;';
    return out + ';';
  }

  function normalizeUrl(input) {
    var s = String(input == null ? '' : input).trim();
    if (!s) return '';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
    if (!/^https?:\/\/[^\s/?#]+\.[^\s/?#]+/i.test(s)) return '';
    if (/\s/.test(s)) return '';
    return s;
  }

  function instagramHandle(input) {
    var s = String(input == null ? '' : input).trim();
    var m = s.match(/instagram\.com\/([^/?#\s]+)/i);
    if (m) s = m[1];
    s = s.replace(/^@/, '').replace(/\/+$/, '');
    return /^[A-Za-z0-9._]{1,30}$/.test(s) ? s : '';
  }

  /** Перевірка блоку: '' якщо все добре, інакше текст помилки українською. */
  function validateBlock(b) {
    if (!b || !b.enabled) return '';
    switch (b.type) {
      case 'wifi':
        if (!String(b.ssid || '').trim()) return 'Вкажіть назву мережі (SSID).';
        if (b.security !== 'nopass' && !String(b.password || '')) return 'Вкажіть пароль або оберіть «Без пароля».';
        if (b.security === 'WPA' && String(b.password).length < 8) return 'Пароль WPA має містити щонайменше 8 символів.';
        return '';
      case 'instagram':
        return instagramHandle(b.handle) ? '' : 'Вкажіть нікнейм (@назва) або посилання на профіль.';
      default:
        return normalizeUrl(b.url) ? '' : 'Вкажіть коректне посилання, наприклад https://…';
    }
  }

  function payloadFor(b) {
    if (validateBlock(b)) return '';
    if (b.type === 'wifi') return wifiPayload(b.ssid, b.password, b.security, b.hidden);
    if (b.type === 'instagram') return 'https://instagram.com/' + instagramHandle(b.handle);
    return normalizeUrl(b.url);
  }

  // ---------- розміри ----------
  function pageSize(format, orientation) {
    var p = PAPER[format] || PAPER.A5;
    return orientation === 'landscape' ? { w: p.h, h: p.w } : { w: p.w, h: p.h };
  }

  /** Розмір однієї видимої сторони: у тейбл-тенті аркуш згинається навпіл по висоті. */
  function faceSize(state) {
    var p = pageSize(state.format, state.orientation);
    return state.layout === 'tent' ? { w: p.w, h: p.h / 2 } : p;
  }

  /** Аркуш для друку: точний формат, або A4 з вилітом і мітками різу. */
  function sheetSize(state) {
    var trim = pageSize(state.format, state.orientation);
    if (!state.marks) return { w: trim.w, h: trim.h, x: 0, y: 0, trim: trim };
    var need = 2 * (BLEED + MARK_GAP + MARK_LEN);
    var a4 = PAPER.A4;
    var portrait = trim.w + need <= a4.w && trim.h + need <= a4.h;
    var w = portrait ? a4.w : a4.h, h = portrait ? a4.h : a4.w;
    return { w: w, h: h, x: (w - trim.w) / 2, y: (h - trim.h) / 2, trim: trim };
  }

  function pxAt300(mm) {
    return Math.round(mm / 25.4 * 300);
  }

  /** Найкраща сітка для n QR-блоків у області aw×ah: максимальний розмір коду. */
  function gridFor(n, aw, ah, gap, capRatio) {
    var best = null;
    for (var cols = 1; cols <= n; cols++) {
      var rows = Math.ceil(n / cols);
      var cw = (aw - gap * (cols - 1)) / cols;
      var ch = (ah - gap * (rows - 1)) / rows;
      var tile = Math.min(cw, ch / (1 + capRatio));
      if (!best || tile > best.tile + 0.01) best = { cols: cols, rows: rows, cw: cw, ch: ch, tile: tile };
    }
    return best;
  }

  // ---------- SVG ----------
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function r(n) { return Math.round(n * 100) / 100; }

  function textOn(colorName) {
    return colorName === 'ink' ? C.sheet : C.ink;
  }

  function palette(template, accent) {
    var a = ACCENTS.indexOf(accent) >= 0 ? accent : 'teal';
    switch (template) {
      case 'dark': {
        var da = a === 'ink' ? 'sun' : a;
        return { bg: C.ink, text: C.sheet, sub: C.soft, tile: C.sheet, border: null, shadow: null,
          accent: C[da], accentText: textOn(da), rule: C[da] };
      }
      case 'kraft':
        return { bg: C.paper, text: C.ink, sub: C.muted, tile: C.sheet, border: C.ink, shadow: C.ink,
          accent: C[a], accentText: textOn(a), rule: C.ink };
      case 'accent': {
        var bgText = textOn(a);
        return { bg: C[a], text: bgText, sub: bgText, tile: C.sheet, border: C.ink, shadow: C.ink,
          accent: a === 'ink' ? C.sun : C.ink, accentText: a === 'ink' ? C.ink : C.sheet, rule: bgText };
      }
      default:
        return { bg: C.sheet, text: C.ink, sub: C.muted, tile: C.sheet, border: C.ink, shadow: null,
          accent: C[a], accentText: textOn(a), rule: C[a] };
    }
  }

  /** Приблизне припасування розміру шрифту під ширину (без вимірювання в DOM). */
  function fitFont(text, maxWidth, maxSize, widthFactor) {
    var len = Math.max(1, String(text || '').length);
    return r(Math.max(1.6, Math.min(maxSize, maxWidth / (len * widthFactor))));
  }

  function firstLetter(name) {
    var m = String(name || '').match(/[A-Za-zА-Яа-яЁёІіЇїЄєҐґ0-9]/);
    return m ? m[0].toUpperCase() : 'A';
  }

  function activeBlocks(state) {
    return (state.blocks || []).filter(function (b) { return b && b.enabled && payloadFor(b); }).slice(0, 4);
  }

  /** Попередження для превʼю (пусті стани): масив рядків українською, [] — усе гаразд. */
  function sheetWarnings(state) {
    var out = [];
    if (!String(state.name || '').trim()) out.push('Додайте назву закладу — без неї табличка виглядає порожньою.');
    var enabled = (state.blocks || []).filter(function (b) { return b && b.enabled; });
    var broken = enabled.filter(function (b) { return validateBlock(b); }).length;
    if (!enabled.length) out.push('Жодного QR-коду: увімкніть хоча б один блок.');
    else if (!activeBlocks(state).length) out.push('Жоден QR-код не потрапить на табличку — заповніть поля в блоках.');
    else if (broken) out.push('Блоків з помилками: ' + broken + '. Їх не буде на табличці, доки не виправите поля.');
    return out;
  }

  /** Одна сторона таблички (група SVG у системі координат 0..w, 0..h). */
  function renderFace(state, w, h) {
    var pal = palette(state.template, state.accent);
    var blocks = activeBlocks(state);
    var minSide = Math.min(w, h);
    var m = r(Math.max(5, minSide * 0.07));
    var out = [];
    out.push('<rect x="0" y="0" width="' + r(w) + '" height="' + r(h) + '" fill="' + pal.bg + '"/>');

    // шапка: логотип/монограма, назва, підзаголовок
    var headH = h * (blocks.length ? (w > h ? 0.3 : 0.25) : 0.6);
    var logo = r(headH * 0.42);
    var cx = w / 2;
    var y = m;
    if (state.logo) {
      out.push('<image href="' + esc(state.logo) + '" x="' + r(cx - logo / 2) + '" y="' + r(y) + '" width="' + logo +
        '" height="' + logo + '" preserveAspectRatio="xMidYMid meet"/>');
    } else {
      var ms = r(logo * 0.8);
      out.push('<rect x="' + r(cx - ms / 2) + '" y="' + r(y + (logo - ms) / 2) + '" width="' + ms + '" height="' + ms +
        '" fill="' + pal.accent + '" stroke="' + (state.template === 'dark' ? pal.accent : C.ink) + '" stroke-width="0.5"/>');
      out.push('<text x="' + r(cx) + '" y="' + r(y + logo / 2 + ms * 0.2) + '" text-anchor="middle" font-family="Unbounded, Geologica, sans-serif" font-weight="800" font-size="' +
        r(ms * 0.56) + '" fill="' + pal.accentText + '">' + esc(firstLetter(state.name)) + '</text>');
    }
    y += logo + headH * 0.06;
    var nameSize = fitFont(state.name, w - 2 * m, headH * 0.2, 0.78);
    y += nameSize;
    out.push('<text x="' + r(cx) + '" y="' + r(y) + '" text-anchor="middle" font-family="Unbounded, Geologica, sans-serif" font-weight="800" font-size="' +
      nameSize + '" fill="' + pal.text + '">' + esc(state.name) + '</text>');
    if (state.subtitle) {
      var subSize = fitFont(state.subtitle, w - 2 * m, Math.max(2.2, nameSize * 0.48), 0.55);
      y += subSize * 1.5;
      out.push('<text x="' + r(cx) + '" y="' + r(y) + '" text-anchor="middle" font-family="Geologica, sans-serif" font-size="' +
        subSize + '" fill="' + pal.sub + '">' + esc(state.subtitle) + '</text>');
    }
    y += headH * 0.08;
    out.push('<rect x="' + r(cx - w * 0.1) + '" y="' + r(y) + '" width="' + r(w * 0.2) + '" height="' + r(Math.max(0.8, minSide * 0.008)) + '" fill="' + pal.rule + '"/>');
    y += headH * 0.08;

    // сітка QR-блоків
    if (blocks.length) {
      var gap = r(Math.max(3, minSide * 0.04));
      var capRatio = 0.42;
      var areaW = w - 2 * m, areaH = h - y - m;
      var g = gridFor(blocks.length, areaW, areaH, gap, capRatio);
      var tile = Math.min(g.tile, 80);
      blocks.forEach(function (b, i) {
        var col = i % g.cols, row = Math.floor(i / g.cols);
        var inRow = Math.min(g.cols, blocks.length - row * g.cols);
        var rowOffset = (g.cols - inRow) * (g.cw + gap) / 2;
        var cellX = m + rowOffset + col * (g.cw + gap);
        var cellY = y + row * (g.ch + gap);
        var blockH = tile * (1 + capRatio);
        var tx = cellX + (g.cw - tile) / 2;
        var ty = cellY + (g.ch - blockH) / 2;
        out.push(renderBlock(b, tx, ty, tile, pal));
      });
    }
    return out.join('');
  }

  function renderBlock(b, x, y, tile, pal) {
    var qr = QR.encode(payloadFor(b), 'M');
    var unit = tile / (qr.size + 8);
    var out = [];
    var sh = r(tile * 0.035);
    if (pal.shadow) out.push('<rect x="' + r(x + sh) + '" y="' + r(y + sh) + '" width="' + r(tile) + '" height="' + r(tile) + '" fill="' + pal.shadow + '"/>');
    out.push('<rect x="' + r(x) + '" y="' + r(y) + '" width="' + r(tile) + '" height="' + r(tile) + '" fill="' + pal.tile + '"' +
      (pal.border ? ' stroke="' + pal.border + '" stroke-width="' + r(Math.max(0.35, tile * 0.012)) + '"' : '') + '/>');
    out.push('<path transform="translate(' + r(x + 4 * unit) + ' ' + r(y + 4 * unit) + ') scale(' + unit.toFixed(5) +
      ')" fill="' + C.ink + '" shape-rendering="crispEdges" d="' + QR.toPath(qr) + '"/>');

    var info = TYPES[b.type] || TYPES.url;
    var tagSize = r(Math.max(1.8, tile * 0.065));
    var tagText = info.tag;
    var tagW = r(tagText.length * tagSize * 0.68 + tagSize * 1.4);
    var tagH = r(tagSize * 1.7);
    var cx = x + tile / 2;
    var ty = y + tile + tile * 0.06;
    out.push('<rect x="' + r(cx - tagW / 2) + '" y="' + r(ty) + '" width="' + tagW + '" height="' + tagH + '" fill="' + pal.accent + '"/>');
    out.push('<text x="' + r(cx) + '" y="' + r(ty + tagH * 0.7) + '" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="' +
      tagSize + '" fill="' + pal.accentText + '">' + esc(tagText) + '</text>');

    var caption = String(b.caption || '').trim() || info.caption;
    var capSize = fitFont(caption, tile * 1.15, tile * 0.095, 0.56);
    var cy = ty + tagH + capSize * 1.25;
    out.push('<text x="' + r(cx) + '" y="' + r(cy) + '" text-anchor="middle" font-family="Geologica, sans-serif" font-weight="700" font-size="' +
      capSize + '" fill="' + pal.text + '">' + esc(caption) + '</text>');

    var detail = '';
    if (b.type === 'wifi') detail = String(b.ssid || '') + (b.security !== 'nopass' && b.password ? ' · ' + b.password : '');
    else if (b.type === 'instagram') detail = '@' + instagramHandle(b.handle);
    if (detail) {
      var dSize = fitFont(detail, tile * 1.15, tile * 0.065, 0.62);
      out.push('<text x="' + r(cx) + '" y="' + r(cy + dSize * 1.5) + '" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="' +
        dSize + '" fill="' + pal.sub + '">' + esc(detail) + '</text>');
    }
    return out.join('');
  }

  function cropMarks(x, y, w, h) {
    var o = BLEED + MARK_GAP, L = MARK_LEN, s = [];
    [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].forEach(function (p, i) {
      var dx = i % 2 === 0 ? -1 : 1, dy = i < 2 ? -1 : 1;
      s.push('M' + r(p[0] + dx * o) + ' ' + r(p[1]) + 'h' + r(dx * L));
      s.push('M' + r(p[0]) + ' ' + r(p[1] + dy * o) + 'v' + r(dy * L));
    });
    return '<path d="' + s.join('') + '" fill="none" stroke="' + C.ink + '" stroke-width="0.25"/>';
  }

  /** Повний аркуш: { svg, width, height } у мм. */
  function buildSheet(state) {
    var sheet = sheetSize(state);
    var trim = sheet.trim;
    var face = faceSize(state);
    var pal = palette(state.template, state.accent);
    var parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + r(sheet.w) + 'mm" height="' + r(sheet.h) + 'mm" viewBox="0 0 ' +
      r(sheet.w) + ' ' + r(sheet.h) + '">');
    parts.push('<title>' + esc(state.name || 'ТейблТент') + '</title>');
    if (state.marks) {
      parts.push('<rect x="0" y="0" width="' + r(sheet.w) + '" height="' + r(sheet.h) + '" fill="#ffffff"/>');
      parts.push('<rect x="' + r(sheet.x - BLEED) + '" y="' + r(sheet.y - BLEED) + '" width="' + r(trim.w + 2 * BLEED) +
        '" height="' + r(trim.h + 2 * BLEED) + '" fill="' + pal.bg + '"/>');
    }
    parts.push('<g transform="translate(' + r(sheet.x) + ' ' + r(sheet.y) + ')">');
    if (state.layout === 'tent') {
      // верхня половина повернута на 180°, щоб після згину обидві сторони читалися
      parts.push('<g transform="rotate(180 ' + r(face.w / 2) + ' ' + r(face.h / 2) + ')">' + renderFace(state, face.w, face.h) + '</g>');
      parts.push('<g transform="translate(0 ' + r(face.h) + ')">' + renderFace(state, face.w, face.h) + '</g>');
      parts.push('<line x1="0" y1="' + r(face.h) + '" x2="' + r(face.w) + '" y2="' + r(face.h) + '" stroke="' + C.faint +
        '" stroke-width="0.25" stroke-dasharray="2 1.5"/>');
    } else {
      parts.push(renderFace(state, face.w, face.h));
    }
    parts.push('</g>');
    if (state.marks) parts.push(cropMarks(sheet.x, sheet.y, trim.w, trim.h));
    parts.push('</svg>');
    return { svg: parts.join(''), width: sheet.w, height: sheet.h };
  }

  function defaultState() {
    return {
      name: 'Кавʼярня «Ранок»',
      subtitle: 'Наведіть камеру телефону на код',
      logo: null,
      format: 'A5',
      orientation: 'portrait',
      layout: 'flat',
      template: 'kraft',
      accent: 'teal',
      marks: false,
      blocks: [
        { enabled: true, type: 'wifi', caption: 'Безкоштовний Wi-Fi', ssid: 'Ranok_Guest', password: 'kava-zranku', security: 'WPA', hidden: false, url: '', handle: '' },
        { enabled: true, type: 'google', caption: 'Залиште відгук у Google', url: 'https://example.com/vidguk', ssid: '', password: '', security: 'WPA', hidden: false, handle: '' },
        { enabled: true, type: 'instagram', caption: 'Ми в Instagram', handle: '@ranok.kava', url: '', ssid: '', password: '', security: 'WPA', hidden: false },
        { enabled: true, type: 'tips', caption: 'Чайові для бариста', url: 'https://example.com/chaiovi', ssid: '', password: '', security: 'WPA', hidden: false, handle: '' }
      ]
    };
  }

  return {
    COLORS: C, ACCENTS: ACCENTS, TEMPLATES: TEMPLATES, TYPES: TYPES, PAPER: PAPER,
    escapeWifi: escapeWifi, wifiPayload: wifiPayload, normalizeUrl: normalizeUrl,
    instagramHandle: instagramHandle, validateBlock: validateBlock, payloadFor: payloadFor,
    pageSize: pageSize, faceSize: faceSize, sheetSize: sheetSize, pxAt300: pxAt300,
    gridFor: gridFor, palette: palette, esc: esc, activeBlocks: activeBlocks, sheetWarnings: sheetWarnings,
    buildSheet: buildSheet, defaultState: defaultState
  };
});
