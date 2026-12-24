import { createApp } from './app.js';
import { sweep } from './auth.js';
import { createPool } from './db/pool.js';
import { createMailer } from './mail.js';

const production = process.env.NODE_ENV === 'production';
const pool = createPool(process.env.DATABASE_URL, { query_timeout: 15_000 });
const port = Number(process.env.API_PORT || process.env.PORT) || 4100;
// Render fills in RENDER_EXTERNAL_URL by itself. Elsewhere, set APP_URL.
const siteUrl = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || (production ? '' : 'http://localhost:5180')).replace(/\/+$/, '');
const mailer = createMailer();
if (production && !(mailer && siteUrl)) console.warn('"Forgot password" is off. Set BREVO_API_KEY, MAIL_FROM and APP_URL to turn it on.');

const app = createApp({ pool, mailer, siteUrl, contact: process.env.CONTACT_EMAIL ?? '', ipHeader: process.env.CLIENT_IP_HEADER ?? '' });
const server = app.listen(port, (err) => {
  if (err) { console.error(`Could not start on port ${port}:`, err.message); process.exit(1); }
  console.log(`Roz is running on http://localhost:${port}`);
});

const clean = () => sweep(pool).catch((err) => console.error('Clean-up failed:', err.message));
clean();
setInterval(clean, 24 * 60 * 60_000).unref();

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => pool.end().then(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
