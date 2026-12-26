// Creates the tables and loads the question bank. Safe to run again after editing content.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { tracks } from '../content/index.js';
import { planTrack } from '../content/build.js';
import { createPool, tx } from './pool.js';

export async function setup(pool) {
  await pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
  return tx(pool, async (db) => {
    let count = 0;
    for (const [i, t] of tracks.entries()) {
      await db.query(
        `insert into tracks (id, name, field, blurb, start_note, position, resources) values ($1,$2,$3,$4,$5,$6,$7)
         on conflict (id) do update set name=excluded.name, field=excluded.field, blurb=excluded.blurb,
           start_note=excluded.start_note, position=excluded.position, resources=excluded.resources`,
        [t.id, t.name, t.field, t.blurb, t.startNote, i, JSON.stringify(t.resources)]);
      const plan = planTrack(t);
      const rows = plan.map((q) => ({ id: q.id, level: q.level, day: q.day, slot: q.slot, title: q.title, body: q.body }));
      await db.query(
        `insert into questions (id, track_id, level, day, slot, title, body)
         select r.id, $1, r.level, r.day, r.slot, r.title, r.body
         from jsonb_to_recordset($2::jsonb) as r(id text, level text, day int, slot int, title text, body jsonb)
         on conflict (id) do update set level=excluded.level, day=excluded.day, slot=excluded.slot, title=excluded.title, body=excluded.body`,
        [t.id, JSON.stringify(rows)]);
      // Removed from the content files: take out of the plan, but keep learners' history.
      await db.query('update questions set day = null, slot = null where track_id = $1 and not generated and id <> all($2)', [t.id, plan.map((q) => q.id)]);
      // New lessons take over days that had practice before.
      await db.query('update questions set day = null, slot = null where track_id = $1 and generated and day <= $2', [t.id, Math.max(...plan.map((q) => q.day))]);
      count += plan.length;
    }
    return { tracks: tracks.length, questions: count };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const pool = createPool();
  const done = await setup(pool);
  console.log(`Database ready: ${done.tracks} tracks, ${done.questions} questions.`);
  await pool.end();
}
