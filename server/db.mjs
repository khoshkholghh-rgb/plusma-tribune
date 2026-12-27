import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DEFAULT_DB_PATH = path.join(ROOT_DIR, 'data', 'tribune.db');

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('scrypt$')) return false;
  const [, salt, hex] = stored.split('$');
  if (!salt || !hex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function initDatabase(dbPath = process.env.TRIBUNE_DB_PATH || DEFAULT_DB_PATH) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      email TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('super_admin', 'editor_in_chief', 'author', 'reviewer')),
      bio TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      csrf_token TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      ip TEXT DEFAULT '',
      user_agent TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      salon TEXT NOT NULL DEFAULT 'majalle',
      axis TEXT NOT NULL DEFAULT 'cost-investment',
      summary TEXT DEFAULT '',
      body_html TEXT DEFAULT '',
      author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'approved', 'published', 'archived')),
      is_sponsored INTEGER NOT NULL DEFAULT 0,
      sponsor_name TEXT DEFAULT '',
      version INTEGER NOT NULL DEFAULT 1,
      published_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS article_revisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
      version INTEGER NOT NULL,
      title TEXT NOT NULL,
      summary TEXT DEFAULT '',
      body_html TEXT DEFAULT '',
      status TEXT NOT NULL,
      editor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      note TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS dossiers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      summary TEXT DEFAULT '',
      cover_url TEXT DEFAULT '',
      article_slugs_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('image', 'audio', 'video', 'document')),
      url TEXT NOT NULL,
      mime_type TEXT DEFAULT '',
      size_bytes INTEGER NOT NULL DEFAULT 0,
      alt_text TEXT DEFAULT '',
      uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS issues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      salon TEXT NOT NULL DEFAULT 'porsesh',
      axis TEXT NOT NULL,
      question TEXT NOT NULL,
      short_answer TEXT NOT NULL,
      mapped_article_slug TEXT DEFAULT '',
      mapped_article_title TEXT DEFAULT '',
      tags TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL CHECK (kind IN ('question', 'brand_collab', 'contact', 'feedback')),
      name TEXT NOT NULL,
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      organization TEXT DEFAULT '',
      subject TEXT DEFAULT '',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'answered', 'closed')),
      assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL,
      admin_note TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT DEFAULT '',
      role_tag TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'unsubscribed')),
      consent_given INTEGER NOT NULL DEFAULT 0,
      consent_at TEXT DEFAULT '',
      unsubscribe_token TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      site_key TEXT PRIMARY KEY,
      config_json TEXT NOT NULL,
      updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      username TEXT DEFAULT '',
      action TEXT NOT NULL,
      entity_type TEXT DEFAULT '',
      entity_id TEXT DEFAULT '',
      detail TEXT DEFAULT '',
      ip TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const nlCols = db.prepare('PRAGMA table_info(newsletter_subscribers)').all().map((c) => c.name);
  if (!nlCols.includes('consent_given')) db.exec("ALTER TABLE newsletter_subscribers ADD COLUMN consent_given INTEGER NOT NULL DEFAULT 0");
  if (!nlCols.includes('consent_at')) db.exec("ALTER TABLE newsletter_subscribers ADD COLUMN consent_at TEXT DEFAULT ''");

  seedInitialData(db, dbPath);
  return db;
}

