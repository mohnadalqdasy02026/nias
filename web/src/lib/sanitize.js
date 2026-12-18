import DOMPurify from 'dompurify';

// Sanitize any HTML that comes from the database before rendering it with
// dangerouslySetInnerHTML. Admin-entered rich text can carry stored XSS, so
// every raw-HTML render must pass through here.
export function sanitizeHtml(html = '') {
  return DOMPurify.sanitize(String(html ?? ''), { USE_PROFILES: { html: true } });
}
