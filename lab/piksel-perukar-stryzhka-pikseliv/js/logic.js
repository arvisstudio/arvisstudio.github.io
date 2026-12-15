/* Піксель-Перукар — логіка гри без DOM.
   Працює і в браузері (window.PixelLogic), і в Node (require) — для тестів. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.PixelLogic = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var SIZE = 24;
  var EMPTY = 0, FUR = 1, BALD = 2;
  var CX = 11.5, CY = 12.5, FUR_R = 11.6;

  function idx(x, y) { return y * SIZE + x; }
  function inside(x, y) { return x >= 0 && y >= 0 && x < SIZE && y < SIZE; }

  /* Кудлатий кіт: майже кругла куля шерсті з вушками. */
  function isFurCell(x, y) {
    var dx = x - CX, dy = y - CY;
    if (dx * dx + dy * dy <= FUR_R * FUR_R) return true;
    // вушка стирчать над кулею
    if (y <= 4 && (Math.abs(x - 5) <= y * 0.7 || Math.abs(x - 18) <= y * 0.7)) return true;
    return false;
  }

  /* Мордочка: ці клітинки входять у будь-який образець. */
  var FACE = { x0: 7, x1: 16, y0: 10, y1: 16 };
  var EYES = [[8, 11], [9, 11], [14, 11], [15, 11]];
  var NOSE = [[11, 14], [12, 14]];
  var MOUTH = [[10, 15], [13, 15]];

  function isFace(x, y) {
    return x >= FACE.x0 && x <= FACE.x1 && y >= FACE.y0 && y <= FACE.y1;
  }

  function dist(x, y) { var dx = x - CX, dy = y - CY; return Math.sqrt(dx * dx + dy * dy); }

  /* Клієнти: кожен наступний — менше часу й тонший силует. */
  var CLIENTS = [
    { id: "kulia", name: "Барсик", style: "Акуратна куля", request: "Просто кругленько, без фанатизму.",
      time: 45, hint: true, shape: function (x, y) { return dist(x, y) <= 8.2; } },
    { id: "kub", name: "Мурчик", style: "Куб", request: "Хочу бути квадратним, як піксель.",
      time: 42, hint: true, shape: function (x, y) { return x >= 4 && x <= 19 && y >= 5 && y <= 20; } },
    { id: "irokez", name: "Рижик", style: "Ірокез", request: "Коротко з боків, гребінь угору!",
      time: 40, hint: true, shape: function (x, y) {
        return dist(x, y) <= 7.2 || (x >= 10 && x <= 13 && y <= 6);
      } },
    { id: "vushka", name: "Пушок", style: "Вушка", request: "Голова кругла, вушка гострі.",
      time: 38, hint: false, shape: function (x, y) {
        if (dist(x, y) <= 7.2) return true;
        return y <= 7 && (Math.abs(x - 5) <= y * 0.7 || Math.abs(x - 18) <= y * 0.7);
      } },
    { id: "serdechko", name: "Муся", style: "Сердечко", request: "На побачення. Зробіть романтично.",
      time: 35, hint: false, shape: function (x, y) {
        var u = (x - 11.5) / 8.5, v = (12 - y) / 8.5;
        var a = u * u + v * v - 1;
        return a * a * a - u * u * v * v * v <= 0;
      } },
    { id: "romb", name: "Кузя", style: "Ромб", request: "Гострі кути — мій стиль.",
      time: 32, hint: false, shape: function (x, y) { return Math.abs(x - CX) + Math.abs(y - CY) <= 9.5; } },
    { id: "korona", name: "Граф", style: "Корона", request: "Я король двору. Хай усі бачать.",
      time: 30, hint: false, shape: function (x, y) {
        if (x >= 4 && x <= 19 && y >= 7 && y <= 19) return true;
        if (y >= 3 && y <= 6) return (x >= 4 && x <= 6) || (x >= 10 && x <= 13) || (x >= 17 && x <= 19);
        return false;
      } }
  ];

  function makeFur() {
    var g = new Uint8Array(SIZE * SIZE);
    for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) if (isFurCell(x, y)) g[idx(x, y)] = FUR;
    return g;
  }

  /* Образець = форма клієнта ∩ шерсть ∪ мордочка. */
  function makeTarget(client) {
    var fur = makeFur();
    var t = new Uint8Array(SIZE * SIZE);
    for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
      var i = idx(x, y);
      if (fur[i] && (client.shape(x, y) || isFace(x, y))) t[i] = 1;
    }
    return t;
  }

  function createRound(clientIndex) {
    var client = CLIENTS[clientIndex];
    if (!client) throw new Error("Немає клієнта " + clientIndex);
    var fur = makeFur();
    return { clientIndex: clientIndex, client: client, before: fur, cells: new Uint8Array(fur), target: makeTarget(client) };
  }

  /* Зрізати одну клітинку. Повертає "cut" | "bald" | null. */
  function cut(round, x, y) {
    if (!inside(x, y)) return null;
    var i = idx(x, y);
    if (round.cells[i] !== FUR) return null;
    if (round.target[i]) { round.cells[i] = BALD; return "bald"; }
    round.cells[i] = EMPTY; return "cut";
  }

  /* Клітинки на відрізку (Брезенхем) — щоб швидкий свайп нічого не пропускав. */
  function lineCells(x0, y0, x1, y1) {
    var out = [], dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    var sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy;
    for (var guard = 0; guard < 200; guard++) {
      out.push([x0, y0]);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return out;
  }

  function cutLine(round, x0, y0, x1, y1) {
    var res = { cut: 0, bald: 0 };
    lineCells(x0, y0, x1, y1).forEach(function (p) {
      var r = cut(round, p[0], p[1]);
      if (r) res[r]++;
    });
    return res;
  }

  function counts(round) {
    var furTotal = 0, targetTotal = 0, cutExtra = 0, bald = 0, left = 0;
    for (var i = 0; i < round.before.length; i++) {
      if (!round.before[i]) continue;
      furTotal++;
      if (round.target[i]) { targetTotal++; if (round.cells[i] === BALD) bald++; }
      else if (round.cells[i] === EMPTY) cutExtra++; else left++;
    }
    return { furTotal: furTotal, targetTotal: targetTotal, removable: furTotal - targetTotal, cutExtra: cutExtra, bald: bald, left: left };
  }

  /* Відсоток збігу: IoU залишку шерсті з образцем, нормований так,
     що неторканий кіт = 0 %, ідеальна стрижка = 100 %. */
  function matchPercent(c) {
    if (c.removable === 0) return 100;
    var inter = c.targetTotal - c.bald;
    var union = c.targetTotal + (c.removable - c.cutExtra);
    var iou = inter / union, iou0 = c.targetTotal / c.furTotal;
    var m = (iou - iou0) / (1 - iou0);
    return Math.max(0, Math.min(100, Math.round(m * 100)));
  }

  function starsFor(match, bald) {
    var s = match >= 92 ? 3 : match >= 75 ? 2 : match >= 50 ? 1 : 0;
    if (bald > 2 && s > 2) s = 2;
    if (bald >= 10 && s > 1) s = 1;
    return s;
  }

  function verdictFor(stars, bald) {
    if (stars === 3) return "Шедевр";
    if (bald >= 10) return stars ? "Ну… сміливо" : "Лисий, але гордий";
    if (stars === 2) return "Модно! Кіт муркоче";
    if (stars === 1) return "Ну… сміливо";
    return "Кіт пише скаргу";
  }

  /* Підсумок раунду. timeLeft — цілі секунди, що лишились. */
  function evaluate(round, timeLeft) {
    var c = counts(round);
    var match = matchPercent(c);
    var stars = starsFor(match, c.bald);
    var bonus = match >= 50 ? Math.max(0, Math.floor(timeLeft || 0)) * 5 : 0;
    var score = Math.max(0, match * 10 + bonus - c.bald * 20);
    return { match: match, stars: stars, score: score, bald: c.bald, cutExtra: c.cutExtra, left: c.left,
      removable: c.removable, verdict: verdictFor(stars, c.bald), done: c.left === 0 };
  }

  /* Рекорди: { [clientId]: {score, match, stars} }. Повертає нову мапу й чи це новий рекорд. */
  function mergeBest(best, clientId, result) {
    var map = {};
    for (var k in (best || {})) map[k] = best[k];
    var prev = map[clientId];
    var better = !prev || result.score > prev.score;
    if (better) map[clientId] = { score: result.score, match: result.match, stars: result.stars };
    // «новий рекорд» за 0 очок не святкуємо
    return { best: map, isNew: better && result.score > 0 };
  }

  /* Рекорди з localStorage: биті записи (не число, від'ємні очки, чужі ключі) відкидаємо,
     щоб на екрані не з'являлось «undefined» чи «NaN». */
  function parseBest(text) {
    var v;
    try { v = JSON.parse(text || "{}"); } catch (e) { return {}; }
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    var out = {};
    CLIENTS.forEach(function (c) {
      var e = v[c.id];
      if (!e || typeof e !== "object" || typeof e.score !== "number" || !isFinite(e.score) || e.score < 0) return;
      var match = typeof e.match === "number" && isFinite(e.match) ? Math.max(0, Math.min(100, Math.round(e.match))) : 0;
      var stars = typeof e.stars === "number" && isFinite(e.stars) ? Math.max(0, Math.min(3, Math.round(e.stars))) : 0;
      out[c.id] = { score: Math.round(e.score), match: match, stars: stars };
    });
    return out;
  }

  /* Чи кіт уже хоч трохи підстрижений — інакше «Готово» не завершує раунд, а підказує. */
  function hasCuts(round) {
    var c = counts(round);
    return c.cutExtra + c.bald > 0;
  }

  return {
    SIZE: SIZE, EMPTY: EMPTY, FUR: FUR, BALD: BALD,
    CLIENTS: CLIENTS, EYES: EYES, NOSE: NOSE, MOUTH: MOUTH,
    idx: idx, isFace: isFace, makeFur: makeFur, makeTarget: makeTarget, createRound: createRound,
    cut: cut, lineCells: lineCells, cutLine: cutLine, counts: counts, matchPercent: matchPercent,
    starsFor: starsFor, verdictFor: verdictFor, evaluate: evaluate, mergeBest: mergeBest, parseBest: parseBest, hasCuts: hasCuts
  };
});
