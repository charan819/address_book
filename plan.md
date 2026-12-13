# Address Book v2: Rebuild Plan (Learning-First)

> Status: **Phases 1–3 built, Phase 4 partly built** · last updated 2026-12-12
> Companion docs: [README.md](README.md) (the new app) · [docs/legacy-app.md](docs/legacy-app.md) (the old app)
> · [docs/learning/](docs/learning/README.md) (lessons)

## Progress so far (2026-12-12)

You asked to build first and learn afterwards, so the lessons became written notes in `docs/learning/`
instead of step-by-step sessions. The teach-back and mock-interview steps are still to do.

| Phase | Status |
|---|---|
| 0 · Learn to read code | 📘 Written as lessons 01–02 and 05 (interactive sessions still to do) |
| 1 · Setup | ✅ v2 branch, `legacy/`, Node 26 LTS, MongoDB in Docker, Express + Angular 22 + Material, seed script |
| 2 · Same features, done right | ✅ All items, including 42 backend tests and 6 browser tests |
| 3 · Richer contacts | ✅ All items except **avatar photo upload** (initials avatars only) |
| 4 · Power features | ✅ search, filter, sort, pagination, trash, birthdays · ⬜ import/export, duplicates/merge, AI quick-add |
| 5 · Ship it | ✅ settings (name, password), README with screenshots, GitHub Actions CI, Render + Atlas deployment setup (`render.yaml`), demo login button · ⬜ delete account, full-stack Docker, TypeScript backend |

Small differences from the plan: there's no `/contacts` split view (list and detail are separate pages), and
invalid ids return 404 rather than 400.

---

## 1. The Two Goals

1. **Build a better app:** the same MEAN address book, but secure, well organized, tested, and with useful new features.
2. **You understand every part of it:** well enough to explain *what* was built, *how* it works, and *why* each decision was made, in an interview or anywhere else.

Goal 2 matters as much as goal 1. If a step would make the app better but you couldn't explain it, we slow down or skip it.

---

## 2. How We Work: The Learning Loop

Every step of the build follows the same loop:

| # | Step | Who |
|---|------|-----|
| 1 | **Explain first:** what we're about to build, why, and where it fits, in plain English | Claude |
| 2 | **Build a small piece:** one file or one feature at a time, never 20 files at once | Claude (and you, as you get comfortable) |
| 3 | **Run it:** you start the app or test and see it work (or break) on your screen | You |
| 4 | **Lesson note:** a simple file in `docs/learning/` with a diagram; these become your revision notes | Claude |
| 5 | **Teach-back:** you explain it in your own words; Claude points out gaps and asks quiz questions | You → Claude |
| 6 | **Hands-on change:** you make a small change yourself (add a field, change a message) with guidance | You |
| 7 | **Commit:** save the step in git with a clear message, so the history tells the story | Together |

At the end of every phase: **mock interview.** Claude plays the interviewer and asks real questions about what we built.

Rules:
- Nothing new is added until the previous idea makes sense to you.
- You can say "stop, explain that again" at any time.
- Claude asks before anything risky: deleting things, pushing to GitHub, deploying, or anything that costs money.

---

## 3. Tech Stack: Still MEAN

We keep the stack you already used, so there's less to learn and you can tell one clear story:
*"I built a MEAN app from a tutorial, found security and design flaws in it, and rebuilt it properly."*

| Part | Before | After | New things you'll learn |
|------|--------|-------|-------------------------|
| **M**ongoDB | Installed on Windows, Mongoose | Runs in **Docker**, still Mongoose | What Docker is; better schema design; indexes |
| **E**xpress | Logic mixed into routes, no auth middleware | Same Express, organized into **routes → middleware → controllers → services** | Middleware; validation; error handling |
| **A**ngular | Angular 17, old NgModule style | **Latest Angular**, standalone components, **signals**, reactive forms | One modern idea at a time |
| **N**ode | v22.11 (too old now) | Current LTS (v24) | n/a |
| Login | JWT in localStorage, mismatched secrets | JWT done securely: short access token + refresh token in a secure cookie | How login sessions really work |
| Passwords | bcrypt | bcrypt (kept) | n/a |
| Validation | none | **Zod** schemas | Never trust user input |
| UI | Hand-written SCSS | **Angular Material** components | Using a component library |
| Tests | none | **Vitest + Supertest** (backend), **Playwright** (browser) | Why and how we test |
| Package manager | npm | npm (kept) | n/a |

**Optional later upgrade:** convert the backend from JavaScript to TypeScript (Phase 5), only if you want it.

