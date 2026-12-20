/* کتابخانه سراسری رابط کاربری اکوسیستم پلاسما (Global UI Library) */
(function (global) {
  var FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

  function toFaDigits(input) {
    return String(input).replace(/\d/g, function (d) { return FA_DIGITS[+d]; });
  }

  function initTabs(selector, onChange) {
    var btns = document.querySelectorAll(selector);
    if (!btns.length) return;
    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        btns.forEach(function (b) {
          var active = b === btn;
          b.classList.toggle('is-active', active);
          if (b.hasAttribute('aria-selected')) b.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        if (typeof onChange === 'function') onChange(btn);
      });
    });
  }

  function toast(msg, elId) {
    var el = document.getElementById(elId || 'pm-toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 2800);
  }

  global.PlusmaUI = {
    version: '1.0.0',
    toFaDigits: toFaDigits,
    initTabs: initTabs,
    toast: toast
  };
})(window);
