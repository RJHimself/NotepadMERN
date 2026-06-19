import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../services/db.js';
import { requireAuth, signTokenFor } from '../middleware/auth.js';

const router = Router();

function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body || {};
    if (!username || username.trim().length < 2)
      return res.status(400).json({ error: 'Username must be at least 2 characters' });
    if (!isValidEmail(email))
      return res.status(400).json({ error: 'A valid email is required' });
    if (!password || password.length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const existing = await db().findUserByEmail(email);
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await db().createUser({ username: username.trim(), email, password: hashed });
    const token = signTokenFor(user);
    res.status(201).json({ token, user });
  } catch (err) {
    console.error('[auth] register failed:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!isValidEmail(email) || !password)
      return res.status(400).json({ error: 'Email and password are required' });

    const user = await db().findUserByEmail(email);
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });

    const ok = await db().verifyPassword(user, password);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const token = signTokenFor(user);
    res.json({ token, user });
  } catch (err) {
    console.error('[auth] login failed:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
