import fs from 'node:fs/promises';
import path from 'node:path';
import { pool } from '../config/db.js';

const SITE = 'المعهد الوطني للعلوم الإدارية';
const BASE = (process.env.PUBLIC_BASE_URL || 'https://nias-academy.onrender.com').replace(/\/$/, '');
const DEFAULT_IMAGE = `${BASE}/uploads/design/site/main_1787497216_201.jpg`;
const DEFAULT_DESC = 'المعهد الوطني للعلوم الإدارية في الجمهورية اليمنية — برامج أكاديمية ودورات تدريبية متطورة لبناء القدرات الإدارية وإعداد الكوادر.';

// Static per-route meta (exact path match). Keeps shared links meaningful even
// for SPA routes that crawlers cannot render client-side.
const STATIC = {
  '/': { title: SITE, desc: DEFAULT_DESC },
  '/about': { title: 'عن المعهد', desc: 'تعرف على المعهد الوطني للعلوم الإدارية: رؤيته ورسالتَه وقيمه وتوجهاته الإستراتيجية ومسيرته في بناء القدرات الإدارية.' },
  '/dean': { title: 'كلمة عميد المعهد', desc: 'كلمة عميد المعهد الوطني للعلوم الإدارية.' },
  '/structure': { title: 'الهيكل التنظيمي', desc: 'الهيكل التنظيمي للمعهد الوطني للعلوم الإدارية.' },
  '/programs': { title: 'البرامج الأكاديمية', desc: 'برامج البكالوريوس والماجستير والدبلوم المتوسط في المعهد الوطني للعلوم الإدارية.' },
  '/apply': { title: 'التسجيل والقبول', desc: 'خطوات التسجيل والقبول الأكاديمي والتدريبي في المعهد الوطني للعلوم الإدارية.' },
  '/news': { title: 'الأخبار والفعاليات', desc: 'آخر أخبار وفعاليات وأنشطة المعهد الوطني للعلوم الإدارية.' },
  '/training': { title: 'التدريب', desc: 'الدورات والبرامج التدريبية التي يقدمها المعهد الوطني للعلوم الإدارية.' },
  '/gallery': { title: 'معرض الصور', desc: 'ألبومات وصور أنشطة وفعاليات المعهد الوطني للعلوم الإدارية.' },
  '/journal': { title: 'المجلة العلمية', desc: 'المجلة العلمية للمعهد الوطني للعلوم الإدارية.' },
  '/faculty': { title: 'أعضاء هيئة التدريس', desc: 'أعضاء هيئة التدريس والقيادات الأكاديمية في المعهد الوطني للعلوم الإدارية.' },
  '/colleges': { title: 'الكليات والمراكز والأقسام', desc: 'كليات ومراكز وأقسام المعهد الوطني للعلوم الإدارية.' },
  '/branches': { title: 'فروع المعهد', desc: 'فروع المعهد الوطني للعلوم الإدارية في محافظات الجمهورية اليمنية.' },
  '/downloads': { title: 'المكتبة والموارد', desc: 'النماذج واللوائح والأدلة القابلة للتحميل من المعهد الوطني للعلوم الإدارية.' },
  '/contact': { title: 'تواصل معنا', desc: 'قنوات التواصل الرسمية مع المعهد الوطني للعلوم الإدارية.' },
  '/terms': { title: 'الشروط والأحكام', desc: 'شروط وأحكام استخدام موقع المعهد الوطني للعلوم الإدارية.' },
  '/privacy': { title: 'سياسة الخصوصية', desc: 'سياسة الخصوصية وحماية البيانات في موقع المعهد الوطني للعلوم الإدارية.' },
  '/faq': { title: 'الأسئلة الشائعة', desc: 'إجابات عن الأسئلة الشائعة حول المعهد الوطني للعلوم الإدارية.' },
  '/conferences': { title: 'المؤتمرات العلمية', desc: 'المؤتمرات والندوات العلمية للمعهد الوطني للعلوم الإدارية.' },
  '/trustees': { title: 'مجلس أمناء المعهد', desc: 'أعضاء مجلس أمناء المعهد الوطني للعلوم الإدارية.' },
};

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const absUrl = (u) => {
  if (!u) return DEFAULT_IMAGE;
  if (/^https?:\/\//i.test(u)) return u;
  return `${BASE}${u.startsWith('/') ? '' : '/'}${u}`;
};

const clean = (s, max = 200) => {
  const t = String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

async function lookup(pathname) {
  const mNews = pathname.match(/^\/news\/(\d+)$/);
  if (mNews) {
    const r = await pool.query('SELECT title_ar, summary_ar, cover_image FROM news WHERE id = $1 AND status = $2 LIMIT 1', [mNews[1], 'published']);
    const n = r.rows[0];
    if (n) return { title: clean(n.title_ar, 90), desc: clean(n.summary_ar, 200) || DEFAULT_DESC, image: absUrl(n.cover_image) };
  }
  const mProgram = pathname.match(/^\/programs\/(\d+)$/);
  if (mProgram) {
    const r = await pool.query('SELECT name_ar, description, image_url FROM academic_programs WHERE id = $1 LIMIT 1', [mProgram[1]]);
    const p = r.rows[0];
    if (p) return { title: clean(p.name_ar, 90), desc: clean(p.description, 200) || DEFAULT_DESC, image: absUrl(p.image_url) };
  }
  const mCollege = pathname.match(/^\/colleges\/(\d+)$/);
  if (mCollege) {
    const r = await pool.query('SELECT name_ar, about, image FROM colleges WHERE id = $1 LIMIT 1', [mCollege[1]]);
    const c = r.rows[0];
    if (c) return { title: clean(c.name_ar, 90), desc: clean(c.about, 200) || DEFAULT_DESC, image: absUrl(c.image) };
  }
  const mDept = pathname.match(/^\/departments\/(\d+)$/);
  if (mDept) {
    const r = await pool.query('SELECT name_ar, description, image FROM departments WHERE id = $1 LIMIT 1', [mDept[1]]);
    const d = r.rows[0];
    if (d) return { title: clean(d.name_ar, 90), desc: clean(d.description, 200) || DEFAULT_DESC, image: absUrl(d.image) };
  }
  const mBranch = pathname.match(/^\/branches\/([a-z0-9-]+)$/);
  if (mBranch) {
    const r = await pool.query('SELECT name_ar, address, image_url FROM institute_branches WHERE slug = $1 LIMIT 1', [mBranch[1]]);
    const b = r.rows[0];
    if (b) return { title: `فرع ${clean(b.name_ar, 80)}`, desc: clean(b.address, 200) || DEFAULT_DESC, image: absUrl(b.image_url) };
  }
  const mTraining = pathname.match(/^\/training\/(\d+)$/);
  if (mTraining) {
    const r = await pool.query('SELECT title, description FROM training_courses WHERE id = $1 LIMIT 1', [mTraining[1]]);
    const t = r.rows[0];
    if (t) return { title: clean(t.title, 90), desc: clean(t.description, 200) || DEFAULT_DESC };
  }
  return null;
}

const replaceTag = (html, pattern, replacement) => (pattern.test(html) ? html.replace(pattern, replacement) : html);

export function injectOg(html, { title, desc, image, url }) {
  const fullTitle = title && title !== SITE ? `${title} | ${SITE}` : SITE;
  const safeTitle = esc(fullTitle);
  const safeDesc = esc(desc || DEFAULT_DESC);
  const safeImage = esc(image || DEFAULT_IMAGE);
  const safeUrl = esc(url || `${BASE}/`);
  let out = html;
  out = out.replace(/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`);
  out = replaceTag(out, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${safeDesc}" />`);
  out = replaceTag(out, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${safeUrl}" />`);
  out = replaceTag(out, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${safeTitle}" />`);
  out = replaceTag(out, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${safeDesc}" />`);
  out = replaceTag(out, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${safeUrl}" />`);
  out = replaceTag(out, /<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${safeImage}" />`);
  out = replaceTag(out, /<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${safeTitle}" />`);
  out = replaceTag(out, /<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${safeDesc}" />`);
  out = replaceTag(out, /<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${safeImage}" />`);
  return out;
}

let cachedTemplate = null;
let cachedMtime = 0;

async function loadTemplate(webDist) {
  const file = path.join(webDist, 'index.html');
  try {
    const st = await fs.stat(file);
    const m = st.mtimeMs;
    if (cachedTemplate && m === cachedMtime) return cachedTemplate;
    cachedTemplate = await fs.readFile(file, 'utf8');
    cachedMtime = m;
    return cachedTemplate;
  } catch {
    return cachedTemplate;
  }
}

export async function renderIndexHtml(req, res, webDist) {
  const template = await loadTemplate(webDist);
  if (!template) return res.status(404).end();

  const pathname = (req.path || '/').replace(/\/+$/, '') || '/';
  const url = `${BASE}${pathname}`;

  try {
    let meta = STATIC[pathname] || null;
    if (!meta) meta = await lookup(pathname);
    if (!meta) meta = { title: SITE, desc: DEFAULT_DESC };
    const html = injectOg(template, { ...meta, url, image: meta.image || DEFAULT_IMAGE });
    res.setHeader('Content-Type', 'text/html; charset=UTF-8');
    res.setHeader('Cache-Control', 'no-cache');
    return res.send(html);
  } catch {
    // Never break page delivery because of meta injection.
    res.setHeader('Content-Type', 'text/html; charset=UTF-8');
    return res.send(template);
  }
}
