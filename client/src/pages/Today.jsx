import { Link, Navigate } from 'react-router-dom';
import { Loading, Problem, useRoz } from '../App.jsx';
import { plural } from '../dates.js';
import { useTitle } from '../useTitle.js';
import Pad, { Week } from '../ui/Pad.jsx';
import SaveProgress from '../ui/SaveProgress.jsx';
import { FollowButton } from './Tracks.jsx';

const greet = (streak) => {
  if (streak.doneToday) return `${plural(streak.current, 'day')} in a row`;
  return streak.current ? 'Finish one subject to keep your streak' : 'Finish one subject to start a streak';
};

function Set({ set }) {
  const left = set.questions.filter((q) => !q.done).length;
  const started = left < set.questions.length;
  return (
    <section className="set">
      <div>
        <h2><Link to={`/tracks/${set.id}`}>{set.name}</Link></h2>
        <p>Day {set.day}{!set.doneToday && `, ${plural(left, 'question')}${started ? ' left' : ''}`}</p>
      </div>
      {set.doneToday
        ? <p className="set-done"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5 8.5 15 16 5.5" /></svg>Done</p>
        : <Link className="btn btn-main" to={`/learn/${set.id}`}>{started ? 'Continue' : 'Start'}<span className="sr"> {set.name}</span></Link>}
    </section>
  );
}

export default function Today() {
  const { user, today, error, refresh } = useRoz();
  useTitle('Today');
  if (error && !today) return <Problem error={error} retry={refresh} />;
  if (!today) return <Loading />;
  if (!today.sets.length) return <Navigate to={user.goal ? '/tracks' : '/goals'} replace />;
  const { streak, daysAway, recap, next } = today;
  const allDone = today.sets.every((s) => s.doneToday);
  const back = daysAway > 0 && !streak.doneToday;
  return (
    <div className="today">
      <div className="today-pad">
        <Pad date={today.today}><Week today={today.today} days={streak.days} /></Pad>
        <p className="today-streak">{greet(streak)}</p>
      </div>
      <div className="sheet today-sheet">
        <h1>{allDone ? 'All done for today' : 'Today’s questions'}</h1>
        {back && <p className="away"><b>Welcome back.</b> You missed {plural(daysAway, 'day')}. Continue from where you stopped.</p>}
        {today.sets.map((s) => <Set key={s.id} set={s} />)}
        {back && recap.length > 0 && (
          <section className="recap">
            <h2>Quick recap</h2>
            <ul>{recap.map((q) => <li key={q.id}><Link to={`/question/${q.id}?again=1`} state={{ from: '/today' }}>{q.title}</Link></li>)}</ul>
          </section>
        )}
        {allDone && next && (
          <section className="set">
            <div>
              <h2><Link to={`/tracks/${next.id}`}>{next.name}</Link></h2>
              <p>Next for {next.goal}</p>
            </div>
            <FollowButton track={next} open quiet />
          </section>
        )}
        {user.guest && streak.total > 0 && <SaveProgress />}
        <p className="today-more"><Link to="/tracks">Change subjects</Link>{user.guest && <Link to="/settings">Settings</Link>}</p>
      </div>
    </div>
  );
}
