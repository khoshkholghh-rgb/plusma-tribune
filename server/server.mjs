import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { initDatabase, hashPassword } from './db.mjs';
import {
  hasPerm, createSession, sessionCookieHeader, getAuthContext,
  destroySession, authenticateUser, verifyCsrf, logAudit
} from './auth.mjs';
import { runBackup } from './backup.mjs';
import { sanitizeHtml } from './sanitize.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const WEB_DIR = path.join(ROOT_DIR, 'web');
const UPLOAD_DIR = path.join(WEB_DIR, 'uploads');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf'
};

const CSP_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://trustseal.enamad.ir",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'"
].join('; ');

const ALLOWED_TRANSITIONS = {
  draft: ['in_review', 'archived'],
  in_review: ['draft', 'approved', 'archived'],
  approved: ['in_review', 'published', 'archived'],
  published: ['archived', 'draft'],
  archived: ['draft']
};

function createRateLimiter(windowMs, maxHits) {
  const hits = new Map();
  return function check(key) {
    const now = Date.now();
    const rec = hits.get(key);
    if (!rec || now - rec.start > windowMs) {
      hits.set(key, { start: now, count: 1 });
      return true;
    }
    rec.count += 1;
    return rec.count <= maxHits;
  };
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    ...extraHeaders
  });
  res.end(body);
}

async function readJsonBody(req, maxBytes = 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      const err = new Error('Payload too large');
      err.statusCode = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Invalid JSON');
    err.statusCode = 400;
    throw err;
  }
}

