/* صفحه اول و صفحه های حقوقی پلاسما: تم ، منوی موبایل ، نمایش پیمایشی و توقف حرکت ها بیرون از دید */
(function () {
  'use strict';
  var root = document.documentElement;
  var BG = { light: '#F2F5F9', dark: '#08142B' };

  function store(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* حافظه در دسترس نیست */ } }
  function stored(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  /* ─── تم ─── */
  var themeBtn = document.querySelector('.theme-btn');
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    if (themeBtn) themeBtn.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) metas[i].setAttribute('content', BG[t]);
  }
  if (themeBtn) {
    themeBtn.setAttribute('aria-pressed', root.getAttribute('data-theme') === 'dark' ? 'true' : 'false');
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      store('plasma-theme', next);
    });
  }
  // تا وقتی کاربر خودش انتخاب نکرده ، تم همراه تنظیم سیستم عوض می شود
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSys = function (e) { var s = stored('plasma-theme'); if (s !== 'light' && s !== 'dark') applyTheme(e.matches ? 'dark' : 'light'); };
    if (mq.addEventListener) mq.addEventListener('change', onSys); else if (mq.addListener) mq.addListener(onSys);
  }

  /* ─── منوی موبایل ─── */
  var burger = document.querySelector('.burger');
  var nav = document.getElementById('site-nav');
  if (burger && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 1180) setMenu(false); });
  }

  /* ─── منوهای کشویی و مگامنو ─── */
  var dds = document.querySelectorAll('.navdd');
  if (dds.length) {
    var closeAllDd = function (except) {
      dds.forEach(function (item) {
        if (item === except) return;
        item.classList.remove('open');
        var b = item.querySelector('.navdd-btn');
        if (b) b.setAttribute('aria-expanded', 'false');
      });
    };
    dds.forEach(function (dd) {
      var ddBtn = dd.querySelector('.navdd-btn');
      var ddPanel = dd.querySelector('.ddpanel');
      if (!ddBtn || !ddPanel) return;
      var setDd = function (open) {
        if (open) closeAllDd(dd);
        dd.classList.toggle('open', open);
        ddBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      var ddOpen = function () { return ddBtn.getAttribute('aria-expanded') === 'true'; };
      ddBtn.addEventListener('click', function () { setDd(!ddOpen()); });
      ddBtn.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          var next = !ddOpen();
          setDd(next);
          if (next) {
            var firstLink = ddPanel.querySelector('a');
            if (firstLink) firstLink.focus();
          }
        }
      });
      ddPanel.addEventListener('click', function (e) { if (e.target.closest('a')) setDd(false); });
      dd.addEventListener('keydown', function (e) {
        var links = ddPanel.querySelectorAll('a');
        if (e.key === 'Escape' && ddOpen()) { e.stopPropagation(); setDd(false); ddBtn.focus(); return; }
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && links.length) {
          if (!ddOpen()) { if (e.target !== ddBtn) return; setDd(true); }
          var at = Array.prototype.indexOf.call(links, document.activeElement);
          var next = e.key === 'ArrowDown' ? (at + 1) % links.length : (at <= 0 ? links.length - 1 : at - 1);
          links[next].focus();
          e.preventDefault();
        }
      });
      dd.addEventListener('focusout', function (e) { if (ddOpen() && e.relatedTarget && !dd.contains(e.relatedTarget)) setDd(false); });
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.navdd')) closeAllDd(null); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAllDd(null); });
    var ddWide = window.innerWidth > 1180;
    window.addEventListener('resize', function () {
      var wide = window.innerWidth > 1180;
      if (wide !== ddWide) { ddWide = wide; closeAllDd(null); }
    });
  }

  /* ─── شبکه اکوسیستم: کوچک شدن متناسب با عرض در دسترس ─── */
  var orbit = document.querySelector('.orbit');
  if (orbit) {
    var fitOrbit = function (width) {
      if (!width) return;
      var s = Math.min(1, width / 830);
      orbit.style.setProperty('--orbit-s', s.toFixed(4));
      orbit.classList.toggle('is-sm', s < 0.7);
    };
    // عرض خود .orbit همان عرض در دسترس والد است (بدون حاشیه درونی والد)
    fitOrbit(orbit.clientWidth);
    if ('ResizeObserver' in window) {
      new ResizeObserver(function (entries) { fitOrbit(entries[0].contentRect.width); }).observe(orbit);
    } else {
      window.addEventListener('resize', function () { fitOrbit(orbit.clientWidth); });
    }
  }

  /* ─── ردیف متحرک زیرمجموعه ها: نسخه دوم کارت ها برای چرخش پیوسته (پنهان از صفحه خوان و کلید Tab) ─── */
  var rail = document.querySelector('.cos-rail');
  var track = rail && rail.querySelector('.cos-track');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (track && !still) {
    var kids = Array.prototype.slice.call(track.children);
    kids.forEach(function (card) {
      var copy = card.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.inert = true;
      var links = copy.querySelectorAll('a');
      for (var c = 0; c < links.length; c++) links[c].setAttribute('tabindex', '-1');
      track.appendChild(copy);
    });
    rail.classList.add('is-moving');
  }

  /* ─── نمایش پیمایشی: جایگزین animation-timeline ─── */
  var reveals = document.querySelectorAll('.reveal');
  var hasTimeline = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
  if (!hasTimeline && reveals.length) {
    if ('IntersectionObserver' in window) {
      var rio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); rio.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      for (var i = 0; i < reveals.length; i++) rio.observe(reveals[i]);
    } else {
      for (var j = 0; j < reveals.length; j++) reveals[j].classList.add('in');
    }
  }

  /* ─── توقف حرکت های پیوسته بیرون از دید و در زبانه پنهان ─── */
  if ('IntersectionObserver' in window) {
    var live = document.querySelectorAll('.hero, .marquee-band, .story, .eco, .products, .chain, .values, .cta-sec, .contact');
    var pio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('paused', !en.isIntersecting); });
    }, { rootMargin: '100px 0px' });
    for (var k = 0; k < live.length; k++) pio.observe(live[k]);
  }
  var onVis = function () { if (root.classList.contains('paused') !== document.hidden) root.classList.toggle('paused', document.hidden); };
  document.addEventListener('visibilitychange', onVis);
  onVis();

  /* ─── انتخابگر مسیر مخاطب در بخش اول ─── */
  var hpTabs = document.querySelectorAll('.hp-tab');
  var hpDesc = document.getElementById('hp-desc');
  var hpLinks = document.getElementById('hp-links');
  if (hpTabs.length && hpDesc && hpLinks) {
    var pathData = {
      builder: {
        desc: 'پیش از خرید زمین یا شروع ساخت ، هزینه ، سود و جریان نقدی را با تدبیر بسنجید و ریسک پروژه را کنترل کنید .',
        links: [
          { href: '/products/tasmim-yar/', label: 'شروع با تدبیر', cls: 'btn btn-primary lift' },
          { href: '/solutions/builders/', label: 'راهکار سازندگان', cls: 'btn btn-ghost lift' }
        ]
      },
      engineer: {
        desc: 'از کنترل مقررات با دانا و تنظیم قرارداد با تدوین تا کنترل کیفیت کارگاه در پلاسما QC کنار تیم اجرایی شما هستیم .',
        links: [
          { href: '/products/qanun-yar/', label: 'ورود به دانا', cls: 'btn btn-primary lift' },
          { href: 'https://qc.plusmaco.ir/', label: 'پلاسما کنترل کیفیت', cls: 'btn btn-ghost lift' }
        ]
      },
      partner: {
        desc: 'برای عارضه یابی کسب و کار در کلینیک ، توانمندسازی تیم در آکادمی یا سرمایه گذاری در اکوسیستم پلاسما گفتگو را شروع کنید .',
        links: [
          { href: 'https://clinic.plusmaco.ir/', label: 'ورود به کلینیک', cls: 'btn btn-primary lift' },
          { href: '#contact', label: 'همکاری و سرمایه گذاری', cls: 'btn btn-ghost lift' }
        ]
      }
    };
    hpTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var key = tab.getAttribute('data-path');
        var item = pathData[key];
        if (!item) return;
        hpTabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        hpDesc.textContent = item.desc;
        hpLinks.textContent = '';
        item.links.forEach(function (l) {
          var a = document.createElement('a');
          a.href = l.href;
          a.className = l.cls;
          a.textContent = l.label;
          hpLinks.appendChild(a);
        });
      });
    });
  }

  /* ─── Bento Grid Hero: چرخش خودکار زیرمجموعه ها ، Spotlight و 3D Tilt ─── */
  var bCards = document.querySelectorAll('.bento-card');
  if (bCards.length) {
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.ring-fill[data-target]').forEach(function (ring) {
      var target = ring.getAttribute('data-target') || '28';
      if (reduced) { ring.style.strokeDashoffset = target; return; }
      requestAnimationFrame(function () {
        setTimeout(function () { ring.style.strokeDashoffset = target; }, 140);
      });
    });

    bCards.forEach(function (card) {
      var slides = card.querySelectorAll('.bento-slide');
      var dots = card.querySelectorAll('.bento-dot');
      var idx = 0;
      var paused = false;
      var delay = parseInt(card.getAttribute('data-rotate') || '4500', 10);

      var cardLink = card.querySelector('.bento-card-link');
      var cardTag = card.querySelector('.bento-tag');
      function showSlide(n) {
        if (!slides.length) return;
        idx = (n + slides.length) % slides.length;
        slides.forEach(function (s, i) { s.classList.toggle('is-active', i === idx); });
        dots.forEach(function (d, i) {
          d.classList.toggle('is-active', i === idx);
          d.setAttribute('aria-selected', i === idx ? 'true' : 'false');
        });
        var cur = slides[idx];
        var nextHref = cur.getAttribute('data-href');
        var nextTag = cur.getAttribute('data-tag');
        var nextColor = cur.getAttribute('data-color');
        if (cardLink && nextHref) cardLink.setAttribute('href', nextHref);
        if (cardTag && nextTag) cardTag.textContent = nextTag;
        if (nextColor) card.style.setProperty('--card-accent', nextColor);
      }

      dots.forEach(function (dot, i) {
        dot.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          paused = true;
          showSlide(i);
        });
      });

      card.addEventListener('mouseenter', function () { paused = true; });
      card.addEventListener('mouseleave', function () {
        paused = false;
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });

      if (!reduced) {
        card.addEventListener('mousemove', function (e) {
          var rect = card.getBoundingClientRect();
          var x = e.clientX - rect.left;
          var y = e.clientY - rect.top;
          card.style.setProperty('--mx', x + 'px');
          card.style.setProperty('--my', y + 'px');
          var rx = (((y / rect.height) - 0.5) * -6.5).toFixed(2);
          var ry = (((x / rect.width) - 0.5) * 6.5).toFixed(2);
          card.style.setProperty('--rx', rx + 'deg');
          card.style.setProperty('--ry', ry + 'deg');
        });

        if (slides.length > 1) {
          setInterval(function () {
            if (!paused && !document.hidden) showSlide(idx + 1);
          }, delay);
        }
      }
    });
  }
  /* ─── لوگوی 2.5D تعاملی با حرکت ماوس و اسکرول ─── */
  var logo25d = document.querySelector('.logo-25d');
  var heroSec = document.querySelector('.hero-bento');
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (logo25d && heroSec && !reducedMotion) {
    heroSec.addEventListener('mousemove', function (e) {
      var r = heroSec.getBoundingClientRect();
      var rx = (((e.clientY - r.top) / r.height) - 0.5) * -14;
      var ry = (((e.clientX - r.left) / r.width) - 0.5) * 16;
      logo25d.style.setProperty('--lrx', rx.toFixed(2) + 'deg');
      logo25d.style.setProperty('--lry', ry.toFixed(2) + 'deg');
    });
    window.addEventListener('scroll', function () {
      var sy = Math.min(12, window.scrollY * 0.03);
      logo25d.style.setProperty('--lrx', (4 - sy).toFixed(2) + 'deg');
    }, { passive: true });
  }

  /* ─── کنترل فلش های کاروسل ۱۰ شرکت ─── */
  var cosPrev = document.querySelector('.cos-prev');
  var cosNext = document.querySelector('.cos-next');
  var cosRail = document.querySelector('.cos-rail');
  if (cosRail && cosPrev && cosNext) {
    cosPrev.addEventListener('click', function () { cosRail.scrollBy({ left: 280, behavior: 'smooth' }); });
    cosNext.addEventListener('click', function () { cosRail.scrollBy({ left: -280, behavior: 'smooth' }); });
  }

  /* ─── تب های معرفی یکپارچه ۱۰ زیرمجموعه ─── */
  var scTabs = document.querySelectorAll('.sc-tab');
  var scPanels = document.querySelectorAll('.sc-panel');
  if (scTabs.length && scPanels.length) {
    scTabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var key = tab.getAttribute('data-sc');
        scTabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        scPanels.forEach(function (p) {
          p.classList.toggle('is-active', p.getAttribute('data-sc-panel') === key);
        });
      });
    });
  }
})();

