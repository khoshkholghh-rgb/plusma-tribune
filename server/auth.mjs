import crypto from 'node:crypto';
import { verifyPassword } from './db.mjs';

const SESSION_COOKIE = 'tribune_sid';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export const ROLE_PERMISSIONS = {
  super_admin: new Set([
    'settings:write', 'users:manage', 'articles:read', 'articles:write', 'articles:review',
    'articles:publish', 'dossiers:write', 'media:write', 'issues:write', 'requests:manage',
    'newsletter:read', 'audit:read', 'backup:run'
  ]),
  editor_in_chief: new Set([
    'settings:write', 'articles:read', 'articles:write', 'articles:review',
    'articles:publish', 'dossiers:write', 'media:write', 'issues:write', 'requests:manage',
    'newsletter:read', 'audit:read'
  ]),
  reviewer: new Set([
    'articles:read', 'articles:review', 'issues:write', 'requests:manage'
  ]),
  author: new Set([
    'articles:read', 'articles:write', 'media:write'
  ])
};

export function hasPerm(role, perm) {
  return Boolean(ROLE_PERMISSIONS[role] && ROLE_PERMISSIONS[role].has(perm));
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function createSession(db, user, req) {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const csrfToken = crypto.randomBytes(24).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  const ip = req.socket?.remoteAddress || '';
  const ua = String(req.headers['user-agent'] || '').slice(0, 240);

  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, csrf_token, expires_at, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(hashToken(rawToken), user.id, csrfToken, expiresAt, ip, ua);

  return { rawToken, csrfToken, expiresAt };
}

export function sessionCookieHeader(rawToken, req, clear = false) {
  const isHttps = req.headers['x-forwarded-proto'] === 'https' || req.socket?.encrypted;
  const parts = [
    `${SESSION_COOKIE}=${clear ? '' : encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    clear ? 'Max-Age=0' : `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

export function getAuthContext(db, req) {
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE];
  if (!rawToken) return null;

  const row = db.prepare(`
    SELECT s.token_hash, s.csrf_token, s.expires_at, u.id, u.username, u.name, u.email, u.role, u.active
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
  `).get(hashToken(rawToken));

  if (!row || !row.active) return null;
  if (Date.parse(row.expires_at) < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(row.token_hash);
    return null;
  }

  return {
    tokenHash: row.token_hash,
    csrfToken: row.csrf_token,
    user: {
      id: row.id,
      username: row.username,
      name: row.name,
      email: row.email,
      role: row.role
    }
  };
}

export function destroySession(db, tokenHash) {
  if (tokenHash) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function authenticateUser(db, username, password) {
  const user = db.prepare('SELECT * FROM users WHERE username = ? AND active = 1').get(String(username || '').trim());
  if (!user) return null;
  if (!verifyPassword(password, user.password_hash)) return null;
  return user;
}

export function verifyCsrf(auth, req) {
  if (!auth) return false;
  const headerToken = String(req.headers['x-csrf-token'] || '');
  if (!headerToken || headerToken.length !== auth.csrfToken.length) return false;
  return crypto.timingSafeEqual(Buffer.from(headerToken), Buffer.from(auth.csrfToken));
}

export function logAudit(db, auth, action, entityType, entityId, detail = '', req = null) {
  const ip = req?.socket?.remoteAddress || '';
  db.prepare(
    'INSERT INTO audit_logs (user_id, username, action, entity_type, entity_id, detail, ip) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(auth?.user?.id || null, auth?.user?.username || 'system', action, entityType, String(entityId || ''), detail, ip);
}
