import { describe, expect, it } from 'vitest';
import { api, createContact, registerUser } from './helpers.js';

const URL = '/api/v1/tags';

describe('tags', () => {
  it('creates, lists (with contact counts), renames and deletes', async () => {
    const { auth } = await registerUser();
    const work = (
      await api().post(URL).set(auth).send({ name: 'Work', color: '#ff0000' }).expect(201)
    ).body;
    await api().post(URL).set(auth).send({ name: 'family' }).expect(201);
    await createContact(auth, { tags: [work.id] });
    await createContact(auth, { tags: [work.id] });

    let list = (await api().get(URL).set(auth).expect(200)).body;
    expect(list.map((t) => [t.name, t.contactCount])).toEqual([
      ['family', 0],
      ['Work', 2],
    ]);

    const renamed = await api()
      .patch(`${URL}/${work.id}`)
      .set(auth)
      .send({ name: 'Office' })
      .expect(200);
    expect(renamed.body).toMatchObject({ name: 'Office', color: '#ff0000' });

    await api().delete(`${URL}/${work.id}`).set(auth).expect(204);
    list = (await api().get(URL).set(auth).expect(200)).body;
    expect(list.map((t) => t.name)).toEqual(['family']);
  });

  it('removes a deleted tag from all contacts', async () => {
    const { auth } = await registerUser();
    const tag = (await api().post(URL).set(auth).send({ name: 'Gym' })).body;
    const contact = await createContact(auth, { tags: [tag.id] });
    await api().delete(`${URL}/${tag.id}`).set(auth).expect(204);
    const res = await api().get(`/api/v1/contacts/${contact.id}`).set(auth).expect(200);
    expect(res.body.tags).toEqual([]);
  });

  it('rejects duplicate names, ignoring case', async () => {
    const { auth } = await registerUser();
    await api().post(URL).set(auth).send({ name: 'Work' }).expect(201);
    await api().post(URL).set(auth).send({ name: 'work' }).expect(409);
  });

  it('are private to each user', async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    const tag = (await api().post(URL).set(alice.auth).send({ name: 'Secret' })).body;
    expect((await api().get(URL).set(bob.auth)).body).toEqual([]);
    await api().patch(`${URL}/${tag.id}`).set(bob.auth).send({ name: 'X' }).expect(404);
    await api().delete(`${URL}/${tag.id}`).set(bob.auth).expect(404);
    // Two users may both have a tag with the same name.
    await api().post(URL).set(bob.auth).send({ name: 'Secret' }).expect(201);
  });

  it('validates the colour', async () => {
    const { auth } = await registerUser();
    await api().post(URL).set(auth).send({ name: 'X', color: 'red' }).expect(400);
  });
});
