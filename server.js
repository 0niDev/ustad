import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import { config } from './config/env.js';
import { apiRoutes } from './routes/api.js';
import { notFound, errorHandler } from './lib/respond.js';

const root = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ api = apiRoutes } = {}) {
  const app = express();
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          // Inline style attributes are used for progress widths and small spacing.
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: config.isDev ? null : [],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(express.json({ limit: '64kb' }));

  // Code Quest runs learner code in a Worker; only that folder may use eval.
  app.use('/sandbox', (req, res, next) => {
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self' 'unsafe-eval'");
    next();
  });

  app.use('/api', api);
  app.use(
    express.static(path.join(root, 'public'), {
      maxAge: config.isDev ? 0 : '1h',
      etag: true,
    }),
  );

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const app = createApp();
  const server = app.listen(config.port, () => {
    const mode = config.demoMode ? 'demo data (Gemini not wired yet)' : `Gemini ${config.geminiModel}`;
    console.log(`[ustad] listening on http://localhost:${config.port} — ${mode}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(
        `[ustad] port ${config.port} is already in use. Set PORT in .env to a free port (for example 3100) and restart.`,
      );
      process.exit(1);
    }
    throw err;
  });
}
