// Runs the real API on a real Postgres with a clock the test controls.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../server/app.js';
import { tracks } from '../server/content/index.js';
import { sweep } from '../server/auth.js';
import { createPool } from '../server/db/pool.js';
import { setup } from '../server/db/setup.js';

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'set TEST_DATABASE_URL to an empty test database';
let pool, server, base, clock;
const mails = [];
const setDay = (date, time = '06:00') => { clock = new Date(`${date}T${time}:00Z`); };

class Learner {
  async call(method, path, body) {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(this.cookie && { cookie: this.cookie }) }, body: body && JSON.stringify(body) });
    const set = res.headers.get('set-cookie');
    if (set) { this.cookie = set.split(';')[0]; this.rawCookie = set; }
    return { status: res.status, data: res.status === 204 ? null : await res.json() };
  }
  static async join(timezone = 'Asia/Kolkata') {
    const l = new Learner();
    l.email = `t${Date.now()}${Math.random().toString(36).slice(2)}@example.com`;
    const r = await l.call('POST', '/signup', { name: 'Asha', email: l.email, password: 'long-enough-1', timezone });
    assert.equal(r.status, 201);
    return l;
  }
  follow(id, active = true) { return this.call('PUT', `/tracks/${id}`, { active }); }
  async today() { return (await this.call('GET', '/today')).data; }
  answer(id, choice = 0) { return this.call('POST', `/questions/${id}/answer`, { choice }); }
  async finish(trackId) {
    const set = (await this.today()).sets.find((s) => s.id === trackId);
    let last;
    for (const q of set.questions.filter((x) => !x.done)) last = (await this.answer(q.id)).data;
    return last;
  }
}

