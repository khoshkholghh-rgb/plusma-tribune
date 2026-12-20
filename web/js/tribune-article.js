/* مقاله تریبون: نوار پیشرفت مطالعه ، فهرست فعال ، کپی پیوند ، جمع شدن فهرست در موبایل */
(function () {
  "use strict";
  var bar = document.querySelector(".art-progress i");
  var main = document.querySelector(".art-main");
  var toc = document.querySelector(".art-toc");
  var links = toc ? Array.prototype.slice.call(toc.querySelectorAll("a[href^='#']")) : [];
  var heads = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });

  if (toc && window.matchMedia("(max-width: 1000px)").matches) toc.removeAttribute("open");

  var ticking = false;
  function update() {
    ticking = false;
    if (bar && main) {
      var r = main.getBoundingClientRect();
      var total = r.height - window.innerHeight * 0.6;
      var done = Math.min(1, Math.max(0, (-r.top + window.innerHeight * 0.2) / (total > 0 ? total : 1)));
      bar.style.transform = "scaleX(" + done.toFixed(3) + ")";
    }
    var cur = -1;
    for (var i = 0; i < heads.length; i++) { if (heads[i] && heads[i].getBoundingClientRect().top < 140) cur = i; }
    for (var j = 0; j < links.length; j++) {
      if (j === cur) links[j].setAttribute("aria-current", "true"); else links[j].removeAttribute("aria-current");
    }
  }
  function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();

  links.forEach(function (a) {
    a.addEventListener("click", function () {
      if (toc && window.matchMedia("(max-width: 1000px)").matches) toc.removeAttribute("open");
    });
  });

  var copy = document.querySelector(".art-copy");
  if (copy) {
    copy.addEventListener("click", function () {
      var url = copy.getAttribute("data-copy");
      var label = copy.textContent;
      function ok() { copy.textContent = "کپی شد"; copy.classList.add("is-done"); setTimeout(function () { copy.textContent = label; copy.classList.remove("is-done"); }, 1800); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(ok, function () {});
      }
    });
  }
})();
