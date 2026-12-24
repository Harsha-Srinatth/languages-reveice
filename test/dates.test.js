import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isTimezone, localDate, streaks } from '../server/dates.js';

test('the day changes at local midnight', () => {
  const now = new Date('2026-03-01T19:00:00Z');
  assert.equal(localDate('Asia/Kolkata', now), '2026-03-02');
  assert.equal(localDate('America/New_York', now), '2026-03-01');
  assert.equal(isTimezone('Mars/Base'), false);
});

test('streak counts days in a row, across month, year and leap day', () => {
  assert.equal(streaks(['2027-12-31', '2028-01-01'], '2028-01-01').current, 2);
  assert.equal(streaks(['2028-02-28', '2028-02-29', '2028-03-01'], '2028-03-01').current, 3);
});

test('yesterday still counts, but a fully missed day resets to 0', () => {
  const days = ['2026-03-01', '2026-03-02', '2026-03-03'];
  assert.equal(streaks(days, '2026-03-04').current, 3);
  const after = streaks(days, '2026-03-05');
  assert.equal(after.current, 0);
  assert.equal(after.best, 3);
  assert.deepEqual(streaks([], '2026-03-05'), { current: 0, best: 0, total: 0, doneToday: false, lastDay: null });
});

test('flying west does not undo a finished day', () => {
  const s = streaks(['2026-03-01', '2026-03-02'], '2026-03-01');
  assert.equal(s.doneToday, true);
  assert.equal(s.current, 2);
});
