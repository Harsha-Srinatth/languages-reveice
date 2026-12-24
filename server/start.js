import { createApp } from './app.js';
import { createPool } from './db/pool.js';
import { createMailer } from './mail.js';

/** Builds the app from the environment. Used by the normal server and by Vercel. */
export function start(env = process.env, extra = {}) {
  const production = env.NODE_ENV === 'production' || Boolean(env.VERCEL);
  const pool = createPool(env.DATABASE_URL, { query_timeout: 15_000 });
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  // Render and Vercel fill in their own address. Elsewhere, set APP_URL.
  const siteUrl = (env.APP_URL || env.RENDER_EXTERNAL_URL || vercel || (production ? '' : 'http://localhost:5180')).replace(/\/+$/, '');
  const mailer = createMailer({ ...env, NODE_ENV: production ? 'production' : env.NODE_ENV });
  if (production && !(mailer && siteUrl)) console.warn('"Forgot password" is off. Set BREVO_API_KEY, MAIL_FROM and APP_URL to turn it on.');
  const app = createApp({ pool, mailer, siteUrl, contact: env.CONTACT_EMAIL ?? '', ipHeader: env.CLIENT_IP_HEADER ?? '', ...extra });
  return { app, pool };
}
