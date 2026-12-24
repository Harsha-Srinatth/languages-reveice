import { useState } from 'react';
import { Loading, Problem, useRoz } from '../App.jsx';
import { addDays, dayNumber, monthName, plural, weekIndex } from '../dates.js';
import { useTitle } from '../useTitle.js';
import { Cross } from '../ui/Pad.jsx';

const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const first = (d) => `${d.slice(0, 7)}-01`;

export default function CalendarPage() {
  const { today: data, error, refresh } = useRoz();
  useTitle('Calendar');
  const [month, setMonth] = useState(null);
  if (error && !data) return <Problem error={error} retry={refresh} />;
  if (!data) return <Loading />;
  const { today, streak } = data;
  const start = month ?? first(today);
  const done = new Set(streak.days);
  const next = first(addDays(start, 32));
  const days = [];
  for (let d = start; d < next; d = addDays(d, 1)) days.push(d);
  const count = days.filter((d) => done.has(d)).length;
  return (
    <>
      <div className="page-head">
        <h1>{streak.current ? `${plural(streak.current, 'day')} in a row` : 'No streak right now'}</h1>
        <p>{streak.doneToday ? 'Today is crossed off. See you tomorrow.' : streak.current ? 'Finish one subject today to keep it going.' : 'Finish one subject today and it starts at 1.'}</p>
      </div>
      <div className="calendar">
        <section className="sheet month">
          <div className="month-head">
            <button type="button" className="btn btn-line" onClick={() => setMonth(first(addDays(start, -1)))} aria-label="Previous month">Back</button>
            <h2 aria-live="polite">{monthName(start)}</h2>
            <button type="button" className="btn btn-line" disabled={next > today} onClick={() => setMonth(next)} aria-label="Next month">Next</button>
          </div>
          <ul className="month-grid">
            {NAMES.map((n, i) => <li key={n} className={`month-name ${i === 0 ? 'is-sunday' : ''}`} aria-hidden="true">{n}</li>)}
            {days.map((d, i) => (
              <li key={d} style={i === 0 ? { gridColumnStart: weekIndex(d) + 1 } : undefined}
                className={`month-day ${weekIndex(d) === 0 ? 'is-sunday' : ''} ${d === today ? 'is-today' : ''} ${d > today ? 'is-future' : ''}`}>
                {dayNumber(d)}{done.has(d) && <><Cross /><span className="sr">done</span></>}
              </li>
            ))}
          </ul>
        </section>
        <dl className="figures">
          <div><dt>Longest streak</dt><dd>{plural(streak.best, 'day')}</dd></div>
          <div><dt>This month</dt><dd>{plural(count, 'day')}</dd></div>
          <div><dt>All time</dt><dd>{plural(streak.total, 'day')}</dd></div>
        </dl>
      </div>
    </>
  );
}
