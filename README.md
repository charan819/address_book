# Address Book v2

[![CI](https://github.com/charan819/address_book/actions/workflows/ci.yml/badge.svg)](https://github.com/charan819/address_book/actions/workflows/ci.yml)

A full-stack contacts app built with the **MEAN** stack (MongoDB, Express, Angular, Node.js).

It's a ground-up rebuild of my earlier tutorial project ([why I rebuilt it](#why-i-rebuilt-it)).
The rebuild fixes the old app's security holes, reorganizes the code properly, adds automated tests and
grows it into a real product: multiple phone numbers, tags, favourites, search, trash with undo, birthdays,
and dark mode.

![Contact list](docs/screenshots/02-list.png)

| Contact details | Edit form | Dark mode | Mobile |
|---|---|---|---|
| ![Detail](docs/screenshots/03-detail.png) | ![Edit](docs/screenshots/04-edit.png) | ![Dark](docs/screenshots/06-dark.png) | ![Mobile](docs/screenshots/07-mobile.png) |

---

## Features

**Accounts**
- Register (logs you in straight away), log in, log out
- Stay logged in across page reloads (secure refresh-token cookie, silent token renewal)
- Change name and password (changing the password logs out other devices)

**Contacts**
- Only first name is required; everything else is optional
- Several labelled phone numbers, emails and addresses per contact (one marked primary)
- Company, job title, birthday, notes
- Favourites ⭐ and colour-coded tags (Family, Work, …)
- Instant search across name, company, email and phone
- Filter by favourite or tag, sort by name/date, pagination
- Delete moves to **Trash** with an **Undo** button; restore or delete forever from the Trash page
- Upcoming birthdays banner
- Click-to-call / click-to-email links, "open in Maps" for addresses

**Quality**
- Every contact/tag request is checked against the logged-in user (no one can see or change another user's data)
- Input validated on both frontend and backend, with clear error messages
- 42 backend tests and 6 browser tests
- Responsive layout, dark mode, keyboard-accessible Material components

---

## Tech stack

| Part | Technology |
|---|---|
| Frontend | Angular 22 (standalone components, signals, zoneless), Angular Material, RxJS |
| Backend | Node.js 24+, Express 5, Zod (validation), JSON Web Tokens, bcrypt |
| Database | MongoDB 8 (in Docker) via Mongoose |
| Tests | Vitest + Supertest + in-memory MongoDB (backend), Playwright (browser) |

---

## Why I rebuilt it

[`legacy/`](legacy/) holds my first version, built by following a tutorial. It worked, but it had real problems:

| Old app | Now |
|---|---|
| Anyone could read, change or delete any address just by knowing its id (no login or ownership check) | Every query is filtered by the logged-in user, and tests prove one user can't reach another's data |
| A public endpoint returned users' password hashes | Password hashes are never sent; API responses only include safe fields |
| Tokens were signed with one secret and checked with a different, hard-coded one | All settings are read and checked once at startup; the app refuses to start if one is missing |
| Pages opened even when logged out; the token sat in `localStorage` | Route guards, a short-lived token kept in memory, and a secure `httpOnly` refresh cookie |
| No input validation, wrong status codes, no error handling, no tests | Zod validation, one consistent error format, correct status codes, 48 automated tests |
| One phone and one address per contact, no search | Multiple phones/emails/addresses, tags, favourites, search, filters, trash, birthdays |

---

## Design decisions

- **Short-lived access token + refresh cookie.** The access token (15 min) lives only in memory, so a
  script injected into the page can't steal a long-lived login from `localStorage`. The refresh token sits in an
  `httpOnly` cookie that JavaScript can't read. It is rotated on every use, and only its SHA-256 hash is stored,
  so a database leak doesn't leak working sessions.
- **Routes → controllers → services.** Routes only wire URLs to middleware, controllers translate HTTP to
  function calls, and services hold the logic and database queries. Each layer can be read and tested on its own.
- **Ownership enforced in the query.** Every service function takes `ownerId` and puts it in the database
  filter. A request for someone else's contact simply finds nothing and returns 404, which also avoids revealing
  that the contact exists.
- **Soft delete.** Deleting sets `deletedAt` instead of removing the document, which makes Undo and the Trash
  page possible. Normal queries filter out deleted contacts.
- **Validation at the edge.** Zod schemas check every request body and query before it reaches a controller, so
  the rest of the code can trust its input.
- **One origin in production.** Express serves both the API and the built Angular site, so the secure cookie
  works without CORS configuration.

---

## Getting started

### 1. Install the tools (once)
- [Node.js](https://nodejs.org) **LTS** (v24 or newer)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (runs MongoDB for you)
- Optional: [MongoDB Compass](https://www.mongodb.com/products/compass) to look inside the database,
  and VS Code with the **REST Client** extension to try the API

### 2. Set up the project (once)
```bash
npm run setup                          # installs everything (root, backend, frontend, test browser)
cp backend/.env.example backend/.env   # then put a long random value in JWT_ACCESS_SECRET
```
Generate a secret with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### 3. Run it
```bash
npm run db:up    # start MongoDB (Docker Desktop must be open)
npm run seed     # optional: demo account with 24 sample contacts
npm run dev      # starts the API (port 5000) and the web app (port 4200)
```
Open **http://localhost:4200** and log in with `demo@example.com` / `demo12345`, or create your own account.

### All commands (run from the project root)

| Command | What it does |
|---|---|
| `npm run dev` | Start backend + frontend together (auto-reload on save) |
| `npm run db:up` / `npm run db:down` | Start / stop the MongoDB container (data is kept) |
| `npm run seed` | Reset the demo account and its sample data |
| `npm test` | Backend tests (uses a temporary in-memory database) |
| `npm run test:e2e` | Browser tests (uses a separate `address-book-e2e` database) |
| `npm run test:e2e:report` | Open the browser-test report with screenshots |
| `npm run build` | Production build of the frontend |

---

## Project structure

```
address_book/
├── backend/                 Express API
│   ├── src/
│   │   ├── server.js        starts the app (connect DB, listen)
│   │   ├── app.js           middleware + routes
│   │   ├── config/          settings from .env, DB connection
│   │   ├── routes/          URL → middleware → controller
│   │   ├── middleware/      requireAuth, validate, errorHandler, rateLimit
│   │   ├── controllers/     read request → call service → send response
│   │   ├── services/        the real logic + database queries
│   │   ├── models/          Mongoose schemas: User, Contact, Tag, RefreshToken
│   │   └── validation/      Zod rules for incoming data
│   ├── tests/               API tests
│   ├── scripts/seed.js      sample data
│   └── requests.http        clickable example requests
├── frontend/src/app/
│   ├── core/                auth service, interceptor, guards, models
│   ├── layout/              toolbar + side menu
│   ├── shared/              avatar, confirm dialog, notifications
│   └── features/            auth, contacts, tags, settings pages
├── e2e/                     Playwright browser tests
├── docs/screenshots/         images used in this README
├── legacy/                  the original tutorial code, kept for comparison
└── docker-compose.yml       MongoDB
```

---

## API overview

Base URL `/api/v1`. All contact and tag routes need `Authorization: Bearer <access token>`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | Create account / log in → `{ user, accessToken }` + refresh cookie |
| POST | `/auth/refresh`, `/auth/logout` | Renew the session / end it |
| GET, PATCH | `/auth/me` | Current user / update name |
| POST | `/auth/change-password` | Change password |
| GET | `/contacts?search=&tag=&favorite=&trash=&sort=&page=&pageSize=` | List |
| POST | `/contacts` | Create |
| GET, PATCH | `/contacts/:id` | Read / update |
| DELETE | `/contacts/:id` | Move to trash |
| POST | `/contacts/:id/restore` | Undo delete |
| DELETE | `/contacts/:id/permanent` | Delete forever (trash only) |
| GET | `/contacts/birthdays/upcoming?days=30` | Upcoming birthdays |
| GET, POST, PATCH, DELETE | `/tags`, `/tags/:id` | Manage tags |

Errors always look like `{ "error": { "code": "...", "message": "...", "details": [...] } }`.
Try them all in [`backend/requests.http`](backend/requests.http).

---

## Deployment (free)

The app is set up to run on free tiers: **Render** runs the app (one Node service that serves both the API and the
built Angular site) and **MongoDB Atlas** hosts the database. **GitHub Actions** runs all tests on every push and
pull request ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

To deploy your own copy:
1. **MongoDB Atlas**: create a free M0 cluster and a database user, allow network access from `0.0.0.0/0`,
   and copy the connection string with the database name added:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/address-book?retryWrites=true&w=majority`
2. **Render**: sign in with GitHub, choose **New → Blueprint**, pick this repo, and paste the connection string
   when asked for `MONGODB_URI`. [`render.yaml`](render.yaml) defines everything else, and the JWT secret is
   generated for you.
3. **Demo data** (optional): run the seed once against Atlas from your machine:
   `MONGODB_URI="<atlas string>" npm run seed` (Git Bash) or
   `$env:MONGODB_URI="<atlas string>"; npm run seed` (PowerShell).
4. **Keep it awake** (optional): free Render apps sleep after 15 min idle. A free UptimeRobot monitor on
   `https://<your-app>.onrender.com/api/v1/health` every 10 minutes keeps it awake.

Every push to `main` redeploys automatically.
