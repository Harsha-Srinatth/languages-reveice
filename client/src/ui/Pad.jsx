import { dayNumber, monthName, weekday, weekIndex, weekOf } from '../dates.js';

/** Red pen cross, the mark for a finished day. */
export const Cross = ({ draw }) => (
  <svg className={`cross ${draw ? 'is-drawing' : ''}`} viewBox="0 0 40 40" aria-hidden="true">
    <path d="M7 8.500C15 15 25 24 33.500 32.500" pathLength="1" /><path d="M33 7C24.500 15.500 15 24.500 6.500 33.500" pathLength="1" />
  </svg>
);

function Sheet({ date, children }) {
  return (
    <div className={`pad-sheet ${weekIndex(date) === 0 ? 'is-sunday' : ''}`}>
      <p className="pad-weekday">{weekday(date)}</p>
      <p className="pad-number">{dayNumber(date)}</p>
      <p className="pad-month">{monthName(date)}</p>
      {children}
    </div>
  );
}

export function Week({ today, days, drawToday }) {
  const done = new Set(days);
  return (
    <ul className="week">
      {weekOf(today).map((d) => (
        <li key={d} className={`${d === today ? 'is-today' : ''} ${weekIndex(d) === 0 ? 'is-sunday' : ''}`}>
          <span aria-hidden="true">{weekday(d, 'narrow')}</span>
          <span className="week-day">{dayNumber(d)}{done.has(d) && <Cross draw={drawToday && d === today} />}</span>
          <span className="sr">{weekday(d)}: {done.has(d) ? 'done' : d > today ? 'coming up' : 'not done'}</span>
        </li>
      ))}
    </ul>
  );
}

/** The wall calendar. With `next`, today's sheet tears off and shows tomorrow's. */
export default function Pad({ date, next, children }) {
  return (
    <div className="pad">
      <div className="pad-binding" aria-hidden="true"><i /><i /></div>
      <div className="pad-stack">
        <Sheet date={next ?? date}>{children}</Sheet>
        {next && <div className="pad-torn" aria-hidden="true"><Sheet date={date} /><Cross draw /></div>}
      </div>
    </div>
  );
}