---

## 4. Folder Structure

```
address_book/
├── legacy/                  # your original code, untouched, kept for comparison
├── backend/
│   ├── src/
│   │   ├── server.js        # starts the app
│   │   ├── app.js           # Express setup (middleware, routes)
│   │   ├── config/          # settings read from .env (DB URL, secrets, port)
│   │   ├── models/          # Mongoose schemas (User, Contact, Tag)
│   │   ├── routes/          # URL → controller mapping
│   │   ├── middleware/      # auth check, validation, error handler
│   │   ├── controllers/     # read request, call service, send response
│   │   ├── services/        # the actual logic (talks to the database)
│   │   └── validation/      # Zod schemas (rules for incoming data)
│   ├── tests/               # automated backend tests
│   ├── scripts/seed.js      # fills the DB with fake sample contacts
│   ├── requests.http        # clickable example API requests
│   └── .env.example         # template for secrets (real .env is never committed)
├── frontend/
│   └── src/app/
│       ├── core/            # auth service, interceptor, guards
│       ├── features/
│       │   ├── auth/        # login + register pages
│       │   └── contacts/    # list, detail, form pages
│       └── shared/          # reusable components (avatar, confirm dialog)
├── e2e/                     # Playwright browser tests
├── docs/learning/           # YOUR lesson notes, one per step
├── docker-compose.yml       # starts MongoDB (and later, the whole app)
├── README.md
└── plan.md
```

Each folder has one job. Being able to say *"I separated routes, controllers and services so that…"* is a classic interview answer.

---

## 5. Data Model (MongoDB)

```
User
  _id, name, email (unique), passwordHash, createdAt, updatedAt

Contact
  _id, owner → User                       ← every query is filtered by this
  firstName (required)
  lastName, company, jobTitle, notes      ← optional
  birthday (optional, replaces required "dob")
  phones:    [ { label: mobile|home|work|other, number, isPrimary } ]
  emails:    [ { label, email, isPrimary } ]
  addresses: [ { label, line1, line2, city, state, postalCode, country, isPrimary } ]
  tags:      [ Tag ids ]
  isFavorite, avatarUrl
  deletedAt (null unless in trash → enables Undo)
  createdAt, updatedAt

Tag
  _id, owner → User, name, color
```

What changes from today:
- Only **first name** is required (today all 9 fields are).
- **Multiple** phones, emails and addresses per contact, each with a label. They're stored *inside* the contact document; this "embedding" is a key MongoDB idea you'll learn.
- Phone numbers stored as text in international format, so no more lost leading zeros.
- "Delete" moves a contact to the trash first, so you can **undo**.

---

## 6. API (Backend Routes)

All routes start with `/api/v1`. Every contact/tag route **requires login** and only ever touches **your own** data.

