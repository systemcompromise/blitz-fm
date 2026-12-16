import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './env.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler, notFoundApi } from './middleware/errors.js';
import { authRouter } from './routes/auth.js';
import { dashboardRouter } from './routes/dashboard.js';
import { formsRouter } from './routes/forms.js';
import { publicRouter } from './routes/public.js';
import { sparepartRouter } from './routes/sparepart.js';
import { unitsRouter } from './routes/units.js';

const CLIENT_DIST = fileURLToPath(new URL('../../client/dist', import.meta.url));

export function createApp() {
  const app = express();
  app.set('trust proxy', env.trustProxy);

  app.use(
    helmet({
      // Tanpa "upgrade-insecure-requests" agar bisa diakses lewat HTTP di jaringan lokal.
      // "blob:" untuk pratinjau foto di browser.
      contentSecurityPolicy: { directives: { upgradeInsecureRequests: null, imgSrc: ["'self'", 'data:', 'blob:'] } },
    }),
  );
  app.use('/api', cors({ origin: env.corsOrigins, exposedHeaders: ['Content-Disposition'] }));
  app.use(express.json({ limit: '1mb' }));

  // Yang terbuka hanya /api/auth/login dan /api/public (form pihak luar); sisanya wajib token.
  app.use('/api/auth', authRouter);
  app.use('/api/public', publicRouter);
  app.use('/api', requireAuth);
  app.use('/api/units', unitsRouter);
  app.use('/api/forms', formsRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/sparepart', sparepartRouter);
  app.use('/api', notFoundApi);

  // Mode produksi: layani hasil `npm run build` dari satu port.
  if (existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.get('/{*path}', (req, res) => res.sendFile('index.html', { root: CLIENT_DIST }));
  }

  app.use(errorHandler);
  return app;
}
