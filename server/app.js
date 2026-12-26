import compression from 'compression';
import express from 'express';
import helmet from 'helmet';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkPassword, createReset, endSession, findUser, hashPassword, requireUser, setPassword, startSession, useReset } from './auth.js';
import { isTimezone, localDate } from './dates.js';
import { tx } from './db/pool.js';
import { roleById } from './content/roles.js';
import * as learning from './learning.js';

const SAMPLE_ID = 'python-list-vs-tuple';
const dist = fileURLToPath(new URL('../client/dist', import.meta.url));

const timezone = z.string().max(64).refine(isTimezone, 'Unknown timezone.');
const name = z.string().trim().min(1, 'Enter your name.').max(60, 'Use a shorter name.');
const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email, like you@example.com.'));
const newPassword = z.string().min(8, 'Use a password with at least 8 characters.').max(128, 'Use a password with no more than 128 characters.');
const goal = z.string().refine((id) => Boolean(roleById(id)), 'Choose one of the goals.');
const signup = z.object({
  name,
  email,
  password: newPassword,
  timezone,
});
const login = z.object({ email: z.string().trim().toLowerCase().max(254), password: z.string().max(128) });

// The same for every visitor, so the host's network can keep a copy and answer without waking the database.
const SHARED = 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400';

/** `siteUrl` is the public address. Links in emails use it, never the address in the request, which can be faked. */
export function createApp({ pool, now = () => new Date(), limits = true, mailer = null, siteUrl = '', contact = '', ipHeader = '', background = (work) => work }) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null, 'img-src': ["'self'", 'data:'], 'style-src': ["'self'", "'unsafe-inline'"] } } }));
  app.use(compression());
  app.use(express.json({ limit: '10kb' }));

  const api = express.Router();
  const limit = (minutes, max, error, options = {}) => (limits
    ? rateLimit({ windowMs: minutes * 60_000, limit: max, standardHeaders: true, legacyHeaders: false, message: { error }, keyGenerator: byAddress, ...options })
    : (_req, _res, next) => next());
  // Behind some hosts every visitor looks like the host's own proxy. `ipHeader` names the header holding the real address.
  const byAddress = (req) => ipKeyGenerator((ipHeader && req.get(ipHeader)) || req.ip);
  const byEmail = (req) => `${byAddress(req)} ${String(req.body?.email ?? '').trim().toLowerCase().slice(0, 254)}`;
  const byUser = (req) => req.user.id;
  // A whole class can share one address, so guessing is limited per account and the address limits are generous.
  const networkLimit = limit(15, 300, 'Too many attempts from your network. Try again in 15 minutes.');
  const loginLimit = limit(15, 10, 'Too many failed attempts. Try again in 15 minutes, or reset your password.', { keyGenerator: byEmail, skipSuccessfulRequests: true });
  const forgotLimit = limit(60, 4, 'Several links were already sent. Check your spam folder, or try again in an hour.', { keyGenerator: byEmail });
  const passwordLimit = limit(15, 10, 'Too many attempts. Try again in 15 minutes.', { keyGenerator: byUser });
  const reportLimit = limit(60, 20, 'You have reached the report limit. Try again in an hour.', { keyGenerator: (req) => (req.user.email ? req.user.id : byAddress(req)) });
  const guestLimit = limit(15, 300, 'Too many new visitors from your network. Try again in 15 minutes.');
  const publicUser = (u) => ({ name: u.name, email: u.email, timezone: u.timezone, goal: u.goal, guest: !u.email });
  const user = requireUser(pool);
  const NO_PASSWORD = 'A guest has no password. Create an account first.';
  /** Starts a session on an account, and brings along whatever was learned on this device as a guest. */
  const enter = async (req, res, userId) => {
    const current = await findUser(pool, req, res);
    if (current && !current.email) await tx(pool, (db) => learning.mergeGuest(db, current.id, userId));
    await startSession(pool, res, userId);
  };
  const today = (req) => localDate(req.user.timezone, now());

  api.use(limit(1, 1200, 'Too many requests. Try again in a minute.'));
  api.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

  // Hosts call /health every few seconds. It leaves the database alone so Neon can sleep.
  api.get('/health', (_req, res) => res.json({ ok: true }));
  api.get('/ready', async (_req, res) => { await pool.query('select 1'); res.json({ ok: true }); });
  api.get('/config', (_req, res) => res.set('Cache-Control', SHARED).json({ canReset: Boolean(mailer && siteUrl), contact }));

  // Lets a visitor learn before signing up. Called when they pick their first subject, never for just looking around.
  api.post('/guest', guestLimit, async (req, res) => {
    const data = z.object({ timezone, goal: goal.optional() }).parse(req.body);
    const current = await findUser(pool, req, res);
    if (current) return res.json(publicUser(current));
    const { rows: [u] } = await pool.query('insert into users (timezone, goal) values ($1, $2) returning *', [data.timezone, data.goal ?? null]);
    await startSession(pool, res, u.id);
    res.status(201).json(publicUser(u));
  });

  api.post('/signup', networkLimit, async (req, res) => {
    const data = signup.parse(req.body);
    const taken = () => res.status(409).json({ error: 'An account with this email already exists. Log in instead.' });
    const guest = await findUser(pool, req, res);
    if (guest && !guest.email) {
      const { rows: [u] } = await pool.query(
        `update users set name = $2, email = $3, password_hash = $4 where id = $1 and email is null returning *`,
        [guest.id, data.name, data.email, await hashPassword(data.password)]).catch((err) => { if (err.code === '23505') return { rows: [] }; throw err; });
      if (!u) return taken();
      // A new session, so a cookie from before the account existed cannot open it.
      await endSession(pool, req, res);
      await startSession(pool, res, u.id);
      return res.status(201).json(publicUser(u));
    }
    const { rows: [u] } = await pool.query(
      `insert into users (name, email, password_hash, timezone) values ($1, $2, $3, $4)
       on conflict do nothing returning *`, [data.name, data.email, await hashPassword(data.password), data.timezone]);
    if (!u) return taken();
    await startSession(pool, res, u.id);
    res.status(201).json(publicUser(u));
  });

  api.post('/login', networkLimit, loginLimit, async (req, res) => {
    const data = login.parse(req.body);
    const { rows: [u] } = await pool.query('select * from users where lower(email) = $1', [data.email]);
    if (!(await checkPassword(data.password, u?.password_hash))) {
      return res.status(401).json({ error: 'The email or password is incorrect.' });
    }
    await enter(req, res, u.id);
    res.json(publicUser(u));
  });

  // Always the same reply, so nobody can use it to find out who has an account.
  api.post('/forgot', networkLimit, forgotLimit, async (req, res) => {
    const data = z.object({ email }).parse(req.body);
    if (!mailer || !siteUrl) return res.status(503).json({ error: 'Password reset is not available yet.' });
    const send = async () => {
      const token = await createReset(pool, data.email);
      // The secret sits after the #, which browsers never send to a server or write in its logs.
      if (token) await mailer({ to: data.email, subject: 'Reset your Roz password', text: `We received a request to reset the password for your Roz account.\n\nUse this link to set a new password. It expires in 30 minutes and works once:\n${siteUrl}/reset#${token}\n\nIf you did not request this, you can ignore this email. Your password will not change.\n\nRoz\n${siteUrl}` });
    };
    background(send().catch((err) => console.error('Reset email failed:', err.message)));
    res.status(204).end();
  });
  api.post('/reset', networkLimit, async (req, res) => {
    const data = z.object({ token: z.string().max(100), password: newPassword }).parse(req.body);
    const userId = await tx(pool, async (db) => {
      const id = await useReset(db, data.token);
      if (id) await setPassword(db, id, data.password);
      return id;
    });
    if (!userId) return res.status(400).json({ error: 'This link has expired or has already been used. Request a new one.' });
    await enter(req, res, userId);
    const { rows: [u] } = await pool.query('select * from users where id = $1', [userId]);
    res.json(publicUser(u));
  });

  api.post('/logout', async (req, res) => { await endSession(pool, req, res); res.status(204).end(); });

  // Open to everyone, used on the landing page.
  let sample = { until: 0 };
  api.get('/sample', async (_req, res) => {
    if (sample.until < Date.now()) {
      sample = { until: Date.now() + 10 * 60_000, data: { question: await learning.getSample(pool, SAMPLE_ID) } };
    }
    res.set('Cache-Control', SHARED).json(sample.data);
  });

  // null means "not logged in", which is normal for a visitor.
  api.get('/me', async (req, res) => { const u = await findUser(pool, req, res); res.json(u && publicUser(u)); });
  api.patch('/me', user, async (req, res) => {
    const data = z.object({ name: name.optional(), timezone: timezone.optional(), goal: goal.optional() }).parse(req.body);
    const { rows: [u] } = await pool.query(
      'update users set name = coalesce($2, name), timezone = coalesce($3, timezone), goal = coalesce($4, goal) where id = $1 returning *',
      [req.user.id, data.name ?? null, data.timezone ?? null, data.goal ?? null]);
    res.json(publicUser(u));
  });
  const confirmPassword = async (req, password) => {
    const { rows: [u] } = await pool.query('select password_hash from users where id = $1', [req.user.id]);
    if (!(await checkPassword(password, u.password_hash))) throw new learning.UserError('The current password is incorrect.');
  };
  api.put('/me/password', user, passwordLimit, async (req, res) => {
    if (!req.user.email) throw new learning.UserError(NO_PASSWORD);
    const data = z.object({ password: z.string().max(128), next: newPassword }).parse(req.body);
    await confirmPassword(req, data.password);
    await tx(pool, (db) => setPassword(db, req.user.id, data.next));
    await startSession(pool, res, req.user.id);
    res.status(204).end();
  });
  api.delete('/me', user, passwordLimit, async (req, res) => {
    const { password } = z.object({ password: z.string().max(128).default('') }).parse(req.body ?? {});
    if (req.user.email) await confirmPassword(req, password);
    await endSession(pool, req, res);
    await pool.query('delete from users where id = $1', [req.user.id]);
    res.status(204).end();
  });

  api.get('/today', user, async (req, res) => res.json(await learning.getToday(pool, req.user, today(req))));
  // Visitors can look through the subjects too.
  api.get('/tracks', async (req, res) => res.json(await learning.listTracks(pool, (await findUser(pool, req, res))?.id)));
  api.put('/tracks/:id', user, async (req, res) => {
    const { active } = z.object({ active: z.boolean() }).parse(req.body);
    await learning.setTrack(pool, req.user.id, req.params.id, active);
    res.status(204).end();
  });
  api.get('/learned', user, async (req, res) => res.json(await learning.listLearned(pool, req.user.id)));
  api.get('/questions/:id', user, async (req, res) =>
    res.json(await learning.getQuestion(pool, req.user, req.params.id, today(req), { again: req.query.again === '1' })));
  api.post('/questions/:id/answer', user, async (req, res) => {
    const { choice } = z.object({ choice: z.number().int().min(0) }).parse(req.body);
    res.json(await learning.answer(pool, req.user, req.params.id, choice, today(req)));
  });
  api.put('/questions/:id/saved', user, async (req, res) => {
    const { saved } = z.object({ saved: z.boolean() }).parse(req.body);
    await learning.setSaved(pool, req.user.id, req.params.id, saved);
    res.status(204).end();
  });
  api.post('/questions/:id/report', user, reportLimit, async (req, res) => {
    const { note } = z.object({ note: z.string().trim().min(5, 'Add a few more details.').max(500, 'Keep it under 500 characters.') }).parse(req.body);
    await learning.report(pool, req.user, req.params.id, note, today(req));
    res.status(204).end();
  });
  api.use((_req, res) => res.status(404).json({ error: 'Not found.' }));
  app.use('/api', api);

  app.get('/robots.txt', (_req, res) => res.type('text').send(`User-agent: *\nDisallow: /api/\n${siteUrl && `Sitemap: ${siteUrl}/sitemap.xml\n`}`));
  app.get('/sitemap.xml', (_req, res) => res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/goals', '/tracks', '/signup', '/privacy'].map((p) => `<url><loc>${siteUrl}${p}</loc></url>`).join('')}</urlset>`));

  if (existsSync(`${dist}/index.html`)) {
    const page = readFileSync(`${dist}/index.html`, 'utf8').replaceAll('__SITE_URL__', siteUrl);
    app.use('/assets', express.static(`${dist}/assets`, { immutable: true, maxAge: '1y', fallthrough: false }));
    app.use(express.static(dist, { index: false, maxAge: '1h' }));
    app.get('/{*path}', (req, res) => {
      if (/\.\w+$/.test(req.path)) return res.status(404).type('text').send('Not found');
      res.set('Cache-Control', 'no-cache').type('html').send(page);
    });
  }

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.issues[0].message });
    if (err instanceof learning.UserError) return res.status(err.status).json({ error: err.message });
    if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: 'The request could not be processed.' });
    console.error(`${req.method} ${req.path} failed:`, err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return app;
}
