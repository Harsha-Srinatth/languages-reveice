// Vercel runs the API from this file. Pages come from client/dist, as set in vercel.json.
import { attachDatabasePool, waitUntil } from '@vercel/functions';
import { sweep } from '../server/auth.js';
import { start } from '../server/start.js';

// Vercel pauses the code after each reply, so work that continues past it has to be announced.
const { app, pool } = start(process.env, { background: waitUntil });
attachDatabasePool(pool);

let swept = false;
export default function handler(req, res) {
  if (!swept) {
    swept = true;
    waitUntil(sweep(pool).catch((err) => console.error('Clean-up failed:', err.message)));
  }
  return app(req, res);
}