| Method | Path | What it does |
|--------|------|--------------|
| POST | `/auth/register` | Create account and log in straight away |
| POST | `/auth/login` | Log in |
| POST | `/auth/refresh` | Get a new access token (keeps you logged in) |
| POST | `/auth/logout` | Log out (ends the session on the server too) |
| GET | `/auth/me` | Who am I? (never returns the password hash) |
| GET | `/contacts?search=&tag=&favorite=&sort=&page=` | List with search, filter, sort, pages |
| POST | `/contacts` | Create |
| GET | `/contacts/:id` | Get one (404 if it isn't yours) |
| PATCH | `/contacts/:id` | Update |
| DELETE | `/contacts/:id` | Move to trash |
| POST | `/contacts/:id/restore` | Undo delete |
| GET/POST/PATCH/DELETE | `/tags`, `/tags/:id` | Manage tags |
| POST | `/contacts/import` · GET `/contacts/export` | vCard / CSV (Phase 4) |

Compare with today: `/getAllAddress`, `/createAddress`, … are action-style names; the new ones follow **REST** conventions (another interview topic).

---

## 7. Frontend Pages

| URL | Page | Who can see it |
|-----|------|----------------|
| `/login`, `/register` | Login / sign-up | Logged-out users only |
| `/contacts` | Contact list (left) + details (right); stacked on mobile | Logged in |
| `/contacts/new` | Add contact | Logged in |
| `/contacts/:id/edit` | Edit contact | Logged in |
| `/tags` | Manage tags | Logged in |
| `/trash` | Deleted contacts, restore | Logged in |
| `/settings` | Profile, change password | Logged in |

UX upgrades: search box, favourites ⭐, tags, avatars with initials, inline form errors, "Contact deleted · **Undo**" messages, loading spinners, empty states, dark mode, mobile-friendly.

---

## 8. Roadmap

Each phase lists **what we build**, **the lessons you get**, and **what you'll be able to explain**.

### Phase 0: Learn to Read Code (using your old app)
No new code. We study the project you already made.

| Lesson | Topic |
|--------|-------|
| 0.1 | How a web app is split: frontend, backend, database |
| 0.2 | Reading a file: variables, functions, imports, `async/await` |
| 0.3 | The journey of a click: Login button → Angular → HTTP → Express → MongoDB → back |
| 0.4 | What a JWT token is and how your old login worked |
| 0.5 | Bug hunt: why the mismatched JWT secret breaks addresses, and why anyone could delete anyone's address |

✅ You'll be able to explain: how your original app works end to end and what was wrong with it.
🎤 Mock interview #0

### Phase 1: Setup
- [ ] Create a new git branch `v2`; move old code into `legacy/`
- [ ] Upgrade Node; start MongoDB in Docker
- [ ] Fresh Express backend skeleton with config from `.env`
- [ ] Fresh Angular app (latest) with Angular Material
- [ ] Seed script with fake contacts; MongoDB Compass connected

Lessons: what Docker is · environment variables & secrets · project structure · git branches & commits
✅ You'll be able to explain: how the project is organized and how to run it.

### Phase 2: Same Features, Done Right
- [ ] Register (auto-login), login, logout, stay-logged-in (refresh)
- [ ] Auth middleware: one place that checks the token on every protected route
- [ ] Contacts: create, list, view, edit, delete; **only your own** contacts
- [ ] Input validation with Zod and clear error messages
- [ ] Angular: login/register pages, route guards, HTTP interceptor, contact pages
- [ ] Confirm dialog + Undo on delete
- [ ] First automated tests, including "User A can't touch User B's contacts"
- [ ] First Playwright test: register → add → edit → delete

Lessons: middleware · authentication vs authorization · validation · REST · Angular signals · guards & interceptors · what tests are
✅ You'll be able to explain: how login works securely, how you fixed the old security bugs, and how you proved it with tests.
🎤 Mock interview #2

### Phase 3: Richer Contacts
- [ ] Multiple labelled phones / emails / addresses
- [ ] Optional fields: company, job title, notes, birthday
- [ ] Phone number validation with country picker
- [ ] Favourites and tags with colours
- [ ] Avatar upload (initials fallback)

Lessons: embedded documents in MongoDB · dynamic forms in Angular · file uploads
🎤 Mock interview #3

### Phase 4: Power Features
- [ ] Search (name, email, phone, company), filter, sort, pagination
- [ ] Trash page with restore
- [ ] Upcoming birthdays widget
- [ ] Import / export (vCard, CSV)
- [ ] Duplicate detection & merge
- [ ] *(Optional)* **AI quick-add:** paste an email signature or a business-card photo, and Claude fills in the contact form for you to check

Lessons: database indexes & search · pagination · file formats · calling an AI API safely
🎤 Mock interview #4

### Phase 5: Ship It
- [ ] Settings: change password, delete account
- [ ] Run the whole app with `docker compose up`
- [ ] GitHub repo + automatic tests on every push (GitHub Actions)
- [ ] Deploy online (free tier) so you can share a live link
- [ ] Final README with screenshots, architecture diagram, "what I learned"
- [ ] *(Optional)* Convert backend to TypeScript

Lessons: CI/CD · deployment · environment differences (dev vs production)
🎤 Final mock interview

---

## 9. How Claude Accesses the Database

Everything runs **on your computer**. Nothing goes online until Phase 5, and only when you say so.

```
Your PC
 ├── Docker Desktop
 │     └── MongoDB container      ← the database
 ├── Express backend  → http://localhost:5000
 └── Angular frontend → http://localhost:4200
```

| Who | How they see the data |
|-----|-----------------------|
| **Claude** | Runs commands in your terminal (e.g. "list all contacts", "count users") through `mongosh` inside the Docker container. You see every command and its output. |
| **You** | **MongoDB Compass**, a free app that shows the database like a spreadsheet. Add a contact in the app, refresh Compass, and watch it appear. |

- **Seed script** (`npm run seed`): fills the database with fake contacts to play with. Can reset any time.
- **Safety:** it's a practice database with fake data only. Claude still asks before deleting anything.

---

## 10. How We Test

| Layer | Question it answers | Tool | How you see the result |
|-------|---------------------|------|------------------------|
| **1. Manual API checks** | "If I send this request, what comes back?" | `requests.http` file + VS Code **REST Client** extension | Click **Send** above a request and see the response beside it |
| **2. Automated backend tests** | "Does login reject wrong passwords? Can User A delete User B's contact?" (must be **no**) | **Vitest + Supertest**, using a temporary in-memory database (your data is never touched) | `npm test` prints a ✅ / ❌ list |
| **3. Browser tests** | "Does the whole app work like a real user would use it?" | **Playwright**: a robot opens a browser, registers, adds/edits/deletes a contact | HTML report with **screenshots and video** of every step |

Rule: every bug we fix gets a test that proves it stays fixed.

---

## 11. How You'll See Everything

1. **Run it yourself:** Claude gives simple steps ("open http://localhost:4200, click Register…") and you see it on your own screen.
2. **Claude can open it too:** with the Chrome extension or the built-in browser (your permission), Claude clicks through the app, takes screenshots, and checks for errors.
3. **Playwright report:** a step-by-step visual replay of each test.
4. **MongoDB Compass:** watch data change live.
5. **Lesson notes:** `docs/learning/`, plain English with diagrams, one per step.
6. **Git history:** each commit is one small, clearly described step, so you can retell the story in order.

---

## 12. Tools Needed

### On your PC (checked 2026-12-06)

| Tool | Why | Status | Action |
|------|-----|--------|--------|
| **Node.js** | Runs Angular and Express | v22.11, **too old** | Install current LTS (v24) from nodejs.org |
| **npm** | Installs packages | 11.0.0 ✅ | n/a |
| **Git** | Saves history of changes | 2.47.1 ✅ | n/a |
| **Docker Desktop** | Runs MongoDB in a container | Installed, **not running** | Open Docker Desktop and leave it running |
| **MongoDB Compass** | See the database visually | Not checked | Install (free) from mongodb.com |
| **VS Code** + extensions | Editor; REST Client; Angular Language Service; ESLint; Prettier | Not checked | Install if missing |
| **GitHub CLI (`gh`)** | Repo + CI from terminal (Phase 5) | Not installed | Later: `winget install GitHub.cli` |
| Angular CLI, Playwright, Vitest | Building & testing | Come with the project | Nothing to do |

### Accounts (only when needed)

| Service | For | When |
|---------|-----|------|
| GitHub | Store code online, automatic tests | Phase 5 (earlier if you like) |
| Free hosting (e.g. Render + MongoDB Atlas free tier) | Live link | Phase 5 |
| Anthropic API key | AI quick-add | Phase 4, only if chosen |

### What Claude uses
Reading/writing/editing files · running terminal commands (npm, docker, git, tests) · browser control to check the UI (with your permission) · code review at the end of each phase · memory to remember your decisions between sessions.

---

## 13. Interview Prep (built up as we go)

**Your project story (draft):**
> "I first built a MEAN address book by following a tutorial. Later I reviewed it and found real problems:
> anyone could read or delete other users' addresses, the JWT secrets didn't match, and there was no validation or tests.
> I rebuilt it: proper auth middleware, ownership checks, secure login sessions, validation, and automated tests that
> prove those bugs are fixed. Then I added features like multiple phone numbers, tags, search and import/export.
> I used Claude Code as a pair programmer; I made the decisions and I can walk you through every part."

**Questions you'll practise answering:**
- Walk me through what happens when a user logs in.
- What's the difference between authentication and authorization?
- Where do you store the token, and why?
- How do you stop one user from seeing another user's data?
- Why MongoDB? Why embed phones inside the contact instead of a separate collection?
- What is middleware in Express?
- How did you test it? What does your test for the security bug do?
- What would you improve next?
- How did you use AI while building this?

---

## 14. Open Decisions

| # | Question | Recommendation |
|---|----------|----------------|
| 1 | Old code: move to `legacy/` on a new `v2` branch? | **Yes** |
| 2 | AI quick-add in Phase 4? | Optional; decide when we get there |
| 3 | Deploy online at the end? | Yes, a live link is great for a CV |
| 4 | Pace: how much time per week can you give? | Helps size each session |

---

## 15. Before We Start (your checklist)

- [ ] Install Node.js LTS (v24)
- [ ] Open Docker Desktop (check: run `docker info` with no error)
- [ ] Install MongoDB Compass
- [ ] Install VS Code + REST Client extension (if not already)
- [ ] Read this plan and the README; note anything unclear
- [ ] Tell Claude: "start Phase 0"
