// Lists the mistakes learners have reported, newest first.
import { createPool } from '../server/db/pool.js';

const pool = createPool();
const { rows } = await pool.query(
  `select r.created_at, r.question_id, q.title, r.note from reports r join questions q on q.id = r.question_id order by r.created_at desc limit 100`);
for (const r of rows) console.log(`${r.created_at.toISOString().slice(0, 10)}  ${r.question_id}\n  ${r.title}\n  "${r.note}"\n`);
console.log(rows.length ? `${rows.length} shown.` : 'No reports yet.');
await pool.end();
