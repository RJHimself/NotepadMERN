import { createApp } from '../../app.js';
import { initDatabase } from '../../services/db.js';

let app;

export async function initTestApp() {
  process.env.USE_MOCK_DB = 'true';
  process.env.JWT_SECRET = 'test-jwt-secret';
  await initDatabase();
  app = createApp();
  return app;
}

export function getTestApp() {
  if (!app) throw new Error('Test app not initialized — call initTestApp() in beforeAll');
  return app;
}

export function uniqueId(prefix = 'user') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
