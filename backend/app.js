import express from 'express';
import cors from 'cors';
import { isMockMode } from './services/db.js';
import authRoutes from './routes/auth.js';
import noteRoutes from './routes/notes.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: (process.env.CLIENT_ORIGIN || '*').split(','),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mock: isMockMode(), time: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/notes', noteRoutes);

  app.use((req, res) => {
    res.status(404).json({ error: `Not found: ${req.method} ${req.path}` });
  });

  app.use((err, _req, res, _next) => {
    console.error('[server] unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
