import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { initDatabase } from '../server/db.mjs';
import { createAppServer } from '../server/server.mjs';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tribune-test-'));
process.env.ADMIN_SEED_USER = 'test_super';
process.env.ADMIN_SEED_PASS = 'SuperPass#2026!';
const db = initDatabase(path.join(tmpDir, 'test.db'));
const server = createAppServer(db);

let baseUrl = '';

test.before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  db.close();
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

test('RBAC, article workflow, versioning, and CSRF enforcement', async () => {
  const admin = await loginAs('test_super', 'SuperPass#2026!');
  assert.equal(admin.status, 200);
  assert.ok(admin.cookie.startsWith('tribune_sid='));

  // CSRF required on mutating admin request
  const noCsrf = await fetch(`${baseUrl}/api/admin/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie },
    body: JSON.stringify({ username: 'a1', name: 'A1', password: 'Password#123', role: 'author' })
  });
  assert.equal(noCsrf.status, 403);

  // Create author & reviewer
  const mkAuthor = await fetch(`${baseUrl}/api/admin/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken },
    body: JSON.stringify({ username: 'writer1', name: 'نویسنده نمونه', password: 'WriterPass#123', role: 'author' })
  });
  assert.equal(mkAuthor.status, 201);

  const mkReviewer = await fetch(`${baseUrl}/api/admin/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken },
    body: JSON.stringify({ username: 'rev1', name: 'بازبین نمونه', password: 'ReviewerPass#123', role: 'reviewer' })
  });
  assert.equal(mkReviewer.status, 201);

  const author = await loginAs('writer1', 'WriterPass#123');
  assert.equal(author.status, 200);

  // Author cannot manage users
  const forbiddenUsers = await fetch(`${baseUrl}/api/admin/users`, { headers: { Cookie: author.cookie } });
  assert.equal(forbiddenUsers.status, 403);

  // Author creates draft & submits for review
  const mkArt = await fetch(`${baseUrl}/api/admin/articles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: author.cookie, 'X-CSRF-Token': author.data.csrfToken },
    body: JSON.stringify({ slug: '/majalle/test-workflow/', title: 'مقاله آزمایشی گردش کار', summary: 'خلاصه تست' })
  });
  assert.equal(mkArt.status, 201);
  const { id: artId } = await mkArt.json();

  const toReview = await fetch(`${baseUrl}/api/admin/articles/${artId}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: author.cookie, 'X-CSRF-Token': author.data.csrfToken },
    body: JSON.stringify({ status: 'in_review' })
  });
  assert.equal(toReview.status, 200);

  // Reviewer approves
  const reviewer = await loginAs('rev1', 'ReviewerPass#123');
  const toApproved = await fetch(`${baseUrl}/api/admin/articles/${artId}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: reviewer.cookie, 'X-CSRF-Token': reviewer.data.csrfToken },
    body: JSON.stringify({ status: 'approved' })
  });
  assert.equal(toApproved.status, 200);

  // Reviewer cannot publish
  const revPub = await fetch(`${baseUrl}/api/admin/articles/${artId}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: reviewer.cookie, 'X-CSRF-Token': reviewer.data.csrfToken },
    body: JSON.stringify({ status: 'published' })
  });
  assert.equal(revPub.status, 403);

  // Super admin publishes & checks revision history
  const pub = await fetch(`${baseUrl}/api/admin/articles/${artId}/transition`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken },
    body: JSON.stringify({ status: 'published' })
  });
  assert.equal(pub.status, 200);

  const revs = await fetch(`${baseUrl}/api/admin/articles/${artId}/revisions`, { headers: { Cookie: admin.cookie } });
  const revsJson = await revs.json();
  assert.ok(revsJson.revisions.length >= 4);
});

test('public forms: question, brand collab, newsletter, and issue bank', async () => {
  const qRes = await fetch(`${baseUrl}/api/public/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'مهندس رضایی', email: 'rezaei@example.com', axis: 'contracts-law', question: 'نحوه محاسبه جریمه تاخیر در مشارکت چیست؟' })
  });
  assert.equal(qRes.status, 201);

  const bRes = await fetch(`${baseUrl}/api/public/brand-collab`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'سارا احمدی', organization: 'فولاد نمونه', phone: '09120000000', collabType: 'رپورتاژ تخصصی', message: 'درخواست معرفی خط تولید میلگرد' })
  });
  assert.equal(bRes.status, 201);

  const nRes = await fetch(`${baseUrl}/api/public/newsletter/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'reader@example.com', name: 'خواننده', roleTag: 'سازنده' })
  });
  assert.equal(nRes.status, 201);

  const issues = await fetch(`${baseUrl}/api/public/issues?q=مشارکت`);
  assert.equal(issues.status, 200);
  const issuesJson = await issues.json();
  assert.ok(issuesJson.items.length >= 1);
});

test('backup endpoint creates valid sqlite snapshot', async () => {
  const admin = await loginAs('test_super', 'SuperPass#2026!');
  const res = await fetch(`${baseUrl}/api/admin/backup`, {
    method: 'POST',
    headers: { Cookie: admin.cookie, 'X-CSRF-Token': admin.data.csrfToken }
  });
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.ok, true);
  assert.ok(json.backup.size > 0);
  if (fs.existsSync(json.backup.path)) fs.unlinkSync(json.backup.path);
});
