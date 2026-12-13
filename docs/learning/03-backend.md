# 03: The Backend (Express)

## Express in one sentence
Express receives an HTTP request, passes it through a **chain of functions** (middleware), and one of them
sends a response.

## Startup: `server.js` and `app.js`
- `backend/src/server.js`: connects to MongoDB, then starts listening on port 5000. If the DB is down,
  it prints a helpful message ("Is Docker running?") and stops.
- `backend/src/app.js`: builds the app. Keeping it separate from `server.js` lets the tests use the app
  without starting a real server.

Order matters in `app.js`:
```
helmet()            → adds security headers to every response
express.json()      → turns the JSON body into a JavaScript object (req.body)
cookieParser()      → reads cookies (needed for the refresh token)
routes              → /api/v1/auth, /api/v1/contacts, /api/v1/tags
notFoundHandler     → nothing matched? → 404
errorHandler        → anything threw an error? → one clean JSON error
```

## Middleware: the assembly line
A middleware is a function `(req, res, next)`. It can **inspect** the request, **add** something to it,
**stop** it with a response or error, or call `next()` to pass it along.

Our three key ones:

| Middleware | Job | File |
|---|---|---|
| `requireAuth` | The bouncer: valid token? → sets `req.userId`. No → 401 | `middleware/requireAuth.js` |
| `validate(...)` | Checks body/query/params against Zod rules → `req.valid`. Bad → 400 with a list | `middleware/validate.js` |
| `errorHandler` | Turns any error into `{ error: { code, message, details } }` | `middleware/errorHandler.js` |

## Routes → Controllers → Services (separation of concerns)

```
routes/contactRoutes.js        WHICH URL, WHICH checks
   contactRoutes.patch('/:id', validate({ params: idParams, body: contactPatchBody }), contacts.update);

controllers/contactController.js   translate HTTP ↔ plain function call
   export async function update(req, res) {
     res.json(await contactService.updateContact(req.userId, req.valid.params.id, req.valid.body));
   }

services/contactService.js     the real logic + database
   updateContact(ownerId, id, changes) → findOneAndUpdate({ _id: id, owner: ownerId, deletedAt: null }, ...)
```

**Why split it up?** Each layer has one job, so it's easier to find things, test them, and change one part
without breaking another. The old app mixed token-decoding, database code and responses in every function.

## Validation with Zod
`backend/src/validation/schemas.js` describes what valid input looks like:
```js
export const contactBody = z.object({
  firstName: z.string({ error: 'First name is required' }).trim().min(1, ...).max(100),
  phones: z.array(phone).max(10).optional(),
  ...
});
```
If a request breaks the rules, the client gets **400** with every problem listed, e.g.
`{ "field": "emails.0.email", "message": "Invalid email address" }`. Bad data never reaches the database.

Note: the PATCH (update) rules are `contactBody.partial()`, meaning every field is optional, so you can change
just one field without resending everything.

## Errors and status codes
Services `throw new AppError(404, 'NOT_FOUND', 'Contact not found')`; Express 5 catches errors from async
functions automatically and hands them to `errorHandler`.

| Code | Meaning | Example |
|---|---|---|
| 200 | OK | got a contact |
| 201 | Created | new contact/user |
| 204 | No content | deleted forever, logged out |
| 400 | Your input is wrong | missing first name |
| 401 | Not logged in / bad token | no Authorization header |
| 404 | Not found (or not yours!) | someone else's contact id |
| 409 | Conflict | email already registered, duplicate tag |
| 429 | Too many requests | 20+ login attempts in 15 min |
| 500 | Our bug | (details are logged, never shown to the client) |

## Configuration (`config/env.js`)
Settings (port, database URL, JWT secret…) come from `backend/.env`, which is **never committed**
(it's in `.gitignore`). At startup they're checked with Zod. A missing or too-short secret stops the app
immediately with a clear message. `.env.example` shows what's needed.

## Try it
1. Open `backend/requests.http` in VS Code (REST Client extension) and click **Send Request** on
   "Validation error example". Read the 400 response.
2. Change `.max(100)` on `firstName` to `.max(3)`, save (the server restarts), try creating "Ravi"… then undo.

## Check yourself
1. What is middleware? Name our three most important ones.
2. What does each of routes / controllers / services do, and why separate them?
3. Why is the update rule `.partial()`?
4. Where do secrets live, and why aren't they in git?
