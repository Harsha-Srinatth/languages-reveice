import { createHash } from 'node:crypto';
import { practiceFor } from './practice/index.js';

export const EASY_DAYS = 10;   // days 1-10: two easy questions
export const EASY_PER_DAY = 2; // after that: one easy, one medium, one hard; then one practice question and one interview task

// Authors always write the right option first. This gives each question a fixed, mixed order.
function mixOptions(id, options) {
  const keyed = options.map((text, i) => ({ text, i, k: createHash('md5').update(`${id}:${i}`).digest('hex') }));
  keyed.sort((a, b) => (a.k < b.k ? -1 : 1));
  return { options: keyed.map((o) => o.text), answer: keyed.findIndex((o) => o.i === 0) };
}

export function toQuestion(track, level, q) {
  const id = `${track.id}-${q.id}`;
  const [ask, right, ...rest] = q.k;
  const why = rest.pop();
  return {
    id, trackId: track.id, level, title: q.q,
    body: { short: q.a, explain: q.e, visual: q.v, code: q.c?.replace(/^\n|\s+$/g, ''), output: q.o,
      lang: track.lang, check: { ask, why, ...mixOptions(id, [right, ...rest]) } },
  };
}

/** Lay a track's questions out into days. A day is only included when its full set exists. */
export function planTrack(track) {
  const easy = track.easy.map((q) => toQuestion(track, 'easy', q));
  const medium = track.medium.map((q) => toQuestion(track, 'medium', q));
  const hard = track.hard.map((q) => toQuestion(track, 'hard', q));
  const out = [];
  const add = (day, ...qs) => qs.forEach((q, i) => out.push({ ...q, day, slot: i + 1 }));
  for (let d = 0; d < EASY_DAYS; d++) add(d + 1, ...easy.slice(d * EASY_PER_DAY, (d + 1) * EASY_PER_DAY));
  const laterEasy = easy.slice(EASY_DAYS * EASY_PER_DAY);
  const mixedDays = Math.min(laterEasy.length, medium.length, hard.length);
  for (let d = 0; d < mixedDays; d++) add(EASY_DAYS + d + 1, laterEasy[d], medium[d], hard[d]);
  const first = EASY_DAYS + mixedDays + 1;
  track.advanced.forEach((q, i) => add(first + i, practiceFor(track.id, first + i)[0], toQuestion(track, 'hard', q)));
  return out;
}