before(async () => {
  if (skip) return;
  assert.match(new URL(url).pathname, /test/, 'the test database name must contain "test"');
  pool = createPool(url);
  await setup(pool);
  server = createApp({ pool, now: () => clock, limits: false, siteUrl: 'https://roz.test', mailer: async (m) => { mails.push(m); } }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => { server?.close(); await pool?.end(); });

test('accounts: sign up, log in, log out, delete', { skip }, async () => {
  setDay('2026-03-01');
  const a = await Learner.join();
  assert.match(a.rawCookie, /HttpOnly/); assert.match(a.rawCookie, /SameSite=Lax/);
  assert.equal((await new Learner().call('POST', '/signup', { name: 'X', email: a.email.toUpperCase(), password: 'long-enough-1', timezone: 'UTC' })).status, 409);
  assert.equal((await new Learner().call('POST', '/signup', { name: 'X', email: 'bad', password: 'long-enough-1', timezone: 'UTC' })).status, 400);
  assert.equal((await new Learner().call('POST', '/signup', { name: 'X', email: 'ok@example.com', password: 'short', timezone: 'UTC' })).status, 400);
  assert.equal((await new Learner().call('POST', '/login', { email: a.email, password: 'wrong-password' })).status, 401);
  assert.equal((await new Learner().call('POST', '/login', { email: 'nobody@example.com', password: 'wrong-password' })).status, 401);
  const b = new Learner();
  assert.equal((await b.call('POST', '/login', { email: a.email, password: 'long-enough-1' })).status, 200);
  const old = b.cookie;
  await b.call('POST', '/logout');
  b.cookie = old;
  assert.equal((await b.call('GET', '/me')).data, null, 'a logged out session cannot be reused');
  assert.equal((await b.call('GET', '/today')).status, 401);
  assert.equal((await a.call('DELETE', '/me', { password: 'nope' })).status, 400);
  assert.equal((await a.call('DELETE', '/me', { password: 'long-enough-1' })).status, 204);
  assert.equal((await a.call('GET', '/today')).status, 401);
  assert.equal((await new Learner().call('GET', '/today')).status, 401);
});

test('one set a day: finishing opens the next set only tomorrow', { skip }, async () => {
  setDay('2026-03-01');
  const l = await Learner.join();
  await l.follow('python');
  const d1 = (await l.today()).sets[0];
  assert.equal(d1.day, 1);
  assert.deepEqual(d1.questions.map((q) => q.level), ['easy', 'easy']);

  const hidden = (await l.call('GET', `/questions/${d1.questions[0].id}`)).data;
  assert.equal(hidden.check.answer, undefined, 'the answer is not sent before answering');
  const first = (await l.answer(d1.questions[0].id)).data;
  assert.equal(first.setDone, false); assert.equal(first.streak.current, 0);
  const second = (await l.answer(d1.questions[1].id)).data;
  assert.equal(second.setDone, true); assert.equal(second.streak.current, 1);

  const same = (await l.today()).sets[0];
  assert.equal(same.day, 1); assert.equal(same.doneToday, true);
  setDay('2026-03-02');
  const d2 = (await l.today()).sets[0];
  assert.equal(d2.day, 2); assert.ok(d2.questions.every((q) => !q.done));
});

test('future questions stay locked', { skip }, async () => {
  setDay('2026-03-01');
  const l = await Learner.join();
  await l.follow('sql');
  const { rows: [q] } = await pool.query("select id from questions where track_id = 'sql' and day = 2 and slot = 1");
  assert.equal((await l.call('GET', `/questions/${q.id}`)).status, 403);
  assert.equal((await l.answer(q.id)).status, 403);
  await l.finish('sql');
  assert.equal((await l.answer(q.id)).status, 403, 'still locked on the same day');
  assert.equal((await l.call('GET', '/questions/java-what-is-java')).status, 403, 'not following that track');
  assert.equal((await l.call('GET', '/questions/nope')).status, 404);
});

test('missing days: streak goes to 0, questions wait, and a recap is offered', { skip }, async () => {
  const l = await (setDay('2026-03-01'), Learner.join());
  await l.follow('python');
  for (const d of ['2026-03-01', '2026-03-02', '2026-03-03']) { setDay(d); await l.finish('python'); }
  setDay('2026-03-04');
  let t = await l.today();
  assert.equal(t.streak.current, 3); assert.equal(t.daysAway, 0); assert.deepEqual(t.recap, []);
  const waiting = t.sets[0].questions.map((q) => q.id);
  await l.answer(waiting[0]); // half done, then away

  setDay('2026-03-09');
  t = await l.today();
  assert.equal(t.streak.current, 0); assert.equal(t.streak.best, 3); assert.equal(t.daysAway, 5);
  assert.equal(t.sets[0].day, 4);
  assert.deepEqual(t.sets[0].questions.map((q) => q.id), waiting, 'the same questions, not new ones');
  assert.deepEqual(t.sets[0].questions.map((q) => q.done), [true, false]);
  assert.equal(t.recap.length, 2);
  await l.answer(t.recap[0].id);
  assert.equal((await l.today()).streak.current, 0, 'a recap alone does not finish the day');
  assert.equal((await l.finish('python')).streak.current, 1);
});

const dayOf = (n) => new Date(Date.UTC(2026, 2, n)).toISOString().slice(0, 10); // day 1 is 2026-03-01
const jumpTo = async (l, track, day) => {
  await pool.query(
    `insert into answers (user_id, question_id, correct, last_correct, answered_on, reviewed_on)
     select u.id, q.id, true, true, date '2026-02-01' + q.day, date '2026-02-01' + q.day from users u, questions q
     where u.email = $1 and q.track_id = $2 and q.day <= 20`, [l.email, track]);
  await pool.query('update enrollments set current_day = $3 where track_id = $2 and user_id = (select id from users where email = $1)', [l.email, track, day]);
};

test('learning never ends: lessons to day 20, then two new questions and one to revise every day', { skip }, async () => {
  const l = await (setDay('2026-03-01'), Learner.join());
  await l.follow('nlp');
  const seen = new Set();
  for (let d = 1; d <= 45; d++) {
    setDay(dayOf(d));
    const set = (await l.today()).sets[0];
    assert.equal(set.day, d); assert.equal(set.doneToday, false);
    assert.deepEqual(set.questions.map((q) => q.level).slice(0, d <= 10 ? 2 : d <= 15 ? 3 : 2), d <= 10 ? ['easy', 'easy'] : d <= 15 ? ['easy', 'medium', 'hard'] : ['medium', 'hard']);
    assert.deepEqual(set.questions.map((q) => Boolean(q.revise)), d <= 10 || (d > 15 && d <= 20) ? [false, false] : d <= 15 ? [false, false, false] : [false, false, true]);
    for (const q of set.questions) {
      assert.equal(seen.has(q.id), Boolean(q.revise), `day ${d}: new questions are new, and revision is not`);
      assert.equal(q.done, false);
      seen.add(q.id);
    }
    const end = await l.finish('nlp');
    assert.equal(end.setDone, true); assert.equal(end.streak.current, d);
    const after = (await l.today()).sets[0];
    assert.equal(after.day, d); assert.ok(after.doneToday && after.questions.every((q) => q.done));
  }
});

test('practice days need the revision too, in any order, and wrong answers come back first', { skip }, async () => {
  const l = await (setDay('2026-03-01'), Learner.join());
  await l.follow('sql'); await jumpTo(l, 'sql', 200);
  await pool.query("update answers set last_correct = false where question_id = 'sql-group-by' and user_id = (select id from users where email = $1)", [l.email]);
  const [a, b, old] = (await l.today()).sets[0].questions;
  assert.equal(old.id, 'sql-group-by'); assert.equal(old.revise, true);
  assert.equal((await l.answer(a.id)).data.setDone, false);
  assert.equal((await l.answer(b.id)).data.setDone, false, 'the new ones alone are not enough');
  assert.deepEqual((await l.today()).sets[0].questions.map((q) => q.done), [true, true, false]);
  const { rows: [{ right }] } = await pool.query("select (body->'check'->>'answer')::int as right from questions where id = $1", [old.id]);
  assert.equal((await l.answer(old.id, (right + 1) % 3)).data.setDone, true);
  setDay('2026-03-02');
  const next = (await l.today()).sets[0];
  assert.equal(next.day, 201); assert.equal(next.questions[2].id, 'sql-group-by', 'still wrong, so it is asked again');
  assert.equal((await l.answer(next.questions[2].id, right)).data.setDone, false);
  assert.equal((await l.finish('sql')).setDone, true, 'revising first works too');
  setDay('2026-03-03');
  assert.notEqual((await l.today()).sets[0].questions[2].id, 'sql-group-by', 'right now, so others get a turn');
});

test('practice is the same for everyone, stays locked until its day, and survives a new deploy', { skip }, async () => {
  setDay('2026-03-01');
  const learners = await Promise.all([Learner.join(), Learner.join(), Learner.join()]);
  await Promise.all(learners.map(async (l) => { await l.follow('java'); await jumpTo(l, 'java', 90); }));
  const ids = (await Promise.all(learners.map((l) => l.today()))).map((t) => t.sets[0].questions.slice(0, 2).map((q) => q.id));
  assert.deepEqual(ids[1], ids[0]); assert.deepEqual(ids[2], ids[0]);
  const early = await Learner.join(); await early.follow('java');
  assert.equal((await early.call('GET', `/questions/${ids[0][0]}`)).status, 403);
  const q = (await learners[0].call('GET', `/questions/${ids[0][0]}`)).data;
  assert.ok(q.title && q.visual && q.code && q.check.options.length === 3); assert.equal(q.check.answer, undefined);
  await setup(pool);
  assert.deepEqual((await learners[0].today()).sets[0].questions.slice(0, 2).map((x) => x.id), ids[0]);
  assert.equal((await learners[0].call('GET', '/tracks')).data.find((t) => t.id === 'java').lessonDays, 20);
});

test('double clicks do not skip a day', { skip }, async () => {
  setDay('2026-03-01');
  const l = await Learner.join();
  await l.follow('java');
  const [a, b] = (await l.today()).sets[0].questions;
  await Promise.all([a, b, a, b, a, b].map((q) => l.answer(q.id)));
  const { data } = await l.call('GET', '/tracks');
  assert.equal(data.find((t) => t.id === 'java').currentDay, 2);
});

test('three subjects at most, and pausing keeps your place', { skip }, async () => {
  setDay('2026-03-01');
  const l = await Learner.join();
  for (const t of ['python', 'sql', 'java']) assert.equal((await l.follow(t)).status, 204);
  assert.equal((await l.follow('nlp')).status, 400);
  await l.finish('python');
  await l.follow('python', false);
  assert.equal((await l.today()).sets.length, 2);
  assert.equal((await l.follow('nlp')).status, 204);
  await l.follow('nlp', false);
  setDay('2026-03-20');
  await l.follow('python');
  assert.equal((await l.today()).sets.find((s) => s.id === 'python').day, 2);
});

test('wrong answers and saved questions show in Revise', { skip }, async () => {
  setDay('2026-03-01');
  const l = await Learner.join();
  await l.follow('python');
  const { id } = (await l.today()).sets[0].questions[0];
  assert.equal((await l.call('PUT', `/questions/${id}/saved`, { saved: true })).status, 400);
  const { rows: [{ right }] } = await pool.query("select (body->'check'->>'answer')::int as right from questions where id = $1", [id]);
  assert.equal((await l.answer(id, 99)).status, 400);
  assert.equal((await l.answer(id, (right + 1) % 3)).data.correct, false);
  assert.equal((await l.call('PUT', `/questions/${id}/saved`, { saved: true })).status, 204);
  let [q] = (await l.call('GET', '/learned')).data;
  assert.equal(q.lastCorrect, false); assert.equal(q.saved, true);
  assert.equal((await l.answer(id, right)).data.correct, true);
  [q] = (await l.call('GET', '/learned')).data;
  assert.equal(q.lastCorrect, true); assert.equal(q.answeredOn, '2026-03-01');
});

test('learners in different time zones get their own day', { skip }, async () => {
  setDay('2026-03-01', '20:00');
  const [india, london] = await Promise.all([Learner.join('Asia/Kolkata'), Learner.join('Europe/London')]);
  assert.equal((await india.today()).today, '2026-03-02');
  assert.equal((await london.today()).today, '2026-03-01');
});

test('forgot password: the link works once, and signs out other devices', { skip }, async () => {
  setDay('2026-03-01');
  const a = await Learner.join();
  const out = new Learner();
  const before = mails.length;
  assert.equal((await out.call('POST', '/forgot', { email: 'nobody-here@example.com' })).status, 204, 'same reply for an unknown email');
  assert.equal((await out.call('POST', '/forgot', { email: a.email.toUpperCase() })).status, 204);
  for (let i = 0; i < 100 && mails.length === before; i++) await new Promise((r) => setTimeout(r, 20));
  assert.equal(mails.length, before + 1, 'only the real account gets an email');
  const mail = mails.at(-1);
  assert.equal(mail.to, a.email);
  const token = mail.text.match(/https:\/\/roz\.test\/reset#(\S+)/)[1];
  assert.equal((await out.call('POST', '/reset', { token, password: 'short' })).status, 400);
  assert.equal((await out.call('POST', '/reset', { token: 'made-up', password: 'brand-new-pass' })).status, 400);
  assert.equal((await out.call('POST', '/reset', { token, password: 'brand-new-pass' })).status, 200);
  assert.equal((await out.call('GET', '/me')).data.email, a.email, 'logged in straight away');
  assert.equal((await a.call('GET', '/me')).data, null, 'the old device is signed out');
  assert.equal((await new Learner().call('POST', '/reset', { token, password: 'another-pass-1' })).status, 400, 'used links stop working');
  assert.equal((await new Learner().call('POST', '/login', { email: a.email, password: 'long-enough-1' })).status, 401);
  assert.equal((await new Learner().call('POST', '/login', { email: a.email, password: 'brand-new-pass' })).status, 200);

  await out.call('POST', '/forgot', { email: a.email });
  for (let i = 0; i < 100 && mails.length === before + 1; i++) await new Promise((r) => setTimeout(r, 20));
  await pool.query("update password_resets set expires_at = now() - interval '1 second' where user_id = (select id from users where email = $1)", [a.email]);
  assert.equal((await new Learner().call('POST', '/reset', { token: mails.at(-1).text.match(/#(\S+)/)[1], password: 'another-pass-1' })).status, 400, 'old links expire');
});

test('change password needs the current one and signs out other devices', { skip }, async () => {
  const a = await Learner.join();
  const phone = new Learner();
  await phone.call('POST', '/login', { email: a.email, password: 'long-enough-1' });
  assert.equal((await a.call('PUT', '/me/password', { password: 'wrong', next: 'brand-new-pass' })).status, 400);
  assert.equal((await a.call('PUT', '/me/password', { password: 'long-enough-1', next: 'brand-new-pass' })).status, 204);
  assert.ok((await a.call('GET', '/me')).data);
  assert.equal((await phone.call('GET', '/me')).data, null);
});

test('a daily learner is never logged out', { skip }, async () => {
  const a = await Learner.join();
  const where = 'user_id = (select id from users where email = $1)';
  await pool.query(`update sessions set expires_at = now() + interval '10 days' where ${where}`, [a.email]);
  await a.call('GET', '/today');
  const { rows: [{ days }] } = await pool.query(`select extract(day from expires_at - now())::int as days from sessions where ${where}`, [a.email]);
  assert.ok(days >= 59, `extended to ${days} days`);
});

test('learners can report a mistake, only on questions they can open', { skip }, async () => {
  setDay('2026-03-01');
  const l = await Learner.join();
  await l.follow('python');
  const { id } = (await l.today()).sets[0].questions[0];
  assert.equal((await l.call('POST', `/questions/${id}/report`, { note: 'no' })).status, 400);
  assert.equal((await l.call('POST', `/questions/${id}/report`, { note: 'The second option is also right.' })).status, 204);
  assert.equal((await l.call('POST', '/questions/java-what-is-java/report', { note: 'I should not reach this.' })).status, 403);
  await l.call('DELETE', '/me', { password: 'long-enough-1' });
  const { rows: [r] } = await pool.query('select user_id, note from reports where question_id = $1 order by id desc limit 1', [id]);
  assert.equal(r.note, 'The second option is also right.'); assert.equal(r.user_id, null);
});

test('limits: guessing one account is blocked, the rest of the network is not', { skip }, async () => {
  const app = createApp({ pool, now: () => clock }).listen(0);
  await new Promise((r) => app.once('listening', r));
  const post = (path, body) => fetch(`http://127.0.0.1:${app.address().port}/api${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.status);
  try {
    const guess = (email) => post('/login', { email, password: 'wrong-password' });
    const tries = await Promise.all(Array.from({ length: 12 }, () => guess('target@example.com')));
    assert.equal(tries.filter((s) => s === 401).length, 10); assert.equal(tries.filter((s) => s === 429).length, 2);
    assert.equal(await guess('classmate@example.com'), 401);
    assert.equal(await post('/forgot', { email: 'a@example.com' }), 503, 'reset is off without an email service');
  } finally { app.close(); }
});

test('limits: behind a host proxy, each visitor is counted separately', { skip }, async () => {
  const app = createApp({ pool, now: () => clock, ipHeader: 'cf-connecting-ip' }).listen(0);
  await new Promise((r) => app.once('listening', r));
  const guess = (ip) => fetch(`http://127.0.0.1:${app.address().port}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip }, body: JSON.stringify({ email: 'shared@example.com', password: 'wrong-password' }) }).then((r) => r.status);
  try {
    const first = await Promise.all(Array.from({ length: 11 }, () => guess('203.0.113.5')));
    assert.ok(first.includes(429));
    assert.equal(await guess('203.0.113.6'), 401);
  } finally { app.close(); }
});

const guest = async (timezone = 'Asia/Kolkata') => {
  const l = new Learner();
  const r = await l.call('POST', '/guest', { timezone });
  assert.equal(r.status, 201);
  assert.deepEqual(r.data, { name: null, email: null, timezone, goal: null, guest: true });
  return l;
};
const account = { name: 'Asha', password: 'long-enough-1', timezone: 'Asia/Kolkata' };
const newEmail = () => `t${Date.now()}${Math.random().toString(36).slice(2)}@example.com`;

test('visitors can browse subjects, and only choosing one makes them a guest', { skip }, async () => {
  const v = new Learner();
  const { status, data } = await v.call('GET', '/tracks');
  assert.equal(status, 200); assert.equal(data.length, tracks.length); assert.equal(v.cookie, undefined);
  assert.equal((await v.call('GET', '/today')).status, 401);
  const g = await guest();
  assert.equal((await g.call('POST', '/guest', { timezone: 'UTC' })).status, 200, 'asking twice keeps the same guest');
  assert.equal((await g.call('GET', '/me')).data.timezone, 'Asia/Kolkata');
});

test('a guest keeps everything after signing up', { skip }, async () => {
  setDay('2027-03-01');
  const g = await guest(); await g.follow('python');
  assert.equal((await g.finish('python')).streak.current, 1);
  const taken = (await Learner.join()).email;
  assert.equal((await g.call('POST', '/signup', { ...account, email: taken })).status, 409);
  assert.equal((await g.today()).streak.current, 1, 'a refused sign-up changes nothing');

  const old = Object.assign(new Learner(), { cookie: g.cookie }), email = newEmail();
  const r = await g.call('POST', '/signup', { ...account, email });
  assert.equal(r.status, 201); assert.equal(r.data.guest, false);
  assert.equal((await old.call('GET', '/today')).status, 401, 'the guest cookie stops working');
  setDay('2027-03-02');
  const other = new Learner();
  assert.equal((await other.call('POST', '/login', { email, password: account.password })).status, 200);
  const t = await other.today();
  assert.equal(t.streak.current, 1); assert.equal(t.sets[0].day, 2);
});

test('logging in adds guest progress to the account, and the one further ahead wins', { skip }, async () => {
  setDay('2027-04-01');
  const a = await Learner.join(); await a.follow('python'); await a.follow('java'); await a.finish('python');
  const g = await guest(); await g.follow('java'); await g.follow('python'); await g.follow('sql');
  await g.finish('java'); await g.finish('sql'); await g.answer((await g.today()).sets.find((s) => s.id === 'python').questions[0].id);
  assert.equal((await g.call('POST', '/login', { email: a.email, password: 'long-enough-1' })).status, 200);
  setDay('2027-04-02');
  const t = await g.today();
  assert.deepEqual(Object.fromEntries(t.sets.map((s) => [s.id, s.day])), { python: 2, java: 2, sql: 2 });
  assert.equal(t.streak.current, 1);
  for (const id of ['python', 'java', 'sql']) await g.finish(id);
  assert.ok((await g.today()).sets.every((s) => s.doneToday), 'every merged subject can still be finished');
});

test('merging never leaves more than three active subjects', { skip }, async () => {
  const a = await Learner.join(); for (const id of ['python', 'java', 'sql']) await a.follow(id);
  const g = await guest(); await g.follow('nlp');
  await g.call('POST', '/login', { email: a.email, password: 'long-enough-1' });
  const { data } = await g.call('GET', '/tracks');
  assert.equal(data.filter((t) => t.active).length, 3);
  assert.equal(data.find((t) => t.id === 'nlp').currentDay, 1, 'the fourth is kept, but paused');
});

test('guests can delete their progress, have no password, and are cleaned up', { skip }, async () => {
  const g = await guest();
  assert.equal((await g.call('PUT', '/me/password', { password: '', next: 'long-enough-2' })).status, 400);
  assert.equal((await g.call('DELETE', '/me')).status, 204);
  assert.equal((await g.call('GET', '/me')).data, null);
  const stay = await guest(), gone = await guest(), a = await Learner.join();
  await pool.query("update users set created_at = now() - interval '90 days'");
  await gone.call('POST', '/logout');
  await a.call('POST', '/logout');
  await sweep(pool);
  assert.ok((await stay.call('GET', '/me')).data, 'an active guest stays');
  const { rows: [{ n }] } = await pool.query('select count(*)::int n from users u where email is null and not exists (select 1 from sessions where user_id = u.id)');
  assert.equal(n, 0);
  assert.equal((await a.call('POST', '/login', { email: a.email, password: 'long-enough-1' })).status, 200, 'accounts are never cleaned up');
});

test('a goal suggests the next subject, one at a time, and only while there is room', { skip }, async () => {
  setDay('2027-05-01');
  const l = await Learner.join();
  await l.follow('html');
  assert.equal((await l.today()).next, null, 'no goal, no suggestion');
  assert.equal((await l.call('PATCH', '/me', { goal: 'astronaut' })).status, 400);
  assert.equal((await l.call('PATCH', '/me', { goal: 'frontend' })).data.goal, 'frontend');
  assert.deepEqual((await l.today()).next, { id: 'css', name: 'CSS', goal: 'Frontend Developer' });
  await l.follow('css'); await l.follow('css', false);
  assert.equal((await l.today()).next.id, 'javascript', 'a paused subject is not suggested again');
  await l.follow('javascript'); await l.follow('css');
  assert.equal((await l.today()).next, null, 'three subjects are enough');
  assert.equal((await l.call('PATCH', '/me', { name: 'Ravi' })).data.goal, 'frontend', 'other changes keep the goal');
});

test('a guest’s goal is kept when signing up, and never replaces the goal of an account', { skip }, async () => {
  const start = async (goal) => { const g = new Learner(); assert.equal((await g.call('POST', '/guest', { timezone: 'UTC', goal })).data.goal, goal); return g; };
  const g = await start('devops');
  assert.equal((await g.call('POST', '/signup', { ...account, email: newEmail() })).data.goal, 'devops');
  const a = await Learner.join();
  await (await start('data-analyst')).call('POST', '/login', { email: a.email, password: 'long-enough-1' });
  assert.equal((await a.call('GET', '/me')).data.goal, 'data-analyst');
  await (await start('frontend')).call('POST', '/login', { email: a.email, password: 'long-enough-1' });
  assert.equal((await a.call('GET', '/me')).data.goal, 'data-analyst');
  assert.equal((await new Learner().call('POST', '/guest', { timezone: 'UTC', goal: 'astronaut' })).status, 400);
});
