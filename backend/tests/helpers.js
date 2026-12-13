import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();
export const api = () => request(app);

let counter = 0;

/** Registers a new user and returns { user, token, cookie, auth } for use in tests. */
export async function registerUser(overrides = {}) {
  counter += 1;
  const body = {
    name: `User ${counter}`,
    email: `user${counter}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const res = await api().post('/api/v1/auth/register').send(body).expect(201);
  const cookie = res.headers['set-cookie'];
  return {
    user: res.body.user,
    token: res.body.accessToken,
    cookie,
    password: body.password,
    auth: { Authorization: `Bearer ${res.body.accessToken}` },
  };
}

export async function createContact(auth, data = {}) {
  const res = await api()
    .post('/api/v1/contacts')
    .set(auth)
    .send({ firstName: 'Test', ...data })
    .expect(201);
  return res.body;
}