function cleanStr(v, max = 500) {
  return String(v == null ? '' : v).trim().slice(0, max);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function isValidSlug(slug) {
  return /^\/[a-z0-9\-\/]+$/.test(slug);
}

export function createAppServer(db) {
  const loginLimiter = createRateLimiter(15 * 60 * 1000, 20);
  const publicFormLimiter = createRateLimiter(10 * 60 * 1000, 30);

  function requireAuth(req, res, perm = null, checkCsrf = false) {
    const auth = getAuthContext(db, req);
    if (!auth) {
      sendJson(res, 401, { ok: false, error: 'احراز هویت الزامی است' });
      return null;
    }
    if (checkCsrf && !verifyCsrf(auth, req)) {
      sendJson(res, 403, { ok: false, error: 'نشست یا توکن امنیتی نامعتبر است' });
      return null;
    }
    if (perm && !hasPerm(auth.user.role, perm)) {
      sendJson(res, 403, { ok: false, error: 'دسترسی برای نقش شما مجاز نیست' });
      return null;
    }
    return auth;
  }

  function serveStatic(req, res, pathname) {
    let relPath = decodeURIComponent(pathname);
    if (relPath.endsWith('/')) relPath += 'index.html';
    const safeRel = path.normalize(relPath).replace(/^(\.\.[\/\\])+/, '');
    let fullPath = path.join(WEB_DIR, safeRel);

    if (!fullPath.startsWith(WEB_DIR)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }

    if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
      fullPath = path.join(fullPath, 'index.html');
    }

    if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
      const notFound = path.join(WEB_DIR, '404.html');
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(fs.existsSync(notFound) ? fs.readFileSync(notFound) : '404 Not Found');
    }

    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': mime,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
    };
    if (ext === '.html') {
      headers['Content-Security-Policy'] = CSP_POLICY;
      headers['Cache-Control'] = 'no-cache';
    } else if (ext === '.woff2' || ext === '.webp' || ext === '.avif') {
      headers['Cache-Control'] = 'public, max-age=2592000';
    } else {
      headers['Cache-Control'] = 'public, max-age=3600';
    }

    res.writeHead(200, headers);
    fs.createReadStream(fullPath).pipe(res);
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
    const method = req.method || 'GET';
    const ip = req.socket?.remoteAddress || 'local';

    try {
      // ─── Health ───
      if (pathname === '/api/health' && method === 'GET') {
        const counts = {
          articles: db.prepare('SELECT COUNT(*) AS c FROM articles').get().c,
          issues: db.prepare('SELECT COUNT(*) AS c FROM issues').get().c,
          dossiers: db.prepare('SELECT COUNT(*) AS c FROM dossiers').get().c
        };
        return sendJson(res, 200, { ok: true, service: 'plusma-tribune', counts });
      }

      // ─── Public APIs ───
      if (pathname === '/api/public/issues' && method === 'GET') {
        const axis = cleanStr(url.searchParams.get('axis'), 64);
        const q = cleanStr(url.searchParams.get('q'), 100);
        let sql = "SELECT id, title, salon, axis, question, short_answer, mapped_article_slug, mapped_article_title, tags FROM issues WHERE status = 'published'";
        const params = [];
        if (axis) {
          sql += ' AND axis = ?';
          params.push(axis);
        }
        if (q) {
          sql += ' AND (title LIKE ? OR question LIKE ? OR short_answer LIKE ? OR tags LIKE ?)';
          const like = `%${q}%`;
          params.push(like, like, like, like);
        }
        sql += ' ORDER BY id DESC';
        const rows = db.prepare(sql).all(...params);
        return sendJson(res, 200, { ok: true, items: rows });
      }

      if (pathname === '/api/public/articles' && method === 'GET') {
        const rows = db.prepare(
          "SELECT id, slug, title, salon, axis, summary, is_sponsored, sponsor_name, published_at FROM articles WHERE status = 'published' ORDER BY id DESC"
        ).all();
        return sendJson(res, 200, { ok: true, items: rows });
      }

      if (pathname === '/api/public/questions' && method === 'POST') {
        if (!publicFormLimiter(`q:${ip}`)) return sendJson(res, 429, { ok: false, error: 'تعداد درخواست بیش از حد مجاز است' });
        const body = await readJsonBody(req);
        const name = cleanStr(body.name, 120);
        const email = cleanStr(body.email, 160);
        const subject = cleanStr(body.axis || body.subject, 120);
        const message = cleanStr(body.question || body.message, 2000);
        if (!name || !message || message.length < 10) {
          return sendJson(res, 400, { ok: false, error: 'نام و متن پرسش (حداقل ۱۰ کاراکتر) الزامی است' });
        }
        if (email && !isValidEmail(email)) {
          return sendJson(res, 400, { ok: false, error: 'نشانی ایمیل معتبر نیست' });
        }
        const info = db.prepare(
          "INSERT INTO requests (kind, name, email, subject, message) VALUES ('question', ?, ?, ?, ?)"
        ).run(name, email, subject, message);
        return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid), message: 'پرسش شما با موفقیت در تحریریه ثبت شد.' });
      }

      if (pathname === '/api/public/brand-collab' && method === 'POST') {
        if (!publicFormLimiter(`b:${ip}`)) return sendJson(res, 429, { ok: false, error: 'تعداد درخواست بیش از حد مجاز است' });
        const body = await readJsonBody(req);
        const name = cleanStr(body.name, 120);
        const organization = cleanStr(body.organization, 160);
        const phone = cleanStr(body.phone, 40);
        const email = cleanStr(body.email, 160);
        const subject = cleanStr(body.collabType || body.subject, 120);
        const message = cleanStr(body.message, 2000);
        if (!name || !organization || (!phone && !email) || !message) {
          return sendJson(res, 400, { ok: false, error: 'نام، نام برند/شرکت، راه تماس و شرح همکاری الزامی است' });
        }
        if (email && !isValidEmail(email)) {
          return sendJson(res, 400, { ok: false, error: 'نشانی ایمیل معتبر نیست' });
        }
        const info = db.prepare(
          "INSERT INTO requests (kind, name, email, phone, organization, subject, message) VALUES ('brand_collab', ?, ?, ?, ?, ?, ?)"
        ).run(name, email, phone, organization, subject, message);
        return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid), message: 'درخواست همکاری برند با موفقیت ثبت شد.' });
      }

      if (pathname === '/api/public/newsletter/subscribe' && method === 'POST') {
        if (!publicFormLimiter(`n:${ip}`)) return sendJson(res, 429, { ok: false, error: 'تعداد درخواست بیش از حد مجاز است' });
        const body = await readJsonBody(req);
        const email = cleanStr(body.email, 160).toLowerCase();
        const name = cleanStr(body.name, 120);
        const roleTag = cleanStr(body.roleTag, 80);
        const consentOk = body.consent === true || body.consent === 'yes' || body.consent === 'true' || body.consent === 'on';
        if (!consentOk) {
          return sendJson(res, 400, { ok: false, error: 'تأیید رضایت عضویت در خبرنامه الزامی است' });
        }
        if (!isValidEmail(email)) {
          return sendJson(res, 400, { ok: false, error: 'لطفاً یک نشانی ایمیل معتبر وارد کنید' });
        }
        const existing = db.prepare('SELECT id, status FROM newsletter_subscribers WHERE email = ?').get(email);
        if (existing) {
          if (existing.status === 'active') {
            return sendJson(res, 200, { ok: true, already: true, message: 'این ایمیل پیش تر در خبرنامه تریبون عضو بوده است.' });
          }
          db.prepare("UPDATE newsletter_subscribers SET status = 'active', name = ?, role_tag = ?, consent_given = 1, consent_at = datetime('now'), updated_at = datetime('now') WHERE id = ?")
            .run(name, roleTag, existing.id);
          return sendJson(res, 200, { ok: true, message: 'عضویت شما در خبرنامه هفتگی تریبون دوباره فعال شد.' });
        }
        const unsubToken = crypto.randomBytes(20).toString('base64url');
        db.prepare("INSERT INTO newsletter_subscribers (email, name, role_tag, unsubscribe_token, consent_given, consent_at) VALUES (?, ?, ?, ?, 1, datetime('now'))")
          .run(email, name, roleTag, unsubToken);
        return sendJson(res, 201, { ok: true, message: 'عضویت شما در خبرنامه هفتگی پلاسما تریبون ثبت شد.' });
      }

      if (pathname === '/api/public/newsletter/unsubscribe' && method === 'GET') {
        const token = cleanStr(url.searchParams.get('token'), 100);
        if (!token) return sendJson(res, 400, { ok: false, error: 'توکن لغو عضویت نامعتبر است' });
        const row = db.prepare('SELECT id FROM newsletter_subscribers WHERE unsubscribe_token = ?').get(token);
        if (!row) return sendJson(res, 404, { ok: false, error: 'عضویت یافت نشد' });
        db.prepare("UPDATE newsletter_subscribers SET status = 'unsubscribed', updated_at = datetime('now') WHERE id = ?").run(row.id);
        return sendJson(res, 200, { ok: true, message: 'عضویت خبرنامه با موفقیت لغو شد.' });
      }

      // ─── Auth APIs ───
      if (pathname === '/api/auth/login' && method === 'POST') {
        if (!loginLimiter(`login:${ip}`)) return sendJson(res, 429, { ok: false, error: 'تلاش های ناموفق بیش از حد؛ چند دقیقه بعد تلاش کنید' });
        const body = await readJsonBody(req);
        const user = authenticateUser(db, body.username, body.password);
        if (!user) {
          logAudit(db, null, 'auth.login_failed', 'user', cleanStr(body.username, 80), 'invalid credentials', req);
          return sendJson(res, 401, { ok: false, error: 'نام کاربری یا رمز عبور نادرست است' });
        }
        const session = createSession(db, user, req);
        logAudit(db, { user }, 'auth.login', 'user', user.id, `role=${user.role}`, req);
        return sendJson(res, 200, {
          ok: true,
          csrfToken: session.csrfToken,
          user: { id: user.id, username: user.username, name: user.name, email: user.email, role: user.role }
        }, { 'Set-Cookie': sessionCookieHeader(session.rawToken, req) });
      }

      if (pathname === '/api/auth/me' && method === 'GET') {
        const auth = getAuthContext(db, req);
        if (!auth) return sendJson(res, 401, { ok: false, error: 'نشست فعال نیست' });
        return sendJson(res, 200, { ok: true, user: auth.user, csrfToken: auth.csrfToken });
      }

      if (pathname === '/api/auth/logout' && method === 'POST') {
        const auth = getAuthContext(db, req);
        if (auth) {
          destroySession(db, auth.tokenHash);
          logAudit(db, auth, 'auth.logout', 'user', auth.user.id, '', req);
        }
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': sessionCookieHeader('', req, true) });
      }

      if (pathname === '/api/auth/change-password' && method === 'POST') {
        const auth = requireAuth(req, res, null, true);
        if (!auth) return;
        const body = await readJsonBody(req);
        const oldPass = String(body.oldPassword || '');
        const newPass = String(body.newPassword || '');
        if (newPass.length < 8) return sendJson(res, 400, { ok: false, error: 'رمز عبور جدید باید حداقل ۸ کاراکتر باشد' });
        const verified = authenticateUser(db, auth.user.username, oldPass);
        if (!verified) return sendJson(res, 400, { ok: false, error: 'رمز عبور فعلی اشتباه است' });
        db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(hashPassword(newPass), auth.user.id);
        db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(auth.user.id, auth.tokenHash);
        logAudit(db, auth, 'auth.change_password', 'user', auth.user.id, '', req);
        return sendJson(res, 200, { ok: true, message: 'رمز عبور با موفقیت تغییر یافت.' });
      }

      // ─── Admin RBAC Users ───
      if (pathname === '/api/admin/users' && method === 'GET') {
        const auth = requireAuth(req, res, 'users:manage');
        if (!auth) return;
        const users = db.prepare('SELECT id, username, name, email, role, bio, active, created_at FROM users ORDER BY id ASC').all();
        return sendJson(res, 200, { ok: true, users });
      }

      if (pathname === '/api/admin/users' && method === 'POST') {
        const auth = requireAuth(req, res, 'users:manage', true);
        if (!auth) return;
        const body = await readJsonBody(req);
        const username = cleanStr(body.username, 60);
        const name = cleanStr(body.name, 120);
        const email = cleanStr(body.email, 160);
        const password = String(body.password || '');
        const role = cleanStr(body.role, 32);
        if (!username || !name || password.length < 8 || !['super_admin', 'editor_in_chief', 'author', 'reviewer'].includes(role)) {
          return sendJson(res, 400, { ok: false, error: 'اطلاعات کاربر نامعتبر است (رمز حداقل ۸ کاراکتر)' });
        }
        try {
          const info = db.prepare(
            'INSERT INTO users (username, name, email, password_hash, role, bio) VALUES (?, ?, ?, ?, ?, ?)'
          ).run(username, name, email, hashPassword(password), role, cleanStr(body.bio, 400));
          logAudit(db, auth, 'user.create', 'user', info.lastInsertRowid, `username=${username},role=${role}`, req);
          return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid) });
        } catch {
          return sendJson(res, 409, { ok: false, error: 'این نام کاربری قبلاً ثبت شده است' });
        }
      }

      const userMatch = pathname.match(/^\/api\/admin\/users\/(\d+)$/);
      if (userMatch && method === 'PATCH') {
        const auth = requireAuth(req, res, 'users:manage', true);
        if (!auth) return;
        const targetId = Number(userMatch[1]);
        const body = await readJsonBody(req);
        if (typeof body.active === 'boolean') {
          if (targetId === auth.user.id && !body.active) return sendJson(res, 400, { ok: false, error: 'نمی توانید حساب خود را غیرفعال کنید' });
          db.prepare("UPDATE users SET active = ?, updated_at = datetime('now') WHERE id = ?").run(body.active ? 1 : 0, targetId);
        }
        if (body.role && ['super_admin', 'editor_in_chief', 'author', 'reviewer'].includes(body.role)) {
          db.prepare("UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?").run(body.role, targetId);
        }
        logAudit(db, auth, 'user.update', 'user', targetId, JSON.stringify(body), req);
        return sendJson(res, 200, { ok: true });
      }

      // ─── Admin CMS Settings ───
      const setMatch = pathname.match(/^\/api\/admin\/settings\/([a-z0-9._-]+)$/i);
      if (setMatch && method === 'GET') {
        const auth = requireAuth(req, res, 'articles:read');
        if (!auth) return;
        const row = db.prepare('SELECT config_json, updated_at FROM site_settings WHERE site_key = ?').get(setMatch[1]);
        return sendJson(res, 200, { ok: true, config: row ? JSON.parse(row.config_json) : null, updatedAt: row?.updated_at || null });
      }
      if (setMatch && method === 'PUT') {
        const auth = requireAuth(req, res, 'settings:write', true);
        if (!auth) return;
        const body = await readJsonBody(req);
        db.prepare(`
          INSERT INTO site_settings (site_key, config_json, updated_by, updated_at)
          VALUES (?, ?, ?, datetime('now'))
          ON CONFLICT(site_key) DO UPDATE SET config_json = excluded.config_json, updated_by = excluded.updated_by, updated_at = datetime('now')
        `).run(setMatch[1], JSON.stringify(body.config || body), auth.user.id);
        logAudit(db, auth, 'settings.save', 'site_settings', setMatch[1], '', req);
        return sendJson(res, 200, { ok: true });
      }

      // ─── Admin Articles & Workflow & Versioning ───
      if (pathname === '/api/admin/articles' && method === 'GET') {
        const auth = requireAuth(req, res, 'articles:read');
        if (!auth) return;
        const rows = db.prepare(`
          SELECT a.*, u.name AS author_name
          FROM articles a
          LEFT JOIN users u ON u.id = a.author_id
          ORDER BY a.updated_at DESC, a.id DESC
        `).all();
        return sendJson(res, 200, { ok: true, items: rows });
      }

      if (pathname === '/api/admin/articles' && method === 'POST') {
        const auth = requireAuth(req, res, 'articles:write', true);
        if (!auth) return;
        const body = await readJsonBody(req, 2 * 1024 * 1024);
        const title = cleanStr(body.title, 220);
        const slug = cleanStr(body.slug, 220);
        if (!title || !isValidSlug(slug)) {
          return sendJson(res, 400, { ok: false, error: 'عنوان و مسیر معتبر (مانند /majalle/sample/) الزامی است' });
        }
        const safeBody = sanitizeHtml(String(body.body_html || '').slice(0, 200000));
        try {
          const info = db.prepare(`
            INSERT INTO articles (slug, title, salon, axis, summary, body_html, author_id, status, is_sponsored, sponsor_name, version)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, 1)
          `).run(
            slug, title, cleanStr(body.salon || 'majalle', 40), cleanStr(body.axis || 'cost-investment', 60),
            cleanStr(body.summary, 600), safeBody,
            auth.user.id, body.is_sponsored ? 1 : 0, cleanStr(body.sponsor_name, 120)
          );
          const id = Number(info.lastInsertRowid);
          db.prepare(
            "INSERT INTO article_revisions (article_id, version, title, summary, body_html, status, editor_id, note) VALUES (?, 1, ?, ?, ?, 'draft', ?, 'ایجاد پیش نویس')"
          ).run(id, title, cleanStr(body.summary, 600), safeBody, auth.user.id);
          logAudit(db, auth, 'article.create', 'article', id, slug, req);
          return sendJson(res, 201, { ok: true, id });
        } catch {
          return sendJson(res, 409, { ok: false, error: 'این مسیر (Slug) قبلاً ثبت شده است' });
        }
      }

      const artMatch = pathname.match(/^\/api\/admin\/articles\/(\d+)$/);
      if (artMatch && method === 'DELETE') {
        const auth = requireAuth(req, res, 'articles:publish', true);
        if (!auth) return;
        const id = Number(artMatch[1]);
        const art = db.prepare('SELECT id, slug FROM articles WHERE id = ?').get(id);
        if (!art) return sendJson(res, 404, { ok: false, error: 'مطلب یافت نشد' });
        db.prepare('DELETE FROM articles WHERE id = ?').run(id);
        logAudit(db, auth, 'article.delete', 'article', id, art.slug, req);
        return sendJson(res, 200, { ok: true });
      }
      if (artMatch && method === 'PATCH') {
        const auth = requireAuth(req, res, 'articles:write', true);
        if (!auth) return;
        const id = Number(artMatch[1]);
        const art = db.prepare('SELECT * FROM articles WHERE id = ?').get(id);
        if (!art) return sendJson(res, 404, { ok: false, error: 'مطلب یافت نشد' });
        if (auth.user.role === 'author' && (art.author_id !== auth.user.id || art.status !== 'draft')) {
          return sendJson(res, 403, { ok: false, error: 'نویسنده فقط پیش نویس های خود را ویرایش می کند' });
        }
        const body = await readJsonBody(req, 2 * 1024 * 1024);
        const title = cleanStr(body.title ?? art.title, 220);
        const summary = cleanStr(body.summary ?? art.summary, 600);
        const bodyHtml = sanitizeHtml(String(body.body_html ?? art.body_html).slice(0, 200000));
        const nextVer = art.version + 1;

        db.prepare(`
          UPDATE articles
          SET title = ?, salon = ?, axis = ?, summary = ?, body_html = ?, is_sponsored = ?, sponsor_name = ?, version = ?, updated_at = datetime('now')
          WHERE id = ?
        `).run(
          title, cleanStr(body.salon ?? art.salon, 40), cleanStr(body.axis ?? art.axis, 60),
          summary, bodyHtml, body.is_sponsored != null ? (body.is_sponsored ? 1 : 0) : art.is_sponsored,
          cleanStr(body.sponsor_name ?? art.sponsor_name, 120), nextVer, id
        );
        db.prepare(
          'INSERT INTO article_revisions (article_id, version, title, summary, body_html, status, editor_id, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(id, nextVer, title, summary, bodyHtml, art.status, auth.user.id, cleanStr(body.note || 'ویرایش محتوا', 200));
        logAudit(db, auth, 'article.update', 'article', id, `v=${nextVer}`, req);
        return sendJson(res, 200, { ok: true, version: nextVer });
      }

      const transMatch = pathname.match(/^\/api\/admin\/articles\/(\d+)\/transition$/);
      if (transMatch && method === 'POST') {
        const auth = requireAuth(req, res, null, true);
        if (!auth) return;
        const id = Number(transMatch[1]);
        const art = db.prepare('SELECT * FROM articles WHERE id = ?').get(id);
        if (!art) return sendJson(res, 404, { ok: false, error: 'مطلب یافت نشد' });
        const body = await readJsonBody(req);
        const target = cleanStr(body.status, 24);
        const allowed = ALLOWED_TRANSITIONS[art.status] || [];
        if (!allowed.includes(target)) {
          return sendJson(res, 400, { ok: false, error: `انتقال از ${art.status} به ${target} مجاز نیست` });
        }
        if (target === 'in_review' && !hasPerm(auth.user.role, 'articles:write')) {
          return sendJson(res, 403, { ok: false, error: 'دسترسی غیرمجاز' });
        }
        if ((target === 'approved' || target === 'draft') && art.status === 'in_review' && !hasPerm(auth.user.role, 'articles:review')) {
          return sendJson(res, 403, { ok: false, error: 'بازبینی فقط برای سردبیر یا بازبین مجاز است' });
        }
        if ((target === 'published' || target === 'archived') && !hasPerm(auth.user.role, 'articles:publish')) {
          return sendJson(res, 403, { ok: false, error: 'انتشار نهایی فقط برای سردبیر یا مدیر کل مجاز است' });
        }
        db.prepare(`
          UPDATE articles
          SET status = ?, published_at = CASE WHEN ? = 'published' THEN COALESCE(published_at, datetime('now')) ELSE published_at END, updated_at = datetime('now')
          WHERE id = ?
        `).run(target, target, id);
        db.prepare(
          'INSERT INTO article_revisions (article_id, version, title, summary, body_html, status, editor_id, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(id, art.version, art.title, art.summary, art.body_html, target, auth.user.id, cleanStr(body.note || `تغییر وضعیت به ${target}`, 200));
        logAudit(db, auth, 'article.transition', 'article', id, `${art.status}->${target}`, req);
        return sendJson(res, 200, { ok: true, status: target });
      }

      const revMatch = pathname.match(/^\/api\/admin\/articles\/(\d+)\/revisions$/);
      if (revMatch && method === 'GET') {
        const auth = requireAuth(req, res, 'articles:read');
        if (!auth) return;
        const rows = db.prepare(`
          SELECT r.id, r.version, r.title, r.status, r.note, r.created_at, u.name AS editor_name
          FROM article_revisions r LEFT JOIN users u ON u.id = r.editor_id
          WHERE r.article_id = ? ORDER BY r.version DESC, r.id DESC
        `).all(Number(revMatch[1]));
        return sendJson(res, 200, { ok: true, revisions: rows });
      }

      const restoreMatch = pathname.match(/^\/api\/admin\/articles\/(\d+)\/restore\/(\d+)$/);
      if (restoreMatch && method === 'POST') {
        const auth = requireAuth(req, res, 'articles:write', true);
        if (!auth) return;
        const artId = Number(restoreMatch[1]);
        const revId = Number(restoreMatch[2]);
        const art = db.prepare('SELECT * FROM articles WHERE id = ?').get(artId);
        const rev = db.prepare('SELECT * FROM article_revisions WHERE id = ? AND article_id = ?').get(revId, artId);
        if (!art || !rev) return sendJson(res, 404, { ok: false, error: 'نسخه یا مطلب یافت نشد' });
        if (auth.user.role === 'author' && (art.author_id !== auth.user.id || art.status !== 'draft')) {
          return sendJson(res, 403, { ok: false, error: 'نویسنده فقط نسخه های پیش نویس خود را بازیابی می کند' });
        }
        const nextVer = art.version + 1;
        db.prepare("UPDATE articles SET title = ?, summary = ?, body_html = ?, version = ?, updated_at = datetime('now') WHERE id = ?")
          .run(rev.title, rev.summary, rev.body_html, nextVer, artId);
        db.prepare("INSERT INTO article_revisions (article_id, version, title, summary, body_html, status, editor_id, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
          .run(artId, nextVer, rev.title, rev.summary, rev.body_html, art.status, auth.user.id, `بازیابی از نسخه ${rev.version}`);
        logAudit(db, auth, 'article.restore', 'article', artId, `from_rev=${revId}->v=${nextVer}`, req);
        return sendJson(res, 200, { ok: true, version: nextVer, restoredFromVersion: rev.version });
      }

      // ─── Admin Dossiers ───
      if (pathname === '/api/admin/dossiers' && method === 'GET') {
        const auth = requireAuth(req, res, 'articles:read');
        if (!auth) return;
        return sendJson(res, 200, { ok: true, items: db.prepare('SELECT * FROM dossiers ORDER BY id DESC').all() });
      }
      if (pathname === '/api/admin/dossiers' && method === 'POST') {
        const auth = requireAuth(req, res, 'dossiers:write', true);
        if (!auth) return;
        const body = await readJsonBody(req);
        const slug = cleanStr(body.slug, 80);
        const title = cleanStr(body.title, 200);
        if (!slug || !title) return sendJson(res, 400, { ok: false, error: 'شناسه و عنوان پرونده الزامی است' });
        const info = db.prepare(
          'INSERT INTO dossiers (slug, title, summary, cover_url, article_slugs_json, status) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(slug, title, cleanStr(body.summary, 600), cleanStr(body.cover_url, 300), JSON.stringify(body.article_slugs || []), cleanStr(body.status || 'published', 20));
        logAudit(db, auth, 'dossier.create', 'dossier', info.lastInsertRowid, slug, req);
        return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid) });
      }

      // ─── Admin Media Library (with safe upload) ───
      if (pathname === '/api/admin/media' && method === 'GET') {
        const auth = requireAuth(req, res, 'articles:read');
        if (!auth) return;
        return sendJson(res, 200, { ok: true, items: db.prepare('SELECT * FROM media_assets ORDER BY id DESC').all() });
      }
      if (pathname === '/api/admin/media' && method === 'POST') {
        const auth = requireAuth(req, res, 'media:write', true);
        if (!auth) return;
        const body = await readJsonBody(req, 6 * 1024 * 1024);
        const title = cleanStr(body.title, 180);
        const kind = cleanStr(body.kind || 'image', 20);
        if (!title || !['image', 'audio', 'video', 'document'].includes(kind)) {
          return sendJson(res, 400, { ok: false, error: 'عنوان و نوع رسانه نامعتبر است' });
        }
        let urlOut = cleanStr(body.url, 400);
        let sizeBytes = 0;
        let mimeType = cleanStr(body.mime_type, 80);

        if (body.dataUrl && typeof body.dataUrl === 'string') {
          const m = body.dataUrl.match(/^data:(image\/(?:png|jpeg|webp)|audio\/mpeg|application\/pdf);base64,([A-Za-z0-9+/=]+)$/);
          if (!m) return sendJson(res, 400, { ok: false, error: 'فرمت فایل مجاز نیست (فقط PNG/JPG/WEBP/MP3/PDF)' });
          mimeType = m[1];
          const buf = Buffer.from(m[2], 'base64');
          sizeBytes = buf.length;
          if (sizeBytes > 4 * 1024 * 1024) return sendJson(res, 413, { ok: false, error: 'حداکثر حجم فایل ۴ مگابایت است' });
          const extMap = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'audio/mpeg': '.mp3', 'application/pdf': '.pdf' };
          fs.mkdirSync(UPLOAD_DIR, { recursive: true });
          const fileName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${extMap[mimeType]}`;
          fs.writeFileSync(path.join(UPLOAD_DIR, fileName), buf);
          urlOut = `/uploads/${fileName}`;
        }
        if (!urlOut) return sendJson(res, 400, { ok: false, error: 'نشانی یا فایل رسانه الزامی است' });
        const info = db.prepare(
          'INSERT INTO media_assets (title, kind, url, mime_type, size_bytes, alt_text, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(title, kind, urlOut, mimeType, sizeBytes, cleanStr(body.alt_text, 240), auth.user.id);
        logAudit(db, auth, 'media.create', 'media', info.lastInsertRowid, urlOut, req);
        return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid), url: urlOut });
      }

      // ─── Admin Issue Bank ───
      if (pathname === '/api/admin/issues' && method === 'GET') {
        const auth = requireAuth(req, res, 'articles:read');
        if (!auth) return;
        return sendJson(res, 200, { ok: true, items: db.prepare('SELECT * FROM issues ORDER BY id DESC').all() });
      }
      if (pathname === '/api/admin/issues' && method === 'POST') {
        const auth = requireAuth(req, res, 'issues:write', true);
        if (!auth) return;
        const body = await readJsonBody(req);
        const title = cleanStr(body.title, 220);
        const axis = cleanStr(body.axis, 64);
        const question = cleanStr(body.question, 1000);
        const shortAnswer = cleanStr(body.short_answer, 1500);
        if (!title || !axis || !question || !shortAnswer) {
          return sendJson(res, 400, { ok: false, error: 'تمام فیلدهای مسئله و پاسخ کوتاه الزامی است' });
        }
        const info = db.prepare(
          'INSERT INTO issues (title, salon, axis, question, short_answer, mapped_article_slug, mapped_article_title, tags, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(
          title, cleanStr(body.salon || 'porsesh', 40), axis, question, shortAnswer,
          cleanStr(body.mapped_article_slug, 200), cleanStr(body.mapped_article_title, 220),
          cleanStr(body.tags, 200), cleanStr(body.status || 'published', 20)
        );
        logAudit(db, auth, 'issue.create', 'issue', info.lastInsertRowid, title, req);
        return sendJson(res, 201, { ok: true, id: Number(info.lastInsertRowid) });
      }

      // ─── Admin Requests Inbox & Newsletter & Audit & Backup ───
      if (pathname === '/api/admin/requests' && method === 'GET') {
        const auth = requireAuth(req, res, 'requests:manage');
        if (!auth) return;
        return sendJson(res, 200, { ok: true, items: db.prepare('SELECT * FROM requests ORDER BY id DESC').all() });
      }
      const reqMatch = pathname.match(/^\/api\/admin\/requests\/(\d+)$/);
      if (reqMatch && method === 'PATCH') {
        const auth = requireAuth(req, res, 'requests:manage', true);
        if (!auth) return;
        const body = await readJsonBody(req);
        const status = cleanStr(body.status, 24);
        if (!['new', 'in_progress', 'answered', 'closed'].includes(status)) {
          return sendJson(res, 400, { ok: false, error: 'وضعیت نامعتبر است' });
        }
        db.prepare("UPDATE requests SET status = ?, admin_note = ?, updated_at = datetime('now') WHERE id = ?")
          .run(status, cleanStr(body.admin_note, 600), Number(reqMatch[1]));
        logAudit(db, auth, 'request.update', 'request', reqMatch[1], status, req);
        return sendJson(res, 200, { ok: true });
      }

      if (pathname === '/api/admin/newsletter' && method === 'GET') {
        const auth = requireAuth(req, res, 'newsletter:read');
        if (!auth) return;
        const items = db.prepare('SELECT id, email, name, role_tag, status, created_at FROM newsletter_subscribers ORDER BY id DESC').all();
        return sendJson(res, 200, { ok: true, items });
      }

      if (pathname === '/api/admin/audit' && method === 'GET') {
        const auth = requireAuth(req, res, 'audit:read');
        if (!auth) return;
        const items = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100').all();
        return sendJson(res, 200, { ok: true, items });
      }

      if (pathname === '/api/admin/backup' && method === 'POST') {
        const auth = requireAuth(req, res, 'backup:run', true);
        if (!auth) return;
        const backup = runBackup(db);
        logAudit(db, auth, 'system.backup', 'database', backup.file, `size=${backup.size}`, req);
        return sendJson(res, 200, { ok: true, backup });
      }

      if (pathname === '/sitemap.xml' && method === 'GET') {
        const baseXml = fs.readFileSync(path.join(WEB_DIR, 'sitemap.xml'), 'utf8');
        const published = db.prepare("SELECT slug, updated_at FROM articles WHERE status = 'published'").all();
        let extra = '';
        for (const a of published) {
          const loc = `https://tribune.plusmaco.ir${a.slug}`;
          if (!baseXml.includes(loc)) {
            const lm = String(a.updated_at || '').slice(0, 10) || '2026-12-26';
            extra += `  <url><loc>${loc}</loc><lastmod>${lm}</lastmod></url>\n`;
          }
        }
        const outXml = extra ? baseXml.replace('</urlset>', `${extra}</urlset>`) : baseXml;
        res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-cache' });
        return res.end(outXml);
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { ok: false, error: 'مسیر API یافت نشد' });
      }

      // مقالات منتشرشده یا ویرایش‌شده در CMS (دارای body_html غیرخالی) بر فایل استاتیک دیسک اولویت دارند
      if (method === 'GET' && !path.extname(pathname)) {
        const normSlug = pathname.endsWith('/') ? pathname : `${pathname}/`;
        const cmsArt = db.prepare("SELECT * FROM articles WHERE slug = ? AND status = 'published' AND length(trim(body_html)) > 0").get(normSlug);
        if (cmsArt) {
          const escHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
          const canonical = `https://tribune.plusmaco.ir${cmsArt.slug}`;
          const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: cmsArt.title, description: cmsArt.summary, url: canonical, datePublished: cmsArt.published_at || cmsArt.created_at });
          const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escHtml(cmsArt.title)} | پلاسما تریبون</title><meta name="description" content="${escHtml(cmsArt.summary)}"><link rel="canonical" href="${escHtml(canonical)}"><meta property="og:type" content="article"><meta property="og:title" content="${escHtml(cmsArt.title)}"><meta property="og:description" content="${escHtml(cmsArt.summary)}"><meta property="og:url" content="${escHtml(canonical)}"><link rel="preload" href="/fonts/Estedad-VF.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/design-system/tokens.css"><link rel="stylesheet" href="/design-system/components.css"><link rel="stylesheet" href="/css/plasma.css"><link rel="stylesheet" href="/css/pages.css"><script type="application/ld+json">${ld}</script></head><body class="inner-page trb-page"><main id="main" class="p-main wrap" style="padding-block:48px;max-width:74ch"><nav class="p-crumb" aria-label="مسیر صفحه"><a href="/">پلاسما تریبون</a> › <a href="/majalle/">مجله</a> › <span aria-current="page">${escHtml(cmsArt.title)}</span></nav><h1>${escHtml(cmsArt.title)}</h1><p class="p-lead">${escHtml(cmsArt.summary)}</p><article class="p-prose">${sanitizeHtml(cmsArt.body_html)}</article></main></body></html>`;
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Security-Policy': CSP_POLICY,
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'SAMEORIGIN',
            'Referrer-Policy': 'strict-origin-when-cross-origin'
          });
          return res.end(html);
        }
      }

      return serveStatic(req, res, pathname);
    } catch (err) {
      const code = err.statusCode || 500;
      return sendJson(res, code, { ok: false, error: code === 500 ? 'خطای داخلی سرور' : err.message });
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 3085);
  const host = process.env.HOST || '127.0.0.1';
  const db = initDatabase();
  const server = createAppServer(db);
  server.listen(port, host, () => {
    console.log(`Plusma Tribune server listening on http://${host}:${port}`);
  });
}
