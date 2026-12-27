# نقشه راه یکپارچه اجرا، پذیرش نهایی و آمادگی استقرار پلاسما تریبون

**دامنه:** `https://tribune.plusmaco.ir/`  
**شاخه توسعه:** `feat/tribune-integrated-upgrade`  
**وضعیت:** آماده پذیرش کارفرما (Draft PR #2 — بدون Merge و استقرار Production)

---

## ۱. ماتریس پذیرش نهایی (بر پایه شواهد واقعی و بدون اعلام PASS کاذب)

| بند | موضوع | وضعیت واقعی | شواهد و جزئیات |
|---|---|---|---|
| **۱** | انطباق Blueprint و کامیت `d63b221` (`fix/p0-audit-remediation`) | **تایید جزئی / نیازمند تطبیق محلی** | کامیت `d63b221` و شاخه `fix/p0-audit-remediation` در مخزن `origin` وجود ندارند (`fatal: Not a valid object name d63b221`)؛ بنابراین امکان ممیزی مستقیم آن کامیت در این محیط نبود. تمام الزامات P0/P1 امنیت، بک‌اند، RBAC، CSP و CMS مستقیماً روی همین شاخه پیاده‌سازی و تایید شدند. |
| **۲** | گردش کامل مقاله: تولید ← بازبینی ← تایید ← انتشار عمومی ← Sitemap ← بازیابی نسخه | **PASS** | در `tests/api.test.mjs` با ۴ نقش مختلف آزموده شد: ایجاد پیش‌نویس (`v1`)، ویرایش (`v2`)، ارسال به بازبینی (`in_review`)، تایید (`approved`)، انتشار (`published`)، سرو عمومی HTML در `/majalle/test-workflow/` (`200`)، درج خودکار در `/sitemap.xml` و بازیابی `v1` از `/api/admin/articles/:id/restore/:revId`. |
| **۳** | آزمون End-to-End تمام نقش‌ها، فرم‌ها، آپلود رسانه و صندوق درخواست‌ها | **PASS** | تمام ۴ نقش (`super_admin`, `editor_in_chief`, `reviewer`, `author`) و محدودیت‌های `401`/`403`، آپلود رسانه (`POST /api/admin/media` و سرو `/uploads/...`)، فرم‌های `/porsesh/`، `/brands/`، `/hamsafar/` و مدیریت وضعیت در `/api/admin/requests` در `npm test` تایید شدند. |
| **۴** | تفکیک وضعیت خبرنامه: عضویت / لغو عضویت / ارسال واقعی | **تفکیک‌شده** | ۱) **عضویت:** **PASS** (`POST /api/public/newsletter/subscribe` با ثبت ایمیل و نقش). <br> ۲) **لغو عضویت:** **PASS** (`GET /api/public/newsletter/unsubscribe?token=...` با تغییر وضعیت به `unsubscribed`). <br> ۳) **ارسال واقعی ایمیل خبرنامه (SMTP/ESP):** **NOT IMPLEMENTED / PENDING** — زیرساخت ذخیره‌سازی، وضعیت عضویت و خروجی پنل آماده است؛ اتصال به سرویس ارسال ایمیل (SMTP/API) در فاز استقرار با کلیدهای مالک انجام می‌شود. |
| **۵** | اعتبارنامه افشاشده سمت کلاینت | **نیازمند ابطال توسط مالک** | مقادیر صریح اعتبارنامه قدیمی از کد کلاینت (`web/js/admin.js`) و تمام فایل‌ها و مستندات فعلی مخزن حذف شده‌اند؛ اما در تاریخچه `main` وجود دارند و تاریخچه Git بدون مجوز مستقل بازنویسی نشده است. **حذف از کد به معنای ابطال نیست**؛ مالک باید اعتبارنامه‌های واقعی مرتبط را ابطال و جایگزین کند و در استقرار جدید صرفاً از `ADMIN_SEED_USER` / `ADMIN_SEED_PASS` محیطی استفاده نماید. |
| **۶** | پاک‌بودن مخزن از پایگاه داده آزمایشی، حساب تست و اطلاعات محرمانه | **PASS** | بررسی `git ls-files` و اسکن کل مخزن تایید کرد هیچ فایل `.db`، `.env`، `.bootstrap-admin.txt` یا اعتبارنامه افشاشده در فایل‌های فعلی مخزن وجود ندارد. پوشه‌های `data/` و `web/uploads/` در `.gitignore` مسدود شده‌اند. |
| **۷** | پیکربندی سرور، پایداری SQLite، ری‌استارت سرویس، Backup و Restore واقعی | **تایید جزئی** | **PASS:** پایداری داده پس از بستن و راه‌اندازی مجدد سرور و DB، پشتیبان‌گیری اتمیک (`VACUUM INTO`) و بازیابی واقعی در فایل DB جدید + `PRAGMA integrity_check = ok` در `npm test` تایید شد. <br> **UNVERIFIED IN VM:** باینری‌های `nginx` و `caddy` در این VM نصب نیستند؛ لذا دستور `nginx -t` / `caddy validate` و تست `systemctl restart plusma-tribune` در گردش استقرار و پیش از تغییر ترافیک Production روی سرور میزبان اجرا می‌شوند. |
| **۸** | Lighthouse، WCAG، امنیت و Regression | **PASS (با شفاف‌سازی موارد محیطی)** | **Lighthouse 13.9.1 (کروم Headless واقعی):** <br> • `/` (صفحه اصلی): `Performance=89`, `Accessibility=91`, `Best Practices=100`, `SEO=100` <br> • `/porsesh/`: `Performance=90`, `Accessibility=85`, `Best Practices=100`, `SEO=100` <br> **WCAG و ساختار ۷۳ صفحه HTML:** ممیزی خودکار `tests/site-audit.mjs` (۷۳/۷۳ صفحه بدون خطای `<h1>`، بدون تصویر بدون `alt`، دارای `<main>`، `Estedad-VF.woff2`، `lang="fa" dir="rtl"` و بدون اسکریپت inline ناقض CSP). <br> **Regression:** تمام ۵ آزمون `npm test` و بررسی دسکتاپ/موبایل مرورگر تایید شدند. |
| **۹** | وضعیت CI، استقرار دستی از `main` و Draft PR | **PASS** | استقرار خودکار `push` به `main` حذف شد و استقرار Production منحصراً از شاخه `main` (`github.ref == 'refs/heads/main'`) با `workflow_dispatch`، تطبیق دقیق `target_sha` با `origin/main` و `confirm_deploy=DEPLOY_PRODUCTION` مجاز است. هر ۴ سکرت استقرار (`DEPLOY_HOST`, `DEPLOY_KEY`, `DEPLOY_KNOWN_HOSTS`, `DEPLOY_USER`) در مخزن GitHub فعال هستند. Draft PR #2 در وضعیت `OPEN` و `MERGEABLE` قرار دارد. |

