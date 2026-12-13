# 08: Testing

## Why test?
Tests are small programs that use the app and check the results. They let you change code confidently:
run the tests, and if they're green, you didn't break the things they check.
The old app had **zero** tests. Now there are **48**.

## Layer 1: Try requests by hand (`backend/requests.http`)
With the VS Code **REST Client** extension, click **Send Request** above any request and see the response
next to it. Great for exploring and for demos.

## Layer 2: Backend tests (Vitest + Supertest): 42 tests
```bash
npm test
```
- **Vitest** runs the tests; **Supertest** sends fake HTTP requests to the Express app (no real server needed).
- **mongodb-memory-server** starts a throwaway MongoDB in memory for each test file, so your real data is never
  touched and every test starts with an empty database (`backend/tests/setup.js`).

What they prove (`backend/tests/`):

| File | Examples |
|---|---|
| `auth.test.js` | register logs you in; password hash never returned; duplicate email → 409; same error for wrong password vs unknown email; forged token → 401; refresh tokens work **once**; logout kills the session; changing password ends other sessions |
| `contacts.test.js` | only first name required; `+91` and leading zeros kept; exactly one primary phone; **User B can't touch User A's contact**; PATCH only changes sent fields; trash + restore; permanent delete only from trash; search across fields; regex text treated literally; filters, sort, pagination; birthdays |
| `tags.test.js` | CRUD with counts; deleting a tag removes it from contacts; duplicate names (any case) rejected; tags are private |

A test reads like a story:
```js
it("a user cannot see, change or delete someone else's contact", async () => {
  const alice = await registerUser();
  const bob = await registerUser();
  const alicesContact = await createContact(alice.auth, { firstName: 'Secret' });

  await api().get(path).set(bob.auth).expect(404);       // Bob can't read it
  await api().delete(path).set(bob.auth).expect(404);    // or delete it
  ...
  expect(res.body.firstName).toBe('Secret');             // Alice's contact is untouched
});
```

## Layer 3: Browser tests (Playwright): 6 tests
```bash
npm run test:e2e          # run (starts its own API on :5055 and web app on :4300)
npm run test:e2e:report   # open the report: every step with screenshots
```
A robot opens Chromium and clicks through the app like a person (`e2e/contacts.spec.ts`):
1. logged-out visitors are sent to the login page
2. register → add contact → edit → delete → **undo** → search → logout
3. you stay logged in after reloading the page (refresh cookie)
4. the form explains what's wrong (missing name, bad phone)
5. wrong password shows an error
6. favourites and tags filters

It uses a separate database (`address-book-e2e`), so it never touches your data.

## Making sure a test can actually fail
A test that always passes proves nothing. When we fixed the edit-form bug (lesson 07), we put the bug back on
purpose and ran the test:
1. The first version of the check **still passed**. It only looked at the saved data, which was fine.
2. So the test was changed to check **what the user sees** in the form (`toHaveValue('+91 98765 43210')`).
3. With the bug put back, that test **failed** (`Received: ""`). With the fix, it passes.

That's called checking that your test "has teeth", and it makes a great interview answer.

## Try it
1. Run `npm test` and watch the ✓ list.
2. In `backend/src/services/contactService.js`, remove `owner: ownerId,` from `getContact`'s query. Run
   `npm test`: the ownership test fails and tells you exactly what's wrong. **Undo the change!**

## Check yourself
1. What's the difference between the backend tests and the browser tests?
2. Why do the backend tests use an in-memory database?
3. Describe the test that proves the IDOR bug is fixed.
4. How do you know a test is actually able to catch a bug?
