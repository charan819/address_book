# Address Book (MEAN): Current Feature Inventory

This document describes **exactly what the current codebase does**, including its quirks and gaps.
Use it as the reference when deciding what to keep, change, or add in the rebuild.

> Origin: built from a GeeksForGeeks MEAN-stack tutorial. The app title in the UI is still
> "GeeksForGeeks Address Book" (`frontend/src/app/app.component.ts`).

---

## 1. Tech Stack

| Layer    | Technology | Version (package.json) |
|----------|------------|------------------------|
| Frontend | Angular (NgModule-based, not standalone) | ^17.3.0 |
| Frontend | RxJS | ~7.8.0 |
| Frontend | @auth0/angular-jwt (installed and provided, **never used**) | ^5.2.0 |
| Frontend | SCSS (component-scoped; global `styles.scss` is empty) | n/a |
| Frontend tests | Karma + Jasmine (configured, **no spec files exist**) | n/a |
| Backend  | Node.js + Express | ^5.1.0 |
| Backend  | MongoDB via Mongoose | ^8.16.0 |
| Backend  | jsonwebtoken (JWT auth) | ^9.0.2 |
| Backend  | bcryptjs (password hashing) | ^3.0.2 |
| Backend  | cors, dotenv | ^2.8.5, ^16.5.0 |
| Backend  | body-parser (installed, **unused**; `express.json()` is used instead) | ^2.2.0 |
| Dev      | nodemon (used by `npm start`) | ^3.1.10 |

Language: JavaScript (CommonJS) on the backend, TypeScript on the frontend.

---

## 2. Project Structure

```
address_book/
├── backend/
│   ├── server.js                  # Express app, Mongo connection, route mounting
│   ├── controller/
│   │   ├── authController.js      # register, login, get user by id
│   │   └── addressController.js   # address CRUD
│   ├── model/
│   │   ├── User.js
│   │   └── Address.js
│   └── route/
│       ├── authRoutes.js
│       └── addressRoutes.js
└── frontend/
    └── src/app/
        ├── app.module.ts          # root NgModule
        ├── app.routes.ts          # client routes
        ├── app.component.*        # header: title + Login / Register / Logout
        ├── auth.service.ts        # register/login HTTP + auth-state events
        ├── address.service.ts     # address CRUD HTTP calls
        ├── shared.service.ts      # login/register "show form" events
        ├── user/                  # Login + Register forms
        ├── address/               # Address list, view panel, update panel
        └── address-create/        # Create address form
```

---

## 3. Running It Today

### Prerequisites
- Node.js + npm
- MongoDB running locally on `mongodb://localhost:27017` (hardcoded)

### Backend
```bash
cd backend
npm install
# Create backend/.env. It MUST use this exact value (see Known Issues #1):
echo JWT_SECRET=jwtSecret > .env
npm start            # runs: nodemon server.js -> http://localhost:5000
```
- Database name: `address-book` (hardcoded in `server.js`)
- Port: `5000` (hardcoded)
- Mongo connect option `family: 4` (forces IPv4)
- CORS: enabled for **all origins**

### Frontend
```bash
cd frontend
npm install
npm start            # ng serve -> http://localhost:4200
```
- API base URLs are hardcoded to `http://localhost:5000/api/...` in the services.

---

## 4. Data Models (MongoDB / Mongoose)

### 4.1 User (`backend/model/User.js`)
| Field      | Type   | Rules |
|------------|--------|-------|
| `username` | String | required |
| `email`    | String | required, **unique** |
| `password` | String | required; stored as a bcrypt hash (salt rounds = 10) |

- No timestamps (`createdAt`/`updatedAt`).
- No email format validation, no password strength rules.

### 4.2 Address (`backend/model/Address.js`)
| Field         | Type     | Rules |
|---------------|----------|-------|
| `user`        | ObjectId (ref `User`) | required; set to the logged-in user's id on create |
| `firstname`   | String   | required |
| `lastname`    | String   | required |
| `email`       | String   | required (no format check) |
| `phone`       | String   | required (no format check) |
| `addressline` | String   | required (single line only) |
| `state`       | String   | required |
| `pincode`     | String   | required |
| `country`     | String   | required |
| `dob`         | Date     | required (date of birth) |

