import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loading, Problem, useRoz } from '../App.jsx';
import { addDays, plural, weekday } from '../dates.js';
import { m, useStart } from '../ui/motion.jsx';
import Pad, { Week } from '../ui/Pad.jsx';
import { isMilestone, party } from '../ui/party.js';
import { Check, Lesson } from '../ui/Question.jsx';
import Report from '../ui/Report.jsx';
import SaveProgress from '../ui/SaveProgress.jsx';
import { useTitle } from '../useTitle.js';
import { useApi } from '../useApi.js';

function OneQuestion({ id, again, last, onAnswered, onNext }) {
  const { data: q, error, load } = useApi(`/questions/${id}${again ? '?again=1' : ''}`);
  const [answered, setAnswered] = useState(false);
  const next = useRef(null);
  const start = useStart({ opacity: 0, x: 28 });
  useEffect(() => { if (answered) next.current?.focus({ preventScroll: true }); }, [answered]);
  if (error) return <Problem error={error} retry={load} />;
  if (!q) return <Loading />;
  const ready = answered || (!again && q.answered !== null);
  return (
    <m.article className="sheet" initial={start} animate={{ opacity: 1, x: 0 }}>
      <Lesson q={q} />
      <Check q={q} onAnswered={(r) => { setAnswered(true); onAnswered(r); }} />
      {ready && <button ref={next} className="btn btn-main" onClick={onNext}>{last ? 'Finish' : 'Next question'}</button>}
      {ready && <Report id={q.id} />}
    </m.article>
  );
}

function Finished({ set, date, streak }) {
  const { today, user } = useRoz();
  const others = today.sets.filter((s) => s.id !== set.id && !s.doneToday);
  const tomorrow = addDays(date, 1);
  // The paper rain starts when the sheet of the calendar has been torn off.
  useEffect(() => {
    if (!isMilestone(streak.current)) return undefined;
    const t = setTimeout(party, 1500);
    return () => clearTimeout(t);
  }, [streak]);
  return (
    <div className="finished">
      <Pad date={date} next={tomorrow}><Week today={date} days={streak.days} drawToday /></Pad>
      <div>
        <h1>{weekday(date)} complete</h1>
        <p>{set.name}, day {set.day} done. Streak: {plural(streak.current, 'day')}.</p>
        <p>New questions open on {weekday(tomorrow)}.</p>
        <div className="finished-links">
          {others.map((s) => <Link key={s.id} className="btn btn-main" to={`/learn/${s.id}`}>Next: {s.name}</Link>)}
          <Link className="btn btn-line" to="/today">Back to today</Link>
        </div>
        {user.guest ? <SaveProgress /> : streak.total <= 3 && <p><Link to="/settings">Set a daily reminder</Link></p>}
      </div>
    </div>
  );
}

function Session({ set, date, onNewDay }) {
  const { refresh, today } = useRoz();
  // Freeze the day's list, so refreshing the header does not change it halfway.
  const [plan] = useState(set);
  const [i, setI] = useState(() => Math.max(0, plan.questions.findIndex((q) => !q.done)));
  const [streak, setStreak] = useState(null);
  const [finished, setFinished] = useState(null); // the date it was finished on
  useEffect(() => { window.scrollTo(0, 0); }, [i, finished]);

  // A finished page left open overnight makes way for the new day.
  useEffect(() => { if (finished && finished !== date) onNewDay(); }, [finished, date, onNewDay]);

  // `streak` is empty when every question was already answered on another device.
  if (finished) return <Finished set={plan} date={finished} streak={streak ?? today.streak} />;
  const q = plan.questions[i];
  const last = i === plan.questions.length - 1;
  return (
    <div className="learn">
      <div className="learn-top">
        <Link to="/today">Back</Link>
        <span>{plan.name}, {i + 1} of {plan.questions.length}{q.revise && ', revision'}</span>
        <span className="learn-pips" aria-hidden="true">{plan.questions.map((x, k) => <i key={x.id} className={k < i ? 'is-past' : k === i ? 'is-on' : ''} />)}</span>
      </div>
      <OneQuestion key={q.id} id={q.id} again={Boolean(q.revise)} last={last}
        onAnswered={(r) => { setStreak(r.streak); refresh(); }}
        onNext={() => (last ? setFinished(date) : setI(i + 1))} />
    </div>
  );
}

export default function Learn() {
  const { trackId } = useParams();
  const { today, error, refresh } = useRoz();
  const [ran, setRan] = useState(null);
  const [round, setRound] = useState(0);
  const onNewDay = useCallback(() => setRound((n) => n + 1), []);
  const set = today?.sets.find((s) => s.id === trackId);
  useTitle(set ? `Learn ${set.name}` : 'Learn');
  // Once a session begins it stays open, even after the server marks the day done.
  useEffect(() => { if (set && !set.doneToday) setRan(trackId); }, [set, trackId]);

  if (error && !today) return <Problem error={error} retry={refresh} />;
  if (!today) return <Loading />;
  if (!set) return <div className="empty"><h1>You are not following this subject</h1><Link className="btn btn-main" to={`/tracks/${trackId}`}>Open subject</Link></div>;
  if (set.doneToday && ran !== trackId) return <div className="empty"><h1>{set.name} is complete for today</h1><p>New questions open tomorrow.</p><Link className="btn btn-main" to={`/revise?subject=${trackId}`}>Revise {set.name}</Link></div>;
  return <Session key={`${trackId} ${round}`} set={set} date={today.today} onNewDay={onNewDay} />;
}
