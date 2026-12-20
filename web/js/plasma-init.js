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
