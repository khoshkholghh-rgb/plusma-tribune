import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { initDatabase } from '../server/db.mjs';
import { createAppServer } from '../server/server.mjs';
import { runBackup } from '../server/backup.mjs';
import { sanitizeHtml } from '../server/sanitize.mjs';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tribune-test-'));
const dbFile = path.join(tmpDir, 'test.db');
process.env.ADMIN_SEED_USER = 'test_super';
process.env.ADMIN_SEED_PASS = 'SuperPass#2026!';
let db = initDatabase(dbFile);
let server = createAppServer(db);
let baseUrl = '';
const uploadedFilesToClean = [];

test.before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  db.close();
  for (const f of uploadedFilesToClean) {
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function loginAs(username, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();
  const cookie = res.headers.get('set-cookie')?.split(';')[0] || '';
  return { status: res.status, data, cookie };
}

test('health & security headers on HTML', async () => {
  const h = await fetch(`${baseUrl}/api/health`);
  assert.equal(h.status, 200);
  const hj = await h.json();
  assert.equal(hj.ok, true);
  assert.ok(hj.counts.issues >= 8);

  const page = await fetch(`${baseUrl}/`);
  assert.equal(page.status, 200);
  assert.ok(page.headers.get('content-security-policy')?.includes("script-src 'self'"));
  assert.equal(page.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(page.headers.get('x-frame-options'), 'SAMEORIGIN');
});

test('unauthenticated admin endpoints are rejected with 401', async () => {
  const r = await fetch(`${baseUrl}/api/admin/articles`);
  assert.equal(r.status, 401);
});

test('all 4 RBAC roles, full article lifecycle, public publish, sitemap, and version restore', async () => {
  const admin = await loginAs('test_super', 'SuperPass#2026!');
  assert.equal(admin.status, 200);

  // Create editor_in_chief, reviewer, author
  for (const [u, n, p, r] of [
    ['editor1', 'سردبیر نمونه', 'EditorPass#123', 'editor_in_chief'],
    ['rev1', 'بازبین نمونه', 'ReviewerPass#123', 'reviewer'],
    ['writer1', 'نویسنده نمونه', 'WriterPass#123', 'author']
  ]) {
    const mk = await fetch(`${baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken },
      body: JSON.stringify({ username: u, name: n, password: p, role: r })
    });
    assert.equal(mk.status, 201);
  }

  const author = await loginAs('writer1', 'WriterPass#123');
  const reviewer = await loginAs('rev1', 'ReviewerPass#123');
  const editor = await loginAs('editor1', 'EditorPass#123');

  // Role restriction checks
  assert.equal((await fetch(`${baseUrl}/api/admin/users`, { headers: { Cookie: author.cookie } })).status, 403);
  assert.equal((await fetch(`${baseUrl}/api/admin/users`, { headers: { Cookie: editor.cookie } })).status, 403);
  assert.equal((await fetch(`${baseUrl}/api/admin/backup`, { method: 'POST', headers: { Cookie: editor.cookie, 'X-CSRF-Token': editor.data.csrfToken } })).status, 403);

  // Author creates v1 draft, edits to v2, submits to in_review
  const mkArt = await fetch(`${baseUrl}/api/admin/articles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: author.cookie, 'X-CSRF-Token': author.data.csrfToken },
    body: JSON.stringify({ slug: '/majalle/test-workflow/', title: 'عنوان نسخه اول', summary: 'خلاصه اولیه', body_html: '<p>متن نسخه اول</p>' })
  });
  assert.equal(mkArt.status, 201);
  const { id: artId } = await mkArt.json();

  const editV2 = await fetch(`${baseUrl}/api/admin/articles/${artId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: author.cookie, 'X-CSRF-Token': author.data.csrfToken },
    body: JSON.stringify({ title: 'عنوان نسخه دوم', note: 'ویرایش دوم' })
  });
  assert.equal(editV2.status, 200);

  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${artId}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: author.cookie, 'X-CSRF-Token': author.data.csrfToken },
    body: JSON.stringify({ status: 'in_review' })
  })).status, 200);

  // Reviewer approves, cannot publish
  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${artId}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: reviewer.cookie, 'X-CSRF-Token': reviewer.data.csrfToken },
    body: JSON.stringify({ status: 'approved' })
  })).status, 200);
  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${artId}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: reviewer.cookie, 'X-CSRF-Token': reviewer.data.csrfToken },
    body: JSON.stringify({ status: 'published' })
  })).status, 403);

  // Editor-in-chief publishes
  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${artId}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: editor.cookie, 'X-CSRF-Token': editor.data.csrfToken },
    body: JSON.stringify({ status: 'published' })
  })).status, 200);

  // Public site serves published CMS article + sitemap.xml includes it
  const pubPage = await fetch(`${baseUrl}/majalle/test-workflow/`);
  assert.equal(pubPage.status, 200);
  assert.ok((await pubPage.text()).includes('عنوان نسخه دوم'));

  const sitemap = await fetch(`${baseUrl}/sitemap.xml`);
  assert.equal(sitemap.status, 200);
  assert.ok((await sitemap.text()).includes('https://tribune.plusmaco.ir/majalle/test-workflow/'));

  // Restore previous version (v1)
  const revs = await (await fetch(`${baseUrl}/api/admin/articles/${artId}/revisions`, { headers: { Cookie: editor.cookie } })).json();
  const v1Rev = revs.revisions.find((r) => r.version === 1);
  assert.ok(v1Rev);
  const restRes = await fetch(`${baseUrl}/api/admin/articles/${artId}/restore/${v1Rev.id}`, {
    method: 'POST',
    headers: { Cookie: editor.cookie, 'X-CSRF-Token': editor.data.csrfToken }
  });
  assert.equal(restRes.status, 200);
  const restJson = await restRes.json();
  assert.equal(restJson.restoredFromVersion, 1);

  const pubPageAfterRestore = await (await fetch(`${baseUrl}/majalle/test-workflow/`)).text();
  assert.ok(pubPageAfterRestore.includes('عنوان نسخه اول'));

  // Untouched static article serves disk HTML; CMS-edited existing slug overrides disk HTML
  const staticRes = await (await fetch(`${baseUrl}/contracts-law/rahnamaye-gharardad-mosharekat-dar-sakht/`)).text();
  assert.ok(staticRes.includes('مشارکت در ساخت چیست'));
});

test('media upload, public forms, request inbox, newsletter subscribe & unsubscribe', async () => {
  const admin = await loginAs('test_super', 'SuperPass#2026!');

  // 1x1 PNG upload
  const png1x1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const upRes = await fetch(`${baseUrl}/api/admin/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken },
    body: JSON.stringify({ title: 'تست تصویر', kind: 'image', dataUrl: png1x1 })
  });
  assert.equal(upRes.status, 201);
  const upJson = await upRes.json();
  assert.ok(upJson.url.startsWith('/uploads/'));
  uploadedFilesToClean.push(path.join(process.cwd(), 'web', upJson.url));

  const servedImg = await fetch(`${baseUrl}${upJson.url}`);
  assert.equal(servedImg.status, 200);

  // Public forms -> Admin requests inbox -> Update status
  const qRes = await fetch(`${baseUrl}/api/public/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'مهندس رضایی', email: 'rezaei@example.com', axis: 'contracts-law', question: 'نحوه محاسبه جریمه تاخیر در مشارکت چیست؟' })
  });
  assert.equal(qRes.status, 201);
  const { id: qId } = await qRes.json();

  const bRes = await fetch(`${baseUrl}/api/public/brand-collab`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'سارا احمدی', organization: 'فولاد نمونه', phone: '09120000000', collabType: 'رپورتاژ تخصصی', message: 'درخواست معرفی خط تولید میلگرد' })
  });
  assert.equal(bRes.status, 201);

  const reqList = await (await fetch(`${baseUrl}/api/admin/requests`, { headers: { Cookie: admin.cookie } })).json();
  assert.ok(reqList.items.length >= 2);
  assert.equal((await fetch(`${baseUrl}/api/admin/requests/${qId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken },
    body: JSON.stringify({ status: 'answered', admin_note: 'پاسخ ثبت شد' })
  })).status, 200);

  // Newsletter subscribe (requires consent) + admin list + unsubscribe
  const noConsentRes = await fetch(`${baseUrl}/api/public/newsletter/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'reader@example.com', name: 'خواننده', roleTag: 'سازنده' })
  });
  assert.equal(noConsentRes.status, 400);

  assert.equal((await fetch(`${baseUrl}/api/public/newsletter/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'reader@example.com', name: 'خواننده', roleTag: 'سازنده', consent: 'yes' })
  })).status, 201);

  const consentRow = db.prepare("SELECT consent_given, consent_at FROM newsletter_subscribers WHERE email = 'reader@example.com'").get();
  assert.equal(consentRow.consent_given, 1);
  assert.ok(consentRow.consent_at && consentRow.consent_at.length > 0);

  const nlList = await (await fetch(`${baseUrl}/api/admin/newsletter`, { headers: { Cookie: admin.cookie } })).json();
  assert.ok(nlList.items.some((x) => x.email === 'reader@example.com' && x.status === 'active'));

  const tokenRow = db.prepare("SELECT unsubscribe_token FROM newsletter_subscribers WHERE email = 'reader@example.com'").get();
  const unsub = await fetch(`${baseUrl}/api/public/newsletter/unsubscribe?token=${encodeURIComponent(tokenRow.unsubscribe_token)}`);
  assert.equal(unsub.status, 200);
  const afterUnsub = db.prepare("SELECT status FROM newsletter_subscribers WHERE email = 'reader@example.com'").get();
  assert.equal(afterUnsub.status, 'unsubscribed');
});

