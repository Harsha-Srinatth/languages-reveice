# Roz

A website for learning tech interview topics a little every day. *Roz* means "daily" in Hindi.

- 41 goals in AI, data, web, software, cloud and security, such as AI Engineer, Data Analyst or Full-Stack Developer, with a search. A goal shows only the subjects it needs, in the order to learn them, and suggests the next one
- 34 subjects. Every question has a short explanation, a diagram and a quick check
- Days 1 to 20 have 40 written lessons for each subject: two easy questions a day, then one easy, one medium and one hard from day 11, then an interview task with a practice question from day 16
- From day 21 there is no last day. Each day brings two new practice questions and one to revise, starting with what the learner got wrong
- Visitors can learn without an account. Signing up keeps their progress, and unused guest data is deleted within 60 days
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

### Vercel

The live site is https://roz-learn.vercel.app. [vercel.json](vercel.json) holds the setup. In Vercel, import this repository, add `DATABASE_URL` (the pooled Neon connection string) under Environment Variables, and deploy. Every push to `main` then updates the site, the tables and the questions.

After changing a setting in Vercel, redeploy for it to take effect. Request limits are counted per running copy of the server, so they are looser there than on a single server.

### Render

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
| `BREVO_API_KEY`, `MAIL_FROM` | "Forgot password" emails. Without them the link is hidden. See below |
| `CONTACT_EMAIL` | Shown to everyone on the privacy page |
| `CLIENT_IP_HEADER` | `cf-connecting-ip` on Render, so each visitor is counted separately. Leave empty on other hosts |

### Password emails

Brevo's free plan sends 300 emails a day and needs no card.

1. Sign up at brevo.com, then add and verify a sender. A Gmail address is fine to start
2. Create an API key. Set `BREVO_API_KEY` to it and `MAIL_FROM` to the sender
3. Check it with `npm run test:email -- you@example.com`

With a Gmail sender, Brevo shows its own address in place of yours, so more emails can land in spam. A domain you own fixes that.

Brevo can also block servers it does not know, and free hosts change address. If emails fail with 401 on the live site, open Security, then Authorized IPs, in Brevo.

`/api/health` says the site is running. `/api/ready` also checks the database, so do not call it often: it keeps Neon awake.

## Change the questions

Each subject is one file in `server/content/`, and its five interview tasks are in `server/content/advanced/`. The goals are in `server/content/roles.js`. Write the correct option first in `k`; the site shuffles the options. Adding a full day of lessons (one easy, one medium, one hard) moves the start of practice one day later.

Practice comes from `server/content/practice/`: 10 question makers for each subject. A maker picks new numbers and works out the right answer in code, so practice is free and never runs out. Each one is used about every fifth day, and none asks the same check twice in three years. To add variety, add a maker. This also changes which practice comes on days nobody has reached yet. Days already reached stay the same.

| Command | What it checks |
| --- | --- |
| `npm test` | Content, dates and learning rules. Set `TEST_DATABASE_URL` to an empty database with "test" in its name to include the API |
| `node --env-file=.env scripts/check-content.js python` | Runs each code sample and compares it with the output shown |
| `node --env-file=.env scripts/check-content.js --practice=10 python` | The same for the first 10 questions of each practice maker |
| `npm run check:links` | Opens every learning link |

The Excel and Power BI samples are run in the real Excel, so checking these two subjects needs Windows with Excel 2021 or newer.

Learners can report a mistake under any question. Read the reports with `npm run reports`.
