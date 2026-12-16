import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { requireAuth, signToken } from '../middleware/auth.js';
import { HttpError } from '../middleware/errors.js';
import { User } from '../models/User.js';
import { str } from '../utils/parse.js';

// Dipakai saat username tidak ditemukan supaya waktu respons tetap sama.
const DUMMY_HASH = bcrypt.hashSync('tidak-dipakai', 10);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.' },
});

export const authRouter = Router();

authRouter.post('/login', loginLimiter, async (req, res) => {
  const username = str(req.body?.username).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const user = username ? await User.findOne({ username }) : null;
  const match = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !match) throw new HttpError(401, 'Username atau password salah.');
  res.json({ token: signToken(user), user: { username: user.username, name: user.name } });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id).lean();
  if (!user) throw new HttpError(401, 'Sesi tidak valid. Silakan login kembali.');
  res.json({ user: { username: user.username, name: user.name } });
});
