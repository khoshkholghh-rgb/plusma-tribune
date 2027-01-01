/* تم پیش از رندر (بدون چشمک): انتخاب ذخیره شده در plasma-theme ، در نبود آن تنظیم سیستم */
(function () {
  var t = null;
  try { t = localStorage.getItem('plasma-theme'); } catch (e) { t = null; }
  if (t !== 'light' && t !== 'dark') {
    t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  var d = document.documentElement;
  d.setAttribute('data-theme', t);
  d.classList.add('js');
  // رنگ نوار مرورگر همان رنگ زمینه تم انتخاب شده (نه فقط تنظیم سیستم)
  var bg = t === 'dark' ? '#08142B' : '#F2F5F9';
  var metas = document.querySelectorAll('meta[name="theme-color"]');
  for (var i = 0; i < metas.length; i++) metas[i].setAttribute('content', bg);
})();

/* asset guard v1: اگر فایل CSS در بار اول نیامد، خودکار دوباره تلاش می کند و در صورت نیاز یک بار صفحه را بازخوانی می کند */
(function () {
  if (window.__plasmaAssetGuard) return;
  window.__plasmaAssetGuard = true;
  var STORE = 'plasma_css_guard_v1';
  var MAX_RETRY = 2;
  function readState() { try { return JSON.parse(sessionStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; } }
  function writeState(s) { try { sessionStorage.setItem(STORE, JSON.stringify(s)); } catch (e) {} }
  function keyOf(href) { try { return new URL(href, location.href).pathname; } catch (e) { return href || ''; } }
  function retry(link) {
    if (!link || !link.parentNode) return;
    var raw = link.getAttribute('href');
    if (!raw) return;
    var key = keyOf(raw);
    var state = readState();
    var n = state[key] || 0;
    if (n >= MAX_RETRY) {
      var rk = 'plasma_css_reload:' + location.pathname;
      try {
        var last = Number(sessionStorage.getItem(rk) || 0);
        if (!last || Date.now() - last > 60000) {
          sessionStorage.setItem(rk, String(Date.now()));
          location.reload();
        }
      } catch (e) {}
      return;
    }
    state[key] = n + 1;
    writeState(state);
    var u;
    try { u = new URL(raw, location.href); } catch (e) { return; }
    u.searchParams.set('_r', String(n + 1) + '-' + Date.now());
    var next = link.cloneNode(false);
    next.href = u.pathname + u.search;
    next.onload = function () {
      var s = readState();
      if (s[key]) { delete s[key]; writeState(s); }
    };
    next.onerror = function () { retry(next); };
    link.parentNode.replaceChild(next, link);
  }
  function checkFailed() {
    var links = document.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      if (!links[i].sheet) retry(links[i]);
    }
  }
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'LINK' && /(^|\s)stylesheet(\s|$)/i.test(t.rel || '')) retry(t);
  }, true);
  if (document.readyState === 'complete') checkFailed();
  else window.addEventListener('load', function () { setTimeout(checkFailed, 0); });
})();
