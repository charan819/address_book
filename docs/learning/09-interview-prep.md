# 09: Interview Prep

## Your 60-second project story
> "I built a MEAN-stack address book, first by following a tutorial. Later I reviewed it properly and found
> real problems: any user could read, edit or delete anyone else's addresses because the server never checked
> ownership, an endpoint leaked password hashes, the JWT secrets didn't even match, and there was no validation
> and no tests.
>
> So I rebuilt it. The backend is Express 5 organized into routes, middleware, controllers and services, with
> one auth middleware, ownership checks in every database query, Zod validation, and a secure login flow:
> short-lived access tokens in memory plus rotating refresh tokens in httpOnly cookies. The frontend is
> Angular 22 with signals, route guards and an HTTP interceptor that silently refreshes tokens.
>
> I also added features like multiple phone numbers per contact, tags, search, and a trash with undo. And I
> wrote 42 API tests and 6 browser tests, including one that proves one user can't access another user's data.
>
> I used Claude Code as an AI pair programmer. I made the design decisions, and I can walk you through any part."

Practise saying it until it sounds natural. Change the words to your own.

## Practice questions (with answers to learn from, not memorise)

**1. Walk me through what happens when a user logs in.**
The Angular login page sends email and password to `POST /api/v1/auth/login`. The backend finds the user and
compares the password with the stored bcrypt hash. If it matches, it creates a 15-minute JWT access token and a
random refresh token. The refresh token's hash is saved in MongoDB, and the raw value goes in an httpOnly cookie.
The response contains the user and the access token, which Angular keeps in memory. From then on, an interceptor
adds it to every API request.

**2. Authentication vs authorization?**
Authentication is proving who you are (login, tokens, the `requireAuth` middleware). Authorization is what
you're allowed to do. Here, every contact query includes `owner: req.userId`, so you can only touch your own data.

**3. Where do you store the token, and why?**
The access token is in memory only, so it's not in localStorage where any injected script could read it. The
refresh token is in an httpOnly, sameSite-strict cookie that JavaScript can't read and other sites can't trigger.
On page reload the app calls `/auth/refresh` to get a new access token.

**4. What happens when the access token expires?**
The API returns 401. The interceptor calls `/auth/refresh` once (shared if several requests fail together),
gets a new token pair, and retries the original request. If the refresh fails, the user is sent to the login
page with a "session expired" message.

**5. How do you stop one user seeing another's data?**
Every protected route requires a valid token, and every service function takes the user's id and puts it in the
database filter. A request for someone else's contact simply finds nothing, so it returns 404. There's a test
for exactly that.

**6. Why 404 instead of 403?**
403 would confirm the record exists. 404 gives an attacker no information.

**7. What is middleware in Express?**
A function that runs between receiving the request and sending the response, `(req, res, next)`. It can
check, modify or stop the request. Mine are `requireAuth`, `validate`, the rate limiter and the error handler.

**8. Why routes / controllers / services?**
Separation of concerns. Routes say which URL and which checks. Controllers translate HTTP to a function call.
Services hold the logic and database access. Each part is small, easy to find, and easy to test.

**9. Why MongoDB? Why embed phones instead of a separate collection?**
Contacts are naturally document-shaped. Phones, emails and addresses belong to exactly one contact and are
always displayed with it, so embedding means one read gets everything. Tags are shared across contacts and can
be renamed, so they're referenced by id.

**10. How does search work?**
The search text is split into words. Each word must match at least one of name, company, job title, email or
phone, case-insensitively. The text is escaped first so special characters can't be used as a regex attack.
Results are sorted and paginated on the server.

**11. How does delete/undo work?**
Soft delete: we set `deletedAt` instead of removing the document. The list only shows `deletedAt: null`. Undo
clears it. "Delete forever" is only allowed from the trash.

**12. How did you validate input?**
Zod schemas on the backend for every body, query and URL param, returning 400 with field-level messages.
Angular reactive-form validators on the frontend for instant feedback. The backend is the real gatekeeper,
because the frontend can be bypassed.

**13. What are signals in Angular?**
Reactive values. When a signal changes, everything that reads it updates: templates, `computed` values and
`effect`s. My contact list builds its query with `computed` from the search, filter, sort and page signals, so
any change reloads the list automatically.

**14. How did you test it?**
Backend: Vitest and Supertest against an in-memory MongoDB, 42 tests covering auth, ownership, validation,
search, trash and tags. Frontend: 6 Playwright browser tests covering the main user journeys. When I fixed a
bug, I put it back on purpose to check the test would actually catch it.

**15. Tell me about a bug you found.**
The edit form showed the first phone number as empty. The template's `@for` loop tracked rows by index, so when
loaded data replaced the form rows, Angular reused the old inputs, which were still bound to the old controls.
I switched to tracking by the row object and added a browser test that checks the field's displayed value. My
first test didn't catch the bug because it only checked saved data, which taught me to test what the user sees.

**16. How is it deployed?**
GitHub Actions runs the backend tests, a production build and the browser tests on every push and pull
request. Merging to `main` makes Render rebuild and redeploy automatically. In production one Express service
serves both the API and the built Angular files, so the secure login cookie works without CORS. The database is
MongoDB Atlas. Secrets like the JWT key and the database URL are environment variables, never in the code.
It's all on free tiers.

**17. What would you improve next?**
Import/export as vCard/CSV, contact photos, forgot-password emails, and maybe AI quick-add (paste an email
signature and the fields get filled in).

**18. How did you use AI?**
As a pair programmer. I set the goals and made the decisions: staying on MEAN, the security approach, which
features to build. The AI helped write and review code. I made sure I understood every part, and the tests make
sure the behaviour is what I intended.

## Live-demo checklist
1. `npm run db:up` → `npm run seed` → `npm run dev`
2. Log in as the demo user → search "globex" → filter Favourites → open a contact → edit → delete → Undo
3. Toggle dark mode, shrink the window to show mobile layout
4. Show `npm test` passing, and open the ownership test
5. Show `backend/src/services/contactService.js` and point at `owner: ownerId`
