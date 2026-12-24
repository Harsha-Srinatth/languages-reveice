import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planTrack } from '../server/content/build.js';
import { tracks } from '../server/content/index.js';

const KINDS = ['flow', 'loop', 'vs', 'table', 'bars', 'cells', 'heat', 'layers', 'tree', 'plot', 'steps'];

for (const t of tracks) {
  test(`${t.name}: every question is complete`, () => {
    const all = [...t.easy, ...t.medium, ...t.hard];
    assert.equal(new Set(all.map((q) => q.id)).size, all.length, 'ids are unique');
    for (const q of all) {
      const at = `${t.id}/${q.id}`;
      assert.ok(q.q.length > 10 && q.a.length > 20, `${at} needs a question and a short answer`);
      assert.ok(q.e.length >= 2 && q.e.every((p) => typeof p === 'string' && p), `${at} needs an explanation`);
      assert.ok(KINDS.includes(q.v?.t), `${at} needs a picture`);
      assert.equal(q.k.length, 5, `${at} check needs: question, right, two wrong, why`);
      assert.equal(new Set(q.k.slice(1, 4)).size, 3, `${at} options must differ`);
      if (q.v.t === 'table') for (const r of q.v.r) assert.equal(r.length, q.v.h.length, `${at} table row width`);
      if (q.v.t === 'plot') for (const [, ys] of q.v.s) assert.equal(ys.length, q.v.s[0][1].length, `${at} plot lengths`);
      if (q.v.t === 'heat') { assert.equal(q.v.v.length, q.v.y.length, at); for (const r of q.v.v) assert.equal(r.length, q.v.x.length, at); }
      for (const p of [...q.e, q.a, q.k[4]]) assert.equal((p.match(/`/g) ?? []).length % 2, 0, `${at} has an unclosed code mark`);
    }
    assert.ok(t.resources.length >= 4 && t.resources.every((r) => r.url.startsWith('https://')));
  });

  test(`${t.name}: days 1-10 have two easy questions, then one of each level`, () => {
    const plan = planTrack(t);
    const days = Map.groupBy(plan, (q) => q.day);
    assert.equal(days.size, 15);
    for (const [day, qs] of days) assert.deepEqual(qs.map((q) => q.level), day <= 10 ? ['easy', 'easy'] : ['easy', 'medium', 'hard'], `day ${day}`);
    for (const q of plan) {
      const raw = [...t.easy, ...t.medium, ...t.hard].find((r) => q.id === `${t.id}-${r.id}`);
      assert.equal(q.body.check.options[q.body.check.answer], raw.k[1], `${q.id} marks the right option`);
    }
  });
}

test('the right answer is not always in the same place', () => {
  const spots = [0, 0, 0];
  for (const t of tracks) for (const q of planTrack(t)) spots[q.body.check.answer]++;
  for (const n of spots) assert.ok(n > 100, `answers are spread out: ${spots}`);
});

test('the right answer does not stand out by its length', () => {
  let longest = 0, total = 0;
  for (const t of tracks) for (const q of [...t.easy, ...t.medium, ...t.hard]) {
    total++;
    if (q.k[1].length > Math.max(q.k[2].length, q.k[3].length)) longest++;
  }
  assert.ok(longest / total < 0.4, `right answer is the longest in ${longest} of ${total}`);
});
