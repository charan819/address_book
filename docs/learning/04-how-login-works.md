# 04: How Login Works

## Step 1: Passwords are never stored
When you register, the backend runs your password through **bcrypt**, a deliberately slow one-way
"scrambler". Only the scrambled result (`passwordHash`) is saved.
```js
const passwordHash = await bcrypt.hash(password, 12);           // authService.register
const ok = await bcrypt.compare(password, user.passwordHash);   // authService.login
```
You can't turn a hash back into the password. On login we hash what you typed and compare.
If the database leaked, attackers would only get hashes, and bcrypt's slowness makes guessing very expensive.

Also: the login error is the same ("Email or password is incorrect") whether the email or the password was
wrong, so the login form can't be used to discover who has an account.

## Step 2: Two tokens

| | **Access token** | **Refresh token** |
|---|---|---|
| What | A **JWT**: a signed note saying "this is user 6b1e…, valid until 10:15" | A long random string |
| Lifetime | 15 minutes | 7 days |
| Where it's kept | In **memory** in the Angular app (a private variable) | In an **httpOnly cookie** |
| Sent | On every API call: `Authorization: Bearer …` | Automatically by the browser, only to `/api/v1/auth/*` |
| Stored on server? | No; the signature proves it's real | Yes, as a SHA-256 hash in the `refreshtokens` collection |

**What's a JWT?** Three parts separated by dots: header.payload.signature. The payload (user id + expiry)
is readable by anyone, but the **signature** can only be made with our secret (`JWT_ACCESS_SECRET`).
If anyone changes the payload, the signature no longer matches, and `requireAuth` rejects it.

**Why two tokens?**
- A short access token limits the damage if one is stolen (it dies in 15 minutes).
- The refresh token can't be read by JavaScript (`httpOnly`), so a malicious script can't steal it.
  `sameSite: strict` means other websites can't make your browser send it.
- Because refresh tokens are stored on the server, **logout really ends the session** (we delete it), and
  changing your password ends all sessions.
- **Rotation:** every refresh token works **once**. Each refresh deletes the old one and issues a new pair.

The old app kept one 1-hour token in `localStorage`, readable by any script on the page.

## Step 3: The full flow

```
LOGIN
 Browser ──POST /auth/login {email,password}──► API: check bcrypt → issueTokens()
 Browser ◄── { user, accessToken } + Set-Cookie: rt=…(httpOnly) ──
 Angular keeps accessToken in memory, user in a signal.

NORMAL REQUEST
 Browser ──GET /contacts + Authorization: Bearer <access>──► requireAuth verifies signature → req.userId

ACCESS TOKEN EXPIRED (after 15 min)
 Browser ──GET /contacts──► 401 TOKEN_EXPIRED
 Interceptor ──POST /auth/refresh (cookie sent automatically)──► API: valid? delete old, issue new pair
 Interceptor retries GET /contacts with the new token ──► 200   (the user notices nothing)

PAGE RELOAD
 Memory is wiped → app starts → restoreSession() calls /auth/refresh → logged in again (if cookie valid)

LOGOUT
 POST /auth/logout → server deletes the refresh token, clears the cookie → Angular forgets the token
```

## The pieces in the code

| Piece | File | Job |
|---|---|---|
| `authService` (backend) | `backend/src/services/authService.js` | register, login, issueTokens, rotateRefreshToken, logout, changePassword |
| `authController` | `backend/src/controllers/authController.js` | sets/clears the cookie (`httpOnly`, `secure` in production, `sameSite: strict`, `path: /api/v1/auth`) |
| `requireAuth` | `backend/src/middleware/requireAuth.js` | verifies the access token on protected routes |
| Rate limit | `backend/src/middleware/rateLimit.js` | max 20 login/register attempts per 15 min per IP |
| `AuthService` (frontend) | `frontend/src/app/core/auth.service.ts` | holds the token + `user` signal; `refresh()` shares one call if many requests fail at once |
| Interceptor | `frontend/src/app/core/auth.interceptor.ts` | adds the header; on 401 refreshes once and retries |
| Guards | `frontend/src/app/core/auth.guards.ts` | `authGuard` sends logged-out users to /login (and back afterwards); `guestGuard` keeps logged-in users off /login |
| Startup | `frontend/src/app/app.config.ts` | `provideAppInitializer(() => restoreSession())` |

## Authentication vs authorization
- **Authentication** = *who are you?* (login, tokens, `requireAuth`)
- **Authorization** = *are you allowed to do this?* (every query filtered by `owner: req.userId`; see lesson 05)

## Try it
1. Log in, press F12 → **Application** → **Cookies** → `localhost`. You'll see `rt` with *HttpOnly* ✔.
   In the Console type `document.cookie`: `rt` is **not** shown. That's httpOnly working.
2. Paste an access token from the Network tab into https://jwt.io: you can read the payload, but you can't
   create a valid one without the secret.
3. In `backend/.env` set `ACCESS_TOKEN_TTL=10s`, restart, log in, wait 15 s, click around. Watch the Network
   tab: a 401, then `/auth/refresh`, then the retry succeeds. Set it back to `15m` afterwards.

## Check yourself
1. Why do we hash passwords, and why bcrypt specifically?
2. What's in a JWT and what stops someone from editing it?
3. Why two tokens? Where is each stored and why?
4. What happens when the access token expires while you're using the app?
5. Explain authentication vs authorization.
