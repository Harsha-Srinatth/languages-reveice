// All dates are plain 'YYYY-MM-DD' strings in the learner's own timezone.
const DAY = 86_400_000;

export function isTimezone(tz) {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; }
}

export function localDate(tz, now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(now).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);
export const addDays = (date, n) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);

/**
 * Current streak: finished days in a row, ending today or yesterday.
 * Yesterday still counts because today is not over yet. Miss a full day and it is 0.
 */
export function streaks(days, today) {
  const sorted = [...new Set(days)].sort();
  let best = 0, run = 0, prev = null;
  for (const d of sorted) {
    run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  // A date after today can happen when a learner flies west. It still counts.
  const alive = prev && daysBetween(prev, today) <= 1;
  return { current: alive ? run : 0, best, total: sorted.length, doneToday: prev !== null && prev >= today, lastDay: prev };
}