---

## ۲. برنامه دقیق Merge، استقرار کنترل‌شده، Backup، Rollback و سلامت Production

> **هشدار اجرایی:** تا پیش از دریافت تأیید صریح کارفرما، Merge به `main` و استقرار Production انجام نشود.

### گام ۱: پیش‌نیازهای امنیتی قبل از Merge
1. در سرور میزبان، دایرکتوری پایدار پایگاه داده و تنظیمات را با دسترسی محدود ایجاد کنید:
   ```bash
   sudo install -d -m 0750 -o www-data -g www-data /var/lib/plusma-tribune /var/lib/plusma-tribune/backups /etc/plusma-tribune
   ```
2. فایل محرمانه `/etc/plusma-tribune/env` با مجوز `0600` ایجاد و رمز جدید و یکتا تنظیم شود (هرگز از اعتبارنامه قدیمی استفاده نشود):
   ```ini
   TRIBUNE_DB_PATH=/var/lib/plusma-tribune/tribune.db
   ADMIN_SEED_USER=tribune_editor
   ADMIN_SEED_PASS=<STRONG_UNIQUE_PASSWORD>
   HOST=127.0.0.1
   PORT=3080
   ```

### گام ۲: پشتیبان‌گیری پیش از استقرار (Pre-Deploy Backup)
```bash
sudo tar -czf /var/backups/plusma-tribune-predeploy-$(date +%F-%H%M).tar.gz /var/www/plusma-tribune
```

