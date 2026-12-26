import { tx } from './db/pool.js';
import { roleById } from './content/roles.js';
import { practiceFor } from './content/practice/index.js';
import { daysBetween, streaks } from './dates.js';

export const MAX_ACTIVE = 3;
const RECAP_SIZE = 2;

export class UserError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

// The check answer is only sent once the learner has answered.
function present(row, { reveal }) {
  const { check, ...body } = row.body;
  return {
    id: row.id, trackId: row.track_id, level: row.level, day: row.day, title: row.title, ...body,
    check: { ask: check.ask, options: check.options, ...(reveal ? { answer: check.answer, why: check.why } : {}) },
    answered: row.correct ?? null, saved: row.saved ?? false,
  };
}

const QUESTION = `select q.*, a.correct, a.last_correct, a.saved, a.reviewed_on
  from questions q left join answers a on a.question_id = q.id and a.user_id = $1`;

const LESSON_DAYS = '(select max(day) from questions where track_id = t.id and not generated)';

/** The new questions of a day. After the written lessons, practice is made the first time someone reaches the day, so there is no last day. */
async function questionsOn(db, userId, trackId, day, lessonDays) {
  const load = async () => (await db.query(`${QUESTION} where q.track_id = $2 and q.day = $3 order by q.slot`, [userId, trackId, day])).rows;
  const rows = await load();
  if (rows.length || day <= lessonDays) return rows;
  const made = practiceFor(trackId, day).map((q) => ({ id: q.id, level: q.level, slot: q.slot, title: q.title, body: q.body }));
  await db.query(
    `insert into questions (id, track_id, level, day, slot, title, body, generated)
     select r.id, $1, r.level, $2, r.slot, r.title, r.body, true
     from jsonb_to_recordset($3::jsonb) as r(id text, level text, slot int, title text, body jsonb)
     on conflict (id) do update set day = excluded.day, slot = excluded.slot`, [trackId, day, JSON.stringify(made)]);
  return load();
}

/** One earlier question to go with a practice day: wrong answers first, then the one not seen for longest. Once one is revised today, it stays the pick. */
async function revisionFor(db, userId, trackId, day, today) {
  const { rows: [q] } = await db.query(
    `${QUESTION} where q.track_id = $2 and a.user_id is not null and q.day is distinct from $3
     order by (a.reviewed_on >= $4::date) desc, a.last_correct, a.reviewed_on, q.day, q.slot limit 1`, [userId, trackId, day, today]);
  return q;
}

export async function getStreak(db, userId, today) {
  const { rows } = await db.query('select day from active_days where user_id = $1 order by day', [userId]);
  const days = rows.map((r) => r.day);
  return { ...streaks(days, today), days };
}

/** The first subject of the learner's goal that they have not started. */
async function nextSubject(db, user) {
  const role = roleById(user.goal);
  if (!role) return null;
  const { rows: [t] } = await db.query(
    `select t.id, t.name from tracks t where t.id = any($2)
       and not exists (select 1 from enrollments where user_id = $1 and track_id = t.id)
     order by array_position($2, t.id) limit 1`, [user.id, role.subjects]);
  return t ? { ...t, goal: role.name } : null;
}

