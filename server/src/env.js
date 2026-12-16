import { fileURLToPath } from 'node:url';

try {
  process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)));
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

function required(name) {
  const value = process.env[name]?.trim();
  if (!value || value.includes('<')) {
    console.error(`\n[konfigurasi] ${name} belum diisi. Salin server/.env.example menjadi server/.env lalu isi nilainya.\n`);
    process.exit(1);
  }
  return value;
}

export const env = {
  databaseUri: required('DATABASE_URI'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  port: Number(process.env.PORT) || 4000,
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
};

if (env.jwtSecret.length < 32) {
  console.warn('[konfigurasi] JWT_SECRET kurang dari 32 karakter. Gunakan string acak yang lebih panjang.');
}
