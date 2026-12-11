/*
 * «Рахунки з доказом»: форма → перевірка через QrCore → рахунок із QR-кодом НБУ,
 * номером і відбитком SHA-256. Реквізити отримувача і список рахунків — тільки
 * в localStorage цього браузера. Помилки поля видно лише після того, як людина з ним
 * попрацювала (вийшла з поля або натиснула «Виставити рахунок»).
 */
(function () {
  'use strict';
  var Q = window.QrCore;
  var FIELDS = ['name', 'iban', 'code', 'amount', 'purpose'];
  var PAYEE = 'arvis-payee-v1';       // отримувач: name, iban, code, наступний номер
  var LIST = 'arvis-invoices-v1';     // виставлені рахунки (до 50)
  var $ = function (id) { return document.getElementById(id); };
  var touched = {};
  var purposeAuto = true;             // призначення пишемо самі, поки людина його не змінила
  var lastPrint = '';

  function load(key, def) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? def : v; }
    catch (e) { return def; }
  }
  function save(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* приватний режим — працюємо без збереження */ }
  }

  function today() { return Q.formatDate(new Date()); }

  function readForm() {
    var d = {};
    FIELDS.forEach(function (f) { d[f] = $(f).value; });
    d.no = $('no').value.trim();
    d.date = $('date').value.trim();
    return d;
  }

  function autoPurpose() {
    if (!purposeAuto) return;
    var no = $('no').value.trim(), date = $('date').value.trim();
    $('purpose').value = no && date ? Q.defaultPurpose(no, date) : '';
  }

  function showErrors(errors) {
    FIELDS.forEach(function (f) {
      var msg = touched[f] ? (errors[f] || '') : '';
      $('err-' + f).textContent = msg;
      if (msg) $(f).setAttribute('aria-invalid', 'true');
      else $(f).removeAttribute('aria-invalid');
    });
  }

  function bankHint() {
    var ib = Q.validateIban($('iban').value);
    $('hint-iban').textContent = ib.ok ? (ib.bank ? 'Банк: ' + ib.bank : 'IBAN правильний') : '';
  }

  function renderQr(link) {
    var box = $('qr');
    box.textContent = '';
    if (typeof window.qrcode !== 'function') {
      var p = document.createElement('p');
      p.className = 'qr-fallback';
      p.textContent = 'QR-код не завантажився — перевірте з’єднання з інтернетом. Кнопка «Відкрити» працює так само.';
      box.appendChild(p);
      return;
    }
    var qr = window.qrcode(0, 'M');
    qr.addData(link);
    qr.make();
    box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true, alt: 'QR-код для оплати' });
  }

  // SHA-256 у браузері; без захищеного з'єднання (http) crypto.subtle немає — тоді чесно «—».
  function fingerprint(d) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve('');
    var bytes = new TextEncoder().encode(Q.canonicalInvoice(d));
    return crypto.subtle.digest('SHA-256', bytes).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
    }, function () { return ''; });
  }

  function render() {
    var d = readForm();
    var r = Q.buildInvoiceLink(d);
    showErrors(r.errors);
    bankHint();
    $('purpose-count').textContent = $('purpose').value.length + '/' + Q.LIMITS.purpose;

    $('empty').hidden = r.ok;
    $('result').hidden = !r.ok;
    if (!r.ok) return r;

    var tc = Q.validateTaxCode(d.code);
    var kop = Q.parseAmount(d.amount).kop;
    $('r-no').textContent = d.no ? '№' + d.no : '';
    $('r-date').textContent = d.date || '—';
    $('r-name').textContent = d.name.trim().replace(/\s+/g, ' ');
    $('r-iban').textContent = Q.formatIban(d.iban);
    $('r-code-kind').textContent = tc.kind;
    $('r-code').textContent = tc.code;
    $('r-purpose').textContent = d.purpose.trim().replace(/\s+/g, ' ');
    $('r-amount').textContent = Q.formatMoney(kop);
    $('r-words').textContent = Q.amountInWords(kop);
    $('open').href = r.link;
    $('copied').textContent = '';
    renderQr(r.link);

    var key = Q.canonicalInvoice(d);
    lastPrint = '';
    $('r-print').textContent = '…';
    fingerprint(d).then(function (hex) {
      if (Q.canonicalInvoice(readForm()) !== key) return;   // поки рахували, форму вже змінили
      lastPrint = hex;
      $('r-print').textContent = hex ? Q.shortPrint(hex) : '— (потрібне захищене з’єднання)';
    });
    return r;
  }

  function cell(tr, text, cls) {
    var td = document.createElement('td');
    td.textContent = text;
    if (cls) td.className = cls;
    tr.appendChild(td);
  }

  function renderHistory() {
    var list = load(LIST, []);
    $('history-box').hidden = !list.length;
    var tb = $('history');
    tb.textContent = '';
    list.forEach(function (it) {
      var tr = document.createElement('tr');
      cell(tr, it.no || '—');
      cell(tr, it.date || '—');
      cell(tr, it.name);
      cell(tr, Q.formatMoney(it.kop), 'num');
      cell(tr, Q.shortPrint(it.print) || '—', 'print-cell');
      tb.appendChild(tr);
    });
  }

  // Рахунок виставлено: запам'ятовуємо отримувача і додаємо рахунок у список (без повторів).
  function remember() {
    var d = readForm();
    var payee = load(PAYEE, {});
    payee.name = d.name; payee.iban = d.iban; payee.code = d.code;
    var n = parseInt(d.no, 10);
    if (n > 0) payee.next = Math.max(payee.next || 0, n + 1);
    save(PAYEE, payee);
    fingerprint(d).then(function (hex) {
      var list = load(LIST, []).filter(function (it) { return !hex || it.print !== hex; });
      list.unshift({ no: d.no, date: d.date, name: d.name.trim(), kop: Q.parseAmount(d.amount).kop, print: hex });
      save(LIST, list.slice(0, 50));
      renderHistory();
      $('r-state').textContent = 'збережено';
    });
  }

  FIELDS.forEach(function (f) {
    $(f).addEventListener('input', function () {
      if (f === 'purpose') purposeAuto = !$('purpose').value.trim();
      $('r-state').textContent = 'готовий';
      render();
    });
    $(f).addEventListener('blur', function () {
      if ($(f).value.trim()) touched[f] = true;
      render();
    });
  });
  ['no', 'date'].forEach(function (f) {
    $(f).addEventListener('input', function () { autoPurpose(); render(); });
  });

  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    FIELDS.forEach(function (f) { touched[f] = true; });
    var r = render();
    if (!r.ok) {
      var first = FIELDS.filter(function (f) { return r.errors[f]; })[0];
      if (first) $(first).focus();
      return;
    }
    remember();
    if (window.matchMedia('(max-width: 760px)').matches) {
      $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });   // на телефоні рахунок під формою
    }
  });

  $('next').addEventListener('click', function () {
    var n = parseInt($('no').value, 10);
    $('no').value = n > 0 ? String(n + 1) : '1';
    $('date').value = today();
    $('amount').value = '';
    purposeAuto = true;
    autoPurpose();
    touched = {};
    render();
    $('amount').focus();
  });

  $('demo').addEventListener('click', function () {
    $('no').value = '17';
    $('date').value = today();
    $('name').value = 'ФОП Коваленко Олена Петрівна';
    $('iban').value = Q.formatIban(Q.makeIban('305299', '26001234567890123'));
    $('code').value = '1234567899';
    $('amount').value = '1250,50';
    purposeAuto = true;
    autoPurpose();
    FIELDS.forEach(function (f) { touched[f] = true; });
    render();
  });

  $('clear').addEventListener('click', function () {
    save(LIST, []);
    renderHistory();
  });

  $('copy').addEventListener('click', function () {
    var link = $('open').href;
    var done = function () { $('copied').textContent = 'Посилання скопійовано — надішліть його клієнту.'; };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(link).then(done, fallback);
    } else fallback();
    function fallback() {
      var t = document.createElement('textarea');
      t.value = link;
      document.body.appendChild(t);
      t.select();
      try { document.execCommand('copy'); done(); }
      catch (err) { $('copied').textContent = 'Не вдалося скопіювати — скористайтеся кнопкою «Відкрити».'; }
      document.body.removeChild(t);
    }
  });

  // Старт: збережений отримувач і наступний номер; уперше — приклад, щоб одразу було видно результат.
  var payee = load(PAYEE, null);
  if (payee && payee.name) {
    $('name').value = payee.name || '';
    $('iban').value = payee.iban || '';
    $('code').value = payee.code || '';
    $('no').value = String(payee.next || 1);
    $('date').value = today();
    autoPurpose();
    render();
  } else {
    $('demo').click();
  }
  renderHistory();
})();
