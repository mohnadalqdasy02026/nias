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

if (env.TRUST_PROXY) app.set('trust proxy', 1);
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
app.use(express.json({ limit: '16mb' }));
app.use(createRequestLogger());
app.use('/api', apiLimiter);

app.use('/uploads', (_req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  );
  next();
});
app.use('/uploads/design', express.static(path.resolve(process.cwd(), 'web/dist/uploads/design'), { fallthrough: true }));
app.use('/uploads/design', express.static(path.resolve(process.cwd(), 'web/public/uploads/design'), { fallthrough: true }));
app.use('/uploads', express.static(path.resolve(process.cwd(), env.UPLOAD_DIR), { fallthrough: true }));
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
app.use('/tiles', tilesRouter);

app.get('/healthz', (_req, res) => {
  res.json({ status: 'ok', service: 'nias-api', time: new Date().toISOString() });
});

const webDist = path.resolve(process.cwd(), 'web/dist');
app.use(express.static(webDist));
// Serve index.html with per-route OG/meta injection so shared links (WhatsApp,
// Facebook, X, Telegram...) show the correct title/description/image instead of
// the generic homepage preview. Falls back to the plain template on any error.
app.get(/^\/(?!api|uploads|healthz|tiles).*/, (req, res, next) => {
  renderIndexHtml(req, res, webDist).catch(next);
});

app.use(notFoundHandler);
app.use(errorHandler);