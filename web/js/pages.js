/* موشن و نمودارهای زنده صفحه های داخلی پلاسما.
   خودمیزبان (سیاست امنیت محتوا: script-src 'self'). با prefers-reduced-motion سازگار. */
(function () {
  "use strict";
  var FA = "۰۱۲۳۴۵۶۷۸۹";
  function faNum(n) { return String(n).replace(/\d/g, function (d) { return FA[+d]; }); }

  function countUp(el) {
    var to = parseFloat(el.getAttribute("data-count-to")) || 0;
    var suf = el.getAttribute("data-suffix") || "";
    var sign = el.getAttribute("data-sign") || "";
    var dur = 1100, start = null;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = sign + faNum(Math.round(to * eased)) + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function activate(target) {
    target.classList.add("is-in");
    var counts = target.querySelectorAll("[data-count-to]");
    for (var i = 0; i < counts.length; i++) countUp(counts[i]);
  }

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var nodes = document.querySelectorAll("[data-reveal]");
  if (!nodes.length) return;

  if (reduce || !("IntersectionObserver" in window)) {
    nodes.forEach(function (n) {
      n.classList.add("is-in");
      var c = n.querySelectorAll("[data-count-to]");
      c.forEach(function (el) {
        var to = parseFloat(el.getAttribute("data-count-to")) || 0;
        el.textContent = (el.getAttribute("data-sign") || "") + faNum(to) + (el.getAttribute("data-suffix") || "");
      });
    });
    return;
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { activate(e.target); io.unobserve(e.target); }
    });
  }, { threshold: 0.16, rootMargin: "0px 0px -6% 0px" });
  nodes.forEach(function (n) { io.observe(n); });
})();
