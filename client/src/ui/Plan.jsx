import { Cross } from './Pad.jsx';
import { Level } from './Question.jsx';

const PAGE = 15;
const EASY_DAYS = 10;
const MIXED_DAYS = 15;

/** The learner's current 15 days on a calendar that has no last page. Finished days are crossed off, and dots show how hard each day is. */
export default function Plan({ lessonDays, current = 0 }) {
  const first = Math.floor((Math.max(current, 1) - 1) / PAGE) * PAGE + 1;
  const days = Array.from({ length: PAGE }, (_, i) => first + i);
  const kind = (d) => (d <= EASY_DAYS ? [['easy', 'easy'], 'two easy questions']
    : d <= MIXED_DAYS ? [['easy', 'medium', 'hard'], 'one easy, one medium, one hard question']
      : d <= lessonDays ? [['medium', 'hard'], 'one medium question and one interview task']
        : [['medium', 'hard', 'revise'], 'one medium, one hard question and one to revise']);
  return (
    <>
      <ol className="plan" start={first}>
        {days.map((d) => {
          const [dots, words] = kind(d);
          const state = d < current ? 'done' : d === current ? 'current day' : '';
          return (
            <li key={d} className={d === current ? 'is-now' : ''}>
              <span className="plan-day">{d}{d < current && <Cross />}</span>
              <span className="plan-dots" aria-hidden="true">{dots.map((k, i) => <i key={i} className={`is-${k}`} />)}</span>
              <span className="sr">{words}{state && `, ${state}`}</span>
            </li>
          );
        })}
      </ol>
      <p className="plan-key">{days[0] <= MIXED_DAYS && <Level level="easy" />}<Level level="medium" /><Level level="hard" />{days.at(-1) > lessonDays && <span className="plan-dots"><i className="is-revise" />Revision</span>}</p>
      <p className="plan-next">New questions continue every day after day {days.at(-1)}.</p>
    </>
  );
}
