(function () {
  var STORAGE_KEY = 'plusma_cms_draft_v1';

  var defaultState = {
    site: 'plusmaco.ir',
    heroTitle: 'پلاسما ؛ اکوسیستم هوشمند صنعت ساختمان',
    heroSub: 'تخصص ها ، خدمات و ابزارهای هوشمند متصل به یک هسته داده مشترک ؛ برای تصمیم دقیق ، مدیریت یکپارچه و اجرای حرفه ای .',
    heroPill: 'پیش بینی کن ، برنامه بریز ، پیش برو',
    contactPhone: '۰۹۲۱۳۸۳۵۴۷۸',
    contactEmail: 'info@plusmaco.ir',
    contactAddress: 'اصفهان ، خیابان شریف واقفی ، کوی شهید شایسته ، پلاک ۲۹',
    tools: [
      { id: 'tadbir', name: 'تدبیر', oldName: 'تصمیم یار', status: 'فعال', url: '/products/tasmim-yar/', desc: 'هزینه ، سود ، برآورد مصالح و جریان نقدی پروژه را پیش از خرید زمین یا شروع ساخت می سنجد .' },
      { id: 'dana', name: 'دانا', oldName: 'قانون یار', status: 'فعال', url: '/products/qanun-yar/', desc: 'پرسش و پاسخ هوشمند مقررات ملی ساختمان ، ضوابط شهرسازی و ایمنی ، همراه با استناد به منبع .' },
      { id: 'tadvin', name: 'تدوین', oldName: 'قرارداد یار', status: 'فعال', url: '/products/gharardad-yar/', desc: 'شناخت ریسک های قراردادی ساختمان ، تحلیل بندها و تهیه پیش نویس اولیه قراردادهای پیمانکاری و مشارکت .' },
      { id: 'bardar', name: 'بردار', oldName: 'پیمانکار یار', status: 'به زودی', url: '/products/peymankar-yar/', desc: 'قیمت گذاری ، قرارداد ، پروژه ، تامین و حساب طرف محور پیمانکاری در یک جریان ساده و موبایل محور .' },
      { id: 'madar', name: 'مدار هوشمند', oldName: 'مدار', status: 'به زودی', url: '/products/madar/', desc: 'مرکز فرماندهی سازمان و پروژه ها با ۱۴ واحد متصل به یک هسته داده واحد .' }
    ],
    posts: [
      { title: 'راهنمای تصمیم ساخت و کنترل ریسک پیش از خرید زمین', salon: 'مجله', status: 'منتشر شده', summary: 'بررسی شاخص های کلیدی امکان سنجی اقتصادی و فنی پیش از شروع پروژه ساختمانی .' },
      { title: 'الزامات کنترل کیفیت مرحله ای در اسکلت و تاسیسات', salon: 'نقشه راه پروژه', status: 'منتشر شده', summary: 'چک لیست نقاط بحرانی بازرسی پیش از پوشاندن کار برای کاهش دوباره کاری .' }
    ]
  };

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return JSON.parse(JSON.stringify(defaultState));
  }

  var state = loadState();

  function toast(msg) {
    var el = document.getElementById('adm-toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 2800);
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      syncExport();
      toast('تغییرات در پیش نویس محلی ذخیره شد .');
    } catch (e) {
      toast('خطا در ذخیره سازی پیش نویس .');
    }
  }

  function syncInputs() {
    var map = {
      'f-site': 'site',
      'f-hero-pill': 'heroPill',
      'f-hero-title': 'heroTitle',
      'f-hero-sub': 'heroSub',
      'f-phone': 'contactPhone',
      'f-email': 'contactEmail',
      'f-address': 'contactAddress'
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = state[map[id]] || '';
    });
  }

  function renderTools() {
    var wrap = document.getElementById('adm-tools-list');
    if (!wrap) return;
    wrap.textContent = '';
    state.tools.forEach(function (tool, idx) {
      var card = document.createElement('div');
      card.className = 'adm-card';
      card.innerHTML =
        '<div class="adm-card-h"><h2>' + tool.name + ' (' + tool.oldName + ')</h2><span class="badge ' + (tool.status === 'فعال' ? 'badge-live' : 'badge-soon') + '">' + tool.status + '</span></div>' +
        '<div class="adm-grid2">' +
        '<div class="adm-field"><label>نام ابزار</label><input data-tidx="' + idx + '" data-tkey="name" value="' + tool.name + '"></div>' +
        '<div class="adm-field"><label>وضعیت انتشار</label><select data-tidx="' + idx + '" data-tkey="status"><option value="فعال"' + (tool.status === 'فعال' ? ' selected' : '') + '>فعال</option><option value="به زودی"' + (tool.status === 'به زودی' ? ' selected' : '') + '>به زودی</option></select></div>' +
        '<div class="adm-field full"><label>توضیح کوتاه</label><textarea data-tidx="' + idx + '" data-tkey="desc">' + tool.desc + '</textarea></div>' +
        '</div>';
      wrap.appendChild(card);
    });
    wrap.querySelectorAll('[data-tidx]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var i = +inp.getAttribute('data-tidx');
        var k = inp.getAttribute('data-tkey');
        state.tools[i][k] = inp.value;
      });
      inp.addEventListener('change', function () {
        var i = +inp.getAttribute('data-tidx');
        var k = inp.getAttribute('data-tkey');
        state.tools[i][k] = inp.value;
      });
    });
  }

  function renderPosts() {
    var wrap = document.getElementById('adm-posts-list');
    if (!wrap) return;
    wrap.textContent = '';
    state.posts.forEach(function (post, idx) {
      var row = document.createElement('div');
      row.className = 'adm-row-item';
      var info = document.createElement('div');
      var st = document.createElement('strong');
      st.textContent = post.title;
      var sp = document.createElement('span');
      sp.textContent = post.salon + ' · ' + post.status + ' — ' + post.summary;
      info.appendChild(st);
      info.appendChild(sp);
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'adm-btn';
      del.textContent = 'حذف';
      del.addEventListener('click', function () {
        state.posts.splice(idx, 1);
        renderPosts();
        saveState();
      });
      row.appendChild(info);
      row.appendChild(del);
      wrap.appendChild(row);
    });
  }

  function syncExport() {
    var out = document.getElementById('adm-export-json');
    if (!out) return;
    var payload = {
      site: state.site,
      updatedAt: new Date().toISOString(),
      edits: [
        { path: '/', selector: '.hero-pill', to: state.heroPill },
        { path: '/', selector: 'h1.slogan', to: state.heroTitle },
        { path: '/', selector: '.hero-sub', to: state.heroSub },
        { path: '/', selector: '#contact-email .v', to: state.contactEmail }
      ],
      tools: state.tools,
      posts: state.posts
    };
    out.value = JSON.stringify(payload, null, 2);
  }

  /* تب ها */
  var tabs = document.querySelectorAll('.adm-tab');
  var panels = document.querySelectorAll('.adm-panel');
  tabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-panel');
      tabs.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      panels.forEach(function (p) { p.hidden = p.id !== target; });
    });
  });

  /* اتصال فیلدهای متنی */
  var fieldBind = [
    ['f-site', 'site'],
    ['f-hero-pill', 'heroPill'],
    ['f-hero-title', 'heroTitle'],
    ['f-hero-sub', 'heroSub'],
    ['f-phone', 'contactPhone'],
    ['f-email', 'contactEmail'],
    ['f-address', 'contactAddress']
  ];
  fieldBind.forEach(function (pair) {
    var el = document.getElementById(pair[0]);
    if (el) el.addEventListener('input', function () { state[pair[1]] = el.value; });
  });

  var saveBtn = document.getElementById('adm-save-btn');
  if (saveBtn) saveBtn.addEventListener('click', saveState);

  var resetBtn = document.getElementById('adm-reset-btn');
  if (resetBtn) resetBtn.addEventListener('click', function () {
    state = JSON.parse(JSON.stringify(defaultState));
    syncInputs();
    renderTools();
    renderPosts();
    saveState();
  });

  var addPostBtn = document.getElementById('adm-add-post');
  if (addPostBtn) addPostBtn.addEventListener('click', function () {
    var t = document.getElementById('p-title');
    var s = document.getElementById('p-salon');
    var sum = document.getElementById('p-summary');
    if (!t || !t.value.trim()) { toast('عنوان مطلب را وارد کنید .'); return; }
    state.posts.unshift({
      title: t.value.trim(),
      salon: s ? s.value : 'مجله',
      status: 'پیش نویس',
      summary: sum ? sum.value.trim() : ''
    });
    t.value = '';
    if (sum) sum.value = '';
    renderPosts();
    saveState();
  });

  var copyBtn = document.getElementById('adm-copy-json');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var out = document.getElementById('adm-export-json');
    if (!out) return;
    navigator.clipboard.writeText(out.value).then(function () {
      toast('خروجی JSON کپی شد .');
    });
  });

  var dlBtn = document.getElementById('adm-download-json');
  if (dlBtn) dlBtn.addEventListener('click', function () {
    var out = document.getElementById('adm-export-json');
    if (!out) return;
    var blob = new Blob([out.value], { type: 'application/json;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'plusma-edits.json';
    a.click();
    toast('فایل تنظیمات آماده دانلود شد .');
  });

  var themeBtn = document.querySelector('.theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', cur);
    try { localStorage.setItem('theme', cur); } catch (e) {}
  });

  syncInputs();
  renderTools();
  renderPosts();
  syncExport();
})();
