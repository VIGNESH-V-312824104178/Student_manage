import dotenv from 'dotenv';
import app from './app.js';
import { ensureSchema } from './config/db.js';

dotenv.config();

const PORT = Number(process.env.PORT || 5000);

async function start() {
  try {
    await ensureSchema();
    console.log('Database schema verified.');
  } catch (err) {
    console.warn('Warning: Could not verify database schema on startup:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

start();
