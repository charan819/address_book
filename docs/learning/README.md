# Learning Notes: How Address Book v2 Works

These notes explain the project in plain English. You don't need to know how to code to start.
Read them in order. Each one ends with **"Check yourself"** questions. Try answering out loud
(as if in an interview) before moving on.

| # | Lesson | You'll understand |
|---|--------|-------------------|
| 01 | [The big picture](01-big-picture.md) | The 3 parts of the app and the journey of one click |
| 02 | [How to read code](02-reading-code.md) | Enough JavaScript/TypeScript to follow any file in this project |
| 03 | [The backend](03-backend.md) | Express, middleware, routes → controllers → services, validation, errors |
| 04 | [How login works](04-how-login-works.md) | Password hashing, JWT tokens, refresh cookies, guards, the interceptor |
| 05 | [Security fixes](05-security-fixes.md) | What was broken in the old app and how each problem was fixed |
| 06 | [The database](06-database.md) | MongoDB, Mongoose, embedding, indexes, Docker, Compass |
| 07 | [The frontend](07-frontend.md) | Angular components, signals, routing, forms, Material |
| 08 | [Testing](08-testing.md) | The three kinds of tests and what each one proves |
| 09 | [Interview prep](09-interview-prep.md) | Your project story + practice questions with answers |
| 10 | [Deployment](10-deployment.md) | GitHub, CI, Render, MongoDB Atlas, environment variables |

## How to study
1. **Read** a lesson.
2. **Open the files it mentions** in VS Code and find the lines it talks about.
3. **Run it**: start the app (`npm run dev`) and do the thing the lesson describes.
4. **Explain it out loud** in your own words. If you get stuck, re-read that part.
5. **Change something small** (each lesson suggests one), see what happens, then undo it
   (`git checkout -- <file>` puts a file back the way it was).

Tip: you can ask Claude to quiz you on any lesson, or to explain any file line by line.
