/* Піксель-Перукар — інтерфейс: екрани, малювання, таймер, пауза, PNG. */
(function () {
  "use strict";
  var L = window.PixelLogic;
  var N = L.SIZE;
  var BEST_KEY = "pikselPerukar.best.v1";

  function $(id) { return document.getElementById(id); }

  /* Кольори беремо зі змінних arvis.css; запасні — ті самі значення бренду (якщо CSS не завантажився офлайн). */
  var FALLBACK = { paper: "#f4f0e6", sheet: "#fffdf8", ink: "#12141a", teal: "#12c2b0", sun: "#ffcf3f", coral: "#ff5a3c", line: "#d9d1c1", muted: "#57534b" };
  var C = {};
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    Object.keys(FALLBACK).forEach(function (k) {
      C[k] = (cs.getPropertyValue("--a-" + k) || "").trim() || FALLBACK[k];
    });
  }

  /* ---------- сховище рекордів ---------- */
  function loadBest() {
    try { return L.parseBest(localStorage.getItem(BEST_KEY)); } catch (e) { return {}; }
  }
  function saveBest(best) {
    try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch (e) { /* приватний режим — живемо без рекордів */ }
  }

  /* ---------- малювання кота ---------- */
  var FACE_MARKS = [];
  L.EYES.forEach(function (p) { FACE_MARKS.push({ x: p[0], y: p[1], kind: "eye" }); });
  L.NOSE.forEach(function (p) { FACE_MARKS.push({ x: p[0], y: p[1], kind: "nose" }); });
  L.MOUTH.forEach(function (p) { FACE_MARKS.push({ x: p[0], y: p[1], kind: "mouth" }); });

  // ctx, ox, oy, size — малюємо сітку в квадрат; cells — стан клітинок; outline — масив образця для підказки
  function drawCat(ctx, ox, oy, size, cells, outline) {
    var s = size / N;
    ctx.fillStyle = C.sheet;
    ctx.fillRect(ox, oy, size, size);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var v = cells[L.idx(x, y)];
      if (v === L.EMPTY) continue;
      ctx.fillStyle = v === L.BALD ? C.coral : C.sun;
      ctx.fillRect(ox + x * s, oy + y * s, Math.ceil(s), Math.ceil(s));
    }
    // тонка сітка — щоб було видно пікселі
    if (s >= 8) {
      ctx.strokeStyle = C.line; ctx.lineWidth = 1;
      ctx.beginPath();
      for (var i = 1; i < N; i++) {
        var p = Math.round(i * s) + 0.5;
        ctx.moveTo(ox + p, oy); ctx.lineTo(ox + p, oy + size);
        ctx.moveTo(ox, oy + p); ctx.lineTo(ox + size, oy + p);
      }
      ctx.stroke();
    }
    // мордочка
    FACE_MARKS.forEach(function (m) {
      var v = cells[L.idx(m.x, m.y)];
      if (v === L.EMPTY) return;
      var x0 = ox + m.x * s, y0 = oy + m.y * s;
      if (m.kind === "eye") { ctx.fillStyle = C.ink; ctx.fillRect(x0, y0, Math.ceil(s), Math.ceil(s)); }
      else if (m.kind === "nose") { ctx.fillStyle = v === L.BALD ? C.ink : C.coral; ctx.fillRect(x0, y0 + s * 0.15, Math.ceil(s), s * 0.7); }
      else { ctx.fillStyle = C.ink; ctx.fillRect(x0, y0 + s * 0.55, Math.ceil(s), Math.max(1, s * 0.25)); }
    });
    // лінія крою для перших клієнтів
    if (outline) {
      ctx.strokeStyle = C.teal; ctx.lineWidth = Math.max(2, s * 0.14);
      ctx.beginPath();
      for (var yy = 0; yy < N; yy++) for (var xx = 0; xx < N; xx++) {
        if (!outline[L.idx(xx, yy)]) continue;
        var a = ox + xx * s, b = oy + yy * s;
        if (yy === 0 || !outline[L.idx(xx, yy - 1)]) { ctx.moveTo(a, b); ctx.lineTo(a + s, b); }
        if (yy === N - 1 || !outline[L.idx(xx, yy + 1)]) { ctx.moveTo(a, b + s); ctx.lineTo(a + s, b + s); }
        if (xx === 0 || !outline[L.idx(xx - 1, yy)]) { ctx.moveTo(a, b); ctx.lineTo(a, b + s); }
        if (xx === N - 1 || !outline[L.idx(xx + 1, yy)]) { ctx.moveTo(a + s, b); ctx.lineTo(a + s, b + s); }
      }
      ctx.stroke();
    }
  }

  function targetCells(target) {
    var g = new Uint8Array(target.length);
    for (var i = 0; i < target.length; i++) g[i] = target[i] ? L.FUR : L.EMPTY;
    return g;
  }

  function paint(canvas, cells, outline) {
    drawCat(canvas.getContext("2d"), 0, 0, canvas.width, cells, outline);
  }

  /* ---------- екрани ---------- */
  var screens = { start: $("screen-start"), game: $("screen-game"), result: $("screen-result") };
  function show(name) {
    Object.keys(screens).forEach(function (k) { screens[k].hidden = k !== name; });
  }

  // розмір полотна в реальних пікселях екрана, кратний 24 — лінії сітки рівні й чіткі
  // і саме полотно на екрані трохи вужчаємо до цілого числа клітинок (рамку враховуємо окремо)
  function fitCanvas(canvas) {
    canvas.style.width = "";
    var css = canvas.clientWidth;
    if (!css) return; // екран прихований — поміряємо, коли покажемо
    var dpr = window.devicePixelRatio || 1;
    var w = Math.max(N * 4, Math.floor(css * dpr / N) * N);
    if (canvas.width !== w) { canvas.width = w; canvas.height = w; }
    var border = canvas.offsetWidth - canvas.clientWidth;
    canvas.style.width = (w / dpr + border) + "px";
  }

  function renderStart() {
    fitCanvas($("start-cat"));
    paint($("start-cat"), L.makeFur());
    var best = loadBest(), done = 0, stars = 0;
    L.CLIENTS.forEach(function (c) { if (best[c.id]) { done++; stars += best[c.id].stars || 0; } });
    $("start-best").textContent = done
      ? "Обслужено клієнтів: " + done + " з " + L.CLIENTS.length + " · зірок: " + stars + "/" + L.CLIENTS.length * 3
      : "Клієнтів: " + L.CLIENTS.length + ". Кожен наступний — вибагливіший і квапиться.";
  }

  /* ---------- гра ---------- */
  var game = null; // { round, timeLeft (мс), total, paused, last, raf, pointer }
  var grid = $("grid");

  function startRound(index) {
    readColors();
    var round = L.createRound(index);
    var c = round.client;
    game = { round: round, total: c.time * 1000, timeLeft: c.time * 1000, paused: false, over: false, last: 0, raf: 0, pointer: null };
    $("hud-client").textContent = (index + 1) + "/" + L.CLIENTS.length;
    $("client-name").textContent = "Клієнт: " + c.name;
    $("client-style").textContent = "«" + c.style + "»";
    $("client-request").textContent = c.request;
    paint($("client-target"), targetCells(round.target));
    $("pause").hidden = true;
    showDoneHint(false);
    $("live-bald").parentNode.classList.remove("pp-oops");
    show("game");
    redrawGrid();
    updateLive();
    updateTimer();
    game.last = performance.now();
    game.raf = requestAnimationFrame(tick);
  }

  function redrawGrid() {
    fitCanvas(grid);
    paint(grid, game.round.cells, game.round.client.hint ? game.round.target : null);
  }

  function updateLive() {
    var r = L.evaluate(game.round, 0);
    $("live-match").textContent = r.match;
    $("live-bald").textContent = r.bald;
    return r;
  }

  // підказка стає на місце рядка «Збіг / Лисини»; на вузькому екрані вона у два рядки,
  // тож блок під сіткою трохи вищий (кнопка «Готово» зсувається вниз), але сітка не стрибає
  function showDoneHint(on) {
    $("done-hint").hidden = !on;
    $("live").hidden = on;
  }

  function updateTimer() {
    var sec = Math.ceil(game.timeLeft / 1000);
    $("timer-text").textContent = sec;
    $("timer-fill").style.width = (100 * game.timeLeft / game.total).toFixed(1) + "%";
    $("timer-text").parentNode.classList.toggle("low", sec <= 10);
  }

  function tick(now) {
    if (!game || game.over || game.paused) return;
    game.timeLeft -= Math.min(250, now - game.last);
    game.last = now;
    if (game.timeLeft <= 0) { game.timeLeft = 0; updateTimer(); finish(true); return; }
    updateTimer();
    game.raf = requestAnimationFrame(tick);
  }

  function setPaused(p) {
    if (!game || game.over || game.paused === p) return;
    game.paused = p;
    game.pointer = null;
    $("pause").hidden = !p;
    if (p) { cancelAnimationFrame(game.raf); $("btn-resume").focus(); }
    else { game.last = performance.now(); game.raf = requestAnimationFrame(tick); $("btn-pause").focus(); }
  }

  function cellAt(ev) {
    var rect = grid.getBoundingClientRect();
    var x = Math.floor((ev.clientX - rect.left) / rect.width * N);
    var y = Math.floor((ev.clientY - rect.top) / rect.height * N);
    return [Math.max(0, Math.min(N - 1, x)), Math.max(0, Math.min(N - 1, y))];
  }

  function applyCut(from, to) {
    var res = L.cutLine(game.round, from[0], from[1], to[0], to[1]);
    if (!res.cut && !res.bald) return;
    showDoneHint(false);
    redrawGrid();
    var r = updateLive();
    if (res.bald) {
      $("live-bald").parentNode.classList.add("pp-oops");
      if (navigator.vibrate) { try { navigator.vibrate(30); } catch (e) { /* немає вібро */ } }
    }
    if (r.done) finish(false);
  }

  grid.addEventListener("pointerdown", function (ev) {
    if (!game || game.over || game.paused) return;
    ev.preventDefault();
    try { grid.setPointerCapture(ev.pointerId); } catch (e) { /* старі браузери */ }
    var c = cellAt(ev);
    game.pointer = { id: ev.pointerId, cell: c };
    applyCut(c, c);
  });
  grid.addEventListener("pointermove", function (ev) {
    if (!game || !game.pointer || game.pointer.id !== ev.pointerId || game.over || game.paused) return;
    var c = cellAt(ev);
    var prev = game.pointer.cell;
    if (c[0] === prev[0] && c[1] === prev[1]) return;
    game.pointer.cell = c;
    applyCut(prev, c);
  });
  function endPointer(ev) { if (game && game.pointer && game.pointer.id === ev.pointerId) game.pointer = null; }
  grid.addEventListener("pointerup", endPointer);
  grid.addEventListener("pointercancel", endPointer);
  grid.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });

  /* ---------- підсумок ---------- */
  var lastResult = null;

  function starsSvg(n) {
    var pts = "12,2 15,9 22,9 16.5,13.5 18.5,21 12,16.5 5.5,21 7.5,13.5 2,9 9,9";
    var html = "";
    for (var i = 0; i < 3; i++) html += '<svg viewBox="0 0 24 24" aria-hidden="true"' + (i < n ? ' class="on"' : "") + '><polygon points="' + pts + '"/></svg>';
    return html;
  }

  function finish(timeout) {
    if (!game || game.over) return;
    game.over = true;
    game.pointer = null;
    cancelAnimationFrame(game.raf);
    var round = game.round;
    var res = L.evaluate(round, Math.ceil(game.timeLeft / 1000));
    var merged = L.mergeBest(loadBest(), round.client.id, res);
    saveBest(merged.best);
    lastResult = { round: round, res: res, best: merged.best[round.client.id], isNew: merged.isNew, timeout: timeout };

    $("res-kicker").textContent = "Гра закінчена · " + (timeout ? "час вийшов" : "клієнт " + (round.clientIndex + 1) + "/" + L.CLIENTS.length);
    $("res-verdict").textContent = res.verdict;
    paint($("res-before"), round.before);
    paint($("res-after"), round.cells);
    paint($("res-target"), targetCells(round.target));
    $("res-match").textContent = res.match + "%";
    $("res-stars").innerHTML = starsSvg(res.stars);
    $("res-stars").setAttribute("aria-label", res.stars + " з 3 зірок");
    $("res-score").textContent = res.score;
    $("res-best").textContent = lastResult.best.score;
    $("res-best-label").textContent = merged.isNew ? "новий рекорд!" : "рекорд";
    var last = round.clientIndex >= L.CLIENTS.length - 1;
    $("btn-next").textContent = last ? "З першого клієнта" : "Наступний клієнт";
    show("result");
    $("btn-next").focus();
  }

  /* ---------- PNG для друга ---------- */
  function drawStar(ctx, cx, cy, r, on) {
    var pts = [[12, 2], [15, 9], [22, 9], [16.5, 13.5], [18.5, 21], [12, 16.5], [5.5, 21], [7.5, 13.5], [2, 9], [9, 9]];
    var k = r / 10;
    ctx.beginPath();
    pts.forEach(function (p, i) {
      var x = cx + (p[0] - 12) * k, y = cy + (p[1] - 12) * k;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = on ? C.sun : C.sheet; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke();
  }

  function framed(ctx, x, y, w, h, fill) {
    ctx.fillStyle = C.ink; ctx.fillRect(x + 6, y + 6, w, h);           // тінь зі зсувом, без розмиття
    ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
    ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  }

  function buildPng() {
    var r = lastResult, W = 900, H = 600;
    var cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.ink; ctx.textBaseline = "alphabetic";
    ctx.font = '800 36px "Unbounded", sans-serif';
    ctx.fillText("Піксель-Перукар", 40, 66);
    ctx.font = '500 20px "Geologica", sans-serif';
    ctx.fillStyle = C.muted;
    ctx.fillText("Клієнт: " + r.round.client.name + " · запит «" + r.round.client.style + "»", 40, 102);

    var panels = [["До", r.round.before], ["Після", r.round.cells], ["Образець", targetCells(r.round.target)]];
    panels.forEach(function (p, i) {
      var x = 40 + i * 284, y = 130, S = 240; // 240 = 24 × 10: рівні клітинки
      framed(ctx, x, y, S + 6, S + 6, C.sheet);
      drawCat(ctx, x + 3, y + 3, S, p[1]);
      ctx.fillStyle = C.ink; ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(p[0], x, y + S + 40);
    });

    framed(ctx, 40, 434, 814, 120, C.sheet);
    ctx.fillStyle = C.ink; ctx.font = '800 30px "Unbounded", sans-serif';
    ctx.fillText(r.res.verdict, 64, 484);
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText("Збіг " + r.res.match + "% · " + r.res.score + " очок · лисин " + r.res.bald, 64, 526);
    for (var i = 0; i < 3; i++) drawStar(ctx, 720 + i * 46, 492, 20, i < r.res.stars);

    ctx.fillStyle = C.muted; ctx.font = '400 16px "Geologica", sans-serif';
    ctx.fillText("Зроблено в Arvis · t.me/arvisstudio_bot", 40, 588);
    return cv;
  }

  function savePng() {
    if (!lastResult) return;
    var go = function () {
      var cv = buildPng();
      var name = "piksel-perukar-" + lastResult.round.client.id + ".png";
      cv.toBlob(function (blob) {
        if (!blob) return;
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      }, "image/png");
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go, go); else go();
  }

  /* ---------- кнопки ---------- */
  $("btn-start").addEventListener("click", function () { startRound(0); });
  $("btn-pause").addEventListener("click", function () { setPaused(true); });
  $("btn-resume").addEventListener("click", function () { setPaused(false); });
  $("btn-quit").addEventListener("click", function () {
    if (game) { game.over = true; cancelAnimationFrame(game.raf); }
    show("start"); renderStart();
  });
  $("btn-done").addEventListener("click", function () {
    if (!game || game.over || game.paused) return;
    // порожній стан: нічого не зрізано — не завершуємо раунд з 0 %, а підказуємо
    if (!L.hasCuts(game.round)) { showDoneHint(true); return; }
    finish(false);
  });
  $("btn-again").addEventListener("click", function () { startRound(lastResult.round.clientIndex); });
  $("btn-next").addEventListener("click", function () {
    startRound((lastResult.round.clientIndex + 1) % L.CLIENTS.length);
  });
  $("btn-png").addEventListener("click", savePng);
  $("btn-menu").addEventListener("click", function () { show("start"); renderStart(); });

  document.addEventListener("keydown", function (ev) {
    if (!game || game.over || screens.game.hidden) return;
    if (ev.key === "Tab" && game.paused) {
      // фокус не тікає з діалогу паузи: Продовжити <-> У меню
      ev.preventDefault();
      ($(document.activeElement && document.activeElement.id === "btn-resume" ? "btn-quit" : "btn-resume")).focus();
      return;
    }
    if (ev.key === "Escape" || ev.key === "p" || ev.key === "з") { ev.preventDefault(); setPaused(!game.paused); }
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) setPaused(true); });
  window.addEventListener("resize", function () {
    if (game && !screens.game.hidden) redrawGrid();
    else if (!screens.start.hidden) renderStart();
  });

  readColors();
  show("start");
  renderStart();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { readColors(); renderStart(); });
})();
