import fs from 'node:fs';
import path from 'node:path';

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.name === 'index.html') out.push(full);
  }
  return out;
}

const htmlFiles = walk('web');
const errors = [];

for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  if (!/<html[^>]*lang="fa"[^>]*dir="rtl"/i.test(html)) errors.push(`${file}: missing lang="fa" dir="rtl"`);
  if (!/<title>[^<]+<\/title>/i.test(html)) errors.push(`${file}: missing <title>`);
  if (!/<meta[^>]*name="description"[^>]*content="[^"]+"/i.test(html)) errors.push(`${file}: missing meta description`);
  if (!/Estedad-VF\.woff2/.test(html)) errors.push(`${file}: missing Estedad-VF.woff2`);
  if (!/<main\b/i.test(html) && !file.includes('admin/index.html')) errors.push(`${file}: missing <main>`);
  const h1s = html.match(/<h1\b/gi) || [];
  if (h1s.length !== 1) errors.push(`${file}: expected 1 <h1>, found ${h1s.length}`);
  const imgsNoAlt = [...html.matchAll(/<img\b(?![^>]*\balt=)[^>]*>/gi)];
  if (imgsNoAlt.length) errors.push(`${file}: ${imgsNoAlt.length} <img> missing alt`);
  const inlineScripts = [...html.matchAll(/<script(?![^>]*src=)([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter((m) => !/application\/ld\+json/i.test(m[1]) && m[2].trim().length > 0);
  if (inlineScripts.length) errors.push(`${file}: inline <script> violates CSP`);
}

if (errors.length) {
  console.error('SITE AUDIT FAILED:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(`SITE_AUDIT_OK pages=${htmlFiles.length} errors=0`);