export async function getToday(db, user, today) {
  const { rows: tracks } = await db.query(
    `select e.track_id as id, t.name, e.current_day, e.last_done_on,
            ${LESSON_DAYS} as lesson_days
     from enrollments e join tracks t on t.id = e.track_id
     where e.user_id = $1 and e.active order by e.joined_at`, [user.id]);
  const streak = await getStreak(db, user.id, today);

  const sets = await Promise.all(tracks.map(async (t) => {
    const doneToday = t.last_done_on !== null && t.last_done_on >= today;
    // Finished today: keep showing the set that was just completed.
    const day = doneToday ? t.current_day - 1 : t.current_day;
    const fresh = await questionsOn(db, user.id, t.id, day, t.lesson_days);
    const revise = day > t.lesson_days ? await revisionFor(db, user.id, t.id, day, today) : null;
    return {
      id: t.id, name: t.name, day, doneToday,
      questions: [
        ...fresh.map((q) => ({ id: q.id, title: q.title, level: q.level, done: q.correct !== null })),
        ...(revise ? [{ id: revise.id, title: revise.title, level: revise.level, done: doneToday || revise.reviewed_on >= today, revise: true }] : []),
      ],
    };
  }));

  const away = streak.lastDay ? daysBetween(streak.lastDay, today) - 1 : 0;
  let recap = [];
  if (away >= 1) {
    const { rows } = await db.query(
      `${QUESTION} where a.user_id is not null and q.track_id = any($2)
       order by a.answered_on desc, q.day desc, q.slot desc limit ${RECAP_SIZE}`, [user.id, tracks.map((t) => t.id)]);
    recap = rows.filter((q) => q.reviewed_on !== today).map((q) => ({ id: q.id, title: q.title, level: q.level }));
  }
  const next = sets.length && sets.length < MAX_ACTIVE ? await nextSubject(db, user) : null;
  return { today, streak, sets, daysAway: Math.max(0, away), recap, next };
}

async function loadOpenQuestion(db, userId, id, today, lock = '') {
  const { rows: [q] } = await db.query(`${QUESTION} where q.id = $2`, [userId, id]);
  if (!q) throw new UserError('That question does not exist.', 404);
  const { rows: [e] } = await db.query(
    `select * from enrollments where user_id = $1 and track_id = $2 ${lock}`, [userId, q.track_id]);
  if (!e) throw new UserError('Add this subject to open its questions.', 403);
  const seen = q.correct !== null;
  const openToday = q.day === e.current_day && !(e.last_done_on && e.last_done_on >= today);
  if (!seen && !openToday) throw new UserError('This question is not available yet. It opens on its scheduled day.', 403);
  return { q, e, seen };
}

export async function getQuestion(db, user, id, today, { again = false } = {}) {
  const { q, seen } = await loadOpenQuestion(db, user.id, id, today);
  return present(q, { reveal: seen && !again });
}

export async function answer(pool, user, id, choice, today) {
  return tx(pool, async (db) => {
    // Locking the enrollment stops two quick clicks from advancing the day twice.
    const { q, e, seen } = await loadOpenQuestion(db, user.id, id, today, 'for update');
    const { check } = q.body;
    if (choice >= check.options.length) throw new UserError('Select one of the options.');
    const correct = choice === check.answer;

    await db.query(
      `insert into answers (user_id, question_id, correct, last_correct, answered_on, reviewed_on)
       values ($1, $2, $3, $3, $4, $4)
       on conflict (user_id, question_id) do update set last_correct = excluded.last_correct, reviewed_on = excluded.reviewed_on`,
      [user.id, id, correct, today]);

    let setDone = false;
    if (!(e.last_done_on && e.last_done_on >= today)) {
      const { rows: [{ days }] } = await db.query(`select ${LESSON_DAYS} as days from tracks t where t.id = $1`, [q.track_id]);
      const fresh = await questionsOn(db, user.id, q.track_id, e.current_day, days);
      setDone = fresh.every((x) => x.correct !== null);
      if (setDone && e.current_day > days) {
        const revise = await revisionFor(db, user.id, q.track_id, e.current_day, today);
        setDone = !revise || revise.reviewed_on >= today;
      }
    }
    if (setDone) {
      await db.query('update enrollments set last_done_on = $3, current_day = current_day + 1 where user_id = $1 and track_id = $2', [user.id, q.track_id, today]);
      await db.query('insert into active_days (user_id, day) values ($1, $2) on conflict do nothing', [user.id, today]);
    }
    return { correct, answer: check.answer, why: check.why, setDone, streak: await getStreak(db, user.id, today) };
  });
}

export async function listTracks(db, userId) {
  const { rows } = await db.query(
    `select t.id, t.name, t.field, t.blurb, t.start_note as "startNote", t.resources,
       ${LESSON_DAYS} as "lessonDays",
       e.active, e.current_day as "currentDay"
     from tracks t left join enrollments e on e.track_id = t.id and e.user_id = $1 order by t.position`, [userId ?? null]);
  return rows;
}

