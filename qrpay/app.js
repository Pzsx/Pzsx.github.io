/* QR 송금 — 생성기 · 송금 화면 로직 (프레임워크 없음, 순수 JS) */
(function () {
  'use strict';

  var BANKS = window.QRPAY_BANKS || [];
  var BADGES = window.QRPAY_BADGES || {};
  var AD_CONFIG = window.AD_CONFIG || {};

  var FONT = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", "Segoe UI", sans-serif';
  var MONO = '"SF Mono", ui-monospace, "Cascadia Mono", Consolas, Menlo, monospace';

  // 자주 쓰는 12개 앱 (은행코드 또는 은행코드:앱id)
  var PRIMARY_KEYS = ['090', '004', '092', '020', '088', '081', '011:nhcok', '011:nhbank', '003', '037', '089', '011:nhallone'];

  var BANK_BY_CODE = {};
  BANKS.forEach(function (b) { BANK_BY_CODE[b.code] = b; });

  function badgeFor(icon) {
    return BADGES[icon] || { bg: '#475569', fg: '#ffffff', text: '은행' };
  }

  function makeEntry(bank, app) {
    var scheme = app ? (app.scheme || {}) : (bank.scheme || {});
    return {
      key: app ? bank.code + ':' + app.id : bank.code,
      bank: bank,
      app: app,
      name: app ? app.label : bank.name,
      bankName: bank.name,
      badge: badgeFor(bank.icon),
      prefill: !!bank.prefill || bank.code === '092',
      androidScheme: scheme.android || null,
      iosScheme: scheme.ios || null,
      androidPackage: app ? app.androidPackage : bank.androidPackage,
      schemeVerified: app ? app.schemeVerified : bank.schemeVerified,
      iosSchemeVerified: app ? app.iosSchemeVerified : bank.iosSchemeVerified
    };
  }

  var ENTRIES = [];
  var ENTRY_BY_KEY = {};
  BANKS.forEach(function (b) {
    if (b.apps && b.apps.length) {
      b.apps.forEach(function (a) {
        var e = makeEntry(b, a);
        ENTRIES.push(e);
        ENTRY_BY_KEY[e.key] = e;
      });
    } else {
      var e2 = makeEntry(b, null);
      ENTRIES.push(e2);
      ENTRY_BY_KEY[e2.key] = e2;
    }
  });

  // ---------- DOM / 유틸 ----------
  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function digitsOnly(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }

  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return Array.isArray(v) ? v : fallback;
    } catch (e) { return fallback; }
  }

  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 저장 불가 환경 무시 */ }
  }

  function utf8Len(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str).length;
    try { return unescape(encodeURIComponent(str)).length; } catch (e) { return str.length; }
  }

  function platform() {
    var ua = navigator.userAgent || '';
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    return 'desktop';
  }

  // ---------- #해시 인코딩 ----------
  // 한글 등 유니코드는 그대로 두고, 주소 구문을 깨뜨리는 문자만 퍼센트 인코딩한다.
  function minimalEnc(s) {
    return Array.from(String(s)).map(function (ch) {
      var cp = ch.codePointAt(0);
      if (cp < 0x20 || cp === 0x7f || ' %&#+=?'.indexOf(ch) >= 0) return encodeURIComponent(ch);
      return ch;
    }).join('');
  }

  function safeDec(s) {
    try { return decodeURIComponent(s); } catch (e) { return s; }
  }

  function buildHash(d) {
    var parts = ['v=1', 'b=' + minimalEnc(d.bank.code), 'a=' + minimalEnc(d.account)];
    if (d.holder) parts.push('n=' + minimalEnc(d.holder));
    if (d.memo) parts.push('m=' + minimalEnc(d.memo));
    if (d.amount) parts.push('amt=' + minimalEnc(d.amount));
    return parts.join('&');
  }

  function fullUrl(hash) {
    return location.origin + location.pathname + '#' + hash;
  }

  function parseHash() {
    var raw = location.hash ? location.hash.slice(1) : '';
    if (!raw) return null;
    var parts = raw.split('&');
    var o = {};
    for (var i = 0; i < parts.length; i++) {
      var idx = parts[i].indexOf('=');
      if (idx < 0) continue;
      o[parts[i].slice(0, idx)] = safeDec(parts[i].slice(idx + 1));
    }
    if (o.v !== '1' || !o.b || !o.a) return null;
    var code = String(o.b).split(':')[0];
    var bank = BANK_BY_CODE[code];
    if (!bank) return null;
    var account = digitsOnly(o.a).slice(0, 20);
    if (!account) return null;
    var amount = o.amt ? digitsOnly(o.amt).slice(0, 12) : '';
    if (amount === '0') amount = '';
    return {
      bank: bank,
      account: account,
      holder: (o.n || '').trim().slice(0, 40),
      memo: (o.m || '').trim().slice(0, 60),
      amount: amount
    };
  }

  // ---------- 클립보드 / 토스트 ----------
  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { ta.setSelectionRange(0, text.length); } catch (e) {}
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }

  function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).catch(function () { legacyCopy(text); });
        return;
      }
    } catch (e) {}
    legacyCopy(text);
  }

  // ---------- 광고 슬롯 ----------
  function mountAd(el) {
    if (!el) return;
    if (!AD_CONFIG || !AD_CONFIG.enabled) {
      el.hidden = true;
      el.innerHTML = '';
      return;
    }
    el.hidden = false;
    el.innerHTML = '';
    if (AD_CONFIG.type === 'iframe' && AD_CONFIG.src) {
      var f = document.createElement('iframe');
      f.src = AD_CONFIG.src;
      f.loading = 'lazy';
      f.title = '광고';
      f.setAttribute('scrolling', 'no');
      f.style.cssText = 'display:block;width:100%;border:0;min-height:' + (AD_CONFIG.minHeight || 100) + 'px';
      el.appendChild(f);
    } else if (AD_CONFIG.type === 'adsense' && AD_CONFIG.adsenseClient && AD_CONFIG.adsenseSlot) {
      var ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.setAttribute('data-ad-client', AD_CONFIG.adsenseClient);
      ins.setAttribute('data-ad-slot', AD_CONFIG.adsenseSlot);
      ins.setAttribute('data-ad-format', 'auto');
      ins.setAttribute('data-full-width-responsive', 'true');
      el.appendChild(ins);
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(AD_CONFIG.adsenseClient);
      s.crossOrigin = 'anonymous';
      s.onload = function () { try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {} };
      el.appendChild(s);
    } else if (AD_CONFIG.type === 'script' && AD_CONFIG.scriptSrc) {
      var sc = document.createElement('script');
      sc.async = true;
      sc.src = AD_CONFIG.scriptSrc;
      el.appendChild(sc);
    } else if (AD_CONFIG.type === 'html' && AD_CONFIG.html) {
      el.innerHTML = AD_CONFIG.html;
    } else {
      el.hidden = true;
    }
  }

  // ============================================================
  //  생성기 화면
  // ============================================================
  var gen = { bank: null, account: '', holder: '', amount: '', memo: '' };
  var saved = loadJSON('qrpay.saved', []);
  var currentHash = '';
  var currentUrl = '';

  function badgeSpan(bd, cls) {
    return '<span class="badge ' + cls + '" style="background:' + bd.bg + ';color:' + bd.fg + '">' + esc(bd.text) + '</span>';
  }

  function renderBankSelected() {
    var el = $('bank-selected');
    if (!gen.bank) {
      el.className = 'select-value placeholder';
      el.textContent = '은행을 선택하세요';
      return;
    }
    el.className = 'select-value';
    el.innerHTML = badgeSpan(badgeFor(gen.bank.icon), 'badge-sm') + '<span class="sel-name">' + esc(gen.bank.name) + '</span>';
  }

  function openBankModal() {
    $('bank-modal').hidden = false;
    $('bank-select-btn').setAttribute('aria-expanded', 'true');
    $('bank-search').value = '';
    renderBankList('');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { try { $('bank-search').focus(); } catch (e) {} }, 40);
  }

  function closeBankModal() {
    $('bank-modal').hidden = true;
    $('bank-select-btn').setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  function renderBankList(q) {
    q = String(q || '').trim().toLowerCase();
    var list = BANKS.filter(function (b) {
      if (!q) return true;
      var hay = [b.name, b.copyName, b.code, b.category].concat(b.alias || []).join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
    var ul = $('bank-list');
    if (!list.length) {
      ul.innerHTML = '<li class="bank-empty">검색 결과가 없어요</li>';
      return;
    }
    ul.innerHTML = list.map(function (b) {
      var bd = badgeFor(b.icon);
      return '<li><button type="button" class="bank-opt" role="option" data-code="' + esc(b.code) + '">' +
        badgeSpan(bd, 'badge-sm') +
        '<span class="opt-name">' + esc(b.name) + '</span>' +
        '<span class="opt-code">' + esc(b.code) + '</span></button></li>';
    }).join('');
  }

  function currentData() {
    return {
      bank: gen.bank,
      account: gen.account,
      holder: gen.holder.trim(),
      memo: gen.memo.trim(),
      amount: gen.amount
    };
  }

  function setQrButtons(enabled) {
    $('btn-poster').disabled = !enabled;
    $('btn-mini').disabled = !enabled;
    $('btn-image-preview').disabled = !enabled;
    $('btn-copy-link').disabled = !enabled;
    $('btn-preview').disabled = !enabled;
  }

  function updatePreview() {
    var d = currentData();
    var canvas = $('qr-canvas');
    var stage = $('qr-stage');
    var empty = $('qr-empty');
    var errEl = $('qr-err');
    var metaEl = $('preview-meta');

    var err = '';
    var qr = null;
    currentHash = '';
    currentUrl = '';

    if (!d.bank || !d.account) {
      // 입력 대기 — 빈 상태 유지
    } else if (d.account.length < 6) {
      err = '계좌번호를 조금 더 입력해 주세요.';
    } else if (d.account.length > 20) {
      err = '계좌번호가 너무 길어요.';
    } else {
      var hash = buildHash(d);
      var url = fullUrl(hash);
      if (utf8Len(url) > window.QRPayQR.maxBytes) {
        err = '내용이 너무 길어 QR을 만들 수 없어요. 메모를 조금 줄여 주세요.';
      } else {
        var qrData = window.QRPayQR.make(url);
        if (!qrData) {
          err = 'QR 코드를 만들 수 없어요. 내용을 줄여 주세요.';
        } else {
          var scale = Math.max(2, Math.floor(560 / (qrData.size + 8)));
          qr = window.QRPayQR.draw(canvas, url, { scale: scale, margin: 4, dark: '#101828', light: '#ffffff' });
          if (qr) {
            currentHash = hash;
            currentUrl = url;
          }
        }
      }
    }

    var ok = !!qr && !err;
    canvas.hidden = !ok;
    empty.hidden = ok || !!err;
    stage.classList.toggle('has-qr', ok);
    errEl.hidden = !err;
    errEl.textContent = err;
    metaEl.hidden = !ok;
    setQrButtons(ok);

    if (ok) {
      var bd = badgeFor(d.bank.icon);
      var html = '<div class="preview-bank">' + badgeSpan(bd, 'badge-sm') + '<span>' + esc(d.bank.name) + '</span></div>';
      if (d.holder) html += '<div class="preview-line"><span class="k">예금주</span><span class="v">' + esc(d.holder) + '</span></div>';
      html += '<div class="preview-line"><span class="k">계좌번호</span><span class="v mono">' + esc(d.account) + '</span></div>';
      if (d.amount) html += '<div class="preview-line"><span class="k">금액</span><span class="v amount">₩ ' + Number(d.amount).toLocaleString('ko-KR') + '</span></div>';
      if (d.memo) html += '<div class="preview-line"><span class="k">메모</span><span class="v">' + esc(d.memo) + '</span></div>';
      metaEl.innerHTML = html;
    } else {
      metaEl.innerHTML = '';
    }
  }

  function renderSaved() {
    var ul = $('saved-list');
    if (!saved.length) {
      ul.innerHTML = '<li class="saved-empty">아직 저장한 계좌가 없어요. 위에서 입력한 뒤 <span class="nobreak">‘현재 계좌 저장’</span>을 눌러 보세요.</li>';
      return;
    }
    ul.innerHTML = saved.map(function (s, i) {
      var b = BANK_BY_CODE[s.bank];
      if (!b) return '';
      var bd = badgeFor(b.icon);
      return '<li class="saved-item">' +
        badgeSpan(bd, 'badge-sm') +
        '<div class="saved-info">' +
          '<div class="saved-top"><span class="saved-bank">' + esc(b.name) + '</span>' +
          (s.holder ? '<span class="saved-holder">' + esc(s.holder) + '</span>' : '') + '</div>' +
          '<div class="saved-acc">' + esc(s.account) + '</div>' +
        '</div>' +
        '<div class="saved-btns">' +
          '<button type="button" data-act="load" data-i="' + i + '">불러오기</button>' +
          '<button type="button" class="del" data-act="del" data-i="' + i + '">삭제</button>' +
        '</div>' +
      '</li>';
    }).join('');
  }

  function saveAccount() {
    var d = currentData();
    if (!d.bank || d.account.length < 6) {
      toast('은행과 계좌번호를 먼저 입력해 주세요');
      return;
    }
    saved = saved.filter(function (s) { return !(s.bank === d.bank.code && s.account === d.account); });
    saved.unshift({ bank: d.bank.code, account: d.account, holder: d.holder });
    if (saved.length > 8) saved = saved.slice(0, 8);
    saveJSON('qrpay.saved', saved);
    renderSaved();
    toast('내 계좌에 저장했어요 (이 기기에만 보관)');
  }

  function loadSaved(i) {
    var s = saved[i];
    if (!s) return;
    var b = BANK_BY_CODE[s.bank];
    if (!b) return;
    gen.bank = b;
    gen.account = s.account;
    gen.holder = s.holder || '';
    $('inp-account').value = s.account;
    $('inp-holder').value = s.holder || '';
    renderBankSelected();
    updatePreview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast('저장한 계좌를 불러왔어요');
  }

  function deleteSaved(i) {
    if (!saved[i]) return;
    saved.splice(i, 1);
    saveJSON('qrpay.saved', saved);
    renderSaved();
    toast('저장한 계좌를 삭제했어요');
  }

  // ---------- 포스터 PNG ----------
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fitText(ctx, text, maxWidth, startSize, weight, family) {
    var size = startSize;
    ctx.font = weight + ' ' + size + 'px ' + family;
    while (size > 18 && ctx.measureText(text).width > maxWidth) {
      size -= 2;
      ctx.font = weight + ' ' + size + 'px ' + family;
    }
    if (ctx.measureText(text).width > maxWidth) {
      var t = text;
      while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) t = t.slice(0, -1);
      return t + '…';
    }
    return text;
  }

  function renderPoster() {
    var d = currentData();
    if (!d.bank || !d.account || !currentUrl) return null;
    var qr = window.QRPayQR.make(currentUrl);
    if (!qr) return null;

    var W = 1080, H = 1350;
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var ctx = c.getContext('2d');
    var cx = W / 2;

    // 배경
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#e7efff');
    bg.addColorStop(0.55, '#f4f7fc');
    bg.addColorStop(1, '#e6f7f0');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 카드
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 48;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, 56, 56, W - 112, H - 112, 52);
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'center';

    // 브랜드
    ctx.fillStyle = '#2563eb';
    ctx.font = '800 30px ' + FONT;
    ctx.fillText('Pz Lab · QR 송금', cx, 138);

    // 제목
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 60px ' + FONT;
    ctx.fillText('계좌 QR로 간편 송금', cx, 232);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 29px ' + FONT;
    ctx.fillText('카메라로 스캔하면 계좌번호가 복사돼요', cx, 292);

    // QR 박스
    var boxSize = 560;
    var boxX = (W - boxSize) / 2;
    var boxY = 350;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    roundRect(ctx, boxX, boxY, boxSize, boxSize, 32);
    ctx.fill();
    ctx.stroke();

    var innerPad = 34;
    var cell = Math.floor((boxSize - innerPad * 2) / qr.size);
    var qrPx = cell * qr.size;
    var qx = Math.round(boxX + (boxSize - qrPx) / 2);
    var qy = Math.round(boxY + (boxSize - qrPx) / 2);
    ctx.fillStyle = '#101828';
    for (var y = 0; y < qr.size; y++) {
      for (var x = 0; x < qr.size; x++) {
        if (qr.modules[y][x]) ctx.fillRect(qx + x * cell, qy + y * cell, cell, cell);
      }
    }

    // 은행 배지 + 이름
    var bd = badgeFor(d.bank.icon);
    var badgeCy = 992;
    ctx.beginPath();
    ctx.arc(cx, badgeCy, 42, 0, Math.PI * 2);
    ctx.fillStyle = bd.bg;
    ctx.fill();
    ctx.fillStyle = bd.fg;
    var bSize = bd.text.length <= 2 ? 30 : (bd.text.length === 3 ? 24 : 20);
    ctx.font = '800 ' + bSize + 'px ' + FONT;
    ctx.textBaseline = 'middle';
    ctx.fillText(bd.text, cx, badgeCy + 2);
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = '#334155';
    ctx.font = '800 36px ' + FONT;
    ctx.fillText(fitText(ctx, d.bank.name, W - 260, 36, '800', FONT), cx, 1086);

    var ty = 1086;
    if (d.holder) {
      ty += 62;
      ctx.fillStyle = '#0f172a';
      var holderTxt = fitText(ctx, d.holder, W - 240, 46, '800', FONT);
      ctx.font = '800 46px ' + FONT;
      ctx.fillText(holderTxt, cx, ty);
    }
    ty += 60;
    ctx.fillStyle = '#0f172a';
    var accTxt = fitText(ctx, d.account, W - 220, 42, '700', MONO);
    ctx.font = '700 42px ' + MONO;
    ctx.fillText(accTxt, cx, ty);

    var extras = [];
    if (d.amount) extras.push('₩ ' + Number(d.amount).toLocaleString('ko-KR'));
    if (d.memo) extras.push(d.memo);
    if (extras.length) {
      ty += 56;
      ctx.fillStyle = '#2563eb';
      var exTxt = fitText(ctx, extras.join('  ·  '), W - 220, 32, '700', FONT);
      ctx.font = '700 32px ' + FONT;
      ctx.fillText(exTxt, cx, ty);
    }
    return c;
  }

  function saveCanvasPng(c, name, okMsg) {
    if (c.toBlob) {
      c.toBlob(function (blob) {
        if (!blob) { toast('이미지를 저장하지 못했어요'); return; }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        toast(okMsg);
      }, 'image/png');
    } else {
      var a2 = document.createElement('a');
      a2.href = c.toDataURL('image/png');
      a2.download = name;
      a2.click();
      toast(okMsg);
    }
  }

  function downloadPoster() {
    var c = renderPoster();
    if (!c) return;
    var d = currentData();
    var name = 'qrpay_' + (d.bank.copyName || 'bank') + '_' + d.account.slice(-4) + '.png';
    saveCanvasPng(c, name, '포스터 PNG를 저장했어요');
  }

  // ---------- 미니 3×5cm PNG (아크릴 명찰·키링 인쇄용) ----------
  var MINI_W = 900, MINI_H = 1500;
  var MINI_SCALE = 0.9; // 콘텐츠 전체(제목·QR·계좌번호·은행/예금주·간격)를 중심 기준 90%로 축소해 여백 확보

  // 글자를 maxWidth 안에 들어오게 줄이고, 최소 크기에서도 넘치면 말줄임
  function fitFont(ctx, text, maxWidth, startSize, minSize, weight, family) {
    var size = startSize;
    ctx.font = weight + ' ' + size + 'px ' + family;
    while (size > minSize && ctx.measureText(text).width > maxWidth) {
      size -= 2;
      ctx.font = weight + ' ' + size + 'px ' + family;
    }
    var t = text;
    if (ctx.measureText(t).width > maxWidth) {
      while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) t = t.slice(0, -1);
      t += '…';
    }
    return { size: size, text: t };
  }

  function renderMini() {
    var d = currentData();
    if (!d.bank || !d.account || !currentUrl) return null;
    var qr = window.QRPayQR.make(currentUrl);
    if (!qr) return null;

    var W = MINI_W, H = MINI_H;
    var PAD_X = 84;                        // 좌우 9.3% — 3cm 인쇄 기준 약 2.8mm
    var SAFE_TOP = 150, SAFE_BOTTOM = 150; // 위아래 5mm — 아크릴 베벨 대비
    var CONTENT_W = W - PAD_X * 2;
    var INK = '#111111';
    var QUIET = 4;                         // QR 조용한 여백(모둘 수)
    var S = MINI_SCALE;
    function sc(v) { return Math.round(v * S); }

    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // 흰 바탕
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    // QR: 90% 스케일 기준에 가장 가까운 정수 픽셀 모둘로 그려 인쇄에서도 계단 없이 또렷하게
    var QR_TARGET = sc(630);
    var cell = Math.max(4, Math.round(QR_TARGET / (qr.size + QUIET * 2)));
    while (cell > 4 && cell * (qr.size + QUIET * 2) > CONTENT_W) cell--;
    var qrBox = cell * (qr.size + QUIET * 2);
    var qrInner = cell * qr.size;

    var bankLine = d.bank.name + (d.holder ? ' ' + d.holder : '');
    var titleFit = d.memo ? fitFont(ctx, d.memo, CONTENT_W, sc(96), sc(48), '700', FONT) : null;
    var accFit = fitFont(ctx, d.account, CONTENT_W, sc(84), sc(46), '600', MONO);
    var bankFit = fitFont(ctx, bankLine, CONTENT_W, sc(66), sc(36), '600', FONT);

    var gapTitleQr = sc(44), gapQrAcc = sc(72), gapAccBank = sc(30);
    var blockH = (titleFit ? titleFit.size + gapTitleQr : 0) + qrBox + gapQrAcc + accFit.size + gapAccBank + bankFit.size;
    var areaH = H - SAFE_TOP - SAFE_BOTTOM;
    var y = SAFE_TOP + Math.max(0, Math.round((areaH - blockH) / 2));

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;

    // 1) 제목 (메모)
    if (titleFit) {
      ctx.font = '700 ' + titleFit.size + 'px ' + FONT;
      ctx.fillText(titleFit.text, W / 2, y + titleFit.size / 2);
      y += titleFit.size + gapTitleQr;
    }

    // 2) QR 코드 (조용한 여백 포함 가운데 정렬)
    var qx = Math.round((W - qrInner) / 2);
    var qy = y + QUIET * cell;
    for (var row = 0; row < qr.size; row++) {
      var col = 0;
      while (col < qr.size) {
        if (qr.modules[row][col]) {
          var start = col;
          while (col < qr.size && qr.modules[row][col]) col++;
          ctx.fillRect(qx + start * cell, qy + row * cell, (col - start) * cell, cell);
        } else {
          col++;
        }
      }
    }
    y += qrBox + gapQrAcc;

    // 3) 계좌번호
    ctx.font = '600 ' + accFit.size + 'px ' + MONO;
    ctx.fillText(accFit.text, W / 2, y + accFit.size / 2);
    y += accFit.size + gapAccBank;

    // 4) 은행 + 예금주
    ctx.font = '600 ' + bankFit.size + 'px ' + FONT;
    ctx.fillText(bankFit.text, W / 2, y + bankFit.size / 2);

    return c;
  }

  function downloadMini() {
    var c = renderMini();
    if (!c) { toast('미니 이미지를 만들 수 없어요'); return; }
    var d = currentData();
    var name = 'qrpay-mini-3x5-' + (d.bank.copyName || 'bank') + '-' + d.account.slice(-4) + '.png';
    name = name.replace(/[\\/:*?"<>|\s]+/g, '-');
    saveCanvasPng(c, name, '미니 3×5cm PNG를 저장했어요');
  }

  // ---------- 이미지 미리보기 모달 (포스터 4:5 · 미니 3×5cm) ----------
  var posterModalLastFocus = null;
  var previewFormat = 'poster';

  function renderPreviewCanvas(fmt) {
    return fmt === 'mini' ? renderMini() : renderPoster();
  }

  function setPreviewFormat(fmt) {
    var active = fmt === 'mini' ? 'mini' : 'poster';
    var c = renderPreviewCanvas(active);
    if (!c) {
      toast('미리보기를 만들 수 없어요');
      return false;
    }
    previewFormat = active;
    var tabs = document.querySelectorAll('.format-tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-format') === active;
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    $('poster-modal-title').textContent = active === 'mini' ? '미니 3×5cm 미리보기' : '포스터 미리보기';
    var img = $('poster-preview-img');
    img.alt = active === 'mini' ? '계좌 QR 미니 3×5cm 미리보기' : '계좌 QR 포스터 미리보기';
    img.src = c.toDataURL('image/png');
    return true;
  }

  function openPosterModal() {
    if (!setPreviewFormat('poster')) return;
    posterModalLastFocus = document.activeElement;
    $('poster-modal').hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () { try { $('btn-poster-close').focus(); } catch (e) {} }, 40);
  }

  function downloadPreview() {
    if (previewFormat === 'mini') downloadMini();
    else downloadPoster();
  }

  function closePosterModal() {
    var modal = $('poster-modal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    $('poster-preview-img').removeAttribute('src');
    if ($('bank-modal').hidden) document.body.style.overflow = '';
    if (posterModalLastFocus && posterModalLastFocus.focus) {
      try { posterModalLastFocus.focus(); } catch (e) {}
    }
    posterModalLastFocus = null;
  }

  // ============================================================
  //  송금 화면
  // ============================================================
  var pay = null;
  var recent = loadJSON('qrpay.recent', []);
  var moreOpen = false;

  function renderPay() {
    var p = pay;
    var bd = badgeFor(p.bank.icon);

    var badge = $('pay-badge');
    badge.style.background = bd.bg;
    badge.style.color = bd.fg;
    badge.textContent = bd.text;

    $('pay-bank-name').textContent = p.bank.name;
    $('pay-holder').textContent = p.holder || '';
    $('pay-account').textContent = p.account;

    if (p.amount) {
      $('pay-amount-wrap').hidden = false;
      $('pay-amount').textContent = Number(p.amount).toLocaleString('ko-KR');
    } else {
      $('pay-amount-wrap').hidden = true;
    }
    if (p.memo) {
      $('pay-memo-wrap').hidden = false;
      $('pay-memo-wrap').textContent = '“' + p.memo + '”';
    } else {
      $('pay-memo-wrap').hidden = true;
    }

    var hint = $('platform-hint');
    if (platform() === 'desktop') {
      hint.textContent = 'PC에서는 버튼을 눌러도 계좌번호만 복사돼요. 휴대폰에서 열면 송금 앱이 바로 실행돼요.';
    } else {
      hint.textContent = '버튼을 누르면 계좌번호가 복사되고, 설치된 송금 앱이 바로 열려요.';
    }

    moreOpen = false;
    hideFallback();
    renderAppGrid();
  }

  function sortByRecent(list) {
    var rec = [];
    recent.forEach(function (k) { if (rec.indexOf(k) < 0) rec.push(k); });
    var front = [];
    var rest = [];
    list.forEach(function (e) {
      if (rec.indexOf(e.key) >= 0) front.push(e);
      else rest.push(e);
    });
    front.sort(function (a, b) { return rec.indexOf(a.key) - rec.indexOf(b.key); });
    return front.concat(rest);
  }

  function renderAppGrid() {
    if (!pay) return;
    var base;
    if (moreOpen) {
      base = ENTRIES.slice();
    } else {
      base = [];
      PRIMARY_KEYS.forEach(function (k) { if (ENTRY_BY_KEY[k]) base.push(ENTRY_BY_KEY[k]); });
    }
    var list = sortByRecent(base);
    $('app-grid').innerHTML = list.map(function (e) {
      return '<button type="button" class="app-btn" data-key="' + esc(e.key) + '">' +
        (e.prefill ? '<span class="app-tag">자동 입력</span>' : '') +
        '<span class="badge badge-md" style="background:' + e.badge.bg + ';color:' + e.badge.fg + '">' + esc(e.badge.text) + '</span>' +
        '<span class="app-name">' + esc(e.name) + '</span>' +
        (e.app ? '<span class="app-sub">' + esc(e.bank.name) + '</span>' : '') +
      '</button>';
    }).join('');

    var moreBtn = $('btn-more-apps');
    moreBtn.textContent = moreOpen ? '접기' : '다른 은행·앱 더보기';
    moreBtn.setAttribute('aria-expanded', moreOpen ? 'true' : 'false');
  }

  function addRecent(key) {
    recent = [key].concat(recent.filter(function (k) { return k !== key; })).slice(0, 8);
    saveJSON('qrpay.recent', recent);
  }

  function showFallback(title, msg) {
    $('fallback-title').textContent = title;
    $('fallback-msg').textContent = msg;
    $('launch-fallback').hidden = false;
  }

  function hideFallback() {
    $('launch-fallback').hidden = true;
  }

  function buildIntent(schemeUrl, pkg) {
    var idx = schemeUrl.indexOf('://');
    var scheme = idx >= 0 ? schemeUrl.slice(0, idx) : schemeUrl;
    var rest = idx >= 0 ? schemeUrl.slice(idx + 3) : '';
    var out = 'intent://' + rest + '#Intent;scheme=' + scheme + ';';
    if (pkg) {
      out += 'package=' + pkg + ';';
      out += 'S.browser_fallback_url=' + encodeURIComponent('https://play.google.com/store/apps/details?id=' + pkg) + ';';
    }
    out += 'end';
    return out;
  }

  function launchIOS(schemeUrl, onFail) {
    var leftPage = false;
    function onVis() {
      if (document.hidden) leftPage = true;
    }
    document.addEventListener('visibilitychange', onVis);
    setTimeout(function () {
      document.removeEventListener('visibilitychange', onVis);
      if (!leftPage && !document.hidden && pay) onFail();
    }, 1800);
    location.href = schemeUrl;
  }

  function tossUrl(account, amount) {
    return 'supertoss://send?accountNo=' + encodeURIComponent(account) +
      (amount ? '&amount=' + encodeURIComponent(amount) : '');
  }

  // 플랫폼별 앱 실행 방법 계산 — 실제 발사와 분리해 둔 순수 함수
  function resolveLaunch(key, plat, p) {
    var e = ENTRY_BY_KEY[key];
    if (!e || !p) return null;
    var name = e.name;
    if (plat === 'ios') {
      if (e.prefill) return { type: 'prefill', url: tossUrl(p.account, p.amount), name: name };
      if (!e.iosScheme) {
        return {
          type: 'fallback',
          title: name + ' 앱은 아이폰에서 자동 실행을 지원하지 않아요',
          msg: '계좌번호는 복사돼 있습니다. 앱에서 붙여넣어 주세요.'
        };
      }
      return { type: 'scheme', url: e.iosScheme, name: name };
    }
    if (plat === 'android') {
      if (e.prefill) return { type: 'prefill', url: tossUrl(p.account, p.amount), name: name };
      if (!e.androidScheme) {
        return {
          type: 'fallback',
          title: name + ' 앱 자동 실행을 지원하지 않아요',
          msg: '계좌번호는 복사돼 있습니다. 앱에서 붙여넣어 주세요.'
        };
      }
      return { type: 'scheme', url: buildIntent(e.androidScheme, e.androidPackage), name: name };
    }
    return { type: 'copy' };
  }

  function onAppButtonClick(key) {
    var e = ENTRY_BY_KEY[key];
    if (!e || !pay) return;
    hideFallback();
    addRecent(key);

    var p = pay;
    var plat = platform();
    var name = e.name;

    // 1) 먼저 계좌번호를 클립보드에 자동 복사
    copyText(p.account);

    // 2) 송금 앱 실행
    if (plat === 'desktop') {
      toast('계좌번호를 복사했어요. 휴대폰에서 송금 앱이 열려요.');
    } else {
      var act = resolveLaunch(key, plat, p);
      if (!act || act.type === 'fallback') {
        toast('계좌번호를 복사했어요');
        if (act) showFallback(act.title, act.msg);
      } else {
        toast('계좌번호 복사 완료 · ' + name + ' 여는 중…');
        if (plat === 'ios') {
          launchIOS(act.url, function () {
            showFallback('앱이 열리지 않았어요', '계좌번호는 복사돼 있습니다. ' + name + ' 앱에 붙여넣어 주세요.');
          });
        } else {
          location.href = act.url;
        }
      }
    }

    renderAppGrid();
  }

  // ============================================================
  //  라우팅 / 이벤트
  // ============================================================
  function showView(name) {
    $('view-generator').hidden = name !== 'generator';
    $('view-pay').hidden = name !== 'pay';
  }

  function route() {
    if (!$('poster-modal').hidden) closePosterModal();
    window.scrollTo(0, 0);
    if (location.hash && location.hash.length > 1) {
      showView('pay');
      var parsed = parseHash();
      if (parsed) {
        pay = parsed;
        $('pay-error').hidden = true;
        $('pay-content').hidden = false;
        renderPay();
      } else {
        pay = null;
        $('pay-error').hidden = false;
        $('pay-content').hidden = true;
      }
    } else {
      pay = null;
      showView('generator');
    }
  }

  function bindGenerator() {
    $('bank-select-btn').addEventListener('click', openBankModal);
    $('bank-modal-close').addEventListener('click', closeBankModal);
    $('bank-modal').addEventListener('click', function (ev) {
      if (ev.target && ev.target.getAttribute('data-close')) closeBankModal();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (!$('poster-modal').hidden) closePosterModal();
      else if (!$('bank-modal').hidden) closeBankModal();
    });
    $('bank-search').addEventListener('input', function (ev) {
      renderBankList(ev.target.value);
    });
    $('bank-list').addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('.bank-opt') : null;
      if (!btn) return;
      var b = BANK_BY_CODE[btn.getAttribute('data-code')];
      if (!b) return;
      gen.bank = b;
      closeBankModal();
      renderBankSelected();
      updatePreview();
    });

    $('inp-account').addEventListener('input', function (ev) {
      var digits = digitsOnly(ev.target.value).slice(0, 20);
      if (ev.target.value !== digits) ev.target.value = digits;
      gen.account = digits;
      updatePreview();
    });
    $('inp-holder').addEventListener('input', function (ev) {
      gen.holder = ev.target.value;
      updatePreview();
    });
    $('inp-amount').addEventListener('input', function (ev) {
      var digits = digitsOnly(ev.target.value).slice(0, 12);
      gen.amount = digits;
      var formatted = digits ? Number(digits).toLocaleString('ko-KR') : '';
      if (ev.target.value !== formatted) ev.target.value = formatted;
      updatePreview();
    });
    $('inp-memo').addEventListener('input', function (ev) {
      gen.memo = ev.target.value;
      updatePreview();
    });

    $('btn-save-account').addEventListener('click', saveAccount);
    $('saved-list').addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('button[data-act]') : null;
      if (!btn) return;
      var i = parseInt(btn.getAttribute('data-i'), 10);
      if (btn.getAttribute('data-act') === 'load') loadSaved(i);
      else deleteSaved(i);
    });

    $('btn-poster').addEventListener('click', downloadPoster);
    $('btn-mini').addEventListener('click', downloadMini);
    $('btn-image-preview').addEventListener('click', openPosterModal);
    $('btn-poster-save').addEventListener('click', downloadPreview);
    $('btn-poster-close').addEventListener('click', closePosterModal);
    $('poster-modal-close-x').addEventListener('click', closePosterModal);
    $('format-tabs').addEventListener('click', function (ev) {
      var tab = ev.target.closest ? ev.target.closest('.format-tab') : null;
      if (!tab) return;
      setPreviewFormat(tab.getAttribute('data-format'));
    });
    $('poster-modal').addEventListener('click', function (ev) {
      if (ev.target && ev.target.getAttribute('data-close')) closePosterModal();
    });
    $('btn-copy-link').addEventListener('click', function () {
      if (!currentUrl) return;
      copyText(currentUrl);
      toast('송금 링크가 복사됐어요');
    });
    $('btn-preview').addEventListener('click', function () {
      if (!currentHash) return;
      location.hash = '#' + currentHash;
    });
  }

  function bindPay() {
    $('btn-copy-account').addEventListener('click', function () {
      if (!pay) return;
      copyText(pay.account);
      toast('계좌번호가 복사됐어요');
    });
    $('btn-copy-bank-account').addEventListener('click', function () {
      if (!pay) return;
      copyText((pay.bank.copyName || pay.bank.name) + ' ' + pay.account);
      toast('은행 + 계좌번호가 복사됐어요');
    });
    $('app-grid').addEventListener('click', function (ev) {
      var btn = ev.target.closest ? ev.target.closest('.app-btn') : null;
      if (!btn) return;
      onAppButtonClick(btn.getAttribute('data-key'));
    });
    $('btn-more-apps').addEventListener('click', function () {
      moreOpen = !moreOpen;
      renderAppGrid();
    });
    $('btn-fallback-close').addEventListener('click', hideFallback);
  }

  function init() {
    mountAd($('ad-generator'));
    mountAd($('ad-pay'));
    bindGenerator();
    bindPay();
    renderBankSelected();
    renderSaved();
    updatePreview();
    route();
    window.addEventListener('hashchange', route);
  }

  // 테스트·디버깅용 공개 API (DOM 상태와 무관한 순수 함수)
  window.QRPayApp = {
    resolveLaunch: resolveLaunch,
    buildHash: buildHash,
    parseHash: parseHash,
    platform: platform,
    renderPoster: renderPoster,
    renderMini: renderMini
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
