# 05: Security Fixes (old app vs new app)

This is your strongest interview story: *"I reviewed my own project, found real vulnerabilities, fixed them,
and wrote tests that prove they're fixed."*

## The big one: anyone could read, edit or delete anyone's addresses (IDOR)

**IDOR** = *Insecure Direct Object Reference*: the server trusts an id from the URL without checking who's asking.

Old code (`legacy/backend/controller/addressController.js`):
```js
exports.deleteAddress = async (req, res) => {
  const { id } = req.params;
  await Address.findByIdAndDelete(id);     // ← no login check, no "is it yours?" check
  ...
```
Any visitor who knew (or guessed) an id could delete it. Same for get-by-id and update.

New code (`backend/src/services/contactService.js`):
```js
export async function trashContact(ownerId, id) {
  const contact = await Contact.findOneAndUpdate(
    { _id: id, owner: ownerId, deletedAt: null },   // ← must be YOURS
    ...
  if (!contact) throw notFound('Contact');          // someone else's → "not found"
```
Plus `contactRoutes.use(requireAuth)` makes login mandatory for every contact route.

**Why 404 and not 403?** 403 ("forbidden") would confirm the contact exists. 404 reveals nothing.

**Proof:** `backend/tests/contacts.test.js`, test *"a user cannot see, change or delete someone else's contact"*.
Bob tries GET/PATCH/DELETE/restore/permanent-delete on Alice's contact, gets 404 every time, and Alice's
contact is unchanged.

## All the fixes

| # | Old problem | Risk | Fix | Where |
|---|---|---|---|---|
| 1 | Get/update/delete address had no auth and no ownership check | Anyone could read/change/delete anyone's data | `requireAuth` on all routes + `owner` in every query | `routes/*.js`, `services/*.js` |
| 2 | `GET /api/auth/user/:id` was public and returned the **password hash** | Data leak | Route removed; `/auth/me` only returns *your* data; `passwordHash` is stripped from all JSON | `models/User.js`, `models/toJSON.js` |
| 3 | Tokens signed with `process.env.JWT_SECRET` but checked with hardcoded `"jwtSecret"` | Broken login, secret in source code | One secret from `.env`, validated at startup (min 32 chars) | `config/env.js` |
| 4 | Token in `localStorage` for 1 hour | Stolen by any injected script | Access token in memory (15 min) + httpOnly refresh cookie | lesson 04 |
| 5 | Logout only deleted the token in the browser | Stolen token kept working | Refresh tokens stored server-side; logout deletes it | `authService.logout` |
| 6 | No input validation | Junk/huge data in DB, crashes | Zod on every input; 100 kB body limit | `validation/schemas.js`, `app.js` |
| 7 | Search didn't exist, but naive search is risky | Regex injection / slow queries | User text is escaped before building the search | `contactService.escapeRegex`, test "treats search text literally" |
| 8 | Unlimited login attempts | Password guessing | Rate limit: 20 tries / 15 min / IP | `middleware/rateLimit.js` |
| 9 | Errors leaked internal messages (`error.message`) | Reveals internals | Unexpected errors → generic 500; details only in server logs | `middleware/errorHandler.js` |
| 10 | Different messages for unknown email vs wrong password | Account discovery | Same message for both | `authService.login` + test |
| 11 | No security headers | Clickjacking, sniffing | `helmet()` | `app.js` |
| 12 | Any tag id could be attached | Linking to other users' tags | Tags must belong to you | `assertTagsBelongToOwner` + test |
| 13 | Frontend pages opened while logged out | Confusing, leaks UI | Route guards | `core/auth.guards.ts` |

## Try it (see the old bug for yourself, conceptually)
In `backend/requests.http`, log in as the demo user, copy a contact id, then register a second account and
request that id with the second account's token. You get **404**. In the old app you'd have gotten the data.

## Check yourself
1. What is IDOR? Explain it with the old delete route.
2. How does the new code stop it, in one sentence?
3. Why return 404 instead of 403 for someone else's contact?
4. Name three other security improvements and why they matter.
