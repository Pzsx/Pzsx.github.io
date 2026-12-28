/*
 * QR 송금 — 순수 자바스크립트 QR 코드 인코더
 * ISO/IEC 18004 · 바이트 모드(UTF-8) · 오류 정정 레벨 M · 버전 1~15
 * 외부 라이브러리/CDN 없이 오프라인에서도 즉시 동작합니다.
 */
(function (global) {
  'use strict';

  // 버전별 RS 블록 (ECC M): [블록 수, 블록 전체 코드워드, 블록 데이터 코드워드]
  var RS_BLOCKS_M = {
    1:  [[1, 26, 16]],
    2:  [[1, 44, 28]],
    3:  [[1, 70, 44]],
    4:  [[2, 50, 32]],
    5:  [[2, 67, 43]],
    6:  [[4, 43, 27]],
    7:  [[4, 49, 31]],
    8:  [[2, 60, 38], [2, 61, 39]],
    9:  [[3, 58, 36], [2, 59, 37]],
    10: [[4, 69, 43], [1, 70, 44]],
    11: [[1, 80, 50], [4, 81, 51]],
    12: [[6, 58, 36], [2, 59, 37]],
    13: [[8, 59, 37], [1, 60, 38]],
    14: [[4, 64, 40], [5, 65, 41]],
    15: [[5, 65, 41], [5, 66, 42]]
  };

  // 버전별 정렬 패턴 중심 좌표
  var ALIGN_POS = {
    1:  [],
    2:  [6, 18],
    3:  [6, 22],
    4:  [6, 26],
    5:  [6, 30],
    6:  [6, 34],
    7:  [6, 22, 38],
    8:  [6, 24, 42],
    9:  [6, 26, 46],
    10: [6, 28, 50],
    11: [6, 30, 54],
    12: [6, 32, 58],
    13: [6, 34, 62],
    14: [6, 26, 46, 66],
    15: [6, 26, 48, 70]
  };

  var MAX_VERSION = 15;
  var G15 = 0x537;
  var G18 = 0x1f25;
  var G15_MASK = 0x5412;
  var ECC_M = 0; // ECC 레벨 M 의 비트 값 (00)

  // ---------- GF(256) / Reed-Solomon ----------
  var EXP = new Uint8Array(512);
  var LOG = new Uint8Array(256);

  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xff;
  }

  (function initTables() {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x = gfMul(x, 2);
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();

  function rsGenerator(degree) {
    // g(x) = Π(x + α^i) — g[k] 는 x^k 의 계수
    var g = [1];
    for (var i = 0; i < degree; i++) {
      var ng = new Array(g.length + 1);
      for (var t = 0; t < ng.length; t++) ng[t] = 0;
      var root = EXP[i];
      for (var j = 0; j < g.length; j++) {
        ng[j] ^= gfMul(g[j], root);
        ng[j + 1] ^= g[j];
      }
      g = ng;
    }
    return g;
  }

  function rsRemainder(data, ecLen) {
    var gen = rsGenerator(ecLen); // gen[ecLen] === 1 (최고차항)
    var rem = new Array(ecLen);
    for (var i = 0; i < ecLen; i++) rem[i] = 0;
    for (var d = 0; d < data.length; d++) {
      var factor = data[d] ^ rem[0];
      for (var s = 0; s < ecLen - 1; s++) rem[s] = rem[s + 1];
      rem[ecLen - 1] = 0;
      if (factor !== 0) {
        for (var j = 0; j < ecLen; j++) {
          rem[j] ^= gfMul(gen[ecLen - 1 - j], factor);
        }
      }
    }
    return rem;
  }

  // ---------- BCH ----------
  function bchDigit(data) {
    var digit = 0;
    while (data !== 0) {
      digit++;
      data >>>= 1;
    }
    return digit;
  }

  function typeInfoBits(data) {
    var d = data << 10;
    while (bchDigit(d) - bchDigit(G15) >= 0) {
      d ^= G15 << (bchDigit(d) - bchDigit(G15));
    }
    return ((data << 10) | d) ^ G15_MASK;
  }

  function typeNumberBits(num) {
    var d = num << 12;
    while (bchDigit(d) - bchDigit(G18) >= 0) {
      d ^= G18 << (bchDigit(d) - bchDigit(G18));
    }
    return (num << 12) | d;
  }

  // ---------- UTF-8 ----------
  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.codePointAt(i);
      if (c > 0xffff) i++;
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      } else if (c < 0x10000) {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      } else {
        out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      }
    }
    return out;
  }

  // ---------- 용량 / 버전 선택 ----------
  function totalDataCodewords(version) {
    var blocks = RS_BLOCKS_M[version];
    var sum = 0;
    for (var i = 0; i < blocks.length; i++) sum += blocks[i][0] * blocks[i][2];
    return sum;
  }

  function byteCapacity(version) {
    var bits = totalDataCodewords(version) * 8 - 4 - (version < 10 ? 8 : 16);
    return Math.floor(bits / 8);
  }

  function chooseVersion(byteLen) {
    for (var v = 1; v <= MAX_VERSION; v++) {
      if (byteLen <= byteCapacity(v)) return v;
    }
    return 0;
  }

  // ---------- 데이터 코드워드 ----------
  function buildDataCodewords(bytes, version) {
    var totalData = totalDataCodewords(version);
    var capacityBits = totalData * 8;
    var bits = [];
    var i;

    function push(val, len) {
      for (var k = len - 1; k >= 0; k--) bits.push((val >>> k) & 1);
    }

    push(4, 4); // 바이트 모드
    push(bytes.length, version < 10 ? 8 : 16);
    for (i = 0; i < bytes.length; i++) push(bytes[i], 8);

    var term = Math.min(4, capacityBits - bits.length);
    for (i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    var out = [];
    for (i = 0; i < bits.length; i += 8) {
      var b = 0;
      for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      out.push(b);
    }
    var pads = [0xec, 0x11];
    var p = 0;
    while (out.length < totalData) {
      out.push(pads[p % 2]);
      p++;
    }
    return out;
  }

  function buildCodewords(dataCodewords, version) {
    var blocks = RS_BLOCKS_M[version];
    var dcBlocks = [];
    var ecBlocks = [];
    var offset = 0;
    var maxDc = 0;
    var maxEc = 0;
    var r;
    for (r = 0; r < blocks.length; r++) {
      var count = blocks[r][0];
      var total = blocks[r][1];
      var dcCount = blocks[r][2];
      var ecCount = total - dcCount;
      for (var n = 0; n < count; n++) {
        var dc = dataCodewords.slice(offset, offset + dcCount);
        offset += dcCount;
        var ec = rsRemainder(dc, ecCount);
        dcBlocks.push(dc);
        ecBlocks.push(ec);
        if (dcCount > maxDc) maxDc = dcCount;
        if (ecCount > maxEc) maxEc = ecCount;
      }
    }
    var out = [];
    var i;
    for (i = 0; i < maxDc; i++) {
      for (r = 0; r < dcBlocks.length; r++) {
        if (i < dcBlocks[r].length) out.push(dcBlocks[r][i]);
      }
    }
    for (i = 0; i < maxEc; i++) {
      for (r = 0; r < ecBlocks.length; r++) {
        if (i < ecBlocks[r].length) out.push(ecBlocks[r][i]);
      }
    }
    return out;
  }

  // ---------- 매트릭스 ----------
  function maskBit(mask, row, col) {
    switch (mask) {
      case 0: return (row + col) % 2 === 0;
      case 1: return row % 2 === 0;
      case 2: return col % 3 === 0;
      case 3: return (row + col) % 3 === 0;
      case 4: return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
      case 5: return ((row * col) % 2) + ((row * col) % 3) === 0;
      case 6: return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
      case 7: return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
    }
    return false;
  }

  function buildMatrix(version, codewords, mask) {
    var size = version * 4 + 17;
    var modules = [];
    var x, y, i, r, c;
    for (y = 0; y < size; y++) {
      var rowArr = new Array(size);
      for (x = 0; x < size; x++) rowArr[x] = null;
      modules.push(rowArr);
    }

    function setFinder(top, left) {
      for (r = -1; r <= 7; r++) {
        if (top + r < 0 || top + r >= size) continue;
        for (c = -1; c <= 7; c++) {
          if (left + c < 0 || left + c >= size) continue;
          var dark =
            (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
            (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4);
          modules[top + r][left + c] = dark;
        }
      }
    }
    setFinder(0, 0);
    setFinder(size - 7, 0);
    setFinder(0, size - 7);

    // 정렬 패턴
    var pos = ALIGN_POS[version];
    for (i = 0; i < pos.length; i++) {
      for (var j = 0; j < pos.length; j++) {
        var ar = pos[i];
        var ac = pos[j];
        if (modules[ar][ac] !== null) continue;
        for (r = -2; r <= 2; r++) {
          for (c = -2; c <= 2; c++) {
            modules[ar + r][ac + c] =
              r === -2 || r === 2 || c === -2 || c === 2 || (r === 0 && c === 0);
          }
        }
      }
    }

    // 타이밍 패턴
    for (i = 8; i < size - 8; i++) {
      if (modules[6][i] === null) modules[6][i] = i % 2 === 0;
      if (modules[i][6] === null) modules[i][6] = i % 2 === 0;
    }

    // 포맷 정보
    var fmt = typeInfoBits((ECC_M << 3) | mask);
    for (i = 0; i < 15; i++) {
      var modV = ((fmt >>> i) & 1) === 1;
      if (i < 6) modules[i][8] = modV;
      else if (i < 8) modules[i + 1][8] = modV;
      else modules[size - 15 + i][8] = modV;
    }
    for (i = 0; i < 15; i++) {
      var modH = ((fmt >>> i) & 1) === 1;
      if (i < 8) modules[8][size - i - 1] = modH;
      else if (i < 9) modules[8][15 - i - 1 + 1] = modH;
      else modules[8][15 - i - 1] = modH;
    }
    modules[size - 8][8] = true; // 고정 흑색 모듈

    // 버전 정보 (v7 이상)
    if (version >= 7) {
      var vbits = typeNumberBits(version);
      for (i = 0; i < 18; i++) {
        var mv1 = ((vbits >>> i) & 1) === 1;
        modules[Math.floor(i / 3)][(i % 3) + size - 8 - 3] = mv1;
      }
      for (i = 0; i < 18; i++) {
        var mv2 = ((vbits >>> i) & 1) === 1;
        modules[(i % 3) + size - 8 - 3][Math.floor(i / 3)] = mv2;
      }
    }

    // 데이터 배치 (지그재그) + 마스크
    var inc = -1;
    var row = size - 1;
    var bitIndex = 7;
    var byteIndex = 0;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      while (true) {
        for (var cc = 0; cc < 2; cc++) {
          var curCol = col - cc;
          if (modules[row][curCol] === null) {
            var dark = false;
            if (byteIndex < codewords.length) {
              dark = ((codewords[byteIndex] >>> bitIndex) & 1) === 1;
            }
            if (maskBit(mask, row, curCol)) dark = !dark;
            modules[row][curCol] = dark;
            bitIndex--;
            if (bitIndex === -1) {
              byteIndex++;
              bitIndex = 7;
            }
          }
        }
        row += inc;
        if (row < 0 || row >= size) {
          row -= inc;
          inc = -inc;
          break;
        }
      }
    }
    return modules;
  }

  function lostPoint(modules) {
    var size = modules.length;
    var score = 0;
    var row, col, r, c, i;

    // 규칙 1: 같은 색 3x3 블록
    for (row = 0; row < size; row++) {
      for (col = 0; col < size; col++) {
        var same = 0;
        var dark = modules[row][col];
        for (r = -1; r <= 1; r++) {
          if (row + r < 0 || row + r >= size) continue;
          for (c = -1; c <= 1; c++) {
            if (col + c < 0 || col + c >= size) continue;
            if (r === 0 && c === 0) continue;
            if (modules[row + r][col + c] === dark) same++;
          }
        }
        if (same > 5) score += 3 + same - 5;
      }
    }

    // 규칙 2: 같은 색 2x2 블록
    for (row = 0; row < size - 1; row++) {
      for (col = 0; col < size - 1; col++) {
        var cnt = 0;
        if (modules[row][col]) cnt++;
        if (modules[row + 1][col]) cnt++;
        if (modules[row][col + 1]) cnt++;
        if (modules[row + 1][col + 1]) cnt++;
        if (cnt === 0 || cnt === 4) score += 3;
      }
    }

    // 규칙 3: 파인더 유사 패턴 (1:1:3:1:1 + 여백 4칸)
    function isFinderLike(get) {
      return (
        get(0) && !get(1) && get(2) && get(3) && get(4) && !get(5) && get(6) &&
        ((!get(-1) && !get(-2) && !get(-3) && !get(-4)) ||
          (!get(7) && !get(8) && !get(9) && !get(10)))
      );
    }
    for (row = 0; row < size; row++) {
      for (col = 0; col < size - 6; col++) {
        (function (rr, cc) {
          if (isFinderLike(function (k) {
            var idx = cc + k;
            if (idx < 0 || idx >= size) return false;
            return modules[rr][idx];
          })) score += 40;
        })(row, col);
      }
    }
    for (col = 0; col < size; col++) {
      for (row = 0; row < size - 6; row++) {
        (function (rr, cc) {
          if (isFinderLike(function (k) {
            var idx = rr + k;
            if (idx < 0 || idx >= size) return false;
            return modules[idx][cc];
          })) score += 40;
        })(row, col);
      }
    }

    // 규칙 4: 흑백 비율 편차
    var darkCount = 0;
    for (i = 0; i < size; i++) {
      for (var j = 0; j < size; j++) if (modules[i][j]) darkCount++;
    }
    var ratio = Math.abs((100 * darkCount) / (size * size) - 50) / 5;
    score += Math.floor(ratio) * 10;
    return score;
  }

  // ---------- 공개 API ----------
  function make(text) {
    var bytes = utf8Bytes(String(text));
    var version = chooseVersion(bytes.length);
    if (!version) return null;
    var data = buildDataCodewords(bytes, version);
    var codewords = buildCodewords(data, version);
    var best = null;
    var bestScore = Infinity;
    var bestMask = 0;
    for (var mask = 0; mask < 8; mask++) {
      var modules = buildMatrix(version, codewords, mask);
      var score = lostPoint(modules);
      if (score < bestScore) {
        bestScore = score;
        best = modules;
        bestMask = mask;
      }
    }
    return {
      version: version,
      size: best.length,
      mask: bestMask,
      modules: best
    };
  }

  function draw(canvas, text, opts) {
    opts = opts || {};
    var scale = Math.max(1, Math.round(opts.scale || 8));
    var margin = opts.margin == null ? 4 : opts.margin;
    var dark = opts.dark || '#101828';
    var light = opts.light || '#ffffff';
    var qr = make(text);
    if (!qr) return null;
    var total = (qr.size + margin * 2) * scale;
    canvas.width = total;
    canvas.height = total;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, total, total);
    ctx.fillStyle = dark;
    for (var y = 0; y < qr.size; y++) {
      var x = 0;
      while (x < qr.size) {
        if (qr.modules[y][x]) {
          var start = x;
          while (x < qr.size && qr.modules[y][x]) x++;
          ctx.fillRect((margin + start) * scale, (margin + y) * scale, (x - start) * scale, scale);
        } else {
          x++;
        }
      }
    }
    return qr;
  }

  global.QRPayQR = {
    make: make,
    draw: draw,
    byteCapacity: byteCapacity,
    maxBytes: byteCapacity(MAX_VERSION)
  };
})(typeof window !== 'undefined' ? window : this);