function seedInitialData(db, dbPath) {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount === 0) {
    const seedUser = process.env.ADMIN_SEED_USER || 'tribune_admin';
    const seedPass = process.env.ADMIN_SEED_PASS || crypto.randomBytes(12).toString('base64url');
    db.prepare(
      'INSERT INTO users (username, name, email, password_hash, role, bio) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(seedUser, 'سردبیر و مدیر کل تریبون', 'editorial@tribune.plusmaco.ir', hashPassword(seedPass), 'super_admin', 'مدیریت تحریریه و اکوسیستم پلاسما تریبون');

    if (!process.env.ADMIN_SEED_PASS && dbPath !== ':memory:') {
      const bootFile = path.join(path.dirname(dbPath), '.bootstrap-admin.txt');
      fs.writeFileSync(bootFile, `username=${seedUser}\npassword=${seedPass}\n`, { mode: 0o600 });
    }
  }

  const issueCount = db.prepare('SELECT COUNT(*) AS c FROM issues').get().c;
  if (issueCount === 0) {
    const issues = [
      ['قدرالسهم عادلانه در مشارکت در ساخت چگونه تعیین می شود؟', 'قرارداد و حقوق ساختمان', 'contracts-law',
       'در قرارداد مشارکت در ساخت، ملاک اصلی تقسیم واحدها بین مالک و سازنده چیست؟',
       'قدرالسهم بر پایه نسبت ارزش روز زمین به کل بهای تمام شده ساخت (مصالح، اجرا، نظام مهندسی و هزینه های پروانه) تعیین می شود؛ نه صرفاً عرف درصدی.',
       '/contracts-law/rahnamaye-gharardad-mosharekat-dar-sakht/', 'راهنمای کامل قرارداد مشارکت در ساخت', 'مشارکت،قدرالسهم،قرارداد'],
      ['تفاوت صورت وضعیت موقت و قطعی پیمانکار چیست؟', 'مدیریت پیمانکاری', 'contracting-management',
       'چرا پیمانکاران بین صورت وضعیت موقت و قطعی تفکیک قائل می شوند و چه کسوری اعمال می شود؟',
       'صورت وضعیت موقت برای پرداخت های دوره ای در حین اجرا با کسر حسن انجام کار و پیش پرداخت است؛ صورت وضعیت قطعی پس از اتمام عملیات برای تسویه نهایی و تطبیق کل مقادیر تنظیم می شود.',
       '/contracting-management/soorat-vaziat-peymankar/', 'صورت وضعیت پیمانکار ؛ انواع ، تهیه و خطاهای رایج', 'صورت وضعیت،پیمانکار،کسور'],
      ['چه زمانی گزارش عدم انطباق (NCR) صادر می شود؟', 'کیفیت و مهندسی', 'quality-engineering',
       'در کارگاه ساختمانی چه خطاهایی نیاز به صدور NCR دارند و چگونه بسته می شوند؟',
       'هر انحراف از نقشه مصوب، مشخصات فنی یا استاندارد که با اصلاح لحظه ای برطرف نشود باید با NCR ثبت شود تا پس از تعیین تکلیف فنی (اصلاح، پذیرش مشروط یا تخریب) بسته شود.',
       '/quality-engineering/ncr-adam-entebagh/', 'NCR چیست ؛ مدیریت عدم انطباق در پروژه ساختمانی', 'NCR،کنترل کیفیت،بازرسی'],
      ['چگونه در شرایط تورمی برآورد هزینه ساخت را به روز نگه داریم؟', 'هزینه و سرمایه گذاری', 'cost-investment',
       'وقتی قیمت فولاد و سیمان ماهانه تغییر می کند، برآورد اولیه چطور اعتبار خود را حفظ می کند؟',
       'تفکیک هزینه به اقلام حساس ارزی/تورمی، خرید زودهنگام اقلام کلیدی، و اتصال برآورد به برنامه جریان نقدی ماهانه ریسک کسری بودجه را مهار می کند.',
       '/cost-investment/rahnamaye-baravord-hazine-sakht/', 'راهنمای کامل برآورد هزینه ساخت ساختمان', 'برآورد هزینه،تورم،مصالح'],
      ['چرا پروژه سودده روی کاغذ در میانه کار متوقف می شود؟', 'مالی پروژه', 'project-finance',
       'تفاوت سود حسابداری پروژه با جریان نقدی چیست و چطور از توقف کارگاه جلوگیری کنیم؟',
       'سود در پایان پروژه محقق می شود، اما کارگاه با نقدینگی روزانه می چرخد. پیش بینی هفتگی جریان نقدی (Cash Flow) شکاف پرداخت را هفته ها زودتر آشکار می کند.',
       '/project-finance/rahnamaye-jaryan-naghdi-proje/', 'راهنمای جریان نقدی پروژه ساختمانی', 'جریان نقدی،نقدینگی،مالی'],
      ['تعدیل قرارداد پیمانکاری خصوصی چگونه محاسبه می شود؟', 'قرارداد و حقوق ساختمان', 'contracts-law',
       'آیا در قراردادهای بخش خصوصی هم می توان فرمول تعدیل نشریه را اعمال کرد؟',
       'در قراردادهای خصوصی، اعمال تعدیل منوط به درج صریح در متن قرارداد (شاخص مبنا، دوره کارکرد و ضریب تعدیل) است تا از اختلاف مالی در میانه تورم جلوگیری شود.',
       '/contracts-law/tadil-gharardad-peymankari/', 'تعدیل قرارداد پیمانکاری چیست و چگونه محاسبه می شود', 'تعدیل،شاخص،قرارداد'],
      ['مهم ترین الزامات مبحث نوزدهم برای پوسته ساختمان چیست؟', 'قوانین ساختمان', 'building-regulations',
       'سازنده برای دریافت تاییدیه مبحث ۱۹ مقررات ملی باید چه مواردی را رعایت کند؟',
       'انتخاب جداره عایق حرارتی استاندارد، پنجره های دوجداره با ضریب انتقال حرارت مجاز، حذف پل های حرارتی و مطابقت تاسیسات گرمایشی با رده انرژی.',
       '/building-regulations/mabhas-nouzdahom-sarfe-jouyi-energy/', 'مبحث نوزدهم مقررات ملی ؛ صرفه جویی در مصرف انرژی', 'مبحث ۱۹،انرژی،مقررات ملی'],
      ['شاخص های اصلی روش ارزش کسب شده (EVM) کدام اند؟', 'مدیریت پیمانکاری', 'contracting-management',
       'چطور با سه عدد PV، EV و AC وضعیت واقعی زمان و هزینه پروژه را بسنجیم؟',
       'نسبت SPI = EV/PV وضعیت زمان بندی و نسبت CPI = EV/AC بهره وری هزینه را نشان می دهد؛ مقدار کمتر از ۱ هشدار تاخیر یا افزایش هزینه است.',
       '/contracting-management/arzesh-kasb-shode/', 'ارزش کسب شده در پروژه ساختمانی ؛ شاخص ها و مثال', 'EVM،ارزش کسب شده،کنترل پروژه']
    ];
    const stmt = db.prepare(
      'INSERT INTO issues (title, salon, axis, question, short_answer, mapped_article_slug, mapped_article_title, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const row of issues) stmt.run(...row);
  }

  const artCount = db.prepare('SELECT COUNT(*) AS c FROM articles').get().c;
  if (artCount === 0) {
    const articles = [
      ['/contracts-law/rahnamaye-gharardad-mosharekat-dar-sakht/', 'راهنمای کامل قرارداد مشارکت در ساخت', 'majalle', 'contracts-law', 'بررسی جامع قدرالسهم، زمان بندی، ضمانت اجرا و نقاط پرریسک قرارداد مشارکت.', 'published', 0],
      ['/cost-investment/rahnamaye-baravord-hazine-sakht/', 'راهنمای کامل برآورد هزینه ساخت ساختمان', 'majalle', 'cost-investment', 'روش های سرانگشتی و دقیق، گام های برآورد قابل دفاع و خطاهای رایج.', 'published', 0],
      ['/quality-engineering/rahnamaye-kontrol-keyfiat-ejraye-sakhteman/', 'راهنمای کنترل کیفیت اجرای ساختمان', 'majalle', 'quality-engineering', 'آشنایی با ITP، WIR، NCR و گردش کنترل کیفیت در کارگاه.', 'published', 0],
      ['/contracting-management/soorat-vaziat-peymankar/', 'صورت وضعیت پیمانکار ؛ انواع ، تهیه و خطاهای رایج', 'majalle', 'contracting-management', 'تفاوت صورت وضعیت موقت و قطعی، اجزا و کسور قانونی.', 'published', 0],
      ['/project-finance/rahnamaye-jaryan-naghdi-proje/', 'راهنمای جریان نقدی پروژه ساختمانی', 'majalle', 'project-finance', 'تفاوت سود و نقدینگی و طراحی منحنی جریان نقدی پروژه.', 'published', 0],
      ['/building-regulations/mabhas-nouzdahom-sarfe-jouyi-energy/', 'مبحث نوزدهم مقررات ملی ؛ صرفه جویی در مصرف انرژی', 'majalle', 'building-regulations', 'الزامات پوسته ساختمان، عایق حرارتی و تاسیسات در مبحث ۱۹.', 'published', 0]
    ];
    const insArt = db.prepare(
      "INSERT INTO articles (slug, title, salon, axis, summary, status, is_sponsored, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))"
    );
    const insRev = db.prepare(
      "INSERT INTO article_revisions (article_id, version, title, summary, body_html, status, note) VALUES (?, 1, ?, ?, '', ?, 'نسخه اولیه همگام شده')"
    );
    for (const a of articles) {
      const res = insArt.run(...a);
      insRev.run(res.lastInsertRowid, a[1], a[4], a[5]);
    }
  }

  const dossCount = db.prepare('SELECT COUNT(*) AS c FROM dossiers').get().c;
  if (dossCount === 0) {
    const dossiers = [
      ['tavarom', 'ساختن در روزگار تورم', 'هزینه، خرید مصالح، تعدیل قرارداد و نقدینگی را چطور با هم ببینید.', '/img/tribune/dossier-inflation.webp', JSON.stringify(['/cost-investment/rahnamaye-baravord-hazine-sakht/', '/contracting-management/zaman-kharid-masaleh-tavarom/', '/contracts-law/tadil-gharardad-peymankari/'])],
      ['gharardad', 'قرارداد بی دردسر', 'آنچه پیش از امضای مشارکت در ساخت، پیمان و پیش فروش باید بدانید.', '/img/tribune/dossier-contract.webp', JSON.stringify(['/contracts-law/rahnamaye-gharardad-mosharekat-dar-sakht/', '/contracts-law/sharayet-omoumi-peyman/', '/contracting-management/soorat-vaziat-peymankar/'])],
      ['keyfiat', 'کیفیت ، از کارگاه تا تحویل', 'از برنامه بازرسی و ITP تا مدیریت NCR و بستن آخرین ایراد.', '/img/tribune/dossier-quality.webp', JSON.stringify(['/quality-engineering/rahnamaye-kontrol-keyfiat-ejraye-sakhteman/', '/quality-engineering/itp-check-list-bazresi/', '/quality-engineering/ncr-adam-entebagh/'])]
    ];
    const insD = db.prepare('INSERT INTO dossiers (slug, title, summary, cover_url, article_slugs_json) VALUES (?, ?, ?, ?, ?)');
    for (const d of dossiers) insD.run(...d);
  }
}