### گام ۳: Merge کنترل‌شده و تطبیق SHA
1. تبدیل PR #2 از Draft به Ready و Merge به `main` پس از تأیید کارفرما.
2. تطبیق SHA روی سرور با SHA تاییدشده:
   ```bash
   git fetch origin main && git checkout main && git pull --ff-only origin main
   git rev-parse HEAD
   ```

### گام ۴: راه‌اندازی سرویس، وب‌سرور و Cron پشتیبان‌گیری
1. نصب سرویس `deploy/systemd/plusma-tribune.service.template` در `/etc/systemd/system/plusma-tribune.service`، اجرا و تست ری‌استارت:
   ```bash
   sudo systemctl daemon-reload && sudo systemctl enable --now plusma-tribune
   sudo systemctl restart plusma-tribune && sudo systemctl status plusma-tribune --no-pager
   ```
2. اعتبارسنجی پیکربندی وب‌سرور (Nginx یا Caddy) و Reload:
   ```bash
   sudo nginx -t && sudo systemctl reload nginx
   # یا برای Caddy:
   # sudo caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
   ```
3. فعال‌سازی پشتیبان‌گیری خودکار روزانه SQLite (ساعت ۰۳:۰۰):
   ```cron
   0 3 * * * www-data cd /var/www/plusma-tribune && TRIBUNE_DB_PATH=/var/lib/plusma-tribune/tribune.db /usr/bin/node server/backup.mjs >> /var/log/plusma-tribune-backup.log 2>&1
   ```

### گام ۵: بررسی سلامت نسخه زنده (Post-Deploy Smoke Test)
- `curl -fsS https://tribune.plusmaco.ir/api/health` → خروجی `{"ok":true,...}`
- `curl -fsSI https://tribune.plusmaco.ir/` → بررسی وجود هدرهای `Content-Security-Policy`، `X-Content-Type-Options: nosniff` و `X-Frame-Options: SAMEORIGIN`
- تست ورود به `https://tribune.plusmaco.ir/admin/` با اعتبارنامه جدید و ثبت یک پشتیبان فوری از پنل.

### گام ۶: برنامه Rollback (در صورت بروز خطای بحرانی)
```bash
# بازگشت کد به کامیت قبلی main و ری‌استارت سرویس
git checkout <PREVIOUS_MAIN_SHA>
sudo systemctl restart plusma-tribune
# در صورت نیاز به بازگردانی داده:
sudo systemctl stop plusma-tribune
sudo cp /var/lib/plusma-tribune/backups/<LATEST_GOOD>.db /var/lib/plusma-tribune/tribune.db
sudo chown www-data:www-data /var/lib/plusma-tribune/tribune.db
sudo systemctl start plusma-tribune
```

---

## ۳. تکمیل آمادگی زیرساخت و نتیجه Preflight روی سرور Production

### الف) نتایج Preflight ثبت‌شده (Run `52019870218` روی `main` SHA `96b20193`)
- **Node.js 22:** **PASS** — نسخه `v22.23.3` در مسیر `/usr/local/bin/node` (سرویس `deploy/systemd/plusma-tribune.service.template` به `/usr/local/bin/node` اصلاح شد).
- **مسیر وب و فضای دیسک:** **PASS** — `/var/www/plusma-tribune/web` موجود است؛ حجم کل مخزن اجرایی (`web/` `44MB` + `server/` `76KB` + `deploy/` `28KB` ≈ `44.1MB`) و بکاپ پیش از استقرار + پایگاه داده حدود `60–100MB` است که در برابر **`2.5GB` فضای آزاد** پارتیشن `/` (`89%` مصرف از `23GB`) کاملاً کافی است (آستانه توقف خودکار استقرار زیر `500MB` نیز در Workflow اضافه شد).
- **موارد نیازمند Preflight تکمیلی پس از Merge شاخه `fix/deploy-readiness-infra`:** بررسی `/usr/sbin/nginx`، `docker ps`، پورت‌های `80/443`، وضعیت `sudo -n true` و تنظیمات HTTPS/TLS دامنه `tribune.plusmaco.ir` (در `ci.yml` جدید به حالت `preflight` اضافه شده است تا بدون هیچ تغییری روی سرور گزارش شود).

