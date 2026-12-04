import app from '../server/src/app.js';
import { ensureSchema } from '../server/src/config/db.js';

let schemaReadyPromise = null;

export default async function handler(req, res) {
  if (!schemaReadyPromise) {
    schemaReadyPromise = ensureSchema().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
  return app(req, res);
}
