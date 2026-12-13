/*
 * Мінімальний генератор QR-кодів (байтовий режим, UTF-8, версії 1–40).
 * Без залежностей: працює в браузері (window.TTQR) і в Node (require).
 * Алгоритм за стандартом ISO/IEC 18004; таблиці ECC — як у відкритій
 * реалізації Nayuki (MIT).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TTQR = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ECL = { L: 0, M: 1, Q: 2, H: 3 };
  var FORMAT_BITS = [1, 0, 3, 2]; // L, M, Q, H

  var ECC_PER_BLOCK = [
    [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
  ];
  var NUM_BLOCKS = [
    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
  ];

  // ---------- арифметика GF(256), поліном 0x11D ----------
  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xff;
  }

  function rsDivisor(degree) {
    var result = [];
    for (var i = 0; i < degree - 1; i++) result.push(0);
    result.push(1);
    var root = 1;
    for (var k = 0; k < degree; k++) {
      for (var j = 0; j < result.length; j++) {
        result[j] = gfMul(result[j], root);
        if (j + 1 < result.length) result[j] ^= result[j + 1];
      }
      root = gfMul(root, 0x02);
    }
    return result;
  }

  function rsRemainder(data, divisor) {
    var result = divisor.map(function () { return 0; });
    data.forEach(function (b) {
      var factor = b ^ result.shift();
      result.push(0);
      divisor.forEach(function (coef, i) { result[i] ^= gfMul(coef, factor); });
    });
    return result;
  }

  // ---------- ємність ----------
  function rawDataModules(ver) {
    var result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var numAlign = Math.floor(ver / 7) + 2;
      result -= (25 * numAlign - 10) * numAlign - 55;
      if (ver >= 7) result -= 36;
    }
    return result;
  }

  function dataCodewords(ver, ecl) {
    return Math.floor(rawDataModules(ver) / 8) - ECC_PER_BLOCK[ecl][ver] * NUM_BLOCKS[ecl][ver];
  }

  function utf8Bytes(str) {
    var out = [];
    var enc = unescape(encodeURIComponent(String(str)));
    for (var i = 0; i < enc.length; i++) out.push(enc.charCodeAt(i));
    return out;
  }

  function alignmentPositions(ver) {
    if (ver === 1) return [];
    var size = ver * 4 + 17;
    var numAlign = Math.floor(ver / 7) + 2;
    var step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
    var result = [6];
    for (var pos = size - 7; result.length < numAlign; pos -= step) result.splice(1, 0, pos);
    return result;
  }

  function maskBit(mask, x, y) {
    switch (mask) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return (x * y) % 2 + (x * y) % 3 === 0;
      case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
      default: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
    }
  }

  function formatBits(ecl, mask) {
    var data = (FORMAT_BITS[ecl] << 3) | mask;
    var rem = data;
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }

  function versionBits(ver) {
    var rem = ver;
    for (var i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    return (ver << 12) | rem;
  }

  // ---------- побудова матриці ----------
  function Matrix(ver) {
    this.version = ver;
    this.size = ver * 4 + 17;
    this.modules = [];
    this.isFunc = [];
    for (var y = 0; y < this.size; y++) {
      this.modules.push(new Array(this.size).fill(false));
      this.isFunc.push(new Array(this.size).fill(false));
    }
  }
  Matrix.prototype.setF = function (x, y, dark) {
    this.modules[y][x] = dark;
    this.isFunc[y][x] = true;
  };
  Matrix.prototype.drawFormat = function (ecl, mask) {
    var bits = formatBits(ecl, mask), s = this.size, i;
    var bit = function (i) { return ((bits >>> i) & 1) !== 0; };
    for (i = 0; i <= 5; i++) this.setF(8, i, bit(i));
    this.setF(8, 7, bit(6));
    this.setF(8, 8, bit(7));
    this.setF(7, 8, bit(8));
    for (i = 9; i < 15; i++) this.setF(14 - i, 8, bit(i));
    for (i = 0; i < 8; i++) this.setF(s - 1 - i, 8, bit(i));
    for (i = 8; i < 15; i++) this.setF(8, s - 15 + i, bit(i));
    this.setF(8, s - 8, true); // темний модуль
  };
  Matrix.prototype.drawFunctionPatterns = function (ecl) {
    var s = this.size, self = this, i;
    for (i = 0; i < s; i++) {
      this.setF(6, i, i % 2 === 0);
      this.setF(i, 6, i % 2 === 0);
    }
    [[3, 3], [s - 4, 3], [3, s - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) {
        for (var dx = -4; dx <= 4; dx++) {
          var d = Math.max(Math.abs(dx), Math.abs(dy));
          var xx = c[0] + dx, yy = c[1] + dy;
          if (xx >= 0 && xx < s && yy >= 0 && yy < s) self.setF(xx, yy, d !== 2 && d !== 4);
        }
      }
    });
    var al = alignmentPositions(this.version), n = al.length;
    for (i = 0; i < n; i++) {
      for (var j = 0; j < n; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue;
        for (var dy2 = -2; dy2 <= 2; dy2++) {
          for (var dx2 = -2; dx2 <= 2; dx2++) {
            this.setF(al[i] + dx2, al[j] + dy2, Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
          }
        }
      }
    }
    this.drawFormat(ecl, 0);
    if (this.version >= 7) {
      var vb = versionBits(this.version);
      for (i = 0; i < 18; i++) {
        var dark = ((vb >>> i) & 1) !== 0;
        var a = s - 11 + (i % 3), b = Math.floor(i / 3);
        this.setF(a, b, dark);
        this.setF(b, a, dark);
      }
    }
  };
  Matrix.prototype.drawCodewords = function (data) {
    var s = this.size, i = 0;
    for (var right = s - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < s; vert++) {
        for (var j = 0; j < 2; j++) {
          var x = right - j;
          var upward = ((right + 1) & 2) === 0;
          var y = upward ? s - 1 - vert : vert;
          if (!this.isFunc[y][x] && i < data.length * 8) {
            this.modules[y][x] = ((data[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0;
            i++;
          }
        }
      }
    }
  };
  Matrix.prototype.applyMask = function (mask) {
    for (var y = 0; y < this.size; y++) {
      for (var x = 0; x < this.size; x++) {
        if (!this.isFunc[y][x] && maskBit(mask, x, y)) this.modules[y][x] = !this.modules[y][x];
      }
    }
  };

  function penalty(m) {
    var s = m.length, score = 0, x, y, run, i;
    // правило 1: серії одного кольору
    for (var pass = 0; pass < 2; pass++) {
      for (y = 0; y < s; y++) {
        run = 1;
        for (x = 1; x <= s; x++) {
          var same = x < s && (pass ? m[x][y] === m[x - 1][y] : m[y][x] === m[y][x - 1]);
          if (same) run++;
          else { if (run >= 5) score += 3 + (run - 5); run = 1; }
        }
      }
    }
    // правило 2: блоки 2×2
    for (y = 0; y < s - 1; y++) {
      for (x = 0; x < s - 1; x++) {
        var c = m[y][x];
        if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) score += 3;
      }
    }
    // правило 3: схожі на шукач візерунки
    var p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (y = 0; y < s; y++) {
      for (x = 0; x + 11 <= s; x++) {
        var h1 = true, h2 = true, v1 = true, v2 = true;
        for (i = 0; i < 11; i++) {
          var hv = m[y][x + i] ? 1 : 0, vv = m[x + i][y] ? 1 : 0;
          if (hv !== p1[i]) h1 = false;
          if (hv !== p2[i]) h2 = false;
          if (vv !== p1[i]) v1 = false;
          if (vv !== p2[i]) v2 = false;
        }
        score += 40 * ((h1 ? 1 : 0) + (h2 ? 1 : 0) + (v1 ? 1 : 0) + (v2 ? 1 : 0));
      }
    }
    // правило 4: баланс темних модулів
    var dark = 0;
    for (y = 0; y < s; y++) for (x = 0; x < s; x++) if (m[y][x]) dark++;
    var total = s * s;
    var k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    score += Math.max(0, k) * 10;
    return score;
  }

  /**
   * encode(text, ecl='M') → { version, size, mask, ecl, modules: boolean[][] }
   */
  function encode(text, eclName) {
    var ecl = ECL[eclName || 'M'];
    if (ecl === undefined) throw new Error('Невідомий рівень корекції: ' + eclName);
    var bytes = utf8Bytes(text);
    var ver, ccBits, capacityBits;
    for (ver = 1; ver <= 40; ver++) {
      ccBits = ver <= 9 ? 8 : 16;
      capacityBits = dataCodewords(ver, ecl) * 8;
      if (4 + ccBits + bytes.length * 8 <= capacityBits) break;
    }
    if (ver > 40) throw new Error('Забагато даних для QR-коду');

    var bits = [];
    var put = function (val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4);
    put(bytes.length, ccBits);
    bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, capacityBits - bits.length));
    put(0, (8 - (bits.length % 8)) % 8);
    for (var pad = 0xec; bits.length < capacityBits; pad ^= 0xec ^ 0x11) put(pad, 8);

    var data = [];
    for (var i = 0; i < bits.length; i += 8) {
      var v = 0;
      for (var j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      data.push(v);
    }

    // блоки, ECC, перемежування
    var numBlocks = NUM_BLOCKS[ecl][ver], eccLen = ECC_PER_BLOCK[ecl][ver];
    var rawCodewords = Math.floor(rawDataModules(ver) / 8);
    var numShort = numBlocks - (rawCodewords % numBlocks);
    var shortLen = Math.floor(rawCodewords / numBlocks);
    var div = rsDivisor(eccLen), blocks = [], k = 0;
    for (i = 0; i < numBlocks; i++) {
      var dat = data.slice(k, k + shortLen - eccLen + (i < numShort ? 0 : 1));
      k += dat.length;
      var ecc = rsRemainder(dat, div);
      if (i < numShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    var all = [];
    for (i = 0; i < blocks[0].length; i++) {
      for (j = 0; j < blocks.length; j++) {
        if (i !== shortLen - eccLen || j >= numShort) all.push(blocks[j][i]);
      }
    }

    var best = null, bestScore = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      var mx = new Matrix(ver);
      mx.drawFunctionPatterns(ecl);
      mx.drawCodewords(all);
      mx.applyMask(mask);
      mx.drawFormat(ecl, mask);
      var sc = penalty(mx.modules);
      if (sc < bestScore) { bestScore = sc; best = { m: mx, mask: mask }; }
    }
    return {
      version: ver,
      size: best.m.size,
      mask: best.mask,
      ecl: eclName || 'M',
      modules: best.m.modules,
      isFunction: best.m.isFunc,
      codewords: all
    };
  }

  /** SVG-шлях із темних модулів (горизонтальні серії злиті), одиниця = 1 модуль. */
  function toPath(qr, offset) {
    var o = offset || 0, d = '';
    for (var y = 0; y < qr.size; y++) {
      var x = 0;
      while (x < qr.size) {
        if (!qr.modules[y][x]) { x++; continue; }
        var start = x;
        while (x < qr.size && qr.modules[y][x]) x++;
        d += 'M' + (start + o) + ' ' + (y + o) + 'h' + (x - start) + 'v1h-' + (x - start) + 'z';
      }
    }
    return d;
  }

  return {
    encode: encode,
    toPath: toPath,
    _internal: {
      gfMul: gfMul, rsDivisor: rsDivisor, rsRemainder: rsRemainder,
      dataCodewords: dataCodewords, rawDataModules: rawDataModules,
      formatBits: formatBits, versionBits: versionBits,
      alignmentPositions: alignmentPositions, utf8Bytes: utf8Bytes,
      ECL: ECL, NUM_BLOCKS: NUM_BLOCKS, ECC_PER_BLOCK: ECC_PER_BLOCK
    }
  };
});
