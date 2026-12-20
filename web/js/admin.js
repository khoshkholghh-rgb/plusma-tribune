(function () {
  var AUTH_KEY = 'plusma_admin_auth_v2';

  var fallbackConfig = {
    id: 'root',
    domain: location.hostname || 'plusmaco.ir',
    brandFa: 'پلاسما',
    accent: '#1C75BC',
    kicker: 'پیش بینی کن ، برنامه بریز ، پیش برو',
    h1: 'پلاسما ؛ اکوسیستم هوشمند صنعت ساختمان',
    lead: 'تخصص ها ، خدمات و ابزارهای هوشمند متصل به یک هسته داده مشترک ؛ برای تصمیم دقیق ، مدیریت یکپارچه و اجرای حرفه ای .',
    primaryCta: { label: 'آشنایی با اکوسیستم', href: '#ecosystem' },
    secondaryCta: { label: 'شروع همکاری', href: '#contact' },
    seoTitle: 'پلاسما ؛ اکوسیستم هوشمند صنعت ساختمان ، مهندسی و کسب و کار',
    seoDesc: 'اکوسیستم هوشمند صنعت ساختمان با ۱۰ شرکت تخصصی و ابزارهای هوشمند تدبیر ، تدوین ، دانا ، بردار و مدار هوشمند .',
    contactPhone: '۰۹۲۱۳۸۳۵۴۷۸',
    contactEmail: 'info@plusmaco.ir',
    contactAddress: 'اصفهان ، خیابان شریف واقفی ، کوی شهید شایسته ، پلاک ۲۹',
    sections: { metrics: true, interactive: true, features: true, workflow: true, synergy: true, faq: true },
    features: [
      ['مهندسی', 'پلاسما فنی مهندسی', 'طراحی ، PMO ، BIM ، مهندسی هزینه و مدیریت ایمنی HSE .'],
      ['کیفیت', 'پلاسما کنترل کیفیت', 'بازرسی مستقل کارگاهی ، تایید مصالح و مدیریت عدم انطباق (NCR) .'],
      ['فناوری', 'پلاسما تک', 'نرم افزار ، داده و هوش مصنوعی اختصاصی صنعت ساختمان .'],
      ['مالی', 'پلاسما فایننس', 'حسابداری پروژه محور ، سامانه مودیان و تامین مالی .']
    ],
    workflow: [
      ['ارزیابی و نیازسنجی', 'بررسی وضعیت فعلی پروژه یا سازمان و شناسایی ریسک ها .'],
      ['طراحی راهکار و قرارداد', 'تعیین نقشه راه اجرایی و انتخاب خدمات یا ابزارهای مورد نیاز .'],
      ['اجرا و پایش مستمر', 'همراهی تیم تخصصی همراه با گزارش دهی شفاف دوره ای .'],
      ['تحویل و بهبود پایدار', 'تحویل مستند خروجی ها و انتقال دانش به تیم کارفرما .']
    ],
    faqs: [
      ['چگونه می توان از خدمات اکوسیستم استفاده کرد؟', 'از طریق فرم تماس یا ورود مستقیم به سایت هر شرکت تخصصی می توانید درخواست خود را ثبت کنید .']
    ]
  };

  var defaultTools = [
    { id: 'tadbir', name: 'تدبیر', status: 'فعال', url: 'https://plusmaco.ir/products/tasmim-yar/', desc: 'برآورد ۱۱۲ قلمی ، امکان سنجی و تحلیل سود و جریان نقدی پروژه .' },
    { id: 'tadvin', name: 'تدوین', status: 'فعال', url: 'https://plusmaco.ir/products/gharardad-yar/', desc: 'شناخت ریسک های قراردادی و تنظیم پیش نویس قراردادهای ساختمانی .' },
    { id: 'dana', name: 'دانا', status: 'فعال', url: 'https://plusmaco.ir/products/qanun-yar/', desc: 'پاسخگویی هوشمند به مقررات ملی ساختمان و ضوابط شهرسازی با استناد .' },
    { id: 'bardar', name: 'بردار', status: 'به زودی', url: 'https://plusmaco.ir/products/peymankar-yar/', desc: 'مدیریت پروژه ، صورت وضعیت ، تامین و حساب طرف محور پیمانکاری .' },
    { id: 'madar', name: 'مدار هوشمند', status: 'به زودی', url: 'https://plusmaco.ir/products/madar/', desc: 'مرکز فرماندهی سازمان و پروژه ها با ۱۴ ماژول متصل به یک هسته داده .' }
  ];

  var defaultPosts = [
    { title: 'راهنمای تصمیم ساخت و کنترل ریسک پیش از خرید زمین', salon: 'مجله', status: 'منتشر شده', summary: 'بررسی شاخص های کلیدی امکان سنجی اقتصادی و فنی پیش از شروع پروژه ساختمانی .' },
    { title: 'الزامات کنترل کیفیت مرحله ای در اسکلت و تاسیسات', salon: 'نقشه راه پروژه', status: 'منتشر شده', summary: 'چک لیست نقاط بحرانی بازرسی پیش از پوشاندن کار برای کاهش دوباره کاری .' }
  ];

  var baseConfig = JSON.parse(JSON.stringify(fallbackConfig));
  var state = null;
  var currentSiteKey = 'root';

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function storageKey(siteKey) { return 'plusma_cms_site_' + siteKey; }
  function leadsKey(siteKey) { return 'plusma_leads_' + siteKey; }

  function toast(msg) {
    var el = document.getElementById('adm-toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 3000);
  }

  function buildInitialState(cfg) {
    return {
      id: cfg.id || 'root',
      domain: cfg.domain || 'plusmaco.ir',
      brandFa: cfg.brandFa || 'پلاسما',
      accent: cfg.accent || '#1C75BC',
      kicker: cfg.kicker || '',
      h1: cfg.h1 || '',
      lead: cfg.lead || '',
      cta1Label: (cfg.primaryCta && cfg.primaryCta.label) || 'شروع',
      cta1Href: (cfg.primaryCta && cfg.primaryCta.href) || '#interactive',
      cta2Label: (cfg.secondaryCta && cfg.secondaryCta.label) || 'تماس و همکاری',
      cta2Href: (cfg.secondaryCta && cfg.secondaryCta.href) || '#contact',
      seoTitle: cfg.seoTitle || cfg.title || '',
      seoDesc: cfg.seoDesc || cfg.description || '',
      contactPhone: cfg.contactPhone || '۰۹۲۱۳۸۳۵۴۷۸',
      contactEmail: cfg.contactEmail || 'info@plusmaco.ir',
      contactAddress: cfg.contactAddress || 'اصفهان ، خیابان شریف واقفی ، کوی شهید شایسته ، پلاک ۲۹',
      sections: Object.assign({ metrics: true, interactive: true, features: true, workflow: true, synergy: true, faq: true }, cfg.sections || {}),
      features: (cfg.features || []).map(function (f) {
        return f.length === 3 ? { tag: f[0], title: f[1], desc: f[2] } : { tag: 'تخصص', title: f[0], desc: f[1] };
      }),
      workflow: (cfg.workflow || []).map(function (w) { return { title: w[0], desc: w[1] }; }),
      faqs: (cfg.faqs || []).map(function (q) { return { q: q[0], a: q[1] }; }),
      tools: JSON.parse(JSON.stringify(defaultTools)),
      posts: JSON.parse(JSON.stringify(defaultPosts))
    };
  }

  function loadSiteState(siteKey, cfg) {
    try {
      var raw = localStorage.getItem(storageKey(siteKey));
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return buildInitialState(cfg);
  }

  function loadLeads(siteKey) {
    try {
      var raw = localStorage.getItem(leadsKey(siteKey));
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return [];
  }

  function saveLeads(siteKey, list) {
    try { localStorage.setItem(leadsKey(siteKey), JSON.stringify(list)); } catch (e) {}
  }

  function addHistory(actionText) {
    if (!state.history) state.history = [];
    var auth = getStoredAuth();
    var who = (auth && auth.name) || 'مدیر';
    state.history.unshift({ who: who, action: actionText, time: new Date().toLocaleString('fa-IR') });
    if (state.history.length > 50) state.history.length = 50;
  }

  function saveState() {
    readFormInputs();
    addHistory('ذخیره و اعمال تغییرات سایت');
    try {
      localStorage.setItem(storageKey(currentSiteKey), JSON.stringify(state));
      renderQueueAndHistory();
      updateStats();
      syncExport();
      toast('تغییرات با موفقیت ذخیره شد و روی پیش نمایش سایت فعال گردید .');
    } catch (e) {
      toast('خطا در ذخیره سازی اطلاعات .');
    }
  }

  function updateStats() {
    var setText = function (id, val) { var el = document.getElementById(id); if (el) el.textContent = String(val); };
    var leads = loadLeads(currentSiteKey);
    var pendingCount = (state.posts || []).filter(function (p) { return p.status !== 'منتشر شده'; }).length +
      (state.customPages || []).filter(function (pg) { return pg.status !== 'فعال'; }).length;
    setText('st-feats', state.features.length);
    setText('st-faqs', state.faqs.length);
    setText('st-leads', leads.length);
    setText('b-feats', state.features.length);
    setText('b-posts', state.posts.length);
    setText('b-media', (state.media || []).length);
    setText('b-pages', (state.customPages || []).length);
    setText('b-queue', pendingCount);
    setText('b-leads', leads.length);
    setText('adm-current-site-label', state.brandFa + ' (' + state.domain + ')');
    setText('adm-page-h1', 'مدیریت ' + state.brandFa);
    var liveLink = document.getElementById('adm-live-url');
    if (liveLink) liveLink.href = currentSiteKey === baseConfig.id ? '/' : ('https://' + state.domain + '/');
  }

  function syncFormInputs() {
    var map = {
      'f-hero-pill': 'kicker',
      'f-accent': 'accent',
      'f-hero-title': 'h1',
      'f-hero-sub': 'lead',
      'f-cta1-label': 'cta1Label',
      'f-cta1-href': 'cta1Href',
      'f-cta2-label': 'cta2Label',
      'f-cta2-href': 'cta2Href',
      'f-seo-title': 'seoTitle',
      'f-seo-desc': 'seoDesc',
      'f-phone': 'contactPhone',
      'f-email': 'contactEmail',
      'f-address': 'contactAddress'
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = state[map[id]] || '';
    });
    ['metrics', 'interactive', 'features', 'workflow', 'synergy', 'faq'].forEach(function (k) {
      var cb = document.getElementById('t-' + k);
      if (cb) cb.checked = state.sections[k] !== false;
    });
  }

  function readFormInputs() {
    var map = {
      'f-hero-pill': 'kicker',
      'f-accent': 'accent',
      'f-hero-title': 'h1',
      'f-hero-sub': 'lead',
      'f-cta1-label': 'cta1Label',
      'f-cta1-href': 'cta1Href',
      'f-cta2-label': 'cta2Label',
      'f-cta2-href': 'cta2Href',
      'f-seo-title': 'seoTitle',
      'f-seo-desc': 'seoDesc',
      'f-phone': 'contactPhone',
      'f-email': 'contactEmail',
      'f-address': 'contactAddress'
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) state[map[id]] = el.value.trim();
    });
    ['metrics', 'interactive', 'features', 'workflow', 'synergy', 'faq'].forEach(function (k) {
      var cb = document.getElementById('t-' + k);
      if (cb) state.sections[k] = cb.checked;
    });
  }

  function renderFeatures() {
    var wrap = document.getElementById('adm-feats-list');
    if (!wrap) return;
    wrap.textContent = '';
    state.features.forEach(function (item, idx) {
      var card = document.createElement('div');
      card.className = 'adm-item-card';
      card.innerHTML =
        '<div class="adm-item-head"><strong>خدمت #' + (idx + 1) + '</strong>' +
        '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-feat="' + idx + '">حذف</button></div>' +
        '<div class="adm-grid2">' +
        '<div class="adm-field"><label>برچسب</label><input data-fidx="' + idx + '" data-fkey="tag" value="' + esc(item.tag) + '"></div>' +
        '<div class="adm-field"><label>عنوان خدمت</label><input data-fidx="' + idx + '" data-fkey="title" value="' + esc(item.title) + '"></div>' +
        '<div class="adm-field full"><label>توضیح</label><textarea data-fidx="' + idx + '" data-fkey="desc">' + esc(item.desc) + '</textarea></div>' +
        '</div>';
      wrap.appendChild(card);
    });
  }

  function renderWorkflow() {
    var wrap = document.getElementById('adm-steps-list');
    if (!wrap) return;
    wrap.textContent = '';
    state.workflow.forEach(function (item, idx) {
      var card = document.createElement('div');
      card.className = 'adm-item-card';
      card.innerHTML =
        '<div class="adm-item-head"><strong>مرحله ' + (idx + 1) + '</strong>' +
        '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-step="' + idx + '">حذف</button></div>' +
        '<div class="adm-grid2">' +
        '<div class="adm-field full"><label>عنوان مرحله</label><input data-widx="' + idx + '" data-wkey="title" value="' + esc(item.title) + '"></div>' +
        '<div class="adm-field full"><label>توضیح</label><textarea data-widx="' + idx + '" data-wkey="desc">' + esc(item.desc) + '</textarea></div>' +
        '</div>';
      wrap.appendChild(card);
    });
  }

  function renderFaqs() {
    var wrap = document.getElementById('adm-faqs-list');
    if (!wrap) return;
    wrap.textContent = '';
    state.faqs.forEach(function (item, idx) {
      var card = document.createElement('div');
      card.className = 'adm-item-card';
      card.innerHTML =
        '<div class="adm-item-head"><strong>پرسش #' + (idx + 1) + '</strong>' +
        '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-faq="' + idx + '">حذف</button></div>' +
        '<div class="adm-field"><label>متن پرسش</label><input data-qidx="' + idx + '" data-qkey="q" value="' + esc(item.q) + '"></div>' +
        '<div class="adm-field"><label>پاسخ</label><textarea data-qidx="' + idx + '" data-qkey="a">' + esc(item.a) + '</textarea></div>';
      wrap.appendChild(card);
    });
  }

  function renderTools() {
    var wrap = document.getElementById('adm-tools-list');
    if (!wrap) return;
    wrap.textContent = '';
    state.tools.forEach(function (tool, idx) {
      var card = document.createElement('div');
      card.className = 'adm-item-card';
      card.innerHTML =
        '<div class="adm-item-head"><strong>' + esc(tool.name) + '</strong><span class="adm-pill">' + esc(tool.status) + '</span></div>' +
        '<div class="adm-grid2">' +
        '<div class="adm-field"><label>نام ابزار</label><input data-tidx="' + idx + '" data-tkey="name" value="' + esc(tool.name) + '"></div>' +
        '<div class="adm-field"><label>وضعیت</label><select data-tidx="' + idx + '" data-tkey="status"><option' + (tool.status === 'فعال' ? ' selected' : '') + '>فعال</option><option' + (tool.status === 'به زودی' ? ' selected' : '') + '>به زودی</option></select></div>' +
        '<div class="adm-field full"><label>توضیح کوتاه</label><textarea data-tidx="' + idx + '" data-tkey="desc">' + esc(tool.desc) + '</textarea></div>' +
        '</div>';
      wrap.appendChild(card);
    });
  }

  function renderPosts() {
    var wrap = document.getElementById('adm-posts-list');
    if (!wrap) return;
    wrap.textContent = '';
    state.posts.forEach(function (p, idx) {
      var row = document.createElement('div');
      row.className = 'adm-row-item';
      row.innerHTML =
        '<div><strong>' + esc(p.title) + '</strong><span>' + esc(p.salon) + ' · ' + esc(p.summary) + '</span></div>' +
        '<div class="adm-top-actions"><button type="button" class="adm-btn adm-btn-sm" data-toggle-post="' + idx + '">' + esc(p.status) + '</button>' +
        '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-del-post="' + idx + '">حذف</button></div>';
      wrap.appendChild(row);
    });
  }

  function renderLeads() {
    var wrap = document.getElementById('adm-leads-list');
    if (!wrap) return;
    var leads = loadLeads(currentSiteKey);
    wrap.textContent = '';
    if (!leads.length) {
      wrap.innerHTML = '<div class="adm-item-card"><strong>هنوز درخواستی ثبت نشده است</strong><span>وقتی کاربری فرم تماس این سایت را تکمیل کند ، مشخصات آن بلافاصله اینجا نمایش داده می شود .</span></div>';
      return;
    }
    leads.forEach(function (ld, idx) {
      var cls = ld.status === 'تکمیل شده' ? 'is-done' : (ld.status === 'جدید' ? 'is-new' : '');
      var row = document.createElement('div');
      row.className = 'adm-row-item';
      row.innerHTML =
        '<div><strong>' + esc(ld.name) + ' · ' + esc(ld.phone) + '</strong>' +
        '<span>' + esc(ld.org || 'بدون نام سازمان') + ' — ' + esc(ld.note || 'بدون توضیح') + ' (' + esc(ld.date || '') + ')</span></div>' +
        '<div class="adm-top-actions">' +
        '<span class="adm-pill ' + cls + '">' + esc(ld.status || 'جدید') + '</span>' +
        '<button type="button" class="adm-btn adm-btn-sm" data-lead-next="' + idx + '">تغییر وضعیت</button>' +
        '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-lead-del="' + idx + '">حذف</button>' +
        '</div>';
      wrap.appendChild(row);
    });
  }

  function adminsKey(siteKey) { return 'plusma_admins_v1_' + siteKey; }

  function loadAdmins(siteKey) {
    try {
      var raw = localStorage.getItem(adminsKey(siteKey));
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (e) {}
    var seeded = [{ username: 'Amir', name: 'امیر (مدیر کل)', password: 'AmirH8446', role: 'super', active: true }];
    try { localStorage.setItem(adminsKey(siteKey), JSON.stringify(seeded)); } catch (e) {}
    return seeded;
  }

  function saveAdmins(siteKey, list) {
    try { localStorage.setItem(adminsKey(siteKey), JSON.stringify(list)); } catch (e) {}
  }

  function renderAdmins() {
    var wrap = document.getElementById('adm-admins-list');
    var list = loadAdmins(currentSiteKey);
    var b = document.getElementById('b-admins');
    if (b) b.textContent = String(list.length);
    if (!wrap) return;
    wrap.textContent = '';
    list.forEach(function (adm, idx) {
      var row = document.createElement('div');
      row.className = 'adm-row-item';
      var roleLabel = adm.role === 'super' ? 'مدیر کل اکوسیستم' : 'مدیر اختصاصی سایت';
      row.innerHTML =
        '<div><strong>' + esc(adm.name) + ' (<bdi dir="ltr">' + esc(adm.username) + '</bdi>)</strong>' +
        '<span>' + roleLabel + ' · ' + (adm.active !== false ? 'فعال' : 'غیرفعال') + '</span></div>' +
        '<div class="adm-top-actions">' +
        '<button type="button" class="adm-btn adm-btn-sm" data-adm-toggle="' + idx + '">' + (adm.active !== false ? 'غیرفعال کردن' : 'فعال کردن') + '</button>' +
        '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-adm-del="' + idx + '">حذف</button>' +
        '</div>';
      wrap.appendChild(row);
    });
  }

  function renderMedia() {
    var wrap = document.getElementById('adm-media-list');
    var list = state.media || (state.media = []);
    if (!wrap) return;
    wrap.textContent = '';
    if (!list.length) {
      wrap.innerHTML = '<div class="adm-item-card"><strong>هنوز رسانه ای بارگذاری نشده است</strong><span>تصویر ، صوت ، ویدئو یا فایل PDF را اضافه کنید تا نشانی و کد درج فوری دریافت کنید .</span></div>';
      return;
    }
    list.forEach(function (m, idx) {
      var row = document.createElement('div');
      row.className = 'adm-row-item';
      row.innerHTML =
        '<div><strong>' + esc(m.title) + ' (' + esc(m.type) + ')</strong><span dir="ltr">' + esc(m.url.slice(0, 72)) + '</span></div>' +
        '<div class="adm-top-actions">' +
        '<button type="button" class="adm-btn adm-btn-sm" data-media-copy="' + idx + '">کپی نشانی</button>' +
        '<button type="button" class="adm-btn adm-btn-sm" data-media-embed="' + idx + '">کپی کد درج</button>' +
        '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-media-del="' + idx + '">حذف</button>' +
        '</div>';
      wrap.appendChild(row);
    });
  }

  function renderPages() {
    var wrap = document.getElementById('adm-pages-list');
    var list = state.customPages || (state.customPages = []);
    if (!wrap) return;
    wrap.textContent = '';
    if (!list.length) {
      wrap.innerHTML = '<div class="adm-item-card"><strong>هنوز صفحه سفارشی ساخته نشده است</strong><span>از فرم بالا یک صفحه فرود جدید با نشانی یکتا بسازید .</span></div>';
      return;
    }
    list.forEach(function (pg, idx) {
      var row = document.createElement('div');
      row.className = 'adm-row-item';
      row.innerHTML =
        '<div><strong>' + esc(pg.title) + ' (/p/' + esc(pg.slug) + ')</strong>' +
        '<span>' + esc(pg.status || 'فعال') + ' · CTA: ' + esc(pg.ctaLabel || 'ثبت درخواست') + '</span></div>' +
        '<div class="adm-top-actions">' +
        '<button type="button" class="adm-btn adm-btn-sm" data-pg-toggle="' + idx + '">' + esc(pg.status || 'فعال') + '</button>' +
        '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-pg-del="' + idx + '">حذف</button>' +
        '</div>';
      wrap.appendChild(row);
    });
  }

  function renderQueueAndHistory() {
    var qWrap = document.getElementById('adm-queue-list');
    var hWrap = document.getElementById('adm-history-list');
    if (qWrap) {
      qWrap.textContent = '';
      var items = [];
      (state.posts || []).forEach(function (p, idx) {
        if (p.status !== 'منتشر شده') items.push({ kind: 'post', idx: idx, title: p.title, sub: 'مطلب: ' + p.salon });
      });
      (state.customPages || []).forEach(function (pg, idx) {
        if (pg.status !== 'فعال') items.push({ kind: 'page', idx: idx, title: pg.title, sub: 'صفحه سفارشی: /p/' + pg.slug });
      });
      if (!items.length) {
        qWrap.innerHTML = '<div class="adm-item-card"><strong>همه موارد منتشر شده اند</strong><span>هیچ پیش نویس یا تغییری در انتظار تایید نیست .</span></div>';
      } else {
        items.forEach(function (it) {
          var row = document.createElement('div');
          row.className = 'adm-row-item';
          row.innerHTML =
            '<div><strong>' + esc(it.title) + '</strong><span>' + esc(it.sub) + '</span></div>' +
            '<div class="adm-top-actions"><button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-approve-kind="' + it.kind + '" data-approve-idx="' + it.idx + '">تایید و انتشار</button></div>';
          qWrap.appendChild(row);
        });
      }
    }
    if (hWrap) {
      var hist = state.history || [];
      hWrap.textContent = '';
      if (!hist.length) {
        hWrap.innerHTML = '<div class="adm-item-card"><strong>هنوز تغییری ثبت نشده است</strong><span>با ذخیره هر تغییر در پنل ، تاریخچه آن همراه با نام مدیر و زمان ثبت می شود .</span></div>';
      } else {
        hist.forEach(function (h) {
          var row = document.createElement('div');
          row.className = 'adm-row-item';
          row.innerHTML = '<div><strong>' + esc(h.action) + '</strong><span>توسط: ' + esc(h.who) + ' · ' + esc(h.time) + '</span></div>';
          hWrap.appendChild(row);
        });
      }
    }
  }

  function syncExport() {
    var out = document.getElementById('adm-json-out');
    if (out) out.value = JSON.stringify(state, null, 2);
  }

  function renderAll() {
    syncFormInputs();
    renderFeatures();
    renderWorkflow();
    renderFaqs();
    renderTools();
    renderPosts();
    renderMedia();
    renderPages();
    renderQueueAndHistory();
    renderLeads();
    renderAdmins();
    updateStats();
    syncExport();
  }

  function getStoredAuth() {
    try {
      var raw = sessionStorage.getItem(AUTH_KEY) || localStorage.getItem(AUTH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function applyAuthUI(auth) {
    var gate = document.getElementById('adm-auth-gate');
    var roleBadge = document.getElementById('adm-role-badge');
    var siteSelect = document.getElementById('f-site');
    var ecoMap = document.getElementById('adm-eco-map-card');
    var newRole = document.getElementById('new-adm-role');
    if (!auth) {
      if (gate) gate.hidden = false;
      return;
    }
    var isSuper = auth.role === 'super';
    if (gate) gate.hidden = true;
    if (roleBadge) roleBadge.textContent = isSuper ? (auth.name + ' · مدیر کل') : (auth.name + ' · مدیر سایت');
    if (siteSelect) {
      siteSelect.value = state.domain;
      siteSelect.disabled = !isSuper;
      siteSelect.hidden = !isSuper;
    }
    if (ecoMap) ecoMap.hidden = !isSuper;
    if (newRole) {
      if (!isSuper) newRole.value = 'site';
      newRole.disabled = !isSuper;
    }
  }

  // رویدادهای تب ها و دکمه ها
  document.querySelectorAll('.adm-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.adm-tab').forEach(function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
      var target = btn.getAttribute('data-panel');
      document.querySelectorAll('.adm-panel').forEach(function (p) { p.hidden = p.id !== target; });
    });
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.fidx !== undefined) { state.features[Number(t.dataset.fidx)][t.dataset.fkey] = t.value; syncExport(); }
    if (t.dataset.widx !== undefined) { state.workflow[Number(t.dataset.widx)][t.dataset.wkey] = t.value; syncExport(); }
    if (t.dataset.qidx !== undefined) { state.faqs[Number(t.dataset.qidx)][t.dataset.qkey] = t.value; syncExport(); }
    if (t.dataset.tidx !== undefined) { state.tools[Number(t.dataset.tidx)][t.dataset.tkey] = t.value; syncExport(); }
  });

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.dataset.delFeat !== undefined) { state.features.splice(Number(t.dataset.delFeat), 1); renderFeatures(); updateStats(); syncExport(); }
    if (t.dataset.delStep !== undefined) { state.workflow.splice(Number(t.dataset.delStep), 1); renderWorkflow(); syncExport(); }
    if (t.dataset.delFaq !== undefined) { state.faqs.splice(Number(t.dataset.delFaq), 1); renderFaqs(); updateStats(); syncExport(); }
    if (t.dataset.delPost !== undefined) { state.posts.splice(Number(t.dataset.delPost), 1); renderPosts(); updateStats(); syncExport(); }
    if (t.dataset.togglePost !== undefined) {
      var p = state.posts[Number(t.dataset.togglePost)];
      p.status = p.status === 'منتشر شده' ? 'پیش نویس' : 'منتشر شده';
      renderPosts(); syncExport();
    }
    if (t.dataset.leadNext !== undefined) {
      var leads = loadLeads(currentSiteKey);
      var ld = leads[Number(t.dataset.leadNext)];
      var order = ['جدید', 'در حال پیگیری', 'تکمیل شده'];
      ld.status = order[(order.indexOf(ld.status || 'جدید') + 1) % order.length];
      saveLeads(currentSiteKey, leads);
      renderLeads();
    }
    if (t.dataset.leadDel !== undefined) {
      var list = loadLeads(currentSiteKey);
      list.splice(Number(t.dataset.leadDel), 1);
      saveLeads(currentSiteKey, list);
      renderLeads(); updateStats();
    }
    if (t.dataset.mediaCopy !== undefined) {
      var m1 = (state.media || [])[Number(t.dataset.mediaCopy)];
      if (m1 && navigator.clipboard) { navigator.clipboard.writeText(m1.url); toast('نشانی رسانه کپی شد .'); }
    }
    if (t.dataset.mediaEmbed !== undefined) {
      var m2 = (state.media || [])[Number(t.dataset.mediaEmbed)];
      if (m2 && navigator.clipboard) {
        var code = m2.type === 'image' ? ('<img src="' + m2.url + '" alt="' + m2.title + '">') :
          (m2.type === 'audio' ? ('<audio controls src="' + m2.url + '"></audio>') :
          (m2.type === 'video' ? ('<video controls src="' + m2.url + '"></video>') : ('<a href="' + m2.url + '">' + m2.title + '</a>')));
        navigator.clipboard.writeText(code);
        toast('کد درج HTML کپی شد .');
      }
    }
    if (t.dataset.mediaDel !== undefined) {
      state.media.splice(Number(t.dataset.mediaDel), 1);
      renderMedia(); updateStats(); syncExport();
    }
    if (t.dataset.pgToggle !== undefined) {
      var pg = state.customPages[Number(t.dataset.pgToggle)];
      pg.status = pg.status === 'فعال' ? 'پیش نویس' : 'فعال';
      renderPages(); syncExport();
    }
    if (t.dataset.pgDel !== undefined) {
      state.customPages.splice(Number(t.dataset.pgDel), 1);
      renderPages(); updateStats(); syncExport();
    }
    if (t.dataset.approveKind !== undefined) {
      var k = t.dataset.approveKind;
      var i3 = Number(t.dataset.approveIdx);
      if (k === 'post') { state.posts[i3].status = 'منتشر شده'; addHistory('انتشار مطلب: ' + state.posts[i3].title); renderPosts(); }
      if (k === 'page') { state.customPages[i3].status = 'فعال'; addHistory('انتشار صفحه: ' + state.customPages[i3].title); renderPages(); }
      renderQueueAndHistory(); updateStats(); syncExport();
      toast('تایید و منتشر شد .');
    }
    if (t.dataset.jumpPanel !== undefined) {
      var targetTab = document.querySelector('.adm-tab[data-panel="' + t.dataset.jumpPanel + '"]');
      if (targetTab) targetTab.click();
    }
    if (t.dataset.admToggle !== undefined) {
      var adms = loadAdmins(currentSiteKey);
      var i = Number(t.dataset.admToggle);
      if (adms[i].username.toLowerCase() === 'amir' && adms[i].active !== false) {
        toast('حساب مدیر اصلی قابل غیرفعال سازی نیست .');
        return;
      }
      adms[i].active = adms[i].active === false;
      saveAdmins(currentSiteKey, adms);
      renderAdmins();
      toast('وضعیت مدیر به روز شد .');
    }
    if (t.dataset.admDel !== undefined) {
      var list2 = loadAdmins(currentSiteKey);
      var idx2 = Number(t.dataset.admDel);
      if (list2.length <= 1) { toast('حداقل یک مدیر فعال باید در سایت باقی بماند .'); return; }
      if (list2[idx2].username.toLowerCase() === 'amir') { toast('حساب مدیر اصلی قابل حذف نیست .'); return; }
      list2.splice(idx2, 1);
      saveAdmins(currentSiteKey, list2);
      renderAdmins();
      toast('مدیر حذف شد .');
    }
  });

  var on = function (id, fn) { var el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  on('adm-save-btn', saveState);
  on('adm-reset-btn', function () {
    localStorage.removeItem(storageKey(currentSiteKey));
    state = buildInitialState(baseConfig);
    renderAll();
    toast('تنظیمات به حالت پیش فرض این سایت بازگشت .');
  });
  on('adm-add-feat', function () {
    state.features.push({ tag: 'جدید', title: 'خدمت تخصصی تازه', desc: 'توضیح کوتاه درباره این خدمت و خروجی آن .' });
    renderFeatures(); updateStats(); syncExport();
  });
  on('adm-add-step', function () {
    state.workflow.push({ title: 'مرحله جدید', desc: 'شرح اقدام کلیدی در این مرحله از فرایند .' });
    renderWorkflow(); syncExport();
  });
  on('adm-add-faq', function () {
    state.faqs.push({ q: 'پرسش متداول جدید؟', a: 'پاسخ روشن و دقیق به پرسش کاربر .' });
    renderFaqs(); updateStats(); syncExport();
  });
  on('adm-add-post', function () {
    var titleEl = document.getElementById('p-title');
    var salonEl = document.getElementById('p-salon');
    var sumEl = document.getElementById('p-summary');
    var covEl = document.getElementById('p-cover');
    var audEl = document.getElementById('p-audio');
    var vidEl = document.getElementById('p-video');
    var geoEl = document.getElementById('p-geo');
    if (!titleEl || !titleEl.value.trim()) { toast('عنوان مطلب را وارد کنید .'); return; }
    state.posts.unshift({
      title: titleEl.value.trim(),
      salon: salonEl.value,
      status: 'پیش نویس',
      summary: (sumEl && sumEl.value.trim()) || 'چکیده یادداشت تخصصی .',
      cover: covEl ? covEl.value.trim() : '',
      audio: audEl ? audEl.value.trim() : '',
      video: vidEl ? vidEl.value.trim() : '',
      geoPoints: geoEl ? geoEl.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean) : []
    });
    titleEl.value = ''; if (sumEl) sumEl.value = ''; if (covEl) covEl.value = ''; if (audEl) audEl.value = ''; if (vidEl) vidEl.value = ''; if (geoEl) geoEl.value = '';
    renderPosts(); updateStats(); syncExport();
    toast('مطلب چندرسانه ای اضافه شد .');
  });

  on('adm-add-media', function () {
    var fileEl = document.getElementById('m-file');
    var titleEl = document.getElementById('m-title');
    var typeEl = document.getElementById('m-type');
    var urlEl = document.getElementById('m-url');
    if (!state.media) state.media = [];
    var finishAdd = function (url, name) {
      state.media.unshift({ title: (titleEl && titleEl.value.trim()) || name || 'رسانه جدید', type: (typeEl && typeEl.value) || 'image', url: url });
      if (titleEl) titleEl.value = ''; if (urlEl) urlEl.value = ''; if (fileEl) fileEl.value = '';
      renderMedia(); updateStats(); syncExport();
      toast('فایل به کتابخانه رسانه اضافه شد .');
    };
    if (fileEl && fileEl.files && fileEl.files[0]) {
      var f = fileEl.files[0];
      var reader = new FileReader();
      reader.onload = function () { finishAdd(String(reader.result || ''), f.name); };
      reader.readAsDataURL(f);
      return;
    }
    if (urlEl && urlEl.value.trim()) {
      finishAdd(urlEl.value.trim(), 'فایل پیوندی');
      return;
    }
    toast('لطفا یک فایل انتخاب کنید یا نشانی مستقیم وارد نمایید .');
  });

  on('adm-add-page', function () {
    var tEl = document.getElementById('pg-title');
    var sEl = document.getElementById('pg-slug');
    var clEl = document.getElementById('pg-cta-label');
    var chEl = document.getElementById('pg-cta-href');
    var bEl = document.getElementById('pg-body');
    var title = (tEl && tEl.value || '').trim();
    var slug = (sEl && sEl.value || '').trim().replace(/[^a-zA-Z0-9-_]/g, '-');
    if (!title || !slug) { toast('عنوان و نشانی یکتا (Slug) را وارد کنید .'); return; }
    if (!state.customPages) state.customPages = [];
    state.customPages.unshift({
      title: title,
      slug: slug,
      ctaLabel: (clEl && clEl.value.trim()) || 'ثبت درخواست',
      ctaHref: (chEl && chEl.value.trim()) || '#contact',
      body: (bEl && bEl.value.trim()) || '',
      status: 'فعال'
    });
    tEl.value = ''; sEl.value = ''; if (clEl) clEl.value = ''; if (chEl) chEl.value = ''; if (bEl) bEl.value = '';
    renderPages(); updateStats(); syncExport();
    toast('صفحه جدید ساخته شد .');
  });
  on('adm-add-demo-lead', function () {
    var leads = loadLeads(currentSiteKey);
    leads.unshift({ name: 'نمونه کارفرما', phone: '۰۹۱۲۳۴۵۶۷۸۹', org: 'پروژه مسکونی', note: 'درخواست مشاوره اولیه و برآورد', status: 'جدید', date: new Date().toLocaleDateString('fa-IR') });
    saveLeads(currentSiteKey, leads);
    renderLeads(); updateStats();
  });
  on('adm-export-csv', function () {
    var leads = loadLeads(currentSiteKey);
    var csv = '\uFEFFنام,تلفن,سازمان,توضیح,وضعیت,تاریخ\n' + leads.map(function (l) {
      return [l.name, l.phone, l.org || '', l.note || '', l.status || 'جدید', l.date || ''].map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'leads-' + currentSiteKey + '.csv';
    a.click();
  });
  on('adm-copy-json', function () {
    var out = document.getElementById('adm-json-out');
    if (!out) return;
    navigator.clipboard && navigator.clipboard.writeText(out.value);
    toast('خروجی JSON در کلیپ بورد کپی شد .');
  });
  on('adm-download-json', function () {
    readFormInputs();
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'site-config-' + currentSiteKey + '.json';
    a.click();
  });

  on('adm-add-admin', function () {
    var uEl = document.getElementById('new-adm-user');
    var nEl = document.getElementById('new-adm-name');
    var pEl = document.getElementById('new-adm-pass');
    var rEl = document.getElementById('new-adm-role');
    var u = (uEl && uEl.value || '').trim();
    var n = (nEl && nEl.value || '').trim() || u;
    var p = (pEl && pEl.value || '').trim();
    var r = (rEl && rEl.value) || 'site';
    if (!u || p.length < 6) { toast('نام کاربری و رمز عبور (حداقل ۶ نویسه) را وارد کنید .'); return; }
    var list = loadAdmins(currentSiteKey);
    if (list.some(function (a) { return a.username.toLowerCase() === u.toLowerCase(); })) {
      toast('این نام کاربری قبلا ثبت شده است .');
      return;
    }
    list.push({ username: u, name: n, password: p, role: r, active: true });
    saveAdmins(currentSiteKey, list);
    uEl.value = ''; nEl.value = ''; pEl.value = '';
    renderAdmins();
    toast('مدیر جدید اضافه شد .');
  });

  on('adm-change-pass', function () {
    var oldEl = document.getElementById('chg-old-pass');
    var newEl = document.getElementById('chg-new-pass');
    var oldP = (oldEl && oldEl.value) || '';
    var newP = (newEl && newEl.value) || '';
    var auth = getStoredAuth();
    if (!auth) return;
    if (newP.length < 6) { toast('رمز عبور جدید باید حداقل ۶ نویسه باشد .'); return; }
    var list = loadAdmins(currentSiteKey);
    var me = list.find(function (a) { return a.username.toLowerCase() === String(auth.username || '').toLowerCase(); });
    if (!me || me.password !== oldP) { toast('رمز عبور فعلی اشتباه است .'); return; }
    me.password = newP;
    saveAdmins(currentSiteKey, list);
    oldEl.value = ''; newEl.value = '';
    toast('رمز عبور با موفقیت تغییر یافت .');
  });

  on('adm-logout-btn', function () {
    sessionStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(AUTH_KEY);
    applyAuthUI(null);
  });

  var siteSel = document.getElementById('f-site');
  if (siteSel) {
    siteSel.addEventListener('change', function () {
      var auth = getStoredAuth();
      if (!auth || auth.role !== 'super') return;
      var dom = siteSel.value;
      var id = dom.split('.')[0] === 'plusmaco' ? 'root' : dom.split('.')[0];
      currentSiteKey = id;
      state = loadSiteState(currentSiteKey, Object.assign({}, fallbackConfig, { id: id, domain: dom, brandFa: siteSel.options[siteSel.selectedIndex].text.split('(')[0].trim() }));
      renderAll();
      toast('سایت فعال به ' + dom + ' تغییر کرد .');
    });
  }

  var authForm = document.getElementById('adm-auth-form');
  if (authForm) {
    authForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var u = (document.getElementById('adm-login-user').value || '').trim();
      var p = document.getElementById('adm-login-pass').value || '';
      var rem = !!(document.getElementById('adm-remember') && document.getElementById('adm-remember').checked);
      var errEl = document.getElementById('adm-auth-err');
      var list = loadAdmins(currentSiteKey);
      var found = list.find(function (a) {
        return a.active !== false && a.username.toLowerCase() === u.toLowerCase() && a.password === p;
      });
      if (!found) {
        if (errEl) { errEl.textContent = 'نام کاربری یا رمز عبور نادرست است .'; errEl.hidden = false; }
        return;
      }
      if (errEl) errEl.hidden = true;
      var auth = { username: found.username, role: found.role, name: found.name };
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(auth));
      if (rem) localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
      else localStorage.removeItem(AUTH_KEY);
      applyAuthUI(auth);
      toast('خوش آمدید ، ' + found.name + ' .');
    });
  }

  // بارگذاری تنظیمات اختصاصی همین سایت (بدون ورود خودکار)
  fetch('/admin/site-config.json', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : fallbackConfig; })
    .catch(function () { return fallbackConfig; })
    .then(function (cfg) {
      baseConfig = cfg || fallbackConfig;
      currentSiteKey = baseConfig.id || 'root';
      loadAdmins(currentSiteKey);
      state = loadSiteState(currentSiteKey, baseConfig);
      renderAll();
      applyAuthUI(getStoredAuth());
    });
  var globalSearchEl = document.getElementById('adm-global-search');
  if (globalSearchEl) {
    globalSearchEl.addEventListener('input', function () {
      var q = globalSearchEl.value.trim().toLowerCase();
      var resEl = document.getElementById('adm-search-results');
      if (!resEl) return;
      resEl.textContent = '';
      if (!q) return;
      var hits = [];
      if ((state.h1 + ' ' + state.lead + ' ' + state.kicker).toLowerCase().indexOf(q) !== -1) {
        hits.push({ title: 'بخش اول (Hero): ' + state.h1, panel: 'p-hero' });
      }
      (state.features || []).forEach(function (f) {
        if ((f.title + ' ' + f.desc).toLowerCase().indexOf(q) !== -1) hits.push({ title: 'خدمت: ' + f.title, panel: 'p-content' });
      });
      (state.faqs || []).forEach(function (f) {
        if ((f.q + ' ' + f.a).toLowerCase().indexOf(q) !== -1) hits.push({ title: 'پرسش: ' + f.q, panel: 'p-content' });
      });
      (state.posts || []).forEach(function (p) {
        if ((p.title + ' ' + p.summary).toLowerCase().indexOf(q) !== -1) hits.push({ title: 'مطلب: ' + p.title, panel: 'p-catalog' });
      });
      (state.customPages || []).forEach(function (pg) {
        if ((pg.title + ' ' + pg.body).toLowerCase().indexOf(q) !== -1) hits.push({ title: 'صفحه: ' + pg.title, panel: 'p-pages' });
      });
      if (!hits.length) {
        resEl.innerHTML = '<div class="adm-item-card"><strong>موردی یافت نشد</strong><span>عبارت دیگری را جستجو کنید .</span></div>';
        return;
      }
      hits.slice(0, 20).forEach(function (h) {
        var row = document.createElement('div');
        row.className = 'adm-row-item';
        row.innerHTML = '<div><strong>' + esc(h.title) + '</strong></div><button type="button" class="adm-btn adm-btn-sm" data-jump-panel="' + h.panel + '">ویرایش ←</button>';
        resEl.appendChild(row);
      });
    });
  }
})();