- Every field is mandatory. There are no optional fields (no notes, company, second phone, etc.).
- No timestamps, no indexes beyond `_id`.
- Each address belongs to exactly one user. There is no sharing.

---

## 5. Backend API (`http://localhost:5000`)

All bodies are JSON. Authenticated endpoints expect `Authorization: Bearer <token>`.

### 5.1 Auth (`/api/auth`)

#### `POST /api/auth/register`
- **Body:** `{ username, email, password }`
- **Logic:** looks up the email; if it exists, rejects. Otherwise hashes the password, saves the user, and issues a JWT.
- **Responses:**
  - `201` → `{ success: true, token, message: "User registered successfully" }`
  - `400` → `{ success: false, message: "User Already Exist" }`
  - `500` → `{ success: false, message: "Server error! New user registration failed" }` (also returned for missing fields)

#### `POST /api/auth/login`
- **Body:** `{ email, password }`
- **Logic:** finds the user by email and compares the password with bcrypt.
- **Responses:**
  - `200` → `{ success: true, message: "User logged in successfully", token }`
  - `400` → `{ success: false, message: "Invalid credentials" }` (same message for an unknown email or a wrong password)
  - `500` → `{ success: false, message: "Internal Server Error, Login unsuccessful" }`

#### `GET /api/auth/user/:id`
- **Auth:** none.
- **Returns:** the full user document, **including the password hash**.
- Not called anywhere by the frontend.

#### JWT details
- Payload: `{ user: { id: <userId> } }`
- Expiry: `3600` seconds (1 hour)
- Signed with `process.env.JWT_SECRET`
- No refresh tokens, no logout/revocation on the server.

### 5.2 Address (`/api/address`)

There is **no auth middleware**. Two handlers decode the token themselves; the others do no auth at all.

| Method | Path | Auth check | Ownership check | Behaviour |
|--------|------|-----------|-----------------|-----------|
| GET    | `/getAllAddress` | Yes (manual) | Yes (filters by `user`) | Returns an array of the caller's addresses. Any failure → `401 { success:false, message }`. |
| GET    | `/getAddressById/:id` | **No** | **No** | Returns the address object, or `null` with 200 if not found. Bad id → `500`. |
| POST   | `/createAddress` | Yes (manual) | n/a (sets `user` from token) | Body: all 9 address fields. `200 { success:true, address }`. Any error (including validation) → `401`. |
| PUT    | `/updateAddress/:id` | **No** | **No** | Overwrites the 9 fields; returns `201 { success:true, address }` (the updated doc). |
| DELETE | `/deleteAddress/:id` | **No** | **No** | `200 { success:true, message:"Address Deleted Successfully" }`, even if the id didn't exist. Error → `500`. |

Notes:
- The token is extracted with `authorization.substring(7)`. A missing header throws and becomes a 401.
- No pagination, sorting, filtering, or search on the server.
- Routes are verb-style (`/createAddress`) rather than REST resources (`POST /addresses`).

---

## 6. Frontend Features (`http://localhost:4200`)

### 6.1 Global Header (`app.component`)
- Shows the title **"GeeksForGeeks Address Book"**.
- Links:
  - **Login**: visible when logged out. Fires a `SharedService` event so `UserComponent` shows the login form, then navigates to `/`.
  - **Register**: visible when logged out. Same mechanism, shows the register form.
  - **Logout**: visible when logged in. Removes `token` from `localStorage`, sets the auth state to false, and navigates to `/`.
- "Logged in" is decided once at startup (a token exists in `localStorage`) or by a login event. **Token expiry is never checked.**
- `app.component.html` still contains about 20 KB of commented-out Angular starter markup.

