/* پلاسما تریبون ، جلد: سفر شبانه با قاب های ویدئو ، نشان سه بعدی پلاسما ، سپیده و شش سالن.
   نیازمند /js/vendor/gsap.min.js ، ScrollTrigger.min.js ، three.min.js ، RoomEnvironment.js (پیش از این فایل). */
(function () {
  var FA = '۰۱۲۳۴۵۶۷۸۹';
  function fa(n) { return String(n).replace(/[0-9]/g, function (d) { return FA[d]; }); }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.gsap || !window.ScrollTrigger) { document.documentElement.classList.add('no-js'); return; }
  gsap.registerPlugin(ScrollTrigger);

  // ─── سکانس قاب ها ───
  var jEl = document.querySelector('.tcv2 .journey');
  var BASE = (window.matchMedia('(max-width: 760px)').matches ? jEl.getAttribute('data-frames-m') : jEl.getAttribute('data-frames')) || '';
  var N = 194, frames = new Array(N), loaded = 0, cur = -1, target = 0;
  var cv = document.getElementById('seq'), cx = cv.getContext('2d');
  function sizeSeq() { var r = Math.min(window.devicePixelRatio || 1, 2); cv.width = cv.clientWidth * r; cv.height = cv.clientHeight * r; cur = -1; paint(); }
  function nearest(i) { for (var d = 0; d < N; d++) { if (frames[i - d] && frames[i - d].complete && frames[i - d].naturalWidth) return frames[i - d]; if (frames[i + d] && frames[i + d].complete && frames[i + d].naturalWidth) return frames[i + d]; } return null; }
  function paint() {
    var i = Math.round(target); if (i === cur) return;
    var img = nearest(i); if (!img) return; cur = i;
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    var W = cv.width, H = cv.height, s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    var w = img.naturalWidth * s, h = img.naturalHeight * s;
    cx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  }
  function load(i, cb) { var im = new Image(); im.decoding = 'async'; im.onload = im.onerror = function () { loaded++; cb && cb(); if (i === 0 || Math.abs(i - target) < 2) { cur = -1; paint(); } }; im.src = BASE + String(i).padStart(3, '0') + '.webp'; frames[i] = im; }
  // اول قاب های آغاز ، بعد یک در میان ، بعد بقیه (تا سفر زود قابل پیمایش شود)
  var order = []; for (var a = 0; a < 30; a++) order.push(a); for (var b2 = 30; b2 < N; b2 += 4) order.push(b2); for (var c2 = 30; c2 < N; c2++) if (order.indexOf(c2) < 0) order.push(c2);
  var q = 0; function pump() { if (q >= order.length) return; var i = order[q++]; load(i, pump); }
  for (var k = 0; k < 6; k++) pump();
  sizeSeq(); window.addEventListener('resize', sizeSeq);

  // ─── نشان سه بعدی پلاسما ───
  var mk = { a: 0, ready: false };
  var SMALL = window.matchMedia('(max-width: 760px)').matches;
  try { (function mark() {
    if (!window.THREE || SMALL) return; // در موبایل نسخه سبک دوبعدی (پایین) به کار می رود
    var c3 = document.getElementById('mark3d');
    var R = new THREE.WebGLRenderer({ canvas: c3, alpha: true, antialias: true });
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
    var S = new THREE.Scene(), C = new THREE.PerspectiveCamera(32, 1, .1, 100); C.position.set(0, 0, 9);
    if (THREE.RoomEnvironment) { var pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new THREE.RoomEnvironment(), .04).texture; }
    var l1 = new THREE.PointLight(0xE5306F, 2.4, 30); l1.position.set(-4, 2, 4); S.add(l1);
    var l2 = new THREE.PointLight(0xF2A93B, 2.2, 30); l2.position.set(4, -1, 5); S.add(l2);
    S.add(new THREE.AmbientLight(0xffffff, .25));
    var mat = new THREE.MeshPhysicalMaterial({ color: 0xF4F6FB, metalness: 1, roughness: .16, clearcoat: 1, clearcoatRoughness: .08, transparent: true });
    var sh = new THREE.Shape(), P = Math.PI;
    sh.moveTo(0, 0); sh.lineTo(98, 0); sh.absarc(98, -77, 77, P / 2, -P / 2, true); sh.lineTo(40, -154); sh.quadraticCurveTo(32, -154, 32, -162); sh.lineTo(32, -178); sh.lineTo(0, -178); sh.lineTo(0, -154);
    sh.absarc(32, -154, 32, P, P / 2, true); sh.lineTo(98, -122); sh.absarc(98, -77, 45, -P / 2, P / 2, false); sh.lineTo(32, -32); sh.lineTo(32, -104); sh.absarc(24, -104, 8, 0, -P / 2, true); sh.lineTo(0, -112); sh.lineTo(0, 0);
    var D = 16, geo = new THREE.ExtrudeGeometry(sh, { depth: D, bevelEnabled: true, bevelThickness: 2, bevelSize: 1.6, bevelSegments: 4, curveSegments: 48 });
    var G = new THREE.Group(), body = new THREE.Mesh(geo, mat); G.add(body);
    var cells = [[0, 0], [2, 0], [0, 1], [1, 1], [0, 2], [2, 2], [1, 3], [0, 4], [2, 4]], cubes = [];
    var cg = new THREE.BoxGeometry(10.2, 10.2, D + 3);
    cells.forEach(function (c, i) {
      var m = new THREE.Mesh(cg, mat.clone()); var tx = c[0] * 11 + 5.5, ty = -(178 + c[1] * 11 + 5.5);
      m.userData = { t: new THREE.Vector3(tx, ty, D / 2), s: new THREE.Vector3((Math.random() - .5) * 900, (Math.random() - .2) * 600, (Math.random() - .5) * 700 + 200), r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6) };
      G.add(m); cubes.push(m);
    });
    var holder = new THREE.Group(); G.position.set(-87.5, 116.5, -D / 2); holder.add(G); S.add(holder);
    var mx = 0, my = 0; window.addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
    // اندازه و جای P از خود صفحه حساب می شود: در فضای بین بالای صحنه و بالای واژه تریبون ، نه بیشتر از نیمی از عرض
    var wordEl = document.querySelector('.tcv2 .word');
    function fit() {
      var w = c3.clientWidth, h = c3.clientHeight; if (!w || !h) return;
      R.setSize(w, h, false); C.aspect = w / h; C.updateProjectionMatrix();
      var vh = 2 * C.position.z * Math.tan(C.fov * Math.PI / 360), upp = vh / h;
      var top = h * .1, bottom = wordEl ? Math.min(h * .62, wordEl.offsetTop + wordEl.offsetHeight * .12) - 18 : h * .55;
      var avail = Math.max(60, bottom - top);
      var px = Math.min(avail, w * .42 * 233 / 175, 520);
      var s = px * upp / 245; holder.scale.setScalar(s);
      var cy = top + avail / 2; holder.position.y = (h / 2 - cy) * upp;
    }
    fit(); window.addEventListener('resize', fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(c3);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
    function tick(now) {
      var a = mk.a, t = now / 1000;
      body.material.opacity = Math.min(1, a * 1.6);
      body.scale.setScalar(.85 + .15 * ease(Math.min(1, a * 1.3)));
      cubes.forEach(function (m, i) {
        var k = ease(Math.min(1, Math.max(0, a * 1.4 - i * .045)));
        var u = m.userData; m.position.lerpVectors(u.s, u.t, k);
        m.rotation.set(u.r.x * (1 - k), u.r.y * (1 - k), u.r.z * (1 - k));
        m.material.opacity = Math.min(1, k * 2);
      });
      holder.rotation.y = Math.sin(t * .5) * .35 + mx * .6;
      holder.rotation.x = Math.sin(t * .4) * .08 + my * .3;
      l1.position.x = -4 + Math.sin(t) * 2;
      c3.style.opacity = a > 0.001 ? 1 : 0;
      if (a > 0.001) R.render(S, C);
      if (!reduce) requestAnimationFrame(tick);
    }
    mk.render = tick; mk.ready = true;
    requestAnimationFrame(tick);
  })(); } catch (err) { mk.ready = false; } // بدون WebGL ، سفر بدون نشان سه بعدی ادامه می یابد

  // ─── نشان دوبعدی (موبایل یا مرورگر بدون WebGL): همان P برداری ، پیکسل ها پرواز می کنند و می نشینند ───
  var m2 = document.querySelector('.tcv2 .mark2d');
  var use2d = !mk.ready && m2;
  var px2 = m2 ? Array.prototype.slice.call(m2.querySelectorAll('.px')) : [];
  var seeds = px2.map(function (r, i) { return { x: (Math.sin(i * 12.9) * 260), y: (Math.cos(i * 7.3) * 220) - 120, r: (i % 2 ? 1 : -1) * (90 + i * 20) }; });
  function place2d() {
    if (!use2d) return;
    var st = document.querySelector('.tcv2 .j-stage'), w = st.clientWidth, h = st.clientHeight;
    var wd = document.querySelector('.tcv2 .word');
    var top = h * .09, bottom = wd ? Math.min(h * .62, wd.offsetTop + wd.offsetHeight * .12) - 14 : h * .55;
    var hh = Math.max(60, Math.min(bottom - top, w * .5 * 245 / 187, 460));
    m2.style.height = hh + 'px'; m2.style.top = (top + (bottom - top - hh) / 2) + 'px';
  }
  function draw2d(a) {
    if (!use2d) return;
    m2.style.opacity = a > .001 ? Math.min(1, a * 1.6) : 0;
    var body = m2.querySelector('.body'); if (body) body.style.transform = 'scale(' + (.86 + .14 * Math.min(1, a * 1.3)) + ')';
    px2.forEach(function (r, i) {
      var k = Math.min(1, Math.max(0, a * 1.4 - i * .045)); k = 1 - Math.pow(1 - k, 3);
      var sd = seeds[i];
      r.style.transform = 'translate(' + (sd.x * (1 - k)) + 'px,' + (sd.y * (1 - k)) + 'px) rotate(' + (sd.r * (1 - k)) + 'deg)';
      r.style.opacity = Math.min(1, k * 2);
    });
  }
  if (use2d) { m2.hidden = false; place2d(); draw2d(0); window.addEventListener('resize', place2d); if (document.fonts && document.fonts.ready) document.fonts.ready.then(place2d); }

  // نوار پیشرفت
  gsap.to('.tcv2 .progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

  // ورود: جمله اول پس از نخستین قاب
  if (!reduce) { gsap.from('.tcv2 .beat.b1 > *', { y: 40, opacity: 0, filter: 'blur(12px)', stagger: .12, duration: 1.2, ease: 'expo.out', delay: .3 }); }
  var meter = document.querySelectorAll('.tcv2 .j-meter i');

  // سفر سنجاق شده
  if (!reduce) {
    var tl = gsap.timeline({ scrollTrigger: { trigger: '.tcv2 .j-stage', start: 'top top', end: '+=420%', pin: true, scrub: .6,
      onUpdate: function (self) {
        var p = self.progress;
        target = Math.min(N - 1, (p / .86) * (N - 1)); paint();
        mk.a = Math.max(0, Math.min(1, (p - .80) / .17)); draw2d(mk.a);
        var st = p < .25 ? 0 : p < .5 ? 1 : p < .78 ? 2 : 3; meter.forEach(function (m, i) { m.classList.toggle('on', i === st); });
      } } });
    tl.to('.tcv2 .scroll-hint', { opacity: 0, duration: .05 }, 0)
      .to('.tcv2 .beat.b1', { opacity: 0, y: -40, duration: .08 }, .14)
      .fromTo('.tcv2 .beat.b2', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .08 }, .26)
      .to('.tcv2 .beat.b2', { opacity: 0, y: -40, duration: .08 }, .44)
      .fromTo('.tcv2 .beat.b3', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .08 }, .52)
      .to('.tcv2 .beat.b3', { opacity: 0, y: -40, duration: .08 }, .72)
      .fromTo('.tcv2 .j-final', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: .1 }, .86)
      .to({}, { duration: .04 }, .96);
  } else {
    target = N - 1; mk.a = 1;
    document.querySelector('.tcv2 .j-final').style.opacity = 1;
    document.querySelectorAll('.tcv2 .beat').forEach(function (b) { b.style.display = 'none'; });
    var tryPaint = setInterval(function () { cur = -1; paint(); if (frames[N - 1] && frames[N - 1].complete) clearInterval(tryPaint); }, 300);
    if (mk.render) mk.render(0);
    draw2d(1);
  }

  // بیانیه: واژه به واژه روشن می شود
  var p = document.querySelector('[data-split]');
  var hot = ['تریبون', 'صداها'];
  p.innerHTML = p.textContent.split(' ').map(function (w) { var clean = w.replace(/[.،]/g, ''); return '<span class="w' + (hot.indexOf(clean) > -1 ? ' hot' : '') + '">' + w + '</span>'; }).join(' ');
  if (!reduce) {
    gsap.to('.tcv2 .manifesto .w', { opacity: 1, stagger: .5, ease: 'none', scrollTrigger: { trigger: '.tcv2 .manifesto', start: 'top 75%', end: 'center 45%', scrub: true } });
  }

  // نوار واژه ها با شتاب پیمایش
  var rows = gsap.utils.toArray('.tcv2 .mq-row');
  var tweens = rows.map(function (r) {
    var dir = +r.getAttribute('data-dir');
    return gsap.fromTo(r, { xPercent: dir > 0 ? 0 : 50 }, { xPercent: dir > 0 ? 50 : 0, duration: 28, ease: 'none', repeat: -1 });
  });
  if (!reduce) {
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function (self) {
      var v = gsap.utils.clamp(-6, 6, self.getVelocity() / 300);
      tweens.forEach(function (tw) { gsap.to(tw, { timeScale: 1 + Math.abs(v), duration: .3, overwrite: true }); gsap.to(tw, { timeScale: 1, duration: 1.2, delay: .3 }); });
    } });
  } else { tweens.forEach(function (tw) { tw.pause(); }); }

  // سالن ها: گذر افقی سنجاق شده
  var track = document.querySelector('.tcv2 .track');
  var counter = document.querySelector('.tcv2 .sc');
  if (!reduce) {
    var dist = function () { return Math.max(0, track.scrollWidth - innerWidth); };
    gsap.to(track, { x: function () { return dist(); }, ease: 'none', scrollTrigger: {
      trigger: '.tcv2 .salons', start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 1, invalidateOnRefresh: true,
      onUpdate: function (self) { var i = Math.min(6, Math.floor(self.progress * 6) + 1); counter.textContent = fa(String(i).padStart(2, '0')) + ' / ۰۶'; }
    } });
  }

  // پرونده ها: کارت قبلی عقب می رود
  if (!reduce) {
    var cards = gsap.utils.toArray('.tcv2 .card');
    cards.forEach(function (c, i) {
      if (i === cards.length - 1) return;
      gsap.to(c, { scale: .93 - (cards.length - i) * .01, opacity: .35, ease: 'none', scrollTrigger: { trigger: cards[i + 1], start: 'top 85%', end: 'top 15%', scrub: 1.2 } });
    });
  }

  // شمارش
  gsap.utils.toArray('[data-count]').forEach(function (b) {
    var o = { v: 0 }, to = +b.getAttribute('data-count');
    if (reduce) { b.textContent = fa(to); return; }
    gsap.to(o, { v: to, duration: 1.8, ease: 'power3.out', scrollTrigger: { trigger: b, start: 'top 85%' }, onUpdate: function () { b.textContent = fa(Math.round(o.v)); } });
  });

  // سپیده و تصویرها: حرکت عمقی آرام
  if (!reduce) {
    gsap.fromTo('.tcv2 .dawn img', { yPercent: -8, scale: 1.18 }, { yPercent: 6, scale: 1, ease: 'none', scrollTrigger: { trigger: '.tcv2 .dawn', start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from('.tcv2 .dawn p', { y: 60, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.tcv2 .dawn', start: 'top 70%', end: 'center 50%', scrub: true } });
    gsap.utils.toArray('.tcv2 .cimg').forEach(function (im) { gsap.fromTo(im, { objectPosition: '50% 20%' }, { objectPosition: '50% 80%', ease: 'none', scrollTrigger: { trigger: im, start: 'top bottom', end: 'bottom top', scrub: true } }); });
  }

  // دعوت
  if (!reduce) gsap.from('.tcv2 .invite h2', { yPercent: 60, opacity: 0, ease: 'expo.out', duration: 1.4, scrollTrigger: { trigger: '.tcv2 .invite', start: 'top 70%' } });

  // دکمه مغناطیسی
  var mg = document.querySelector('[data-magnet]');
  if (mg && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    mg.addEventListener('pointermove', function (e) { var r = mg.getBoundingClientRect(); gsap.to(mg, { x: (e.clientX - r.left - r.width / 2) * .4, y: (e.clientY - r.top - r.height / 2) * .4, duration: .4 }); });
    mg.addEventListener('pointerleave', function () { gsap.to(mg, { x: 0, y: 0, duration: .7, ease: 'elastic.out(1,.4)' }); });
  }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
