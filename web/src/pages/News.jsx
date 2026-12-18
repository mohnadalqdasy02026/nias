import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { branchTitle, isHqBranch } from '../lib/branch.js';
import { sanitizeHtml } from '../lib/sanitize.js';

const typeLabel = {
  news: 'خبر',
  event: 'فعالية',
  activity: 'نشاط',
  course: 'دورة',
};

function BranchTag({ item }) {
  if (!item.branch_name_ar) return null;
  return (
    <Link
      to={`/branches/${item.branch_slug}`}
      className={`news-branch-tag${isHqBranch(item.branch_name_ar) ? ' is-hq' : ''}`}
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" /></svg>
      {branchTitle(item.branch_name_ar)}
    </Link>
  );
}

function NewsCover({ item }) {
  if (item.cover_image) {
    return <img className="news-cover" src={item.cover_image} alt={item.title_ar ?? item.title_en} loading="lazy" />;
  }
  return (
    <div className="news-cover news-cover--placeholder">
      <span className="news-cover-mark">NIAS</span>
      <span className={`news-type-badge news-type--${item.content_type}`}>{typeLabel[item.content_type] ?? 'خبر'}</span>
    </div>
  );
}

export function NewsCard({ item, linkPrefix = '/news' }) {
  const type = typeLabel[item.content_type] ?? 'خبر';
  return (
    <article className="card news-card">
      <NewsCover item={item} />
      <div className="news-body">
        <span className={`news-type-badge news-type--${item.content_type}`}>{type}</span>
        <BranchTag item={item} />
        <h3>{item.title_ar ?? item.title_en}</h3>
        {item.summary_ar && <p>{item.summary_ar}</p>}
        <Link to={`${linkPrefix}/${item.id}`} className="news-link">اقرأ المزيد</Link>
      </div>
    </article>
  );
}

export function NewsList() {
  const [news, setNews] = useState([]);
  const [total, setTotal] = useState(0);
  const perPage = 9;
  const [searchParams, setSearchParams] = useSearchParams();
  // Page lives in the URL (?page=2) so links, reloads and back/forward keep it.
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1);
  const goToPage = (next) => setSearchParams(next > 1 ? { page: next } : {}, { replace: true });

  usePageMeta('الأخبار والفعاليات', 'مستجدات وأنشطة وفعاليات المعهد الوطني للعلوم الإدارية.');

  useEffect(() => {
    api.get(`/public/news?limit=50`).then((all) => {
      setTotal(all.length);
      setNews(all.slice(0, page * perPage));
    }).catch(() => {});
  }, [page]);

  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <section className="section">
      <div className="container">
        <h1 className="section-title">الأخبار والفعاليات</h1>
        <p className="section-subtitle">مستجدات وأنشطة المعهد الوطني للعلوم الإدارية</p>
        <div className="news-grid">
          {news.map((item) => (
            <NewsCard key={item.id} item={item} />
          ))}
          {news.length === 0 && <p className="muted">لا توجد أخبار منشورة.</p>}
        </div>
        {total > perPage && (
          <div className="admin-pagination">
            <button type="button" className="btn btn-sm btn-soft" disabled={page === 1} onClick={() => goToPage(page - 1)}>السابق</button>
            <span>صفحة {page} من {totalPages}</span>
            <button type="button" className="btn btn-sm btn-soft" disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>التالي</button>
          </div>
        )}
      </div>
    </section>
  );
}

export function NewsDetail() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [notFound, setNotFound] = useState(false);

  usePageMeta(
    item ? (item.title_ar ?? item.title_en) : notFound ? 'الخبر غير موجود' : 'خبر',
    item?.summary_ar || item?.summary_en || '',
    { image: item?.cover_image, type: 'article' },
  );

  useEffect(() => {
    api
      .get(`/public/news/${id}`)
      .then(setItem)
      .catch(() => setNotFound(true));
  }, [id]);

  // Missing/deleted news renders the same 404 UI as the site-wide NotFound
  // page (with its own title) instead of a bare line that looks like a
  // soft-404 to search engines.
  if (notFound) {
    return (
      <section className="section notfound-section">
        <div className="container notfound-box">
          <p className="notfound-code" aria-hidden="true">404</p>
          <h1 className="section-title">الخبر غير موجود</h1>
          <p className="muted">عذرًا، الخبر الذي تبحث عنه غير موجود أو تم حذفه.</p>
          <div className="notfound-actions">
            <Link to="/news" className="btn btn-primary">← العودة للأخبار</Link>
            <Link to="/" className="btn btn-outline">العودة إلى الرئيسية</Link>
          </div>
        </div>
      </section>
    );
  }
  if (!item) return <section className="section container"><p>جارٍ التحميل...</p></section>;

  return (
    <section className="section">
      <div className="container page-content">
        <span className={`news-type-badge news-type--${item.content_type}`}>{typeLabel[item.content_type] ?? 'خبر'}</span>
        <BranchTag item={item} />
        <h1 className="section-title">{item.title_ar ?? item.title_en}</h1>
        {item.published_at && <p className="muted meta-date">{new Date(item.published_at).toLocaleDateString('ar-YE')}</p>}
        {item.cover_image && <img className="news-detail-cover" src={item.cover_image} alt={item.title_ar ?? item.title_en} />}
        {item.summary_ar && <p className="lead">{item.summary_ar}</p>}
        {item.body_ar || item.body_en
          ? <div className="news-detail-body" dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.body_ar ?? item.body_en) }} />
          : null}
        <Link to="/news" className="btn btn-outline back-link">← العودة للأخبار</Link>
      </div>
    </section>
  );
}