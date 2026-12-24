// 'YYYY-MM-DD' strings are read as UTC everywhere, so no timezone can shift them.
const at = (date) => new Date(`${date}T00:00:00Z`);
const fmt = (date, options) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options }).format(at(date));

export const addDays = (date, n) => new Date(at(date).getTime() + n * 86_400_000).toISOString().slice(0, 10);
export const weekday = (date, style = 'long') => fmt(date, { weekday: style });
export const dayNumber = (date) => at(date).getUTCDate();
export const weekIndex = (date) => at(date).getUTCDay(); // 0 = Sunday
export const monthName = (date) => fmt(date, { month: 'long', year: 'numeric' });
export const shortDate = (date) => fmt(date, { day: 'numeric', month: 'short' });
export const weekOf = (date) => Array.from({ length: 7 }, (_, i) => addDays(date, i - weekIndex(date)));
export const deviceToday = () => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
