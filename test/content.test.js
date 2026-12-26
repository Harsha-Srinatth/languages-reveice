import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planTrack } from '../server/content/build.js';
import { tracks } from '../server/content/index.js';
import { findRoles, popular, roles } from '../server/content/roles.js';
import { practice, practiceFor, questionsFrom } from '../server/content/practice/index.js';

const KINDS = ['flow', 'loop', 'vs', 'table', 'bars', 'cells', 'heat', 'layers', 'tree', 'plot', 'steps'];
// 'name', ['name', 'note'], ['name', [parts]] or ['name', 'note', [parts]]. Anything else is not drawn.
function isTree(n) {
  if (typeof n === 'string') return n !== '';
  const [name, ...rest] = n, parts = rest.at(-1);
  return typeof name === 'string' && name !== '' && rest.length > 0 && rest.length < 3 && (rest.length === 1 || typeof rest[0] === 'string')
    && (typeof parts === 'string' ? rest.length === 1 : parts.every(isTree));
}

/** Holds for written and practice questions alike. */
function complete(q, at) {
  assert.ok(q.q.length > 10 && q.a.length > 20, `${at} needs a question and a short answer`);
  assert.ok(q.e.length >= 2 && q.e.every((p) => typeof p === 'string' && p), `${at} needs an explanation`);
  assert.ok(KINDS.includes(q.v?.t), `${at} needs a picture`);
  assert.equal(q.k.length, 5, `${at} check needs: question, right, two wrong, why`);
  assert.equal(new Set(q.k.slice(1, 4)).size, 3, `${at} options must differ`);
  if (q.v.t === 'table') for (const r of q.v.r) assert.equal(r.length, q.v.h.length, `${at} table row width`);
  if (q.v.t === 'tree') assert.ok(isTree(q.v.r), `${at} tree has the wrong form`);
  if (q.v.t === 'plot') for (const [, ys] of q.v.s) assert.equal(ys.length, q.v.s[0][1].length, `${at} plot lengths`);
  if (q.v.t === 'heat') { assert.equal(q.v.v.length, q.v.y.length, at); for (const r of q.v.v) assert.equal(r.length, q.v.x.length, at); }
  for (const p of [...q.e, q.a, q.k[4]]) assert.equal((p.match(/`/g) ?? []).length % 2, 0, `${at} has an unclosed code mark`);
}

for (const t of tracks) {
  test(`${t.name}: every question is complete`, () => {
    const all = [...t.easy, ...t.medium, ...t.hard, ...t.advanced];
    assert.equal(new Set(all.map((q) => q.id)).size, all.length, 'ids are unique');
    for (const q of all) complete(q, `${t.id}/${q.id}`);
    assert.equal(t.advanced.length, 5);
    for (const q of t.advanced) assert.ok(q.e.length >= 3 && q.c, `${t.id}/${q.id} needs three paragraphs and code`);
    assert.ok(t.resources.length >= 4 && t.resources.every((r) => r.url.startsWith('https://')));
  });

  test(`${t.name}: two easy a day, then one of each level, then practice and an interview task`, () => {
    const plan = planTrack(t);
    const days = Map.groupBy(plan, (q) => q.day);
    assert.equal(days.size, 20);
    for (const [day, qs] of days) assert.deepEqual(qs.map((q) => q.level), day <= 10 ? ['easy', 'easy'] : day <= 15 ? ['easy', 'medium', 'hard'] : ['medium', 'hard'], `day ${day}`);
    for (const q of plan) {
      const raw = [...t.easy, ...t.medium, ...t.hard, ...t.advanced].find((r) => q.id === `${t.id}-${r.id}`);
      if (!raw) { assert.match(q.id, /-day(16|17|18|19|20)-/); continue; }
      assert.equal(q.body.check.options[q.body.check.answer], raw.k[1], `${q.id} marks the right option`);
    }
  });
}

const THREE_YEARS = 220; // turns: each maker is used about every fifth day
for (const t of tracks) {
  test(`${t.name}: three years of practice, complete and without a repeated check`, () => {
    const { lang, makers } = practice[t.id];
    assert.equal(lang, t.lang);
    assert.equal(new Set(makers.map((m) => m.id)).size, makers.length);
    for (const level of ['medium', 'hard']) assert.ok(makers.filter((m) => m.level === level).length >= 5, `${level} makers`);
    for (const m of makers) {
      const all = questionsFrom(t.id, m, THREE_YEARS);
      for (const [i, q] of all.entries()) {
        const at = `${t.id}/${m.id} ${i + 1}`;
        complete(q, at);
        // A slip in a maker shows up as one of these words. Makers that teach the word itself name it in their code.
        for (const slip of ['undefined', 'NaN', 'Infinity', '[object']) if (!m.make.toString().includes(slip)) assert.ok(!JSON.stringify(q).replaceAll(`undefined'"`, '').includes(slip), `${at} shows ${slip}`);
      }
      assert.equal(new Set(all.map((q) => `${q.k[0]}|${q.k[1]}`)).size, all.length, `${t.id}/${m.id} repeats a check`);
    }
  });
}

