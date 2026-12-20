/* پلاسما تریبون: پاسپورت سفر (مهر هر سالن) ، ایستگاه بعدی ، تاریخ امروز.
   داده فقط در مرورگر همین کاربر (localStorage) می ماند ؛ چیزی به جایی فرستاده نمی شود. */
(function () {
  'use strict';
  var KEY = 'plusma-tribune-passport';
  var FA = '۰۱۲۳۴۵۶۷۸۹';
  function fa(n) { return String(n).replace(/[0-9]/g, function (d) { return FA.charAt(Number(d)); }); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var bar = document.querySelector('.tsb');
  if (!bar) return;
  var order = (bar.getAttribute('data-salons') || '').split(',');
  var here = document.body.getAttribute('data-salon') || '';

  var seen = [];
  try { seen = JSON.parse(localStorage.getItem(KEY) || '[]') || []; } catch (e) { seen = []; }
  if (here && seen.indexOf(here) < 0) {
    seen.push(here);
    try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* مرور خصوصی */ }
  }
  var count = order.filter(function (id) { return seen.indexOf(id) > -1; }).length;
  var total = order.length;

  // حلقه ها
  $$('.tsb-ring').forEach(function (r) {
    var fg = r.querySelector('.tsb-ring-fg');
    if (fg) fg.style.strokeDashoffset = String(97.4 * (1 - count / total));
    var b = r.querySelector('b'); if (b) b.textContent = fa(count);
  });
  $$('.tfl-pass-n').forEach(function (n) { n.textContent = fa(count) + ' از ' + fa(total) + ' سالن'; });

  // مهرها
  order.forEach(function (id) {
    var on = seen.indexOf(id) > -1;
    $$('[data-salon="' + id + '"]').forEach(function (el) {
      if (el === document.body) return;
      el.classList.toggle('is-stamped', on);
      var em = el.querySelector('.tpass-grid em') || (el.matches('li') ? el.querySelector('em') : null);
      if (em) em.textContent = on ? 'دیده شد' : 'دیده نشده';
    });
  });
  var out = document.querySelector('.tpass-out');
  var pass = document.getElementById('tpass');
  if (out) {
    if (count === 0) out.textContent = 'هنوز سالنی را ندیده اید. از هر سالنی که دوست دارید شروع کنید.';
    else if (count < total) out.textContent = fa(count) + ' سالن از ' + fa(total) + ' سالن را دیده اید ؛ ' + fa(total - count) + ' سالن دیگر تا همسفر تریبون شدن.';
    else out.textContent = 'همه سالن های تریبون را دیده اید ؛ شما همسفر تریبون هستید. از سالن «همسفر شو» کانال ها را دنبال کنید.';
  }
  if (pass && count === total) pass.classList.add('is-done');

  // ایستگاه بعدی: اولین سالن دیده نشده پس از سالن فعلی
  var nx = document.querySelector('[data-next]');
  if (nx) {
    var start = Math.max(0, order.indexOf(here));
    var pick = null;
    for (var i = 1; i <= total; i++) {
      var id = order[(start + i) % total];
      if (seen.indexOf(id) < 0 && id !== here) { pick = id; break; }
    }
    if (pick) {
      var src = bar.querySelector('.tsb-a[data-salon="' + pick + '"]');
      var a = nx.querySelector('.tnext-a');
      if (src && a) {
        nx.className = nx.className.replace(/\bc-[a-z]+\b/, 'c-' + src.getAttribute('data-c'));
        a.setAttribute('href', src.getAttribute('href'));
        a.querySelector('strong').textContent = src.querySelector('span').textContent;
        a.querySelector('small').textContent = 'سالن ' + src.getAttribute('data-n') + ' از ' + fa(total) + ' ، هنوز ندیده اید';
        a.querySelector('.tnext-tx > span').textContent = src.getAttribute('data-tag');
        var use = a.querySelector('.tnext-ic use'); if (use) use.setAttribute('href', '#' + src.getAttribute('data-ic'));
      }
    } else if (count === total) {
      var k = nx.querySelector('.tnext-k'); if (k) k.textContent = 'شما همه سالن ها را دیده اید ؛ همسفر تریبون';
    }
  }

  // باز و بسته کردن پاسپورت
  var btn = bar.querySelector('.tsb-pass');
  function open(v) {
    if (!pass) return;
    pass.hidden = !v;
    if (btn) btn.setAttribute('aria-expanded', v ? 'true' : 'false');
    if (v) { var x = pass.querySelector('.tpass-x'); if (x) x.focus(); }
  }
  if (btn) btn.addEventListener('click', function () { open(pass.hidden); });
  $$('.tnext-open').forEach(function (b) { b.addEventListener('click', function () { open(true); bar.scrollIntoView({ block: 'start' }); }); });
  var close = pass && pass.querySelector('.tpass-x');
  if (close) close.addEventListener('click', function () { open(false); if (btn) btn.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pass && !pass.hidden) { open(false); if (btn) btn.focus(); } });

  // نوار سالن ها: سالن فعلی در دید باشد (بدون پرش صفحه)
  var cur = bar.querySelector('.tsb-a.is-here');
  var list = bar.querySelector('.tsb-list');
  if (cur && list && list.scrollWidth > list.clientWidth) {
    var lr = list.getBoundingClientRect(), cr = cur.getBoundingClientRect();
    list.scrollLeft += (cr.left + cr.width / 2) - (lr.left + lr.width / 2);
  }

  // تاریخ امروز به تقویم شمسی
  $$('[data-today]').forEach(function (el) {
    try {
      var parts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(new Date());
      var g = {}; parts.forEach(function (p) { g[p.type] = p.value; });
      if (g.weekday && g.day && g.month && g.year) el.textContent = g.weekday + ' ' + g.day + ' ' + g.month + ' ' + g.year;
    } catch (e) { /* بماند */ }
  });
})();