### 6.2 Client Routes (`app.routes.ts`)
| Path | Component | Notes |
|------|-----------|-------|
| `/` | `UserComponent` | Login / Register |
| `/getAllAddress` | `AddressComponent` | Address list |
| `/getAddressById/:id` | `AddressComponent` | Same list; `:id` is ignored |
| `/createAddress` | `AddressCreateComponent` | Create form |
| `/updateAddress/:id` | `AddressComponent` | Same list; `:id` is ignored |
| `/deleteAddress/:id` | `AddressComponent` | Same list; `:id` is ignored, nothing is deleted |
| `**` | redirect to `/` | |

- **No route guards.** Address pages render when logged out (the list is just empty).

### 6.3 Login (`user.component`, default view at `/`)
- Fields: **Email**, **Password** (HTML `required`, but not enforced; Angular forms still submit).
- On success:
  - Stores the JWT in `localStorage` under the key `token`.
  - Marks the user authenticated and emits the logged-in event (the header switches to Logout).
  - Hides the form and navigates to `/getAllAddress`.
- On failure: shows the red message *"Login unsuccessfull ! Please reload or try in incognito tab"*.

### 6.4 Register (`user.component`)
- Fields: **Username**, **Email**, **Password**.
- On success: shows the server message ("User registered successfully") and switches to the **Login** form.
  The token the server returns is **discarded**, so the user must log in manually.
- On failure (including a duplicate email): shows the generic *"User not registered successfully"*. The server's specific reason is not shown.
- Switching between Login and Register clears all fields and messages.

### 6.5 Address List (`address.component` at `/getAllAddress`)
- On load (if a token exists), fetches all of the user's addresses.
- **"Create New Address"** link → navigates to `/createAddress`.
- Heading "List of Address".
- **Table columns:** First Name, Last Name, Email ID, Phone, Address Line, State, PIN Code, Country, Date of Birth, Actions.
  - DOB is shown as the raw ISO string (e.g. `1990-01-01T00:00:00.000Z`), unformatted.
- **Empty state:** "No Address Available".
- **Row actions:**
  1. **"Get Adress"** (typo in UI): fetches that address by id and opens the **View panel**.
  2. **Update**: opens the **Update panel** prefilled with the row's data.
  3. **Delete**: browser `confirm("Are you sure you want to delete this address?")`, then deletes and removes the row locally.
  - Update/Delete only render if `address.user === getUserId()`. Since the list is already filtered by user, this is always true. `getUserId()` decodes the JWT and `console.log`s on every change-detection cycle for every row.
- No search, sort, filter, or pagination (a `displayedAddressList` copy exists for this but is unused).
- `errorMessage` is set on update/delete failure but **never displayed** in the template.

### 6.6 View Panel (inside the list page)
- Shows all 9 fields in **editable inputs** (bound with `ngModel`), but there is no save button, so edits are silently lost.
- DOB is trimmed to `YYYY-MM-DD` for the date input.
- **X** button closes the panel.
- **"Get All Address"** is a plain `<a href>`, so it does a **full page reload**.

### 6.7 Update Panel (inside the list page)
- Prefilled form with all 9 fields; DOB in a date picker.
- Label bugs: the **State**, **PIN Code**, and **Country** inputs are all labelled **"Address Line:"**.
- Phone and PIN Code use `type="number"`, so leading zeros and `+` country codes are lost or blocked.
- **Update Address** → PUT, then re-fetches the whole list and closes the panel.
- **Cancel** / **X** → closes without saving.

### 6.8 Create Address (`address-create.component` at `/createAddress`)
- Heading "Create New Address".
- Fields: First Name, Last Name, Email, Phone (`number`), Address Line, State, PIN Code (`number`), Country, Date Of Birth (`date`).
- Buttons:
  - **Add Address** → POST; on success clears the form and navigates to `/getAllAddress`.
  - **Clear** → resets the form.
  - **Get All Address** → plain `<a href>` (full page reload).
- No error handling: if the server rejects (e.g. missing fields), nothing is shown to the user.
- No client-side validation feedback.

---

## 7. Authentication Flow (End to End)