test('practice: each day has one medium and one hard, stays the same, and no two days in a row are alike', () => {
  const kind = (q) => q.id.replace(/day\d+-/, '');
  for (const { id } of tracks) {
    let before = [];
    for (let day = 16; day < 60; day++) {
      const qs = practiceFor(id, day);
      assert.deepEqual(qs.map((q) => [q.level, q.day, q.slot]), [['medium', day, 1], ['hard', day, 2]]);
      assert.ok(qs.every((q) => !before.includes(kind(q))), `${id} day ${day}`);
      before = qs.map(kind);
    }
    assert.deepEqual(practiceFor(id, 40), practiceFor(id, 40));
  }
});

test('the right answer is not always in the same place', () => {
  const spots = [0, 0, 0];
  for (const t of tracks) for (const q of planTrack(t)) spots[q.body.check.answer]++;
  for (const n of spots) assert.ok(n > 100, `answers are spread out: ${spots}`);
});

test('the right answer does not stand out by its length', () => {
  let longest = 0, total = 0;
  for (const t of tracks) for (const q of [...t.easy, ...t.medium, ...t.hard, ...t.advanced]) {
    total++;
    if (q.k[1].length > Math.max(q.k[2].length, q.k[3].length)) longest++;
  }
  assert.ok(longest / total < 0.4, `right answer is the longest in ${longest} of ${total}`);
});

test('goals: every subject exists, belongs to a goal, and is listed once', () => {
  const ids = tracks.map((t) => t.id);
  assert.equal(new Set(roles.map((r) => r.id)).size, roles.length);
  for (const r of roles) {
    assert.ok(r.name && r.blurb.endsWith('.') && r.subjects.length >= 4, r.id);
    assert.equal(new Set(r.subjects).size, r.subjects.length, r.id);
    for (const s of r.subjects) assert.ok(ids.includes(s), `${r.id} needs ${s}`);
  }
  for (const id of ids) assert.ok(roles.some((r) => r.subjects.includes(id)), `${id} has no goal`);
});

test('goals: searching finds them by name, by other names and by subject', () => {
  const first = (text) => findRoles(text)[0]?.id;
  assert.equal(first('data analyst'), 'data-analyst');
  assert.equal(first('Full stack'), 'full-stack');
  assert.equal(first('fullstack'), 'full-stack');
  assert.equal(first('sde'), 'software-engineer');
  assert.equal(first('AWS'), 'cloud-engineer');
  assert.equal(first('react dev'), 'frontend');
  assert.ok(findRoles('excel').some((r) => r.id === 'business-analyst'));
  assert.ok(findRoles('vectorless rag').length >= 5);
  assert.deepEqual(findRoles('  '), []);
  assert.deepEqual(findRoles('plumber'), []);
  assert.ok(popular.every(Boolean) && new Set(popular).size === popular.length);
});
