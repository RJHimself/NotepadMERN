import jwt from 'jsonwebtoken';
import { db } from '../services/db.js';

const SECRET = process.env.JWT_SECRET || 'keep_clone_super_secret_change_me_in_production';

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    const payload = jwt.verify(token, SECRET);
    const user = await db().findUserById(payload.sub);
    if (!user) return res.status(401).json({ error: 'User not found' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function signTokenFor(user) {
  return jwt.sign({ sub: user.id, email: user.email }, SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}