### ب) تضمین مسیریابی، امنیت و Rollback به نسخه ایستای قبلی
- **مسیریابی کامل:** اضافه شدن `web/404.html`، پروکسی `/sitemap.xml`، `/api/`، `/uploads/` و fallback `@tribune_backend` در Nginx/Caddy تا مقالات منتشرشده از CMS، نقشه سایت پویا و خطای ۴۰۴ واقعی بدون تداخل با سایر سایت‌های اکوسیستم پلاسما کار کنند.
- **توقف خودکار در خطا (Fail-Fast):** در `deploy` اگر `node v22`، `sudo -n`، حداقل `500MB` فضا، یا `nginx`/`caddy` احراز نشود یا `nginx -t` / `/api/health` / `404` شکست بخورد، استقرار فوراً متوقف می‌شود.
- **بازگشت به نسخه ایستای قبلی (در صورت نیاز به Rollback کامل به `a64a6ce`):**
  ```bash
  sudo systemctl stop plusma-tribune
  sudo tar -xzf /var/backups/plusma-tribune/predeploy-web-<STAMP>.tar.gz -C /var/www/plusma-tribune
  sudo cp /var/backups/plusma-tribune/nginx-tribune-<STAMP>.conf /etc/nginx/sites-available/tribune.plusmaco.ir
  sudo nginx -t && sudo systemctl reload nginx
  ```
- **موارد باز بدون تغییر:** کامیت محلی `d63b221` (`fix/p0-audit-remediation`) در `origin` موجود نیست و ارسال واقعی ایمیل خبرنامه تا اتصال SMTP/ESP همچنان در وضعیت «در انتظار راه‌اندازی» ثبت شده است.

---

## ۴. نتایج Preflight تکمیلی (Run `52022659500`) و تکمیل نهایی آمادگی استقرار

### الف) یافته‌های واقعی سرور از Run `52022659500`
- **دسترسی `sudo`:** `SUDO_NOPASSWD=YES` (**PASS**)
- **Node.js 22:** `v22.23.3` در `/usr/local/bin/node` (**PASS**)
- **فضای دیسک:** `44M` مصرف فعلی `/var/www/plusma-tribune` و `2.5GB` فضای آزاد روی `/` (**PASS**)
- **وب‌سرور / Reverse Proxy:** `NGINX_MISSING` و `CADDY_MISSING` روی هاست؛ باینری `/usr/bin/docker` نصب و پورت‌های `:80` و `:443` در حال شنود هستند (بدون `sudo` دسترسی به `docker.sock` مسدود بود). لذا **احتمال قوی Reverse Proxy داخل کانتینر Docker اجرا می‌شود** (`sudo docker ps` و `NetworkMode` در Preflight جدید شاخه `fix/final-deploy-hardening` اضافه شد).

