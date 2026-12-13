# 01: The Big Picture

## Three parts, three jobs

```
┌──────────────────────────┐     HTTP requests      ┌──────────────────────────┐     queries     ┌───────────────┐
│  FRONTEND (Angular)      │ ─────────────────────► │  BACKEND (Express)       │ ──────────────► │  DATABASE     │
│  runs in the browser     │                        │  runs on Node.js         │                 │  (MongoDB)    │
│  what the user SEES      │ ◄───────────────────── │  the RULES + security    │ ◄────────────── │  stores data  │
│  localhost:4200          │     JSON responses     │  localhost:5000          │     documents   │  port 27017   │
└──────────────────────────┘                        └──────────────────────────┘                 └───────────────┘
        frontend/                                          backend/                         Docker container
```

- **Frontend**: the screens, buttons and forms. It never touches the database directly. It *asks* the
  backend for things, like a customer ordering at a counter.
- **Backend**: decides what's allowed. "Is this person logged in? Is this their contact? Is the data valid?"
  Only then does it read or write the database.
- **Database**: stores users, contacts and tags permanently.

**MEAN** = **M**ongoDB + **E**xpress + **A**ngular + **N**ode.js.

## Why the frontend can't be trusted
Anyone can open the browser's developer tools and send any request they like, skipping our nice forms.
So **every important rule lives in the backend**: login checks, ownership checks, validation.
The frontend also validates, but only to give quick, friendly feedback.

## The journey of one click: "Save" on a new contact

Follow along in the files. This is the most useful thing to be able to explain in an interview.

| Step | What happens | File |
|---|---|---|
| 1 | You click **Save**. The form checks itself (first name present? phone looks valid?) | `frontend/src/app/features/contacts/contact-form-page.ts` → `save()` |
| 2 | The page asks the contacts service to create the contact | `contacts.service.ts` → `create()` |
| 3 | Angular's `HttpClient` prepares `POST /api/v1/contacts` with the data as JSON | (Angular) |
| 4 | The **interceptor** adds `Authorization: Bearer <token>` | `frontend/src/app/core/auth.interceptor.ts` |
| 5 | In development, the Angular dev server forwards `/api/...` to port 5000 | `frontend/proxy.conf.mjs` |
| 6 | Express receives it; global middleware runs (security headers, parse JSON, read cookies) | `backend/src/app.js` |
| 7 | The URL matches the contacts router | `backend/src/routes/contactRoutes.js` |
| 8 | `requireAuth` checks the token and sets `req.userId` | `backend/src/middleware/requireAuth.js` |
| 9 | `validate` checks the body against the Zod rules | `backend/src/middleware/validate.js`, `validation/schemas.js` |
| 10 | The controller passes the clean data to the service | `backend/src/controllers/contactController.js` → `create` |
| 11 | The service checks the tags belong to you, then saves with `owner: you` | `backend/src/services/contactService.js` → `createContact` |
| 12 | Mongoose turns it into a MongoDB document and inserts it | `backend/src/models/Contact.js` |
| 13 | The response `201 Created` + the new contact (JSON) travels back | |
| 14 | The page shows "Contact created" and navigates to the contact's page | `contact-form-page.ts` |

If anything goes wrong at steps 8–12, the error goes to `backend/src/middleware/errorHandler.js`, which sends
back a clear message like `{ "error": { "code": "VALIDATION_ERROR", ... } }`, and the form shows it.

## Where things live (cheat sheet)

| I want to change… | Look in… |
|---|---|
| What a page looks like | `frontend/src/app/features/<area>/<page>.html` and `.scss` |
| What a page does | `frontend/src/app/features/<area>/<page>.ts` |
| Which URL shows which page | `frontend/src/app/app.routes.ts` |
| What fields a contact has | `backend/src/models/Contact.js` + `backend/src/validation/schemas.js` + `frontend/src/app/core/models.ts` |
| A backend rule | `backend/src/services/` |
| An API URL | `backend/src/routes/` |

## Try it
1. `npm run dev`, open http://localhost:4200, log in as `demo@example.com` / `demo12345`.
2. Press **F12** → **Network** tab. Create a contact. Click the `contacts` request and look at
   **Headers** (find the `Authorization` header) and **Response**.

## Check yourself
1. Name the three parts of the app and the job of each.
2. Why must security rules live in the backend, not the frontend?
3. Describe what happens, step by step, when you click Save on a new contact.
4. What is the interceptor for?
