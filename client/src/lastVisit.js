// Keeps a copy of today's page in this browser, so a returning learner sees it at once while fresh data loads.
const KEY = 'roz:last';
const dayIn = (timeZone) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

/** Returns { user, today }. `today` is null when the copy is from an earlier day. */
export function readLastVisit() {
  try {
    const { user, today } = JSON.parse(localStorage.getItem(KEY));
    return { user, today: today?.today === dayIn(user.timezone) ? today : null };
  } catch { return { user: undefined, today: null }; }
}

let leaving = false;

/** Clears the copy for good. A reply that was still on its way must not write it back. */
export function forgetLastVisit() {
  saveLastVisit(null);
  leaving = true; // until the next page load
}

export function saveLastVisit(user, today) {
  if (leaving) return;
  try {
    if (user) localStorage.setItem(KEY, JSON.stringify({ user, today }));
    else localStorage.removeItem(KEY);
  } catch { /* Private windows can refuse storage. The site works without it. */ }
}