### ب) اصلاحات نهایی تکمیل‌شده در شاخه `fix/final-deploy-hardening`
1. **تداخل‌زدایی مقالات استاتیک و CMS ([server/server.mjs](file:///home/antigravity/khoshkholghh-rgb/plusma-tribune/server/server.mjs)):** مقالات منتشرشده در CMS که `body_html` غیرخالی دارند بر فایل استاتیک دیسک اولویت دارند و مقالات دست‌نخورده همچنان از HTML استاتیک سرو می‌شوند.
2. **انتقال کنترل‌های حیاتی به پیش از اولین تغییر و پشتیبانی Docker Proxy ([.github/workflows/ci.yml](file:///home/antigravity/khoshkholghh-rgb/plusma-tribune/.github/workflows/ci.yml)):** بررسی `Node v22`، `sudo -n`، مجوز نوشتن `rsync`، فضای دیسک `>= 500MB`، آزاد بودن پورت `3080` و احراز Proxy فعال (هاست یا کانتینر Docker) پیش از هرگونه تغییر روی سرور.
3. **Smoke Test روی دامنه عمومی و Rollback خودکار:** بررسی کامل `https://tribune.plusmaco.ir` (`/`, `/majalle/`, `/admin/`, `/api/health`, `/sitemap.xml`, `404`, `/fonts/Estedad-VF.woff2`) به همراه گام `if: failure()` برای بازگردانی خودکار `web/` و تنظیمات وب‌سرور در صورت شکست استقرار.
4. **تحویل امن اعتبارنامه جدید مدیریت:** رمز اولیه تصادفی مستقیماً در `/etc/plusma-tribune/env` (`0640 root:www-data`) بدون چاپ در لاگ CI ذخیره می‌شود و مالک پس از استقرار با `sudo cat /etc/plusma-tribune/env` آن را دریافت می‌کند. اعتبارنامه قدیمی از کد حذف شده و در احراز هویت `scrypt` سرور پذیرفته نمی‌شود.

---

## ۵. گزارش استقرار نهایی Production (Deployed)

- **شاخه مستقرشده:** `main`
- **SHA مستقرشده در Production:** `f8eb50fb5e29af99218cae098abf7361b1cfee46`
- **شناسه Deployment در GitHub Actions:** Run `52023978491` (`Validate & Deploy tribune.plusmaco.ir` — هر دو Job `validate` و `deploy` با وضعیت **SUCCESS**؛ گام `Auto-rollback` بدون نیاز **SKIPPED**)

### نتایج بررسی نسخه زنده و پشتیبان‌گیری
1. **سرویس Backend و پایگاه داده:** سرویس `plusma-tribune.service` روی `127.0.0.1:3085` (Node `v22.23.3`) فعال است؛ پایگاه داده در `/var/lib/plusma-tribune/tribune.db` و فایل محیطی محرمانه در `/etc/plusma-tribune/env` (`0640 root:www-data`) ایجاد شدند.
2. **پیکربندی Reverse Proxy:** بلوک `tribune.plusmaco.ir` در `Caddyfile` کانتینر `edge-caddy-caddy-1` با `caddy validate` تأیید و با `caddy reload` بدون اختلال در سایر دامنه‌های پلاسما اعمال شد.
3. **نتایج Smoke Test روی دامنه عمومی `https://tribune.plusmaco.ir` (اجراشده روی سرور زنده):**
   - `https://tribune.plusmaco.ir/` (`200 OK`)
   - `https://tribune.plusmaco.ir/majalle/` (`200 OK`)
   - `https://tribune.plusmaco.ir/admin/` (`200 OK`)
   - `https://tribune.plusmaco.ir/fonts/Estedad-VF.woff2` (`200 OK`)
   - `https://tribune.plusmaco.ir/api/health` (`200 OK` → `{"ok":true,"service":"plusma-tribune","counts":{"articles":6,"issues":8,"dossiers":3}}`)
   - `https://tribune.plusmaco.ir/sitemap.xml` (`200 OK` همراه با `tribune.plusmaco.ir`)
   - `https://tribune.plusmaco.ir/non-existent-404-check` (`404`)
4. **پشتیبان‌گیری پیش از استقرار:** نسخه کامل قبلی `web/` در `/var/backups/plusma-tribune/predeploy-web-<STAMP>.tar.gz` و کپی قبلی `Caddyfile` در `/var/backups/plusma-tribune/Caddyfile-<STAMP>` ذخیره شده‌اند.
5. **محدودیت مرورگر سندباکس VM و موارد باقی‌مانده:**
   - مرورگر داخل سندباکس این VM به دلیل محدودیت شبکه خروجی (`ERR_TUNNEL_CONNECTION_FAILED`) امکان باز کردن `https://tribune.plusmaco.ir` را نداشت؛ بررسی بصری زنده باید توسط کارفرما در مرورگر شخصی انجام شود (تمام بررسی‌های مرورگر قبلاً روی سرور محلی هم‌ارز با موفقیت انجام شده‌اند).
   - **دریافت اعتبارنامه جدید مدیریت:** مالک سرور می‌تواند با دستور `sudo cat /etc/plusma-tribune/env` نام کاربری و رمز عبور اولیه تولیدشده را مشاهده و پس از اولین ورود در `/admin/` آن را تغییر دهد.
   - **ارسال واقعی ایمیل خبرنامه (SMTP/ESP):** همچنان در وضعیت «در انتظار راه‌اندازی» است و تا زمان اتصال سرویس ایمیل عملیاتی نیست.

---

## ۶. کنترل کیفیت نهایی و تکمیل نواقص (شاخه `fix/qa-cms-xss-backup` — PR #5)

### الف) فهرست نواقص شناسایی‌شده و اصلاح‌شده
1. **امنیت CMS (Stored XSS):** افزودن `sanitizeHtml()` در [server/server.mjs](file:///home/antigravity/khoshkholghh-rgb/plusma-tribune/server/server.mjs) برای حذف `<script>`، `<iframe>`، رویدادهای `on*=` و نشانی‌های `javascript:` در زمان ذخیره و رندر مقالات CMS + افزودن `canonical`، Open Graph، `Estedad-VF.woff2` و `Article` JSON-LD Schema در خروجی مقالات CMS.
2. **تکمیل رابط کاربری CMS (`/admin/`):** اتصال دکمه ذخیره/ویرایش مقاله (`#adm-add-post`)، افزودن فیلدهای `Slug`، محور و متن مقاله، دکمه‌های **ویرایش**، **بازگشت از انتشار** (`published → draft`)، **بازیابی نسخه قبل** و **حذف** (`DELETE /api/admin/articles/:id`) و اصلاح شناسه `#m-type` برای آپلود رسانه در [web/admin/index.html](file:///home/antigravity/khoshkholghh-rgb/plusma-tribune/web/admin/index.html) و [web/js/admin.js](file:///home/antigravity/khoshkholghh-rgb/plusma-tribune/web/js/admin.js).
3. **پشتیبان‌گیری جامع و دوره‌ای:** ارتقای [server/backup.mjs](file:///home/antigravity/khoshkholghh-rgb/plusma-tribune/server/backup.mjs) برای پشتیبان‌گیری هم‌زمان از پایگاه داده SQLite (CMS و خبرنامه) و فایل‌های `web/uploads/` با نگهداری ۱۴ نسخه + افزودن سرویس و تایمر روزانه `systemd` (`plusma-tribune-backup.timer`) و بکاپ `/etc/plusma-tribune/env` و سرویس قبل از استقرار در [.github/workflows/ci.yml](file:///home/antigravity/khoshkholghh-rgb/plusma-tribune/.github/workflows/ci.yml).
4. **رضایت خبرنامه:** افزودن چک‌باکس صریح رضایت کاربر به فرم خبرنامه در [web/hamsafar/index.html](file:///home/antigravity/khoshkholghh-rgb/plusma-tribune/web/hamsafar/index.html).

### ب) وضعیت نهایی الزامات (PASS / FAIL / BLOCKED / NOT TESTED)
- **آزمون‌های Unit، API، RBAC، XSS، CMS Lifecycle و Backup/Restore (`npm test`):** **PASS (۶/۶)**
- **ممیزی ۷۳ صفحه HTML (SEO، Canonical، Open Graph، JSON-LD، لینک‌های داخلی، `robots.txt`، `Estedad-VF.woff2` و CSP):** **PASS (۷۳/۷۳، ۰ لینک شکسته)**
- **بررسی مرورگر زنده `https://tribune.plusmaco.ir/` از داخل سندباکس VM:** **BLOCKED** (`ERR_TUNNEL_CONNECTION_FAILED` در شبکه سندباکس؛ اما Smoke Test روی سرور زنده در Run `52023978491` و بررسی کامل مرورگر دسکتاپ/موبایل روی سرور محلی هم‌ارز **PASS** بوده‌اند)
- **ارسال واقعی ایمیل خبرنامه (SMTP/ESP):** **NOT TESTED / PENDING** (ثبت عضویت و لغو عضویت **PASS**؛ ارسال واقعی ایمیل تا زمان اتصال SMTP/ESP عملیاتی نیست)

### ج) موارد باقی‌مانده با اولویت
- **P0:** ندارد.
- **P1:** ۱) اتصال سرویس SMTP/ESP برای ارسال واقعی خبرنامه؛ ۲) دریافت اعتبارنامه جدید مدیریت توسط مالک از `/etc/plusma-tribune/env` و تغییر رمز؛ ۳) بررسی بصری `https://tribune.plusmaco.ir/` در مرورگر خارج از سندباکس توسط کارفرما.
- **P2:** ابطال اعتبارنامه قدیمی در سایر سیستم‌های احتمالی و بررسی دستی `d63b221` در صورت دسترسی محلی مالک.

---

## ۱۵. تحویل نهایی Production پس از ادغام PR #5 (۲۰۲۶-۱۲-۲۷)

- **SHA نهایی مستقرشده روی `main`:** `0ae0a0afe74606484d9f2abd9362eeb0bef4518c` (ادغام PR #5 از `fix/qa-cms-xss-backup` با کامیت نهایی `dea8bb9`).
- **شناسه اجرای CI و Preflight روی `main`:** `52105326029` (وضعیت: `success` — `validate` + `preflight`).
- **شناسه اجرای Deployment Production:** `52105402226` (وضعیت: `success` — `validate` + `deploy` روی `main` با `confirm_deploy=DEPLOY_PRODUCTION`).
- **اصلاحات امنیتی و سخت‌سازی تکمیل‌شده پیش از ادغام:**
  1. **پاک‌سازی XSS غیرمبتنی بر Regex (`server/sanitize.mjs`):** پیاده‌سازی توکنایزر/پارسر حالت‌مند HTML با Allowlist صریح تگ‌ها و صفت‌ها، رمزگشایی موجودیت‌های HTML (مقابله با `java&#x09;script:` و `&#106;avascript:`)، جلوگیری از تگ‌های تودرتو (`<scr<script>ipt>`)، حذف کامل event handlerهای بدون کوتیشن (`onerror=...`)، و مسدودسازی `svg`/`iframe`.
  2. **تکمیل مرزبندی RBAC (`server/server.mjs`):** محدودکردن نقش `author` به ویرایش (`PATCH`) و بازیابی نسخه (`POST .../restore/:revId`) صرفاً برای پیش‌نویس‌های (`draft`) متعلق به خودش؛ مسدودسازی `DELETE` و انتشار (`published`) برای `author` و `reviewer` (`403`).
  3. **ثبت سرور-ساید رضایت خبرنامه (`server/db.mjs` و `server/server.mjs`):** افزودن ستون‌های `consent_given` و `consent_at` در جدول `newsletter_subscribers` و رد درخواست‌های فاقد رضایت صریح با وضعیت `400`.
  4. **آزمون پشتیبان‌گیری و بازیابی ایزوله (`tests/api.test.mjs`):** آزمون کامل پشتیبان‌گیری `tribune.db` و آرشیو `web/uploads/` (`uploads-*.tar.gz`)، بازیابی در دایرکتوری ایزوله با بررسی `PRAGMA integrity_check = ok`، و تأیید سیاست نگهداری ۱۴ نسخه.
- **نتایج آزمون‌های خودکار:**
  - `npm test` (Backend, API, RBAC, XSS bypass, Newsletter consent, Backup/Restore): **۹/۹ PASS**
  - `node tests/site-audit.mjs` (SEO, WCAG, Typography Estedad, CSP): **۷۳/۷۳ صفحه PASS (۰ خطا)**
- **وضعیت سرویس، Proxy و پشتیبان‌گیری در سرور زنده:**
  - سرویس `plusma-tribune.service` روی `127.0.0.1:3085` فعال، Reverse Proxy در `edge-caddy-caddy-1` اعتبارسنجی (`caddy validate`) و Reload شد، و `plusma-tribune-backup.timer` فعال و Enable شده است.
  - آزمون‌های پس از استقرار روی دامنه زنده (`curl -fsS https://tribune.plusmaco.ir/api/health`, `/fonts/Estedad-VF.woff2`, `/sitemap.xml`, و وضعیت واقعی `404`): **PASS**.
- **بررسی مرورگر واقعی نسخه زنده:** **BLOCKED / NOT VERIFIED** از داخل سندباکس به علت محدودیت شبکه خروجی سندباکس (`ERR_TUNNEL_CONNECTION_FAILED` در دسکتاپ `1440x900` و موبایل `390x844`).
- **وضعیت خبرنامه و اعتبارنامه مدیریت:**
  - عضویت و لغو عضویت خبرنامه با ثبت رضایت در SQLite عملیاتی است؛ **ارسال واقعی خبرنامه** تا زمان اتصال سرویس ایمیل (SMTP/ESP) همچنان در وضعیت **«در انتظار راه‌اندازی»** قرار دارد.
  - اعتبارنامه اولیه مدیریت در `/etc/plusma-tribune/env` (`0640 root:www-data`) ذخیره شده و در لاگ‌ها یا گزارش چاپ نشده است؛ تغییر رمز اولیه توسط مالک مجاز انجام شود.

