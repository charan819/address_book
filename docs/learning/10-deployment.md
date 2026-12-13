# 10: Deployment (putting it on the internet for free)

## The pieces

```
 you push code ──► GitHub ──(runs tests: GitHub Actions CI)
                     │
                     └─(push to main)──► Render ──builds & runs──► https://<your-app>.onrender.com
                                                                         │
                                                       Express serves the website AND /api/...
                                                                         │
                                                                         ▼
                                                              MongoDB Atlas (database)
 UptimeRobot ──visits /api/v1/health every 10 min──► keeps the free Render app awake
```

| Service | Job | Cost |
|---|---|---|
| **GitHub** | Stores the code; interviewers read it there | Free |
| **GitHub Actions** | Runs all tests on every push / pull request (`.github/workflows/ci.yml`) | Free for public repos |
| **Render** | Builds the app and runs it on a public HTTPS address (`render.yaml`) | Free web service |
| **MongoDB Atlas** | The database, in the cloud | Free M0 cluster |
| **UptimeRobot** | Visits the site regularly so it doesn't fall asleep | Free |

**Why not just GitHub?** GitHub Pages can only host static files (HTML/CSS/JS). Our app also needs a running
Node.js server and a database, so the code lives on GitHub and runs on Render.

## One service instead of two
In development there are two servers (Angular on 4200, API on 5000) plus a proxy. In production,
`npm run build` turns the Angular app into plain files (`frontend/dist/frontend/browser`), and Express serves
them itself (`backend/src/app.js`, the "Production: serve the Angular website" block).
- Site and API are on **one address**, so the secure `sameSite: strict` login cookie works and no CORS is needed.
- Unknown page URLs (like `/contacts/123` after a refresh) get `index.html`, and Angular's router shows the
  right page. This is called an **SPA fallback**.

## Environment variables in production
Settings that differ per environment, or are secret, are **not** in the code:

| Variable | Where it comes from |
|---|---|
| `NODE_ENV=production` | `render.yaml` |
| `JWT_ACCESS_SECRET` | Render generates a random one (`generateValue: true`) |
| `MONGODB_URI` | You paste your Atlas connection string into Render (`sync: false`) |
| `PORT` | Render sets it automatically |

`backend/src/config/env.js` checks them at startup. If one is missing, the app refuses to start with a clear message.

## What changes in production mode
- `secure` cookies (only sent over HTTPS; Render gives us HTTPS automatically)
- `trust proxy`: Render forwards requests through a proxy; this lets rate limiting see real visitor IPs
- A Content-Security-Policy header (from `helmet`) only allows scripts/styles from our own site and fonts from
  Google Fonts, which blocks injected scripts
- No dev-only hints in the UI (`isDevMode()` is false)

## The deploy flow (CI/CD)
1. You push to a branch → GitHub Actions runs **backend tests, a frontend build, and browser tests**.
2. You open a pull request into `main` → the same checks show ✓ or ✗ on the PR.
3. You merge → Render sees the new commit on `main`, runs `npm run build:prod`, then `npm start`, checks
   `/api/v1/health`, and switches traffic to the new version. If the health check fails, the old version stays up.

**CI** = Continuous Integration (test every change automatically).
**CD** = Continuous Deployment (deploy every change to `main` automatically).

## Free-tier facts to know
- Render free apps sleep after 15 minutes without visitors; the next visit wakes it (~30–60 s). UptimeRobot
  visiting every 10 minutes prevents that. One always-on app uses ~744 of the 750 free hours per month.
- Atlas M0: 512 MB storage, which is plenty for an address book.
- Atlas "Network Access" is set to allow `0.0.0.0/0` because Render's free tier has no fixed IP address.
  Security still comes from the database username + strong password in the connection string.

## Check yourself
1. Why can't GitHub Pages host this app?
2. Why does Express serve the Angular files in production?
3. What is an SPA fallback and why is it needed?
4. Where does the production JWT secret come from, and why isn't it in the code?
5. Explain CI/CD using this project.
