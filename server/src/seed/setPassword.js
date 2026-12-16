// npm run set-password -- <username> <password-baru>
import bcrypt from 'bcryptjs';
import { connectDb, disconnectDb } from '../db.js';
import { User } from '../models/User.js';

const [username, password] = process.argv.slice(2);
if (!username || !password || password.length < 8) {
  console.error('Pemakaian: npm run set-password -- <username> <password-baru-minimal-8-karakter>');
  process.exit(1);
}

await connectDb();
try {
  await User.updateOne(
    { username: username.toLowerCase() },
    { $set: { passwordHash: await bcrypt.hash(password, 12) }, $setOnInsert: { name: username } },
    { upsert: true },
  );
  console.log(`Password user "${username.toLowerCase()}" disimpan.`);
} finally {
  await disconnectDb();
}
