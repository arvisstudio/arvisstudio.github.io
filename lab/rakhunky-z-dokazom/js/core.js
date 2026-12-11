/*
 * Ядро генератора QR-рахунків за стандартом НБУ.
 * Чиста логіка без DOM: працює і в браузері (window.QrCore), і в Node (require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QrCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var NBU_QR_BASE = 'https://bank.gov.ua/qr/';
  var LIMITS = { name: 70, purpose: 140, minKop: 1, maxKop: 99999999999 };

  // Найпоширеніші банки за МФО (6 цифр після контрольних у IBAN).
  var BANKS = {
    '305299': 'ПриватБанк',
    '322001': 'Універсал Банк (monobank)',
    '300465': 'Ощадбанк',
    '334851': 'ПУМБ',
    '380805': 'Райффайзен Банк',
    '307770': 'А-Банк',
    '351005': 'УКРСИББАНК',
    '320478': 'Укргазбанк',
    '300346': 'Сенс Банк',
    '300528': 'ОТП Банк',
    '300614': 'Креді Агріколь Банк',
    '322313': 'Укрексімбанк',
    '339500': 'ТАСКОМБАНК',
    '325365': 'Кредобанк',
    '380838': 'Правекс Банк',
    '320984': 'ПроКредит Банк',
    '336310': 'Ідея Банк',
    '307123': 'Банк Восток'
  };

  function cleanIban(s) {
    return String(s || '').replace(/\s+/g, '').toUpperCase();
  }

  // mod 97 по рядку цифр (без BigInt — шматками).
  function mod97(digits) {
    var rem = 0;
    for (var i = 0; i < digits.length; i += 7) {
      rem = Number(String(rem) + digits.slice(i, i + 7)) % 97;
    }
    return rem;
  }

  function ibanToDigits(iban) {
    var r = iban.slice(4) + iban.slice(0, 4);
    return r.replace(/[A-Z]/g, function (c) { return String(c.charCodeAt(0) - 55); });
  }

  function validateIban(input) {
    var iban = cleanIban(input);
    if (!iban) return { ok: false, iban: iban, error: 'Вкажіть IBAN отримувача.' };
    if (iban.slice(0, 2) !== 'UA') return { ok: false, iban: iban, error: 'IBAN має починатися з «UA».' };
    if (!/^UA\d{27}$/.test(iban)) {
      return { ok: false, iban: iban, error: 'IBAN має містити «UA» і 27 цифр (зараз символів: ' + iban.length + ' з 29).' };
    }
    if (mod97(ibanToDigits(iban)) !== 1) {
      return { ok: false, iban: iban, error: 'Контрольна сума IBAN не сходиться — перевірте, чи немає помилки в цифрах.' };
    }
    var mfo = iban.slice(4, 10);
    return { ok: true, iban: iban, mfo: mfo, bank: BANKS[mfo] || null };
  }

  // Підставляє правильні контрольні цифри (для демо-даних і тестів).
  function makeIban(mfo, account) {
    var bban = String(mfo) + String(account).padStart(19, '0');
    var check = 98 - mod97(ibanToDigits('UA00' + bban));
    return 'UA' + String(check).padStart(2, '0') + bban;
  }

  function formatIban(iban) {
    return cleanIban(iban).replace(/(.{4})/g, '$1 ').trim();
  }

  // Вагові коефіцієнти контрольних цифр.
  // ЄДРПОУ — Положення про ЄДРПОУ (постанова КМУ від 22.01.1996 № 118) і методика Держстату:
  //   код < 30 000 000 або > 60 000 000 → ваги 1..7, інакше 7,1..6; якщо залишок mod 11 = 10 —
  //   повторний розрахунок з вагами +2, і якщо знову 10 — контрольна цифра 0.
  // РНОКПП — алгоритм ДПС/Мінфіну: сума цифр 1–9 з вагами нижче, mod 11, далі mod 10.
  var EDRPOU_W_LOW = [1, 2, 3, 4, 5, 6, 7];
  var EDRPOU_W_MID = [7, 1, 2, 3, 4, 5, 6];
  var RNOKPP_W = [-1, 5, 7, 9, 4, 6, 10, 5, 7];

  // ЄДРПОУ (8 цифр) або РНОКПП (10 цифр) з перевіркою контрольної цифри.
  function validateTaxCode(input) {
    var code = String(input || '').replace(/\s+/g, '');
    if (!code) return { ok: false, code: code, error: 'Вкажіть код ЄДРПОУ або РНОКПП (ІПН).' };
    if (!/^\d+$/.test(code)) return { ok: false, code: code, error: 'Код має складатися лише з цифр.' };
    var d = code.split('').map(Number);
    if (code.length === 8) {
      var n = Number(code);
      var w = (n < 30000000 || n > 60000000) ? EDRPOU_W_LOW : EDRPOU_W_MID;
      var sum = function (ws) { return ws.reduce(function (a, x, i) { return a + x * d[i]; }, 0) % 11; };
      var c = sum(w);
      if (c === 10) { c = sum(w.map(function (x) { return x + 2; })); if (c === 10) c = 0; }
      if (c !== d[7]) return { ok: false, code: code, error: 'Контрольна цифра ЄДРПОУ не сходиться.' };
      return { ok: true, code: code, kind: 'ЄДРПОУ' };
    }
    if (code.length === 10) {
      var s = RNOKPP_W.reduce(function (a, x, i) { return a + x * d[i]; }, 0);
      var cr = ((s % 11) + 11) % 11 % 10;
      if (cr !== d[9]) return { ok: false, code: code, error: 'Контрольна цифра РНОКПП (ІПН) не сходиться.' };
      return { ok: true, code: code, kind: 'РНОКПП' };
    }
    return { ok: false, code: code, error: 'Код має містити 8 цифр (ЄДРПОУ) або 10 цифр (РНОКПП).' };
  }

  // Сума з рядка («1 234,5» → 123450 копійок).
  function parseAmount(input) {
    var s = String(input == null ? '' : input).replace(/[\s ]/g, '').replace(',', '.');
    if (!s) return { ok: false, error: 'Вкажіть суму до сплати.' };
    if (!/^\d+(\.\d{1,2})?$/.test(s)) {
      return { ok: false, error: 'Сума має бути числом, до двох знаків після коми (напр. 1250,50).' };
    }
    var parts = s.split('.');
    var kop = Number(parts[0]) * 100 + Number((parts[1] || '').padEnd(2, '0'));
    if (kop < LIMITS.minKop) return { ok: false, error: 'Сума має бути більшою за нуль.' };
    if (kop > LIMITS.maxKop) return { ok: false, error: 'Сума завелика (максимум 999 999 999,99 грн).' };
    return { ok: true, kop: kop };
  }

  function kopToDot(kop) {
    return Math.floor(kop / 100) + '.' + String(kop % 100).padStart(2, '0');
  }

  function formatMoney(kop) {
    var int = String(Math.floor(kop / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return int + ',' + String(kop % 100).padStart(2, '0') + ' грн';
  }

  // Позиції рахунку: [{ title, qty, price }] → рядки з сумами і загальний підсумок у копійках.
  function calcItems(items) {
    var rows = (items || []).map(function (it) {
      var q = Number(String(it.qty == null ? '' : it.qty).replace(',', '.'));
      var p = parseAmount(it.price);
      var priceKop = p.ok ? p.kop : 0;
      var qty = isFinite(q) && q > 0 ? q : 0;
      return { title: String(it.title || ''), qty: qty, priceKop: priceKop, sumKop: Math.round(qty * priceKop) };
    });
    var total = rows.reduce(function (a, r) { return a + r.sumKop; }, 0);
    return { rows: rows, totalKop: total };
  }

  // ---- Сума прописом українською ----
  var ONES_M = ['', 'один', 'два', 'три', 'чотири', "п'ять", 'шість', 'сім', 'вісім', "дев'ять"];
  var ONES_F = ['', 'одна', 'дві', 'три', 'чотири', "п'ять", 'шість', 'сім', 'вісім', "дев'ять"];
  var TEENS = ['десять', 'одинадцять', 'дванадцять', 'тринадцять', 'чотирнадцять', "п'ятнадцять",
    'шістнадцять', 'сімнадцять', 'вісімнадцять', "дев'ятнадцять"];
  var TENS = ['', '', 'двадцять', 'тридцять', 'сорок', "п'ятдесят", 'шістдесят', 'сімдесят', 'вісімдесят', "дев'яносто"];
  var HUNDREDS = ['', 'сто', 'двісті', 'триста', 'чотириста', "п'ятсот", 'шістсот', 'сімсот', 'вісімсот', "дев'ятсот"];

  function plural(n, forms) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return forms[0];
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return forms[1];
    return forms[2];
  }

  function triadWords(n, feminine) {
    var out = [];
    var h = Math.floor(n / 100), t = Math.floor(n / 10) % 10, o = n % 10;
    if (h) out.push(HUNDREDS[h]);
    if (t === 1) out.push(TEENS[o]);
    else {
      if (t) out.push(TENS[t]);
      if (o) out.push((feminine ? ONES_F : ONES_M)[o]);
    }
    return out;
  }

  function amountInWords(kop) {
    var uah = Math.floor(kop / 100), k = kop % 100;
    var scales = [
      { fem: true, forms: ['гривня', 'гривні', 'гривень'] },
      { fem: true, forms: ['тисяча', 'тисячі', 'тисяч'] },
      { fem: false, forms: ['мільйон', 'мільйони', 'мільйонів'] },
      { fem: false, forms: ['мільярд', 'мільярди', 'мільярдів'] }
    ];
    var words = [];
    if (uah === 0) words = ['нуль', 'гривень'];
    else {
      var n = uah, i = 0, chunks = [];
      while (n > 0 && i < scales.length) {
        var tri = n % 1000;
        // Нульова трійка пропускається, крім одиниць гривень: слово «гривень» потрібне завжди
        // (1000 → «одна тисяча гривень»). plural(0) дає форму «гривень».
        if (tri || i === 0) {
          var part = triadWords(tri, scales[i].fem);
          part.push(plural(tri, scales[i].forms));
          chunks.unshift(part.join(' '));
        }
        n = Math.floor(n / 1000); i++;
      }
      words = [chunks.join(' ')];
    }
    var text = words.join(' ').replace(/\s+/g, ' ').trim();
    text = text.charAt(0).toUpperCase() + text.slice(1);
    return text + ' ' + String(k).padStart(2, '0') + ' ' + plural(k, ['копійка', 'копійки', 'копійок']);
  }

  // ---- Платіжний рядок НБУ (BCD, версія 002, UTF-8, функція UCT) ----
  function buildPayload(d) {
    var lines = [
      'BCD',                       // 1  службова мітка
      '002',                       // 2  версія формату
      '1',                         // 3  кодування: 1 = UTF-8
      'UCT',                       // 4  функція: кредитовий переказ
      '',                          // 5  BIC (не використовується)
      d.name,                      // 6  отримувач
      d.iban,                      // 7  IBAN
      'UAH' + kopToDot(d.kop),     // 8  сума
      d.code,                      // 9  ЄДРПОУ / РНОКПП
      '',                          // 10 код цілі (не використовується)
      '',                          // 11 референс (не використовується)
      d.purpose,                   // 12 призначення платежу
      ''                           // 13 відображення (не використовується)
    ];
    return lines.join('\n');
  }

  function base64url(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    // У браузері та Node ≥ 16 є глобальний btoa; на старіших Node — фолбек через Buffer.
    var b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64');
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  // Перевіряє всі поля і повертає { ok, errors: {поле: текст}, link, payload }.
  function buildInvoiceLink(form) {
    var errors = {};
    var name = String(form.name || '').trim().replace(/\s+/g, ' ');
    if (!name) errors.name = 'Вкажіть назву або ПІБ отримувача.';
    else if (name.length > LIMITS.name) errors.name = 'Назва отримувача — не довше ' + LIMITS.name + ' символів.';

    var ib = validateIban(form.iban);
    if (!ib.ok) errors.iban = ib.error;

    var tc = validateTaxCode(form.code);
    if (!tc.ok) errors.code = tc.error;

    var am = parseAmount(form.amount);
    if (!am.ok) errors.amount = am.error;

    var purpose = String(form.purpose || '').trim().replace(/\s+/g, ' ');
    if (!purpose) errors.purpose = 'Вкажіть призначення платежу.';
    else if (purpose.length > LIMITS.purpose) errors.purpose = 'Призначення платежу — не довше ' + LIMITS.purpose + ' символів.';

    if (Object.keys(errors).length) return { ok: false, errors: errors };
    var payload = buildPayload({ name: name, iban: ib.iban, kop: am.kop, code: tc.code, purpose: purpose });
    return { ok: true, errors: {}, payload: payload, link: NBU_QR_BASE + base64url(payload), bank: ib.bank };
  }

  // --- «Рахунки з доказом»: номер, дата і відбиток кожного рахунку ---
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function formatDate(dt) {
    return pad2(dt.getDate()) + '.' + pad2(dt.getMonth() + 1) + '.' + dt.getFullYear();
  }

  function defaultPurpose(no, date) {
    return 'Оплата за рахунком №' + no + ' від ' + date;
  }

  // Рядок, з якого рахується відбиток (SHA-256). Порядок полів фіксований і все
  // нормалізоване — однаковий рахунок завжди дає однаковий відбиток, а зміна
  // хоч однієї цифри (суми, IBAN, номера) дає зовсім інший.
  function canonicalInvoice(d) {
    var ib = validateIban(d.iban);
    var tc = validateTaxCode(d.code);
    var am = parseAmount(d.amount);
    return [
      'ARVIS-INVOICE-1',
      String(d.no || ''),
      String(d.date || ''),
      String(d.name || '').trim().replace(/\s+/g, ' '),
      ib.ok ? ib.iban : cleanIban(d.iban),
      tc.ok ? tc.code : String(d.code || '').replace(/\s+/g, ''),
      am.ok ? String(am.kop) : '',
      String(d.purpose || '').trim().replace(/\s+/g, ' ')
    ].join('\n');
  }

  // Відбиток для людей: перші 16 знаків hex групами по 4 — «a1b2 c3d4 e5f6 0718».
  function shortPrint(hex) {
    return String(hex || '').slice(0, 16).replace(/(.{4})(?=.)/g, '$1 ');
  }

  return {
    formatDate: formatDate,
    defaultPurpose: defaultPurpose,
    canonicalInvoice: canonicalInvoice,
    shortPrint: shortPrint,
    LIMITS: LIMITS,
    BANKS: BANKS,
    NBU_QR_BASE: NBU_QR_BASE,
    validateIban: validateIban,
    makeIban: makeIban,
    formatIban: formatIban,
    validateTaxCode: validateTaxCode,
    parseAmount: parseAmount,
    formatMoney: formatMoney,
    calcItems: calcItems,
    amountInWords: amountInWords,
    buildPayload: buildPayload,
    base64url: base64url,
    buildInvoiceLink: buildInvoiceLink
  };
});
