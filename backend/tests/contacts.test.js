import { describe, expect, it } from 'vitest';
import { api, createContact, registerUser } from './helpers.js';

const URL = '/api/v1/contacts';

describe('creating contacts', () => {
  it('only requires a first name', async () => {
    const { auth } = await registerUser();
    const contact = await createContact(auth, { firstName: 'Ravi' });
    expect(contact).toMatchObject({
      firstName: 'Ravi',
      lastName: '',
      phones: [],
      isFavorite: false,
      deletedAt: null,
    });
    expect(contact.id).toBeTypeOf('string');
  });

  it('rejects a contact without a first name', async () => {
    const { auth } = await registerUser();
    const res = await api().post(URL).set(auth).send({ lastName: 'Only' }).expect(400);
    expect(res.body.error.details[0].field).toBe('firstName');
  });

  it('keeps leading zeros and + in phone numbers (stored as text)', async () => {
    const { auth } = await registerUser();
    const contact = await createContact(auth, {
      phones: [{ number: '+91 098765 43210' }],
    });
    expect(contact.phones[0].number).toBe('+91 098765 43210');
  });

  it('stores several labelled phones/emails/addresses and marks exactly one primary', async () => {
    const { auth } = await registerUser();
    const contact = await createContact(auth, {
      phones: [
        { label: 'home', number: '0401234567' },
        { label: 'mobile', number: '9876543210', isPrimary: true },
      ],
      emails: [{ label: 'work', email: 'R@Work.com' }],
      addresses: [
        {
          label: 'home',
          city: 'Hyderabad',
          postalCode: '500001',
          country: 'India',
        },
      ],
    });
    expect(contact.phones.map((p) => p.isPrimary)).toEqual([false, true]);
    expect(contact.emails[0]).toEqual({
      label: 'work',
      email: 'r@work.com',
      isPrimary: true,
    });
    expect(contact.addresses[0].postalCode).toBe('500001');
  });

  it('validates nested fields', async () => {
    const { auth } = await registerUser();
    const res = await api()
      .post(URL)
      .set(auth)
      .send({
        firstName: 'X',
        emails: [{ email: 'nope' }],
        phones: [{ number: 'abc' }],
      })
      .expect(400);
    const fields = res.body.error.details.map((d) => d.field).sort();
    expect(fields).toEqual(['emails.0.email', 'phones.0.number']);
  });
});

// The most important tests: the old app let anyone read/update/delete any address.
describe('ownership (security)', () => {
  it("a user cannot see, change or delete someone else's contact", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    const alicesContact = await createContact(alice.auth, {
      firstName: 'Secret',
    });
    const path = `${URL}/${alicesContact.id}`;

    await api().get(path).set(bob.auth).expect(404);
    await api().patch(path).set(bob.auth).send({ firstName: 'Hacked' }).expect(404);
    await api().delete(path).set(bob.auth).expect(404);
    await api().post(`${path}/restore`).set(bob.auth).expect(404);
    await api().delete(`${path}/permanent`).set(bob.auth).expect(404);

    // Alice's contact is untouched.
    const res = await api().get(path).set(alice.auth).expect(200);
    expect(res.body.firstName).toBe('Secret');
    expect(res.body.deletedAt).toBeNull();
  });

  it("lists only the user's own contacts", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    await createContact(alice.auth, { firstName: 'Alice-1' });
    await createContact(alice.auth, { firstName: 'Alice-2' });
    await createContact(bob.auth, { firstName: 'Bob-1' });

    const res = await api().get(URL).set(bob.auth).expect(200);
    expect(res.body.items.map((c) => c.firstName)).toEqual(['Bob-1']);
    expect(res.body.total).toBe(1);
  });

  it("cannot attach another user's tag", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    const tag = await api().post('/api/v1/tags').set(alice.auth).send({ name: 'Work' }).expect(201);
    const res = await api()
      .post(URL)
      .set(bob.auth)
      .send({ firstName: 'X', tags: [tag.body.id] })
      .expect(400);
    expect(res.body.error.code).toBe('INVALID_TAGS');
  });

  it('requires login', async () => {
    await api().get(URL).expect(401);
    await api().post(URL).send({ firstName: 'X' }).expect(401);
  });

  it('returns 404 for a malformed id instead of crashing', async () => {
    const { auth } = await registerUser();
    await api().get(`${URL}/not-an-id`).set(auth).expect(404);
  });
});

describe('updating', () => {
  it('only changes the fields that were sent', async () => {
    const { auth } = await registerUser();
    const contact = await createContact(auth, {
      firstName: 'Meera',
      company: 'Acme',
      phones: [{ number: '12345' }],
    });
    const res = await api()
      .patch(`${URL}/${contact.id}`)
      .set(auth)
      .send({ isFavorite: true })
      .expect(200);
    expect(res.body).toMatchObject({
      firstName: 'Meera',
      company: 'Acme',
      isFavorite: true,
    });
    expect(res.body.phones).toHaveLength(1);
  });

  it('can set and clear the birthday', async () => {
    const { auth } = await registerUser();
    const contact = await createContact(auth, { birthday: '1995-08-15' });
    expect(contact.birthday).toBe('1995-08-15T00:00:00.000Z');
    const res = await api()
      .patch(`${URL}/${contact.id}`)
      .set(auth)
      .send({ birthday: null })
      .expect(200);
    expect(res.body.birthday).toBeNull();
  });
});