```
Register ──► POST /api/auth/register ──► (token ignored) ──► show Login form
Login    ──► POST /api/auth/login ──► token saved in localStorage["token"]
                                      └► navigate to /getAllAddress
Address calls ──► AddressService adds "Authorization: Bearer <token>" per call
                  (token read from localStorage in every component method)
Logout   ──► remove localStorage["token"] ──► navigate to /
```
- No HTTP interceptor; every service method builds its own headers.
- No handling of an expired token (after 1 hour, list/create calls fail silently).
- The token lives in `localStorage`, so it is readable by any script on the page (XSS exposure).

---

## 8. Known Issues and Gaps (Summary)

### Security
1. **JWT secret mismatch:** tokens are signed with `process.env.JWT_SECRET` but verified with a hardcoded `"jwtSecret"`. The app only works if `.env` sets exactly `JWT_SECRET=jwtSecret`.
2. **Unprotected endpoints:** get-by-id, update, and delete need no login and don't check ownership. Anyone with an id can read, change, or delete any address.
3. **Password hash leak:** `GET /api/auth/user/:id` is public and returns the hash.
4. No input validation or sanitisation on any endpoint.
5. CORS open to all origins; no rate limiting on login.

### Backend quality
- Hardcoded config (DB URL, port); `dotenv` only loaded inside `authController`.
- Wrong status codes (validation errors → 401, successful update → 201, not-found → 200 with `null`).
- Odd import path in `server.js` (`require("../backend/route/...")`).
- No central error handler, logging, or tests.

### Frontend quality
- Old NgModule architecture with leftover commented `standalone` code.
- `any` used everywhere; no TypeScript interfaces for User/Address.
- Event communication via `EventEmitter` in services instead of signals/observables state.
- Client routes copy API names; several routes do nothing different.
- UI typos/bugs: "Get Adress", wrong labels in the update form, raw ISO dates, number inputs for phone/PIN.
- Errors swallowed or not displayed; `required` not enforced.
- No loading states, no toasts/notifications, no responsive design work, no accessibility work.
- No tests (Karma configured, zero specs).

### Missing entirely
- Search, sort, filter, pagination
- Profile page / change password / forgot password / email verification
- Contact photos, groups/tags, favourites, notes
- Import/export (CSV, vCard)
- Multiple phones/emails/addresses per contact
- Docker, CI, environment configs, deployment setup
- API documentation (OpenAPI/Swagger)

---

## 9. Feature Checklist (for planning the rebuild)

Mark what to keep, change, or add:

| # | Feature | Exists today | Keep / Change / Drop / Add |
|---|---------|--------------|-----------------------------|
| 1 | User registration (username, email, password) | Yes | |
| 2 | Login with email + password → JWT | Yes | |
| 3 | Logout | Yes (client-side only) | |
| 4 | Auto-login after register | No | |
| 5 | Session expiry handling / refresh tokens | No | |
| 6 | Route guards (block pages when logged out) | No | |
| 7 | List own addresses in a table | Yes | |
| 8 | View single address | Yes (editable-looking but read-only) | |
| 9 | Create address (9 required fields) | Yes | |
| 10 | Update address | Yes | |
| 11 | Delete address with confirmation | Yes (browser confirm) | |
| 12 | Ownership enforcement on server | Partial (list/create only) | |
| 13 | Form validation + error messages | No | |
| 14 | Search / filter / sort | No | |
| 15 | Pagination | No | |
| 16 | Formatted dates / phone / PIN handling | No | |
| 17 | Optional fields (notes, company, etc.) | No | |
| 18 | Multiple phones/emails per contact | No | |
| 19 | Contact photo / avatar | No | |
| 20 | Groups / tags / favourites | No | |
| 21 | Import / export (CSV, vCard) | No | |
| 22 | User profile / change password | No | |
| 23 | Forgot password / email verification | No | |
| 24 | Responsive / mobile UI, dark mode | No | |
| 25 | Automated tests | No | |
| 26 | Docker / CI / deployment | No | |
| 27 | API docs (OpenAPI) | No | |
