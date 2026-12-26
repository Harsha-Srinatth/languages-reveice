import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb);
const COOKIE = 'roz_session';
const MAX_AGE = 60 * 24 * 60 * 60 * 1000; // 60 days
const PARAMS = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const sha = (s) => createHash('sha256').update(s).digest('hex');

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 32, PARAMS);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

// Compared against when the email is unknown, so both cases take the same time.
const decoy = await hashPassword(randomBytes(16).toString('hex'));

export async function checkPassword(password, stored) {
  const [salt, key] = (stored ?? decoy).split(':').map((h) => Buffer.from(h, 'hex'));
  const got = await scrypt(password, salt, 32, PARAMS);
  return timingSafeEqual(got, key) && Boolean(stored);
}

const cookieOptions = () => ({
  httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production',
});

export async function startSession(db, res, userId) {
  const token = randomBytes(32).toString('base64url');
  await db.query('delete from sessions where user_id = $1 and expires_at < now()', [userId]);
  await db.query('insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)',
    [sha(token), userId, new Date(Date.now() + MAX_AGE)]);
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: MAX_AGE });
}

const readToken = (req) =>
  req.headers.cookie?.split(';').map((c) => c.trim().split('=')).find(([k]) => k === COOKIE)?.[1];

export async function endSession(db, req, res) {
  const token = readToken(req);
  if (token) await db.query('delete from sessions where token_hash = $1', [sha(token)]);
  res.clearCookie(COOKIE, cookieOptions());
}

/** The signed-in user, or null. Someone who keeps coming back is never logged out. */
export async function findUser(db, req, res) {
  const token = readToken(req);
  if (!token) return null;
  const { rows: [row] } = await db.query(
    `select u.id, u.email, u.name, u.timezone, u.goal, s.expires_at from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`, [sha(token)]);
  if (!row) return null;
  const { expires_at: expires, ...user } = row;
  if (expires - Date.now() < MAX_AGE / 2) {
    await db.query('update sessions set expires_at = $2 where token_hash = $1', [sha(token), new Date(Date.now() + MAX_AGE)]);
    res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: MAX_AGE });
  }
  return user;
}

export function requireUser(db) {
  return async (req, res, next) => {
    req.user = await findUser(db, req, res);
    if (!req.user) return res.status(401).json({ error: 'Please log in again.' });
    next();
  };
}

const RESET_MINUTES = 30;

/** Returns the secret for a reset link, or null when nobody has this email. */
export async function createReset(db, email) {
  const { rows: [u] } = await db.query('select id from users where lower(email) = $1', [email]);
  if (!u) return null;
  const token = randomBytes(32).toString('base64url');
  await db.query('delete from password_resets where user_id = $1', [u.id]);
  await db.query('insert into password_resets (token_hash, user_id, expires_at) values ($1, $2, $3)',
    [sha(token), u.id, new Date(Date.now() + RESET_MINUTES * 60_000)]);
  return token;
}

/** Spends the link and returns its user id. A link works once. */
export async function useReset(db, token) {
  const { rows: [r] } = await db.query('delete from password_resets where token_hash = $1 returning user_id, expires_at > now() as fresh', [sha(token)]);
  return r?.fresh ? r.user_id : null;
}

/** Changing a password signs out every device. */
export async function setPassword(db, userId, password) {
  await db.query('update users set password_hash = $2 where id = $1', [userId, await hashPassword(password)]);
  await db.query('delete from sessions where user_id = $1', [userId]);
  await db.query('delete from password_resets where user_id = $1', [userId]);
}

export async function sweep(db) {
  await db.query('delete from sessions where expires_at < now()');
  await db.query('delete from password_resets where expires_at < now()');
  // A guest without a session can never come back to their progress.
  await db.query(`delete from users u where email is null and created_at < now() - interval '1 day'
    and not exists (select 1 from sessions s where s.user_id = u.id)`);
}