/* منوی عمودی شناور هنگام اسکرول (بدون پوشاندن متن اصلی) */
(function () {
  var localLinks = document.querySelectorAll('.tsb-list a');
  if (!localLinks.length || !document.body) return;
  var makeSvg = function (pathD) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'pm-dock-ic');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', pathD);
    s.appendChild(p);
    return s;
  };
  var ICON_PATHS = {
    layers: 'M12 2l10 5-10 5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
    home: 'M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z',
    book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z',
    mail: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm0 2l8 6 8-6'
  };
  var dockItems = [];
  localLinks.forEach(function (a, idx) {
    if (idx >= 6) return;
    var keys = ['layers', 'spark', 'grid', 'book', 'mail'];
    dockItems.push({ href: a.getAttribute('href'), label: a.textContent.trim(), icon: ICON_PATHS[keys[idx % keys.length]] });
  });
  dockItems.push({ href: 'https://plusmaco.ir/', label: 'پلاسما مادر', icon: ICON_PATHS.home });

  document.body.classList.add('has-side-dock');
  var aside = document.createElement('aside');
  aside.className = 'pm-side-dock';
  aside.style.setProperty('--dock-accent', '#D61F69');
  aside.setAttribute('aria-label', 'منوی دسترسی سریع');
  var box = document.createElement('div');
  box.className = 'pm-dock-box';
  var toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'pm-dock-toggle';
  toggleBtn.setAttribute('aria-expanded', 'false');
  toggleBtn.setAttribute('aria-label', 'باز کردن منوی دسترسی سریع');
  toggleBtn.title = 'منوی دسترسی سریع';
  toggleBtn.appendChild(makeSvg(ICON_PATHS.layers));
  var tLbl = document.createElement('span');
  tLbl.className = 'pm-dock-label';
  tLbl.textContent = 'دسترسی سریع';
  toggleBtn.appendChild(tLbl);
  var sep = document.createElement('div');
  sep.className = 'pm-dock-sep';
  var linksWrap = document.createElement('nav');
  linksWrap.className = 'pm-dock-links';
  linksWrap.setAttribute('aria-label', 'ناوبری شناور');
  var dockLinkEls = [];
  dockItems.forEach(function (item) {
    var a = document.createElement('a');
    a.className = 'pm-dock-link';
    a.href = item.href;
    a.title = item.label;
    a.appendChild(makeSvg(item.icon));
    var s = document.createElement('span');
    s.className = 'pm-dock-label';
    s.textContent = item.label;
    a.appendChild(s);
    linksWrap.appendChild(a);
    dockLinkEls.push(a);
  });
  box.appendChild(toggleBtn);
  box.appendChild(sep);
  box.appendChild(linksWrap);
  aside.appendChild(box);
  document.body.appendChild(aside);

  var setDockExpanded = function (open) {
    aside.classList.toggle('is-expanded', open);
    toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggleBtn.setAttribute('aria-label', open ? 'بستن منوی دسترسی سریع' : 'باز کردن منوی دسترسی سریع');
  };
  toggleBtn.addEventListener('click', function () { setDockExpanded(!aside.classList.contains('is-expanded')); });
  linksWrap.addEventListener('click', function (e) { if (e.target.closest('a')) setDockExpanded(false); });
  document.addEventListener('click', function (e) { if (aside.classList.contains('is-expanded') && !aside.contains(e.target)) setDockExpanded(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aside.classList.contains('is-expanded')) { setDockExpanded(false); toggleBtn.focus(); } });

  var updateDockOnScroll = function () {
    var show = window.scrollY > 140;
    aside.classList.toggle('is-visible', show);
    document.body.classList.toggle('is-dock-scrolled', show);
    if (!show && aside.classList.contains('is-expanded')) setDockExpanded(false);
    if (show) {
      dockLinkEls.forEach(function (a) {
        var h = a.getAttribute('href') || '';
        a.classList.toggle('is-active', h === location.pathname);
      });
    }
  };
  window.addEventListener('scroll', updateDockOnScroll, { passive: true });
  updateDockOnScroll();
})();