export async function setTrack(pool, userId, trackId, active) {
  return tx(pool, async (db) => {
    await db.query('select 1 from users where id = $1 for update', [userId]);
    const { rowCount } = await db.query('select 1 from tracks where id = $1', [trackId]);
    if (!rowCount) throw new UserError('That subject does not exist.', 404);
    if (active) {
      const { rows: [{ n }] } = await db.query(
        'select count(*)::int as n from enrollments where user_id = $1 and active and track_id <> $2', [userId, trackId]);
      if (n >= MAX_ACTIVE) throw new UserError(`You can follow up to ${MAX_ACTIVE} subjects at a time. Pause one to add another. Your progress is kept.`);
      await db.query(`insert into enrollments (user_id, track_id) values ($1, $2)
        on conflict (user_id, track_id) do update set active = true`, [userId, trackId]);
    } else {
      await db.query('update enrollments set active = false where user_id = $1 and track_id = $2', [userId, trackId]);
    }
  });
}

/** Adds a guest's progress to an existing account, then removes the guest. In each subject the one further ahead wins. */
export async function mergeGuest(db, guestId, userId) {
  await db.query('select 1 from users where id = any($1) order by id for update', [[guestId, userId]]);
  const { rows: ahead } = await db.query(
    `select g.track_id from enrollments g left join enrollments u on u.user_id = $2 and u.track_id = g.track_id
     where g.user_id = $1 and (u.track_id is null or g.current_day > u.current_day) order by g.joined_at`, [guestId, userId]);
  for (const { track_id: trackId } of ahead) {
    await db.query(
      `insert into enrollments (user_id, track_id, active, current_day, last_done_on, joined_at)
       select $2, track_id, active and (select count(*) from enrollments where user_id = $2 and active and track_id <> $3) < $4, current_day, last_done_on, joined_at
       from enrollments where user_id = $1 and track_id = $3
       on conflict (user_id, track_id) do update set active = excluded.active, current_day = excluded.current_day, last_done_on = excluded.last_done_on`,
      [guestId, userId, trackId, MAX_ACTIVE]);
    await db.query(
      `insert into answers (user_id, question_id, correct, last_correct, saved, answered_on, reviewed_on)
       select $2, a.question_id, a.correct, a.last_correct, a.saved, a.answered_on, a.reviewed_on
       from answers a join questions q on q.id = a.question_id where a.user_id = $1 and q.track_id = $3
       on conflict do nothing`, [guestId, userId, trackId]);
  }
  await db.query('insert into active_days (user_id, day) select $2, day from active_days where user_id = $1 on conflict do nothing', [guestId, userId]);
  await db.query('update users u set goal = coalesce(u.goal, g.goal) from users g where u.id = $2 and g.id = $1', [guestId, userId]);
  await db.query('update reports set user_id = $2 where user_id = $1', [guestId, userId]);
  await db.query('delete from users where id = $1 and email is null', [guestId]);
}

export async function listLearned(db, userId) {
  const { rows } = await db.query(
    `select q.id, q.title, q.level, q.day, q.track_id as "trackId", t.name as "trackName",
            a.last_correct as "lastCorrect", a.saved, a.answered_on as "answeredOn"
     from answers a join questions q on q.id = a.question_id join tracks t on t.id = q.track_id
     where a.user_id = $1 order by a.answered_on desc, t.position, q.day desc, q.slot`, [userId]);
  return rows;
}

export async function setSaved(db, userId, id, saved) {
  const { rowCount } = await db.query(
    'update answers set saved = $3 where user_id = $1 and question_id = $2', [userId, id, saved]);
  if (!rowCount) throw new UserError('Answer this question before saving it.');
}

export async function report(db, user, id, note, today) {
  await loadOpenQuestion(db, user.id, id, today);
  await db.query('insert into reports (question_id, user_id, note) values ($1, $2, $3)', [id, user.id, note]);
}

export async function getSample(db, id) {
  const { rows: [q] } = await db.query('select * from questions where id = $1', [id]);
  return q && present(q, { reveal: true });
}
