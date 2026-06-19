import 'dotenv/config';
import { createApp } from './app.js';
import { initDatabase } from './services/db.js';

const app = createApp();
const PORT = process.env.PORT || 5000;

async function start() {
  await initDatabase();
  app.listen(PORT, () => {
    console.log(`[server] Keep clone API listening on :${PORT}`);
  });
}

start().catch((err) => {
  console.error('[server] failed to start:', err);
  process.exit(1);
});