describe('trash (delete + undo)', () => {
  it('delete moves to trash, restore brings it back', async () => {
    const { auth } = await registerUser();
    const contact = await createContact(auth, { firstName: 'Temp' });

    await api().delete(`${URL}/${contact.id}`).set(auth).expect(200);
    let list = await api().get(URL).set(auth).expect(200);
    expect(list.body.total).toBe(0);
    let trash = await api().get(`${URL}?trash=true`).set(auth).expect(200);
    expect(trash.body.items.map((c) => c.id)).toEqual([contact.id]);

    await api().post(`${URL}/${contact.id}/restore`).set(auth).expect(200);
    list = await api().get(URL).set(auth).expect(200);
    expect(list.body.total).toBe(1);
  });

  it('permanent delete only works for contacts in the trash', async () => {
    const { auth } = await registerUser();
    const contact = await createContact(auth);
    await api().delete(`${URL}/${contact.id}/permanent`).set(auth).expect(404);

    await api().delete(`${URL}/${contact.id}`).set(auth).expect(200);
    await api().delete(`${URL}/${contact.id}/permanent`).set(auth).expect(204);
    await api().get(`${URL}/${contact.id}`).set(auth).expect(404);
  });

  it('cannot edit a contact that is in the trash', async () => {
    const { auth } = await registerUser();
    const contact = await createContact(auth);
    await api().delete(`${URL}/${contact.id}`).set(auth).expect(200);
    await api().patch(`${URL}/${contact.id}`).set(auth).send({ firstName: 'Y' }).expect(404);
  });
});

describe('search, filter, sort, pagination', () => {
  async function seed() {
    const user = await registerUser();
    const tag = (await api().post('/api/v1/tags').set(user.auth).send({ name: 'Work' })).body;
    await createContact(user.auth, {
      firstName: 'John',
      lastName: 'Smith',
      company: 'Acme',
    });
    await createContact(user.auth, {
      firstName: 'jane',
      lastName: 'Doe',
      emails: [{ email: 'jane@globex.com' }],
      tags: [tag.id],
      isFavorite: true,
    });
    await createContact(user.auth, {
      firstName: 'Zara',
      phones: [{ number: '+44 7700 900123' }],
    });
    await createContact(user.auth, {
      firstName: 'Arjun',
      company: 'Globex',
      tags: [tag.id],
    });
    return { ...user, tag };
  }

  const names = (res) => res.body.items.map((c) => c.firstName);

  it('searches across name, company, email and phone (case-insensitive)', async () => {
    const { auth } = await seed();
    expect(names(await api().get(`${URL}?search=acme`).set(auth))).toEqual(['John']);
    expect(names(await api().get(`${URL}?search=GLOBEX`).set(auth))).toEqual(['Arjun', 'jane']);
    expect(names(await api().get(`${URL}?search=7700`).set(auth))).toEqual(['Zara']);
    expect(names(await api().get(`${URL}?search=john%20smith`).set(auth))).toEqual(['John']);
  });

  it('treats search text literally (no regex injection)', async () => {
    const { auth } = await seed();
    const res = await api().get(`${URL}?search=.*`).set(auth).expect(200);
    expect(res.body.total).toBe(0);
  });

  it('filters by favourite and by tag', async () => {
    const { auth, tag } = await seed();
    expect(names(await api().get(`${URL}?favorite=true`).set(auth))).toEqual(['jane']);
    expect(names(await api().get(`${URL}?tag=${tag.id}`).set(auth))).toEqual(['Arjun', 'jane']);
  });

  it('sorts by name case-insensitively, both directions', async () => {
    const { auth } = await seed();
    expect(names(await api().get(URL).set(auth))).toEqual(['Arjun', 'jane', 'John', 'Zara']);
    expect(names(await api().get(`${URL}?sort=-name`).set(auth))).toEqual([
      'Zara',
      'John',
      'jane',
      'Arjun',
    ]);
  });

  it('paginates', async () => {
    const { auth } = await seed();
    const res = await api().get(`${URL}?pageSize=3&page=2`).set(auth).expect(200);
    expect(res.body).toMatchObject({
      total: 4,
      page: 2,
      pageSize: 3,
      totalPages: 2,
    });
    expect(names(res)).toEqual(['Zara']);
  });

  it('rejects bad query values', async () => {
    const { auth } = await seed();
    await api().get(`${URL}?pageSize=1000`).set(auth).expect(400);
    await api().get(`${URL}?sort=password`).set(auth).expect(400);
  });
});

describe('upcoming birthdays', () => {
  it('lists birthdays in the next N days, soonest first', async () => {
    const { auth } = await registerUser();
    const today = new Date();
    const inDays = (n) => {
      const d = new Date(Date.UTC(1990, today.getUTCMonth(), today.getUTCDate() + n));
      return d.toISOString().slice(0, 10);
    };
    await createContact(auth, { firstName: 'Soon', birthday: inDays(5) });
    await createContact(auth, { firstName: 'Today', birthday: inDays(0) });
    await createContact(auth, { firstName: 'Later', birthday: inDays(100) });
    await createContact(auth, { firstName: 'NoBirthday' });

    const res = await api().get(`${URL}/birthdays/upcoming?days=30`).set(auth).expect(200);
    expect(res.body.map((b) => b.contact.firstName)).toEqual(['Today', 'Soon']);
    expect(res.body[0].daysUntil).toBe(0);
    expect(res.body[1].daysUntil).toBe(5);
  });
});
