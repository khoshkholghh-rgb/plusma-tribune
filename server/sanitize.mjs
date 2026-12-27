/* پاک‌سازی مبتنی بر توکنایزر و فهرست سفید (Allowlist HTML Sanitizer) برای جلوگیری از XSS */

const DROP_WITH_CONTENT = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'svg', 'math',
  'template', 'noscript', 'textarea', 'title', 'form', 'base', 'meta', 'link'
]);

const VOID_TAGS = new Set(['br', 'hr', 'img']);

const ALLOWED_TAGS = new Set([
  'p', 'br', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's',
  'blockquote', 'code', 'pre', 'ul', 'ol', 'li', 'a', 'img',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'figure', 'figcaption'
]);

const ALLOWED_ATTRS = {
  a: new Set(['href', 'title', 'target', 'rel']),
  img: new Set(['src', 'alt', 'title', 'width', 'height']),
  td: new Set(['colspan', 'rowspan']),
  th: new Set(['colspan', 'rowspan'])
};

function escText(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escAttr(s) {
  return escText(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function decodeEntities(str) {
  return str
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => String.fromCodePoint(Math.min(0x10ffff, parseInt(hex, 16) || 0)))
    .replace(/&#([0-9]+);?/g, (_, dec) => String.fromCodePoint(Math.min(0x10ffff, parseInt(dec, 10) || 0)))
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '\t')
    .replace(/&newline;/gi, '\n')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/g, "'");
}

function isSafeUrl(raw, allowMailto = false) {
  const decoded = decodeEntities(String(raw || '')).replace(/[\u0000-\u0020\u007f]+/g, '').trim();
  if (!decoded) return false;
  if (decoded.startsWith('/') && !decoded.startsWith('//')) return true;
  if (decoded.startsWith('#')) return true;
  const lower = decoded.toLowerCase();
  if (lower.startsWith('https://') || lower.startsWith('http://')) return true;
  if (allowMailto && lower.startsWith('mailto:')) return true;
  return false;
}

function parseAttributes(attrStr) {
  const attrs = [];
  let i = 0;
  const n = attrStr.length;
  while (i < n) {
    while (i < n && /[\s/]/.test(attrStr[i])) i++;
    if (i >= n) break;
    const nameStart = i;
    while (i < n && !/[\s=/>]/.test(attrStr[i])) i++;
    const name = attrStr.slice(nameStart, i).toLowerCase();
    while (i < n && /\s/.test(attrStr[i])) i++;
    let value = '';
    if (i < n && attrStr[i] === '=') {
      i++;
      while (i < n && /\s/.test(attrStr[i])) i++;
      if (i < n && (attrStr[i] === '"' || attrStr[i] === "'")) {
        const q = attrStr[i++];
        const valStart = i;
        while (i < n && attrStr[i] !== q) i++;
        value = attrStr.slice(valStart, i);
        if (i < n && attrStr[i] === q) i++;
      } else {
        const valStart = i;
        while (i < n && !/[\s>]/.test(attrStr[i])) i++;
        value = attrStr.slice(valStart, i);
      }
    }
    if (name) attrs.push([name, value]);
  }
  return attrs;
}

export function sanitizeHtml(input) {
  const src = String(input == null ? '' : input);
  const out = [];
  const openStack = [];
  let dropDepth = 0;
  let dropTag = '';
  let i = 0;
  const n = src.length;

  while (i < n) {
    const lt = src.indexOf('<', i);
    if (lt === -1) {
      if (dropDepth === 0) out.push(escText(src.slice(i)));
      break;
    }
    if (lt > i && dropDepth === 0) {
      out.push(escText(src.slice(i, lt)));
    }

    // HTML comment <!-- ... -->
    if (src.startsWith('<!--', lt)) {
      const endComment = src.indexOf('-->', lt + 4);
      i = endComment === -1 ? n : endComment + 3;
      continue;
    }

    // Find tag end '>' respecting quotes
    let j = lt + 1;
    let quote = '';
    while (j < n) {
      const ch = src[j];
      if (quote) {
        if (ch === quote) quote = '';
      } else {
        if (ch === '"' || ch === "'") quote = ch;
        else if (ch === '>') break;
      }
      j++;
    }
    if (j >= n) {
      if (dropDepth === 0) out.push(escText(src.slice(lt)));
      break;
    }

    const rawTag = src.slice(lt + 1, j).trim();
    i = j + 1;
    if (!rawTag) continue;

    const isClose = rawTag.startsWith('/');
    const body = isClose ? rawTag.slice(1).trim() : rawTag;
    const spIdx = body.search(/[\s/]/);
    const tagName = (spIdx === -1 ? body : body.slice(0, spIdx)).toLowerCase();
    const attrStr = spIdx === -1 ? '' : body.slice(spIdx);

    if (!/^[a-z0-9]+$/.test(tagName)) continue;

    if (dropDepth > 0) {
      if (!isClose && tagName === dropTag) dropDepth++;
      else if (isClose && tagName === dropTag) {
        dropDepth--;
        if (dropDepth === 0) dropTag = '';
      }
      continue;
    }

    if (!isClose && DROP_WITH_CONTENT.has(tagName)) {
      const selfClosing = rawTag.endsWith('/');
      if (!selfClosing) {
        dropDepth = 1;
        dropTag = tagName;
      }
      continue;
    }

    if (!ALLOWED_TAGS.has(tagName)) continue;

    if (isClose) {
      if (VOID_TAGS.has(tagName)) continue;
      const idx = openStack.lastIndexOf(tagName);
      if (idx !== -1) {
        while (openStack.length > idx) {
          out.push(`</${openStack.pop()}>`);
        }
      }
      continue;
    }

    const allowedForTag = ALLOWED_ATTRS[tagName];
    const cleanAttrs = [];
    if (allowedForTag) {
      for (const [k, v] of parseAttributes(attrStr)) {
        if (!allowedForTag.has(k)) continue;
        if (k === 'href') {
          cleanAttrs.push(`href="${escAttr(isSafeUrl(v, true) ? decodeEntities(v).trim() : '#')}"`);
        } else if (k === 'src') {
          if (isSafeUrl(v, false)) cleanAttrs.push(`src="${escAttr(decodeEntities(v).trim())}"`);
        } else if (k === 'target') {
          if (v === '_blank') cleanAttrs.push('target="_blank" rel="noopener noreferrer"');
        } else if (k === 'rel') {
          // handled safely with target=_blank
        } else if (k === 'colspan' || k === 'rowspan' || k === 'width' || k === 'height') {
          const num = parseInt(v, 10);
          if (Number.isFinite(num) && num > 0 && num <= 4000) cleanAttrs.push(`${k}="${num}"`);
        } else {
          cleanAttrs.push(`${k}="${escAttr(decodeEntities(v))}"`);
        }
      }
    }

    const attrOut = cleanAttrs.length ? ' ' + cleanAttrs.join(' ') : '';
    out.push(`<${tagName}${attrOut}>`);
    if (!VOID_TAGS.has(tagName) && !rawTag.endsWith('/')) {
      openStack.push(tagName);
    }
  }

  while (openStack.length) {
    out.push(`</${openStack.pop()}>`);
  }

  return out.join('');
}
