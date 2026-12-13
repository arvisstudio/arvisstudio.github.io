/* ТейблТент — звʼязка форми, превʼю та експорту. */
(function () {
  'use strict';
  var TT = window.TT;
  var state = TT.defaultState();
  var $ = function (id) { return document.getElementById(id); };

  var ACCENT_NAMES = { teal: 'Бірюзовий', sun: 'Сонячний', coral: 'Кораловий', ink: 'Чорнильний' };

  // ---------- побудова форми ----------
  function buildBlocks() {
    var host = $('blocks'), tpl = $('block-tpl');
    state.blocks.forEach(function (b, i) {
      var node = tpl.content.firstElementChild.cloneNode(true);
      node.dataset.index = i;
      node.querySelector('.tt-num').textContent = 'Блок ' + (i + 1);
      node.querySelectorAll('[data-k]').forEach(function (el) {
        var id = 'b' + i + '-' + el.dataset.k;
        el.id = id;
        var lbl = el.closest('.a-field') && el.closest('.a-field').querySelector('.a-label');
        if (lbl && el.dataset.k !== 'enabled') lbl.setAttribute('for', id);
      });
      host.appendChild(node);
    });
  }

  function buildChoices() {
    var t = $('templates');
    Object.keys(TT.TEMPLATES).forEach(function (key) {
      var lab = document.createElement('label');
      lab.className = 'tt-choice';
      lab.innerHTML = '<input type="radio" name="template" value="' + key + '"><span>' + TT.TEMPLATES[key] + '</span>';
      t.appendChild(lab);
    });
    var a = $('accents');
    TT.ACCENTS.forEach(function (key) {
      var lab = document.createElement('label');
      lab.className = 'tt-swatch tt-sw-' + key;
      lab.title = ACCENT_NAMES[key];
      lab.innerHTML = '<input type="radio" name="accent" value="' + key + '"><span class="tt-dot" aria-hidden="true"></span><span class="tt-sw-name">' + ACCENT_NAMES[key] + '</span>';
      a.appendChild(lab);
    });
  }

  // ---------- стан ⇄ форма ----------
  function fillForm() {
    $('name').value = state.name;
    $('subtitle').value = state.subtitle;
    $('format').value = state.format;
    $('orientation').value = state.orientation;
    $('layout').value = state.layout;
    $('marks').checked = state.marks;
    document.querySelector('input[name="template"][value="' + state.template + '"]').checked = true;
    document.querySelector('input[name="accent"][value="' + state.accent + '"]').checked = true;
    document.querySelectorAll('.tt-block').forEach(function (node) {
      var b = state.blocks[node.dataset.index];
      node.querySelectorAll('[data-k]').forEach(function (el) {
        var v = b[el.dataset.k];
        if (el.type === 'checkbox') el.checked = !!v;
        else el.value = v == null ? '' : v;
      });
    });
  }

  function readForm() {
    state.name = $('name').value;
    state.subtitle = $('subtitle').value;
    state.format = $('format').value;
    state.orientation = $('orientation').value;
    state.layout = $('layout').value;
    state.marks = $('marks').checked;
    state.template = document.querySelector('input[name="template"]:checked').value;
    state.accent = document.querySelector('input[name="accent"]:checked').value;
    document.querySelectorAll('.tt-block').forEach(function (node) {
      var b = state.blocks[node.dataset.index];
      var prevType = b.type;
      node.querySelectorAll('[data-k]').forEach(function (el) {
        b[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value;
      });
      // при зміні типу підставляємо типовий підпис, якщо старий був типовим
      if (prevType !== b.type) {
        var oldDefault = TT.TYPES[prevType] && TT.TYPES[prevType].caption;
        if (!b.caption || b.caption === oldDefault) {
          b.caption = TT.TYPES[b.type].caption;
          node.querySelector('[data-k="caption"]').value = b.caption;
        }
      }
    });
  }

  function syncBlocksUi() {
    document.querySelectorAll('.tt-block').forEach(function (node) {
      var b = state.blocks[node.dataset.index];
      node.classList.toggle('is-off', !b.enabled);
      node.querySelectorAll('[data-show]').forEach(function (el) {
        el.hidden = !b.enabled || el.dataset.show.split(' ').indexOf(b.type) < 0;
      });
      node.querySelector('.tt-block-body > .tt-two').hidden = !b.enabled;
      var err = TT.validateBlock(b);
      var errEl = node.querySelector('[data-err]');
      errEl.textContent = err;
      errEl.hidden = !err;
    });
  }

  // ---------- превʼю ----------
  function render() {
    syncBlocksUi();
    var sheet = TT.buildSheet(state);
    $('stage').innerHTML = sheet.svg;
    var trim = TT.pageSize(state.format, state.orientation);
    $('size-tag').textContent = trim.w + '×' + trim.h + ' мм';
    var n = TT.activeBlocks(state).length;
    $('meta').textContent = 'Кодів на табличці: ' + n + ' з 4 · PNG: ' + TT.pxAt300(sheet.width) + '×' + TT.pxAt300(sheet.height) + ' пікс.' +
      (state.marks ? ' · аркуш А4 з мітками різу' : '');
    var face = TT.faceSize(state);
    $('layout-hint').textContent = state.layout === 'tent'
      ? 'Згин по горизонталі посередині. Кожна сторона — ' + face.w + '×' + face.h + ' мм, верхня повернута на 180°.'
      : 'Одна сторона на весь аркуш — для акрилової або дерев’яної підставки.';
    $('stage').classList.toggle('is-wide', sheet.width > sheet.height);
    var warns = TT.sheetWarnings(state), warnEl = $('warn');
    warnEl.textContent = warns.join('\n');
    warnEl.hidden = !warns.length;
    return sheet;
  }

  // ---------- експорт ----------
  function fileBase() {
    var slug = String(state.name || 'tablichka').toLowerCase().replace(/[^a-z0-9а-яіїєґ]+/gi, '-').replace(/^-|-$/g, '');
    return 'teybltent-' + (slug || 'tablichka') + '-' + state.format.toLowerCase();
  }

  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function showExportError(msg) {
    var el = $('export-err');
    el.textContent = msg || '';
    el.hidden = !msg;
  }

  function downloadSvg() {
    showExportError('');
    var sheet = TT.buildSheet(state);
    download(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + sheet.svg], { type: 'image/svg+xml' }), fileBase() + '.svg');
  }

  function downloadPng() {
    showExportError('');
    var sheet = TT.buildSheet(state);
    var w = TT.pxAt300(sheet.width), h = TT.pxAt300(sheet.height);
    var url = URL.createObjectURL(new Blob([sheet.svg], { type: 'image/svg+xml' }));
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      // на iOS великий canvas або SVG з <image> може кинути помилку — показуємо її, а не мовчимо
      try {
        var canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('no 2d context');
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(function (blob) {
          if (!blob) { showExportError('Не вдалося створити PNG. Спробуйте SVG або друк.'); return; }
          download(blob, fileBase() + '-300dpi.png');
        }, 'image/png');
      } catch (err) {
        showExportError('Браузер не дозволив створити PNG такого розміру. Спробуйте SVG або друк.');
      }
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      showExportError('Не вдалося створити PNG. Спробуйте SVG або друк.');
    };
    img.src = url;
  }

  function printSheet() {
    showExportError('');
    var sheet = TT.buildSheet(state);
    $('print-area').innerHTML = sheet.svg;
    var style = $('page-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'page-style';
      document.head.appendChild(style);
    }
    style.textContent = '@page { size: ' + sheet.width + 'mm ' + sheet.height + 'mm; margin: 0; }' +
      '@media print { #print-area svg { width: ' + sheet.width + 'mm; height: ' + sheet.height + 'mm; } }';
    window.print();
  }

  // ---------- логотип ----------
  function onLogo(e) {
    var file = e.target.files && e.target.files[0];
    var err = $('logo-err');
    err.hidden = true;
    if (!file) return;
    if (!/^image\/(png|jpeg|svg\+xml|webp)$/.test(file.type)) {
      err.textContent = 'Підходять лише PNG, JPG, WebP або SVG.'; err.hidden = false; return;
    }
    if (file.size > 3 * 1024 * 1024) {
      err.textContent = 'Файл завеликий: до 3 МБ.'; err.hidden = false; return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      state.logo = reader.result;
      $('logo-clear').hidden = false;
      render();
    };
    reader.readAsDataURL(file);
  }

  function clearLogo() {
    state.logo = null;
    $('logo').value = '';
    $('logo-clear').hidden = true;
    render();
  }

  // ---------- старт ----------
  buildBlocks();
  buildChoices();
  fillForm();
  render();

  var form = $('form');
  form.addEventListener('input', function (e) {
    if (e.target.id === 'logo') return;
    readForm(); render();
  });
  form.addEventListener('change', function (e) {
    if (e.target.id === 'logo') return;
    readForm(); render();
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  $('logo').addEventListener('change', onLogo);
  $('logo-clear').addEventListener('click', clearLogo);
  $('dl-svg').addEventListener('click', downloadSvg);
  $('dl-png').addEventListener('click', downloadPng);
  $('print').addEventListener('click', printSheet);
})();