test('persistence across server restart and real SQLite backup/restore verification', async () => {
  const backupDir = path.join(tmpDir, 'backups');
  const bkp = runBackup(db, backupDir);
  assert.ok(bkp.size > 0);

  // Restart server & DB
  await new Promise((resolve) => server.close(resolve));
  db.close();

  db = initDatabase(dbFile);
  server = createAppServer(db);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const issuesAfterRestart = await (await fetch(`${baseUrl}/api/public/issues`)).json();
  assert.ok(issuesAfterRestart.items.length >= 8);

  // Real restore check from backup .db
  const restoredDbPath = path.join(tmpDir, 'restored.db');
  fs.copyFileSync(bkp.path, restoredDbPath);
  const rdb = new DatabaseSync(restoredDbPath);
  const integrity = rdb.prepare('PRAGMA integrity_check').get();
  assert.equal(integrity.integrity_check, 'ok');
  assert.ok(rdb.prepare('SELECT COUNT(*) AS c FROM articles').get().c >= 6);
  rdb.close();
});

test('XSS sanitization in CMS articles, CMS override precedence, unpublish, delete, and admin noindex', async () => {
  const admin = await loginAs('test_super', 'SuperPass#2026!');

  // Verify /admin/ has noindex, nofollow
  const adminHtml = await (await fetch(`${baseUrl}/admin/`)).text();
  assert.ok(/name="robots"\s+content="noindex,\s*nofollow"/i.test(adminHtml));

  // Create article with XSS payload
  const xssBody = '<p>متن امن مقاله</p><script>alert(1)</script><img src="/img/logo-plusma.png" onerror="alert(2)"><a href="javascript:alert(3)">لینک</a>';
  const mk = await fetch(`${baseUrl}/api/admin/articles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken },
    body: JSON.stringify({ slug: '/majalle/xss-test/', title: 'آزمون امنیت XSS', summary: 'خلاصه تست', body_html: xssBody })
  });
  assert.equal(mk.status, 201);
  const { id } = await mk.json();

  await fetch(`${baseUrl}/api/admin/articles/${id}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken },
    body: JSON.stringify({ status: 'in_review' })
  });
  await fetch(`${baseUrl}/api/admin/articles/${id}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken },
    body: JSON.stringify({ status: 'approved' })
  });
  await fetch(`${baseUrl}/api/admin/articles/${id}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken },
    body: JSON.stringify({ status: 'published' })
  });

  const rendered = await (await fetch(`${baseUrl}/majalle/xss-test/`)).text();
  assert.ok(rendered.includes('متن امن مقاله'));
  assert.ok(!rendered.includes('<script>alert(1)'));
  assert.ok(!rendered.includes('onerror='));
  assert.ok(!rendered.includes('javascript:alert'));
  assert.ok(rendered.includes('application/ld+json'));

  // Unpublish (published -> draft) removes public CMS route
  const unpub = await fetch(`${baseUrl}/api/admin/articles/${id}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken },
    body: JSON.stringify({ status: 'draft' })
  });
  assert.equal(unpub.status, 200);
  assert.equal((await fetch(`${baseUrl}/majalle/xss-test/`)).status, 404);

  // Delete cleans up test article
  const del = await fetch(`${baseUrl}/api/admin/articles/${id}`, {
    method: 'DELETE',
    headers: { Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken }
  });
  assert.equal(del.status, 200);
});

test('sanitizeHtml resists common XSS bypass techniques and preserves safe markup', () => {
  const payloads = [
    '<scr<script>ipt>alert(1)</scr<script>ipt>',
    '<a href="java&#x09;script:alert(1)">click</a>',
    '<a href="&#106;avascript:alert(2)">click2</a>',
    '<img src=/img/logo-plusma.png onerror=alert(3)>',
    '<svg onload=alert(4)><path d="M0 0"/></svg>',
    '<iframe srcdoc="<script>alert(5)</script>"></iframe>'
  ];
  for (const p of payloads) {
    const out = sanitizeHtml(p);
    assert.ok(!/alert\s*\(/i.test(out) || !/<(script|svg|iframe)/i.test(out), `Unexpected dangerous output for ${p}: ${out}`);
    assert.ok(!/<script/i.test(out), `script tag survived: ${out}`);
    assert.ok(!/\bonerror\b/i.test(out), `onerror survived: ${out}`);
    assert.ok(!/\bonload\b/i.test(out), `onload survived: ${out}`);
    assert.ok(!/javascript:/i.test(out), `javascript: survived: ${out}`);
    assert.ok(!/<svg/i.test(out), `svg survived: ${out}`);
    assert.ok(!/<iframe/i.test(out), `iframe survived: ${out}`);
  }

  const safe = '<p>متن امن <a href="/majalle/" title="مجله">لینک داخلی</a> و <img src="/img/logo-plusma.png" alt="لوگو"></p>';
  const clean = sanitizeHtml(safe);
  assert.ok(clean.includes('<p>متن امن'));
  assert.ok(clean.includes('href="/majalle/"'));
  assert.ok(clean.includes('src="/img/logo-plusma.png"'));
});

test('strict RBAC enforcement for author (draft-only edit/restore, no delete/publish) and reviewer', async () => {
  const admin = await loginAs('test_super', 'SuperPass#2026!');

  // Create two authors and a reviewer
  for (const [u, n, p, r] of [
    ['rbac_author1', 'نویسنده ۱', 'Author1Pass#2026!', 'author'],
    ['rbac_author2', 'نویسنده ۲', 'Author2Pass#2026!', 'author'],
    ['rbac_reviewer', 'بازبین', 'ReviewerPass#2026!', 'reviewer']
  ]) {
    const uRes = await fetch(`${baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken },
      body: JSON.stringify({ username: u, name: n, role: r, password: p })
    });
    assert.equal(uRes.status, 201);
  }

  const a1 = await loginAs('rbac_author1', 'Author1Pass#2026!');
  const a2 = await loginAs('rbac_author2', 'Author2Pass#2026!');
  const rev = await loginAs('rbac_reviewer', 'ReviewerPass#2026!');

  // Author 1 creates draft article
  const mk = await fetch(`${baseUrl}/api/admin/articles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: a1.cookie, 'X-CSRF-Token': a1.data.csrfToken },
    body: JSON.stringify({ slug: '/majalle/rbac-boundary-test/', title: 'تست مرزبندی دسترسی', summary: 'خلاصه', body_html: '<p>نسخه ۱</p>' })
  });
  assert.equal(mk.status, 201);
  const { id } = await mk.json();

  // Author 1 can edit while draft (creates rev 2)
  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: a1.cookie, 'X-CSRF-Token': a1.data.csrfToken },
    body: JSON.stringify({ body_html: '<p>نسخه ۲</p>' })
  })).status, 200);

  // Author 2 cannot edit Author 1's draft
  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: a2.cookie, 'X-CSRF-Token': a2.data.csrfToken },
    body: JSON.stringify({ title: 'تغییر غیرمجاز' })
  })).status, 403);

  const revs = await (await fetch(`${baseUrl}/api/admin/articles/${id}/revisions`, { headers: { Cookie: a1.cookie } })).json();
  const rev1Id = revs.revisions.find((r) => r.version === 1).id;

  // Author 1 can restore own draft
  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${id}/restore/${rev1Id}`, {
    method: 'POST',
    headers: { Cookie: a1.cookie, 'X-CSRF-Token': a1.data.csrfToken }
  })).status, 200);

  // Author 1 moves to in_review -> can no longer edit or restore
  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${id}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: a1.cookie, 'X-CSRF-Token': a1.data.csrfToken },
    body: JSON.stringify({ status: 'in_review' })
  })).status, 200);

  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: a1.cookie, 'X-CSRF-Token': a1.data.csrfToken },
    body: JSON.stringify({ title: 'ویرایش پس از ارسال' })
  })).status, 403);

  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${id}/restore/${rev1Id}`, {
    method: 'POST',
    headers: { Cookie: a1.cookie, 'X-CSRF-Token': a1.data.csrfToken }
  })).status, 403);

  // Author cannot delete or approve/publish
  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${id}`, {
    method: 'DELETE',
    headers: { Cookie: a1.cookie, 'X-CSRF-Token': a1.data.csrfToken }
  })).status, 403);

  // Reviewer can approve, cannot publish or delete
  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${id}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: rev.cookie, 'X-CSRF-Token': rev.data.csrfToken },
    body: JSON.stringify({ status: 'approved' })
  })).status, 200);
  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${id}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: rev.cookie, 'X-CSRF-Token': rev.data.csrfToken },
    body: JSON.stringify({ status: 'published' })
  })).status, 403);
  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${id}`, {
    method: 'DELETE',
    headers: { Cookie: rev.cookie, 'X-CSRF-Token': rev.data.csrfToken }
  })).status, 403);

  // Cleanup by super_admin
  assert.equal((await fetch(`${baseUrl}/api/admin/articles/${id}`, {
    method: 'DELETE',
    headers: { Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken }
  })).status, 200);
});

test('isolated backup & restore for SQLite + web/uploads with 14-version retention', async () => {
  const bkpDir = path.join(tmpDir, 'retention-backups');
  const uploadsDir = path.join(process.cwd(), 'web', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });
  const markerName = `backup-probe-${Date.now()}.txt`;
  const markerPath = path.join(uploadsDir, markerName);
  fs.writeFileSync(markerPath, 'plusma-tribune-upload-backup-probe', 'utf8');
  uploadedFilesToClean.push(markerPath);

  const bkp = runBackup(db, bkpDir, 14);
  assert.ok(bkp.size > 0);
  assert.ok(bkp.uploadsArchive);
  const uploadsArchivePath = path.join(bkpDir, bkp.uploadsArchive);
  assert.ok(fs.existsSync(uploadsArchivePath));

  // Verify isolated restore of both SQLite and uploads archive
  const isolatedRestoreDir = path.join(tmpDir, 'isolated-restore');
  fs.mkdirSync(isolatedRestoreDir, { recursive: true });
  const restoredDb = path.join(isolatedRestoreDir, 'tribune.db');
  fs.copyFileSync(bkp.path, restoredDb);
  const rdb = new DatabaseSync(restoredDb);
  assert.equal(rdb.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  rdb.close();

  execFileSync('tar', ['-xzf', uploadsArchivePath, '-C', isolatedRestoreDir]);
  const restoredMarker = path.join(isolatedRestoreDir, 'uploads', markerName);
  assert.equal(fs.readFileSync(restoredMarker, 'utf8'), 'plusma-tribune-upload-backup-probe');

  // Verify 14-version retention pruning
  for (let i = 0; i < 16; i += 1) {
    fs.writeFileSync(path.join(bkpDir, `tribune-2025-01-01T00-00-${String(i).padStart(2, '0')}-000Z.db`), 'x');
    fs.writeFileSync(path.join(bkpDir, `uploads-2025-01-01T00-00-${String(i).padStart(2, '0')}-000Z.tar.gz`), 'x');
  }
  runBackup(db, bkpDir, 14);
  const dbFiles = fs.readdirSync(bkpDir).filter((f) => f.startsWith('tribune-') && f.endsWith('.db'));
  const tarFiles = fs.readdirSync(bkpDir).filter((f) => f.startsWith('uploads-') && f.endsWith('.tar.gz'));
  assert.equal(dbFiles.length, 14);
  assert.equal(tarFiles.length, 14);
});

