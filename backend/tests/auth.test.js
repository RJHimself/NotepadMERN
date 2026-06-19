import request from 'supertest';
import { getTestApp, initTestApp, uniqueId } from './helpers/setup.js';

beforeAll(initTestApp);

describe('POST /api/auth/register', () => {
  it('rejects a username shorter than 2 characters', async () => {
    const res = await request(getTestApp())
      .post('/api/auth/register')
      .send({ username: 'a', email: 'short@example.com', password: 'secret12' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/username/i);
  });

  it('rejects an invalid email address', async () => {
    const res = await request(getTestApp())
      .post('/api/auth/register')
      .send({ username: 'validuser', email: 'not-an-email', password: 'secret12' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/email/i);
  });

  it('rejects a password shorter than 6 characters', async () => {
    const res = await request(getTestApp())
      .post('/api/auth/register')
      .send({ username: 'validuser', email: 'pw@example.com', password: '12345' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/password/i);
  });

  it('creates a user and returns a JWT', async () => {
    const id = uniqueId();
    const payload = {
      username: `tester-${id}`,
      email: `${id}@example.com`,
      password: 'secret12',
    };

    const res = await request(getTestApp()).post('/api/auth/register').send(payload);

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(payload.email.toLowerCase());
    expect(res.body.user).not.toHaveProperty('password');
  });
});

describe('POST /api/auth/login', () => {
  it('returns 401 for unknown email', async () => {
    const res = await request(getTestApp())
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid credentials/i);
  });

  it('returns 401 when the password is wrong', async () => {
    const id = uniqueId();
    const payload = {
      username: `tester-${id}`,
      email: `${id}@example.com`,
      password: 'correctpass',
    };

    await request(getTestApp()).post('/api/auth/register').send(payload);

    const res = await request(getTestApp())
      .post('/api/auth/login')
      .send({ email: payload.email, password: 'wrongpass' });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid credentials/i);
  });

  it('returns 400 when email or password is missing', async () => {
    const res = await request(getTestApp())
      .post('/api/auth/login')
      .send({ email: 'incomplete@example.com' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/email and password/i);
  });

  it('succeeds with bcrypt-verified credentials after registration', async () => {
    const id = uniqueId();
    const payload = {
      username: `tester-${id}`,
      email: `${id}@example.com`,
      password: 'secret12',
    };

    await request(getTestApp()).post('/api/auth/register').send(payload);

    const res = await request(getTestApp())
      .post('/api/auth/login')
      .send({ email: payload.email, password: payload.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(payload.email.toLowerCase());
  });

  it('authenticates the seeded demo user via bcrypt (no auth bypass)', async () => {
    const res = await request(getTestApp())
      .post('/api/auth/login')
      .send({ email: 'demo@keep.local', password: 'demo1234' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('demo@keep.local');
  });
});
