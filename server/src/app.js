import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createRequestLogger } from './utils/logger.js';
import apiRoutes from './routes/index.js';
import { tilesRouter } from './routes/tiles.js';
import { renderIndexHtml } from './utils/ogMeta.js';

export const app = express();

// Production traffic passes through two proxies (Cloudflare in front of
// Render), so the client IP is two hops away; trusting only one hop made
// every request share the proxy's IP (breaking per-IP rate limits).
if (env.TRUST_PROXY) app.set('trust proxy', 2);
app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        // Map tiles for the branch location picker (Leaflet): keyless
        // providers only (Wikimedia OSM, Esri street map, OpenTopoMap) —
        // CARTO was removed because its free tiles now render an
        // "API KEY REQUIRED" watermark image. Helmet keeps every other
        // default directive and only overrides img-src here (its default
        // is 'self' data: which blocks all external map imagery).
        imgSrc: [
          "'self'",
          'data:',
          'https://maps.wikimedia.org',
          'https://server.arcgisonline.com',
          'https://*.tile.opentopomap.org',
        ],
      },
    },
  }),
);
app.use(cors({ origin: env.CORS_ORIGINS, credentials: true }));
// Rate-limit before parsing bodies so oversized payloads are rejected cheaply.
app.use('/api', apiLimiter);
app.use(express.json({ limit: '16mb' }));
app.use(createRequestLogger());

app.use('/uploads', (_req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  );
  next();
});
// Uploaded images rarely change under the same name: cache them for a week.
const uploadCache = { setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=604800') };
app.use('/uploads/design', express.static(path.resolve(process.cwd(), 'web/dist/uploads/design'), { fallthrough: true, ...uploadCache }));
app.use('/uploads/design', express.static(path.resolve(process.cwd(), 'web/public/uploads/design'), { fallthrough: true, ...uploadCache }));
app.use('/uploads', express.static(path.resolve(process.cwd(), env.UPLOAD_DIR), { fallthrough: true, ...uploadCache }));
app.get('/uploads/:file', async (req, res, next) => {
  try {
    const row = await pool.query(
      'SELECT file_type, data FROM media_library WHERE file_path = $1 AND data IS NOT NULL LIMIT 1',
      [req.params.file],
    );
    const hit = row.rows[0];
    if (!hit) return next();
    res.setHeader('Content-Type', hit.file_type);
    res.setHeader('Content-Length', hit.data.length);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.end(hit.data);
  } catch (err) {
    next(err);
  }
});

app.use('/api/v1', apiRoutes);

// Map-tile proxy for the admin branch picker: tiles served from our own
// origin so no network/extension can intercept external map images.
app.use('/tiles', apiLimiter, tilesRouter);

app.get('/healthz', (_req, res) => {
  res.json({ status: 'ok', service: 'nias-api', time: new Date().toISOString() });
});

const webDist = path.resolve(process.cwd(), 'web/dist');
// Built assets are content-hashed: cache them forever. index.html itself is
// served below with no-cache, so new deploys are picked up immediately.
app.use(
  express.static(webDist, {
    setHeaders: (res, filePath) => {
      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    },
  }),
);
// A missing hashed asset must be a real 404 (it used to fall through to the
// SPA fallback and be served index.html as 200, causing blank pages and
// MIME errors).
app.get(/^\/assets\/.*/, (_req, res) => res.status(404).type('text/plain').send('Not found'));
// Serve index.html with per-route OG/meta injection so shared links (WhatsApp,
// Facebook, X, Telegram...) show the correct title/description/image instead of
// the generic homepage preview. Falls back to the plain template on any error.
app.get(/^\/(?!api|uploads|healthz|tiles|assets).*/, (req, res, next) => {
  renderIndexHtml(req, res, webDist).catch(next);
});

app.use(notFoundHandler);
app.use(errorHandler);