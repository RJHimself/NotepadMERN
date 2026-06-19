import request from 'supertest';
import { getTestApp, initTestApp, uniqueId } from './helpers/setup.js';

beforeAll(initTestApp);

async function registerAndGetToken() {
  const id = uniqueId('notes');
  const res = await request(getTestApp())
    .post('/api/auth/register')
    .send({
      username: `notes-user-${id}`,
      email: `${id}@example.com`,
      password: 'secret12',
    });
  return res.body.token;
}

describe('GET /api/notes', () => {
  it('returns 401 without an Authorization header', async () => {
    const res = await request(getTestApp()).get('/api/notes');

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/authentication required/i);
  });

  it('returns paginated notes for an authenticated user', async () => {
    const token = await registerAndGetToken();

    const res = await request(getTestApp())
      .get('/api/notes?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.notes)).toBe(true);
    expect(res.body.pagination).toMatchObject({
      page: 1,
      limit: 10,
      total: expect.any(Number),
      totalPages: expect.any(Number),
    });
  });

  it('respects page and limit query parameters', async () => {
    const token = await registerAndGetToken();

    for (let i = 0; i < 3; i += 1) {
      await request(getTestApp())
        .post('/api/notes')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: `Note ${i}`, content: `Body ${i}` });
    }

    const page1 = await request(getTestApp())
      .get('/api/notes?page=1&limit=2')
      .set('Authorization', `Bearer ${token}`);

    expect(page1.status).toBe(200);
    expect(page1.body.notes).toHaveLength(2);
    expect(page1.body.pagination).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2 });

    const page2 = await request(getTestApp())
      .get('/api/notes?page=2&limit=2')
      .set('Authorization', `Bearer ${token}`);

    expect(page2.status).toBe(200);
    expect(page2.body.notes).toHaveLength(1);
    expect(page2.body.pagination.page).toBe(2);
  });
});

describe('POST /api/notes', () => {
  it('rejects oversized title payloads before saving', async () => {
    const token = await registerAndGetToken();

    const res = await request(getTestApp())
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'x'.repeat(201), content: 'hello' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/title/i);
  });

  it('rejects invalid hex color values', async () => {
    const token = await registerAndGetToken();

    const res = await request(getTestApp())
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Color test', content: 'body', color: 'not-a-color' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/color/i);
  });

  it('creates a note for an authenticated user', async () => {
    const token = await registerAndGetToken();

    const res = await request(getTestApp())
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Test note', content: 'Test content', color: '#ffffff' });

    expect(res.status).toBe(201);
    expect(res.body.note.title).toBe('Test note');
    expect(res.body.note.content).toBe('Test content');
  });
});
