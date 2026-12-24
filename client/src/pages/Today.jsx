import { Link, Navigate } from 'react-router-dom';
import { Loading, Problem, useRoz } from '../App.jsx';
import { plural } from '../dates.js';
import { useTitle } from '../useTitle.js';
import Pad, { Week } from '../ui/Pad.jsx';
import SaveProgress from '../ui/SaveProgress.jsx';
import { Level } from '../ui/Question.jsx';

const greet = (streak) => {
  if (streak.doneToday) return `${plural(streak.current, 'day')} in a row`;
  if (streak.current) return `${plural(streak.current, 'day')} in a row. Complete one subject today to keep your streak.`;
  return 'Complete one subject today to start a streak.';
};

function Set({ set }) {
  const left = set.questions.filter((q) => !q.done).length;
  const started = left < set.questions.length;
  return (
    <section className="set">
      <div className="set-head">
        <h2><Link to={`/tracks/${set.id}`}>{set.name}</Link></h2>
        <span>{set.mode === 'review' ? 'All days complete. Daily revision' : `Day ${set.day} of ${set.totalDays}`}</span>
      </div>
      <ol className="set-list">
        {set.questions.map((q) => (
          <li key={q.id} className={q.done ? 'is-done' : ''}>
            <span className="set-tick" aria-hidden="true">{q.done && <svg viewBox="0 0 20 20"><path d="M4 10.5 8.5 15 16 5.5" /></svg>}</span>
            <span className="set-title">{q.done ? <Link to={`/question/${q.id}`}>{q.title}</Link> : q.title}<span className="sr">{q.done ? ' (done)' : ''}</span></span>
            <Level level={q.level} />
          </li>
        ))}
      </ol>
      {set.doneToday
        ? <p className="set-note">Complete for today. {set.mode === 'review' ? 'More revision opens' : 'The next questions open'} tomorrow.</p>
        : <Link className="btn btn-main" to={`/learn/${set.id}`}>{started ? 'Continue' : set.mode === 'review' ? 'Start revision' : 'Start'} {set.name}</Link>}
    </section>
  );
}

export default function Today() {
  const { user, today, error, refresh } = useRoz();
  useTitle('Today');
  if (error && !today) return <Problem error={error} retry={refresh} />;
  if (!today) return <Loading />;
  if (!today.sets.length) return <Navigate to="/tracks" replace />;
  const { streak, daysAway, recap } = today;
  return (
    <div className="today">
      <div className="today-pad">
        <Pad date={today.today}><Week today={today.today} days={streak.days} /></Pad>
        <p className="today-streak">{greet(streak)}</p>
      </div>
      <div className="sheet today-sheet">
        <h1>Today’s questions</h1>
        {daysAway > 0 && !streak.doneToday && (
          <div className="away">
            <p><b>Welcome back.</b> You missed {plural(daysAway, 'day')}, so your streak has reset to 0. You can continue from where you stopped.</p>
            {recap.length > 0 && <>
              <p>Review your most recent questions:</p>
              <ul>{recap.map((q) => <li key={q.id}><Link to={`/question/${q.id}?again=1`}>{q.title}</Link></li>)}</ul>
            </>}
          </div>
        )}
        {today.sets.map((s) => <Set key={s.id} set={s} />)}
        {user.guest && streak.total > 0 && <SaveProgress />}
        <p className="today-more"><Link to="/tracks">Add or change subjects</Link>{user.guest && <Link to="/settings">Settings</Link>}</p>
      </div>
    </div>
  );
}
