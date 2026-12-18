import { sanitizeHtml } from './sanitize.js';

// Render stored page content. The admin editor stores HTML; this normalizes
// stray markdown artifacts (e.g. literal **bold**) into formatted HTML, then
// sanitizes the result because every caller renders it as raw HTML.
export function renderRichText(html = '') {
  return sanitizeHtml(
    String(html)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/__([^_]+)__/g, '<strong>$1</strong>'),
  );
}
