import { Cross } from './Pad.jsx';
import { Level } from './Question.jsx';

/** The course as calendar days. Finished days are crossed off, and dots show how hard each day is. */
export default function Plan({ total, current = 0 }) {
  return (
    <>
      <ol className="plan">
        {Array.from({ length: total }, (_, i) => i + 1).map((d) => {
          const state = d < current ? 'done' : d === current ? 'current day' : '';
          return (
            <li key={d} className={d === current ? 'is-now' : ''}>
              <span className="plan-day">{d}{d < current && <Cross />}</span>
              <span className="plan-dots" aria-hidden="true"><i className="is-easy" /><i className={d <= 10 ? 'is-easy' : 'is-medium'} />{d > 10 && <i className="is-hard" />}</span>
              <span className="sr">{d <= 10 ? 'two easy questions' : 'one easy, one medium, one hard question'}{state && `, ${state}`}</span>
            </li>
          );
        })}
      </ol>
      <p className="plan-key"><Level level="easy" /><Level level="medium" /><Level level="hard" /></p>
    </>
  );
}