/* مجله: فیلتر مرحله ، قالب و جستجو */
(function () {
  'use strict';
  var grid = document.querySelector('.tm-grid');
  if (!grid) return;
  var FA = '۰۱۲۳۴۵۶۷۸۹';
  function fa(n) { return String(n).replace(/[0-9]/g, function (d) { return FA.charAt(Number(d)); }); }
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.tm-card'));
  var q = document.getElementById('tm-q');
  var count = document.querySelector('.tm-count');
  var empty = document.querySelector('.tm-empty');
  var state = { stage: '', kind: '' };
  function norm(s) { return String(s || '').toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/\s+/g, ' ').trim(); }
  function run() {
    var t = norm(q && q.value).split(' ').filter(Boolean);
    var n = 0;
    cards.forEach(function (c) {
      var ok = (!state.stage || c.getAttribute('data-stage') === state.stage) && (!state.kind || c.getAttribute('data-kind') === state.kind);
      if (ok && t.length) { var h = norm(c.getAttribute('data-q')); ok = t.every(function (w) { return h.indexOf(w) > -1; }); }
      c.hidden = !ok; if (ok) n++;
    });
    if (count) count.textContent = fa(n) + ' مطلب';
    if (empty) empty.hidden = n > 0;
  }
  Array.prototype.forEach.call(document.querySelectorAll('.tm-f'), function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-f');
      if (f === 'all') { state.stage = ''; } else if (f === 'stage') { state.stage = state.stage === b.getAttribute('data-v') ? '' : b.getAttribute('data-v'); } else { state.kind = b.getAttribute('data-v'); }
      Array.prototype.forEach.call(document.querySelectorAll('.tm-fs:not(.tm-fs-k) .tm-f'), function (x) {
        x.classList.toggle('is-on', x.getAttribute('data-f') === 'all' ? !state.stage : x.getAttribute('data-v') === state.stage);
      });
      Array.prototype.forEach.call(document.querySelectorAll('.tm-fs-k .tm-f'), function (x) { x.classList.toggle('is-on', x.getAttribute('data-v') === state.kind); });
      run();
    });
  });
  if (q) q.addEventListener('input', run);
  run();
})();
