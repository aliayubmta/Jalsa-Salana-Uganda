import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import publicRoutes from './src/routes/public.ts';
import adminRoutes from './src/routes/admin.ts';
import { ensureDatabaseSeeded } from './src/db/seed.ts';

const PORT = Number(process.env.PORT) || 3000;
const distIndexPath = path.resolve(process.cwd(), 'dist', 'index.html');
const isProduction =
  process.env.NODE_ENV === 'production' ||
  (process.env.NODE_ENV !== 'development' && fs.existsSync(distIndexPath));

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Basic security headers (compatible with AI Studio iFrame preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  // SEO endpoints
  app.get('/robots.txt', (req, res) => {
    const base = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain');
    res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${base}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const paths = [
      '/',
      '/about',
      '/programme',
      '/speakers',
      '/registration',
      '/venue',
      '/live',
      '/gallery',
      '/news',
      '/volunteer',
      '/contact',
    ];
    const urls = paths
      .map(
        (p) =>
          `  <url>\n    <loc>${base}${p}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${p === '/' ? '1.0' : '0.8'}</priority>\n  </url>`
      )
      .join('\n');
    res.type('application/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  });

  // API routes
  app.use('/api/public', publicRoutes);
  app.use('/api', adminRoutes);

  if (!isProduction) {
    const publicDir = path.resolve(process.cwd(), 'public');
    app.use(express.static(publicDir, { index: false }));
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  // Fallback Express error handler to prevent socket resets on unexpected route errors
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled request error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  const server = http.createServer(app);
  // Keep alive longer than standard reverse proxy pools (60s) to avoid ECONNRESET races
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 30_000;

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Jalsa Salana Uganda server listening on port ${PORT}`);
    ensureDatabaseSeeded().catch((err) => {
      console.error('Background database warm-up error:', err);
    });
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
