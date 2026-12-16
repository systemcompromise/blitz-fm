import jwt from 'jsonwebtoken';
import { env } from '../env.js';

export function signToken(user) {
  return jwt.sign({ sub: String(user._id), username: user.username }, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn,
  });
}

export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme === 'Bearer' && token) {
    try {
      const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
      req.user = { id: payload.sub, username: payload.username };
      return next();
    } catch {
      // token tidak valid / kedaluwarsa
    }
  }
  return res.status(401).json({ message: 'Sesi tidak valid. Silakan login kembali.' });
}
