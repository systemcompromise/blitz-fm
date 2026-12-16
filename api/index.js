import { createApp } from '../server/src/app.js';
import { connectDb } from '../server/src/db.js';

const app = createApp();
let dbReady;

export default async function handler(req, res) {
  try {
    dbReady ??= connectDb();
    await dbReady;
  } catch (err) {
    dbReady = undefined;
    console.error(`[db] gagal terhubung: ${err.message}`);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ message: 'Database tidak terhubung' }));
  }
  return app(req, res);
}
