import { describe, expect, it } from 'vitest';
import { api, registerUser } from './helpers.js';

const getCookie = (res) => (res.headers['set-cookie'] ?? []).find((c) => c.startsWith('rt='));

describe('POST /auth/register', () => {
  it('creates the account and logs the user in straight away', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .send({
        name: 'Asha',
        email: 'ASHA@Example.com',
        password: 'password123',
      })
      .expect(201);

    expect(res.body.user).toMatchObject({
      name: 'Asha',
      email: 'asha@example.com',
    });
    expect(res.body.accessToken).toBeTypeOf('string');

    const cookie = getCookie(res);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
  });

  it('never returns the password hash', async () => {
    const { user } = await registerUser();
    expect(user).not.toHaveProperty('passwordHash');
    expect(user).not.toHaveProperty('password');
  });

  it('rejects a duplicate email with 409', async () => {
    await registerUser({ email: 'dup@example.com' });
    const res = await api()
      .post('/api/v1/auth/register')
      .send({
        name: 'Again',
        email: 'dup@example.com',
        password: 'password123',
      })
      .expect(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('explains every invalid field', async () => {
    const res = await api()
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: 'short' })
      .expect(400);
    const fields = res.body.error.details.map((d) => d.field).sort();
    expect(fields).toEqual(['email', 'name', 'password']);
  });

  it('returns 400 for malformed JSON instead of crashing', async () => {
    await api()
      .post('/api/v1/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name": ')
      .expect(400);
  });
});

describe('POST /auth/login', () => {
  it('logs in with the right password', async () => {
    const { user, password } = await registerUser();
    const res = await api()
      .post('/api/v1/auth/login')
      .send({ email: user.email, password })
      .expect(200);
    expect(res.body.user.id).toBe(user.id);
    expect(getCookie(res)).toBeDefined();
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const { user } = await registerUser();
    const wrongPassword = await api()
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'wrong-password' })
      .expect(401);
    const unknownEmail = await api()
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever123' })
      .expect(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });
});

describe('protected routes', () => {
  it('reject requests without a token', async () => {
    await api().get('/api/v1/auth/me').expect(401);
  });

  it('reject a forged token', async () => {
    await api().get('/api/v1/auth/me').set('Authorization', 'Bearer not.a.real.token').expect(401);
  });

  it('return the current user with a valid token', async () => {
    const { user, auth } = await registerUser();
    const res = await api().get('/api/v1/auth/me').set(auth).expect(200);
    expect(res.body.user.id).toBe(user.id);
  });
});

describe('refresh tokens', () => {
  it('can be used once to get a new session (rotation)', async () => {
    const { cookie } = await registerUser();

    const first = await api().post('/api/v1/auth/refresh').set('Cookie', cookie).expect(200);
    expect(first.body.accessToken).toBeTypeOf('string');

    // The old cookie has been used up and must not work again.
    await api().post('/api/v1/auth/refresh').set('Cookie', cookie).expect(401);

    // The new cookie works.
    await api().post('/api/v1/auth/refresh').set('Cookie', getCookie(first)).expect(200);
  });

  it('stop working after logout', async () => {
    const { cookie } = await registerUser();
    await api().post('/api/v1/auth/logout').set('Cookie', cookie).expect(204);
    await api().post('/api/v1/auth/refresh').set('Cookie', cookie).expect(401);
  });

  it('fail without a cookie', async () => {
    await api().post('/api/v1/auth/refresh').expect(401);
  });
});

describe('account settings', () => {
  it('updates the display name', async () => {
    const { auth } = await registerUser();
    const res = await api()
      .patch('/api/v1/auth/me')
      .set(auth)
      .send({ name: 'New Name' })
      .expect(200);
    expect(res.body.user.name).toBe('New Name');
  });

  it('changes the password and ends all other sessions', async () => {
    const { user, auth, cookie, password } = await registerUser();

    await api()
      .post('/api/v1/auth/change-password')
      .set(auth)
      .send({ currentPassword: 'wrong-one', newPassword: 'brand-new-pass' })
      .expect(400);

    await api()
      .post('/api/v1/auth/change-password')
      .set(auth)
      .send({ currentPassword: password, newPassword: 'brand-new-pass' })
      .expect(200);

    await api().post('/api/v1/auth/refresh').set('Cookie', cookie).expect(401); // old session gone
    await api().post('/api/v1/auth/login').send({ email: user.email, password }).expect(401);
    await api()
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'brand-new-pass' })
      .expect(200);
  });
});
