# Roz

A website for learning tech interview topics a little every day. *Roz* means "daily" in Hindi.

- 12 subjects, 35 questions each (420 in total), written in plain English with a picture and a quick check
- Days 1 to 10: two easy questions. Days 11 to 15: one easy, one medium, one hard. After that: three revision questions a day
- Finish one subject to keep the streak. Miss a full day and it goes to 0, but the questions wait where you stopped

Built with React, Node, Express and Postgres (Neon).

## Run it

You need Node 22.9 or newer and a Postgres database.

1. `npm install`
2. Copy `.env.example` to `.env` and paste your database address
3. `npm run db:setup` creates the tables and loads the questions. It is safe to run again
4. `npm run dev`, then open http://localhost:5180

Without an email key, "Forgot password" emails are printed in the terminal.

## Put it online

[render.yaml](render.yaml) sets everything up on Render's free plan. The code must be in a GitHub repository first.

1. On Render, choose New, then Blueprint, and pick the repository
2. Paste `DATABASE_URL` when asked: the pooled connection string of your Neon project
3. Fill in the email settings now, or leave them empty and add them later

Every deploy also updates the tables and questions. Free Render sites sleep after 15 minutes without visitors, and the next visit takes about a minute to load.

On another host: build with `npm ci && npm run build && npm run db:setup`, start with `npm start`, and set `NODE_ENV=production`, `DATABASE_URL` and `APP_URL`. Do not set `API_PORT`.

### Settings

| Setting | What it is for |
| --- | --- |
| `DATABASE_URL` | Neon connection string. Required |
| `APP_URL` | The public address, with https. Needed when you use your own domain |
| `BREVO_API_KEY`, `MAIL_FROM` | "Forgot password" emails. Without them the link is hidden. Use a sender on your own domain, because Brevo replaces Gmail senders |
| `CONTACT_EMAIL` | Shown to everyone on the privacy page |
| `CLIENT_IP_HEADER` | `cf-connecting-ip` on Render, so each visitor is counted separately. Leave empty on other hosts |

`/api/health` says the site is running. `/api/ready` also checks the database, so do not call it often: it keeps Neon awake.

## Change the questions

Each subject is one file in `server/content/`. Write the correct option first in `k`; the site shuffles the options.

| Command | What it checks |
| --- | --- |
| `npm test` | Content, dates and learning rules. Set `TEST_DATABASE_URL` to an empty database with "test" in its name to include the API |
| `node --env-file=.env scripts/check-content.js python` | Runs each code sample and compares it with the output shown |
| `npm run check:links` | Opens every learning link |

Learners can report a mistake under any question. Read the reports with `npm run reports`.
