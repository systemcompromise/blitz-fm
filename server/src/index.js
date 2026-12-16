import { createApp } from './app.js';
import { connectDb } from './db.js';
import { env } from './env.js';

try {
  const connection = await connectDb();
  console.log(`[db] terhubung ke database "${connection.name}"`);
} catch (err) {
  console.error(`[db] gagal terhubung: ${err.message}`);
  console.error('Periksa DATABASE_URI di server/.env dan daftar IP (Network Access) di MongoDB Atlas.');
  process.exit(1);
}

createApp().listen(env.port, (error) => {
  if (error) {
    console.error(`[server] gagal berjalan di port ${env.port}: ${error.message}`);
    process.exit(1);
  }
  console.log(`[server] API berjalan di http://localhost:${env.port}`);
});
