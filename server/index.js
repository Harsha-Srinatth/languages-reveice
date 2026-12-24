import { sweep } from './auth.js';
import { start } from './start.js';

const port = Number(process.env.API_PORT || process.env.PORT) || 4100;
const { app, pool } = start();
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
