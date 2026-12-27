/* پنل مدیریت تحریریه پلاسما تریبون — متصل به API سرور، احراز هویت HttpOnly و RBAC */
(function () {
  'use strict';

  var currentUser = null;
  var csrfToken = '';
  var currentSiteKey = 'tribune.plusmaco.ir';
  var articlesCache = [];
  var mediaCache = [];
  var requestsCache = [];
  var newsletterCache = [];
  var usersCache = [];
  var auditCache = [];

  var ROLE_LABELS = {
    super_admin: 'مدیر کل',
    editor_in_chief: 'سردبیر',
    reviewer: 'بازبین علمی',
    author: 'نویسنده'
  };

  var STATUS_LABELS = {
    draft: 'پیش نویس',
    in_review: 'در انتظار بازبینی',
    approved: 'تایید علمی',
    published: 'منتشر شده',
    archived: 'بایگانی'
  };

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function $(id) { return document.getElementById(id); }

  function toast(msg) {
    var el = $('adm-toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 3200);
  }

  async function api(url, opts) {
    var o = Object.assign({ credentials: 'same-origin', headers: {} }, opts || {});
    if (o.body && typeof o.body !== 'string') {
      o.headers['Content-Type'] = 'application/json';
      o.body = JSON.stringify(o.body);
    }
    if (o.method && o.method !== 'GET' && csrfToken) {
      o.headers['X-CSRF-Token'] = csrfToken;
    }
    var res = await fetch(url, o);
    var data = {};
    try { data = await res.json(); } catch {}
    if (!res.ok) throw new Error(data.error || ('خطای سرور (' + res.status + ')'));
    return data;
  }

  function showGate(show) {
    var gate = $('adm-auth-gate');
    if (gate) gate.hidden = !show;
  }

  function switchPanel(panelId) {
    document.querySelectorAll('.adm-tab').forEach(function (t) {
      t.classList.toggle('is-active', t.getAttribute('data-panel') === panelId);
    });
    document.querySelectorAll('.adm-panel').forEach(function (p) {
      p.hidden = p.id !== panelId;
    });
  }

  document.querySelectorAll('.adm-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchPanel(btn.getAttribute('data-panel'));
    });
  });

  document.querySelectorAll('[data-jump-panel]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchPanel(btn.getAttribute('data-jump-panel'));
    });
  });

  function applyRoleUi() {
    if (!currentUser) return;
    var badge = $('adm-role-badge');
    if (badge) badge.textContent = currentUser.name + ' · ' + (ROLE_LABELS[currentUser.role] || currentUser.role);
    var siteSelect = $('f-site');
    if (siteSelect) siteSelect.value = currentSiteKey;
    var siteLbl = $('adm-current-site-label');
    if (siteLbl) siteLbl.textContent = 'پلاسما تریبون (tribune.plusmaco.ir)';

    var isSuper = currentUser.role === 'super_admin';
    var adminsTab = document.querySelector('[data-panel="p-admins"]');
    if (adminsTab) adminsTab.hidden = !isSuper;
  }

  function renderArticles() {
    var list = $('adm-posts-list') || $('adm-queue-list');
    var qList = $('adm-queue-list');
    var badgePosts = $('b-posts');
    var badgeQueue = $('b-queue');

    var pending = articlesCache.filter(function (a) { return a.status === 'in_review' || a.status === 'approved'; });
    if (badgePosts) badgePosts.textContent = String(articlesCache.length);
    if (badgeQueue) badgeQueue.textContent = String(pending.length);

    if (qList) {
      qList.innerHTML = pending.length ? pending.map(function (a) {
        var actions = '';
        if (a.status === 'in_review' && (currentUser.role === 'reviewer' || currentUser.role === 'editor_in_chief' || currentUser.role === 'super_admin')) {
          actions += '<button type="button" class="adm-btn adm-btn-sm" data-art-tr="' + a.id + ':approved">تایید علمی</button>';
          actions += '<button type="button" class="adm-btn adm-btn-sm" data-art-tr="' + a.id + ':draft">بازگشت به پیش نویس</button>';
        }
        if (a.status === 'approved' && (currentUser.role === 'editor_in_chief' || currentUser.role === 'super_admin')) {
          actions += '<button type="button" class="adm-btn adm-btn-primary adm-btn-sm" data-art-tr="' + a.id + ':published">انتشار نهایی</button>';
        }
        return '<div class="adm-row-item"><div><strong>' + esc(a.title) + '</strong><span>' + esc(a.slug) + ' · ' + esc(STATUS_LABELS[a.status] || a.status) + ' · نسخه ' + a.version + '</span></div><div class="adm-top-actions">' + actions + '</div></div>';
      }).join('') : '<p class="adm-empty">مطلبی در صف بازبینی یا تایید نیست.</p>';
    }

    var catList = $('adm-posts-list');
    if (catList) {
      catList.innerHTML = articlesCache.map(function (a) {
        var btns = '';
        if (a.status === 'draft') {
          btns += '<button type="button" class="adm-btn adm-btn-sm" data-art-tr="' + a.id + ':in_review">ارسال به بازبینی</button>';
        } else if (a.status === 'published' && (currentUser.role === 'editor_in_chief' || currentUser.role === 'super_admin')) {
          btns += '<button type="button" class="adm-btn adm-btn-sm" data-art-tr="' + a.id + ':draft">بازگشت از انتشار</button>';
        }
        btns += '<button type="button" class="adm-btn adm-btn-sm" data-art-edit="' + a.id + '">ویرایش</button>';
        if (a.version > 1) {
          btns += '<button type="button" class="adm-btn adm-btn-sm" data-art-restore="' + a.id + '">بازیابی نسخه قبل</button>';
        }
        if (currentUser.role === 'editor_in_chief' || currentUser.role === 'super_admin') {
          btns += '<button type="button" class="adm-btn adm-btn-danger adm-btn-sm" data-art-del="' + a.id + '">حذف</button>';
        }
        return '<div class="adm-row-item"><div><strong>' + esc(a.title) + '</strong><span>' + esc(a.slug) + ' · ' + esc(STATUS_LABELS[a.status] || a.status) + ' · نسخه ' + a.version + '</span></div><div class="adm-top-actions">' + btns + '<a class="adm-btn adm-btn-sm" href="' + esc(a.slug) + '" target="_blank" rel="noopener">مشاهده ↗</a></div></div>';
      }).join('');
    }
  }

  function renderMedia() {
    var el = $('adm-media-list');
    var b = $('b-media');
    if (b) b.textContent = String(mediaCache.length);
    if (!el) return;
    el.innerHTML = mediaCache.length ? mediaCache.map(function (m) {
      return '<div class="adm-row-item"><div><strong>' + esc(m.title) + '</strong><span dir="ltr">' + esc(m.url) + '</span></div><span class="adm-pill">' + esc(m.kind) + '</span></div>';
    }).join('') : '<p class="adm-empty">هنوز رسانه ای ثبت نشده است.</p>';
  }

  function renderRequests() {
    var el = $('adm-leads-list');
    var b = $('b-leads');
    var st = $('st-leads');
    if (b) b.textContent = String(requestsCache.length);
    if (st) st.textContent = String(requestsCache.length);
    if (!el) return;
    el.innerHTML = requestsCache.length ? requestsCache.map(function (r) {
      var kindFa = r.kind === 'question' ? 'پرسش مخاطب' : (r.kind === 'brand_collab' ? 'همکاری برند' : 'تماس');
      return '<div class="adm-row-item"><div><strong>' + esc(kindFa) + ': ' + esc(r.name) + (r.organization ? ' (' + esc(r.organization) + ')' : '') + '</strong><span>' + esc(r.subject || '') + ' — ' + esc(r.message) + '</span></div><div class="adm-top-actions"><select data-req-status="' + r.id + '"><option value="new"' + (r.status === 'new' ? ' selected' : '') + '>جدید</option><option value="in_progress"' + (r.status === 'in_progress' ? ' selected' : '') + '>در حال بررسی</option><option value="answered"' + (r.status === 'answered' ? ' selected' : '') + '>پاسخ داده شد</option><option value="closed"' + (r.status === 'closed' ? ' selected' : '') + '>بسته</option></select></div></div>';
    }).join('') : '<p class="adm-empty">درخواستی ثبت نشده است.</p>';
  }

  function renderNewsletter() {
    var el = $('adm-newsletter-list');
    if (!el) return;
    el.innerHTML = newsletterCache.length ? newsletterCache.map(function (n) {
      return '<div class="adm-row-item"><div><strong dir="ltr">' + esc(n.email) + '</strong><span>' + esc(n.name || 'بدون نام') + ' · ' + esc(n.role_tag || 'عمومی') + '</span></div><span class="adm-pill">' + esc(n.status) + '</span></div>';
    }).join('') : '<p class="adm-empty">هنوز عضوی در خبرنامه ثبت نشده است.</p>';
  }

  function renderUsers() {
    var el = $('adm-admins-list');
    var b = $('b-admins');
    if (b) b.textContent = String(usersCache.length || 1);
    if (!el) return;
    el.innerHTML = usersCache.map(function (u) {
      return '<div class="adm-row-item"><div><strong>' + esc(u.name) + ' (' + esc(u.username) + ')</strong><span>' + esc(ROLE_LABELS[u.role] || u.role) + ' · ' + (u.active ? 'فعال' : 'غیرفعال') + '</span></div><button type="button" class="adm-btn adm-btn-sm" data-user-toggle="' + u.id + ':' + (u.active ? '0' : '1') + '">' + (u.active ? 'غیرفعال سازی' : 'فعال سازی') + '</button></div>';
    }).join('');
  }

  function renderAudit() {
    var el = $('adm-history-list');
    if (!el) return;
    el.innerHTML = auditCache.slice(0, 20).map(function (a) {
      return '<div class="adm-row-item"><div><strong>' + esc(a.action) + '</strong><span>' + esc(a.username) + ' · ' + esc(a.entity_type) + ' #' + esc(a.entity_id) + ' · ' + esc(a.detail) + '</span></div><small dir="ltr">' + esc(a.created_at) + '</small></div>';
    }).join('');
  }

  async function loadAllData() {
    applyRoleUi();
    try {
      var artRes = await api('/api/admin/articles');
      articlesCache = artRes.items || [];
      renderArticles();
    } catch {}
    try {
      var medRes = await api('/api/admin/media');
      mediaCache = medRes.items || [];
      renderMedia();
    } catch {}
    try {
      var reqRes = await api('/api/admin/requests');
      requestsCache = reqRes.items || [];
      renderRequests();
    } catch {}
    try {
      var newsRes = await api('/api/admin/newsletter');
      newsletterCache = newsRes.items || [];
      renderNewsletter();
    } catch {}
    try {
      var audRes = await api('/api/admin/audit');
      auditCache = audRes.items || [];
      renderAudit();
    } catch {}
    if (currentUser && currentUser.role === 'super_admin') {
      try {
        var uRes = await api('/api/admin/users');
        usersCache = uRes.users || [];
        renderUsers();
      } catch {}
    }
    try {
      var setRes = await api('/api/admin/settings/' + encodeURIComponent(currentSiteKey));
      if (setRes.config && $('adm-json-out')) {
        $('adm-json-out').value = JSON.stringify(setRes.config, null, 2);
      }
    } catch {}
  }

  // Event delegations
  document.addEventListener('click', async function (e) {
    var trBtn = e.target.closest('[data-art-tr]');
    if (trBtn) {
      var parts = trBtn.getAttribute('data-art-tr').split(':');
      try {
        await api('/api/admin/articles/' + parts[0] + '/transition', { method: 'POST', body: { status: parts[1] } });
        toast('وضعیت مطلب به «' + (STATUS_LABELS[parts[1]] || parts[1]) + '» تغییر یافت.');
        await loadAllData();
      } catch (err) { toast(err.message); }
    }

    var editBtn = e.target.closest('[data-art-edit]');
    if (editBtn) {
      var art = articlesCache.find(function (x) { return String(x.id) === editBtn.getAttribute('data-art-edit'); });
      if (art) {
        if ($('p-edit-id')) $('p-edit-id').value = String(art.id);
        if ($('p-title')) $('p-title').value = art.title || '';
        if ($('p-slug')) { $('p-slug').value = art.slug || ''; $('p-slug').readOnly = true; }
        if ($('p-salon')) $('p-salon').value = art.salon || 'majalle';
        if ($('p-axis')) $('p-axis').value = art.axis || 'cost-investment';
        if ($('p-summary')) $('p-summary').value = art.summary || '';
        if ($('p-body')) $('p-body').value = art.body_html || '';
        if ($('adm-cancel-edit')) $('adm-cancel-edit').hidden = false;
        switchPanel('p-catalog');
      }
    }

    var restBtn = e.target.closest('[data-art-restore]');
    if (restBtn) {
      var aid = restBtn.getAttribute('data-art-restore');
      try {
        var rData = await api('/api/admin/articles/' + aid + '/revisions');
        var prev = (rData.revisions || [])[1];
        if (!prev) { toast('نسخه قبلی یافت نشد.'); return; }
        await api('/api/admin/articles/' + aid + '/restore/' + prev.id, { method: 'POST' });
        toast('مطلب به نسخه ' + prev.version + ' بازیابی شد.');
        await loadAllData();
      } catch (err) { toast(err.message); }
    }

    var delBtn = e.target.closest('[data-art-del]');
    if (delBtn) {
      try {
        await api('/api/admin/articles/' + delBtn.getAttribute('data-art-del'), { method: 'DELETE' });
        toast('مطلب حذف شد.');
        await loadAllData();
      } catch (err) { toast(err.message); }
    }

    var uBtn = e.target.closest('[data-user-toggle]');
    if (uBtn) {
      var up = uBtn.getAttribute('data-user-toggle').split(':');
      try {
        await api('/api/admin/users/' + up[0], { method: 'PATCH', body: { active: up[1] === '1' } });
        toast('وضعیت کاربر به روز شد.');
        await loadAllData();
      } catch (err) { toast(err.message); }
    }
  });

  document.addEventListener('change', async function (e) {
    var sel = e.target.closest('[data-req-status]');
    if (sel) {
      var id = sel.getAttribute('data-req-status');
      try {
        await api('/api/admin/requests/' + id, { method: 'PATCH', body: { status: sel.value } });
        toast('وضعیت درخواست به روز شد.');
      } catch (err) { toast(err.message); }
    }
  });

  // Login form
  var authForm = $('adm-auth-form');
  if (authForm) {
    authForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      var errEl = $('adm-auth-err');
      if (errEl) errEl.hidden = true;
      try {
        var data = await api('/api/auth/login', {
          method: 'POST',
          body: { username: $('adm-login-user').value.trim(), password: $('adm-login-pass').value }
        });
        currentUser = data.user;
        csrfToken = data.csrfToken;
        showGate(false);
        toast('خوش آمدید، ' + currentUser.name);
        await loadAllData();
      } catch (err) {
        if (errEl) { errEl.textContent = err.message; errEl.hidden = false; }
      }
    });
  }

  // Logout
  if ($('adm-logout-btn')) {
    $('adm-logout-btn').addEventListener('click', async function () {
      try { await api('/api/auth/logout', { method: 'POST' }); } catch {}
      currentUser = null;
      csrfToken = '';
      showGate(true);
    });
  }

  // Add user
  if ($('adm-add-admin')) {
    $('adm-add-admin').addEventListener('click', async function () {
      try {
        await api('/api/admin/users', {
          method: 'POST',
          body: {
            username: $('new-adm-user').value.trim(),
            name: $('new-adm-name').value.trim(),
            password: $('new-adm-pass').value,
            role: $('new-adm-role').value
          }
        });
        $('new-adm-user').value = '';
        $('new-adm-name').value = '';
        $('new-adm-pass').value = '';
        toast('کاربر جدید تحریریه اضافه شد.');
        await loadAllData();
      } catch (err) { toast(err.message); }
    });
  }

  // Change password
  if ($('adm-change-pass')) {
    $('adm-change-pass').addEventListener('click', async function () {
      try {
        await api('/api/auth/change-password', {
          method: 'POST',
          body: { oldPassword: $('chg-old-pass').value, newPassword: $('chg-new-pass').value }
        });
        $('chg-old-pass').value = '';
        $('chg-new-pass').value = '';
        toast('رمز عبور با موفقیت تغییر یافت.');
      } catch (err) { toast(err.message); }
    });
  }

  // Create or Update article in CMS
  function resetPostForm() {
    if ($('p-edit-id')) $('p-edit-id').value = '';
    if ($('p-title')) $('p-title').value = '';
    if ($('p-slug')) { $('p-slug').value = ''; $('p-slug').readOnly = false; }
    if ($('p-summary')) $('p-summary').value = '';
    if ($('p-body')) $('p-body').value = '';
    if ($('adm-cancel-edit')) $('adm-cancel-edit').hidden = true;
  }
  if ($('adm-cancel-edit')) $('adm-cancel-edit').addEventListener('click', resetPostForm);
  if ($('adm-add-post')) {
    $('adm-add-post').addEventListener('click', async function () {
      var editId = $('p-edit-id') ? $('p-edit-id').value.trim() : '';
      var payload = {
        title: $('p-title') ? $('p-title').value.trim() : '',
        slug: $('p-slug') ? $('p-slug').value.trim() : '',
        salon: $('p-salon') ? $('p-salon').value : 'majalle',
        axis: $('p-axis') ? $('p-axis').value : 'cost-investment',
        summary: $('p-summary') ? $('p-summary').value.trim() : '',
        body_html: $('p-body') ? $('p-body').value : ''
      };
      try {
        if (editId) {
          await api('/api/admin/articles/' + editId, { method: 'PATCH', body: payload });
          toast('مطلب بروزرسانی شد.');
        } else {
          await api('/api/admin/articles', { method: 'POST', body: payload });
          toast('پیش نویس جدید در CMS ذخیره شد.');
        }
        resetPostForm();
        await loadAllData();
      } catch (err) { toast(err.message); }
    });
  }

  // Add media
  if ($('adm-add-media')) {
    $('adm-add-media').addEventListener('click', async function () {
      var title = ($('m-title') && $('m-title').value.trim()) || '';
      var kind = ($('m-type') && $('m-type').value) || 'image';
      var url = ($('m-url') && $('m-url').value.trim()) || '';
      var fileInput = $('m-file');
      var file = fileInput && fileInput.files && fileInput.files[0];

      async function send(dataUrl) {
        try {
          await api('/api/admin/media', { method: 'POST', body: { title: title || (file ? file.name : 'رسانه'), kind: kind, url: url, dataUrl: dataUrl || '' } });
          toast('رسانه در کتابخانه سرور ذخیره شد.');
          await loadAllData();
        } catch (err) { toast(err.message); }
      }

      if (file) {
        var reader = new FileReader();
        reader.onload = function () { send(reader.result); };
        reader.readAsDataURL(file);
      } else {
        await send('');
      }
    });
  }

  // Save settings
  if ($('adm-save-btn')) {
    $('adm-save-btn').addEventListener('click', async function () {
      var cfg = {
        seoTitle: $('f-seo-title') ? $('f-seo-title').value : '',
        seoDesc: $('f-seo-desc') ? $('f-seo-desc').value : '',
        contactPhone: $('f-phone') ? $('f-phone').value : '',
        contactEmail: $('f-email') ? $('f-email').value : '',
        contactAddress: $('f-address') ? $('f-address').value : '',
        h1: $('f-hero-title') ? $('f-hero-title').value : '',
        lead: $('f-hero-sub') ? $('f-hero-sub').value : ''
      };
      try {
        await api('/api/admin/settings/' + encodeURIComponent(currentSiteKey), { method: 'PUT', body: { config: cfg } });
        if ($('adm-json-out')) $('adm-json-out').value = JSON.stringify(cfg, null, 2);
        toast('تنظیمات در پایگاه داده سرور ذخیره شد.');
      } catch (err) { toast(err.message); }
    });
  }

  // Backup button
  if ($('adm-run-backup')) {
    $('adm-run-backup').addEventListener('click', async function () {
      try {
        var res = await api('/api/admin/backup', { method: 'POST' });
        toast('پشتیبان گیری انجام شد: ' + res.backup.file);
        await loadAllData();
      } catch (err) { toast(err.message); }
    });
  }

  // Export CSV
  if ($('adm-export-csv')) {
    $('adm-export-csv').addEventListener('click', function () {
      var rows = [['id', 'kind', 'name', 'organization', 'email', 'phone', 'subject', 'status', 'created_at']];
      requestsCache.forEach(function (r) {
        rows.push([r.id, r.kind, r.name, r.organization, r.email, r.phone, r.subject, r.status, r.created_at]);
      });
      var csv = '\uFEFF' + rows.map(function (row) {
        return row.map(function (c) { return '"' + String(c || '').replace(/"/g, '""') + '"'; }).join(',');
      }).join('\n');
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'tribune-requests.csv';
      a.click();
    });
  }

  // Bootstrap session check
  (async function init() {
    try {
      var me = await api('/api/auth/me');
      currentUser = me.user;
      csrfToken = me.csrfToken;
      showGate(false);
      await loadAllData();
    } catch {
      showGate(true);
    }
  })();
})();
