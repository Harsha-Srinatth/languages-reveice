import { Link } from 'react-router-dom';
import { Loading, Problem, Wordmark } from '../App.jsx';
import { deviceToday } from '../dates.js';
import Pad, { Week } from '../ui/Pad.jsx';
import { Check, Lesson, Level } from '../ui/Question.jsx';
import { useTitle } from '../useTitle.js';
import { useApi } from '../useApi.js';

const DAYS = Array.from({ length: 15 }, (_, i) => i + 1);

export default function Landing() {
  const { data, error, load } = useApi('/sample');
  useTitle('');
  const today = deviceToday();
  return (
    <div className="landing">
      <header className="top">
        <Wordmark />
        <div className="top-end"><Link to="/login">Log in</Link><Link to="/signup" className="btn btn-main">Sign up</Link></div>
      </header>
      <main>
        <section className="hero">
          <div>
            <h1>Daily interview practice for tech roles</h1>
            <p>Choose a subject and learn two or three questions a day. Each one has a short explanation, a diagram and a quick check.</p>
            <Link to="/tracks" className="btn btn-main btn-big">Start learning</Link>
            <p className="hero-note">Free. No account needed to start.</p>
          </div>
          <Pad date={today}><Week today={today} days={[]} /></Pad>
        </section>

        {error && <Problem error={error} retry={load} />}
        {!data && !error && <Loading />}
        {data?.question && (
          <section aria-labelledby="try">
            <h2 id="try" className="section-title">Sample question</h2>
            <article className="sheet"><Lesson q={data.question} heading="h3" /><Check q={data.question} demo /></article>
          </section>
        )}

        <section aria-labelledby="plan">
          <h2 id="plan" className="section-title">How it works</h2>
          <ol className="plan">
            {DAYS.map((d) => (
              <li key={d}><span className="plan-day">{d}</span><span className="plan-dots" aria-hidden="true"><i className="is-easy" /><i className={d <= 10 ? 'is-easy' : 'is-medium'} />{d > 10 && <i className="is-hard" />}</span>
                <span className="sr">{d <= 10 ? 'two easy questions' : 'one easy, one medium, one hard'}</span></li>
            ))}
          </ol>
          <p className="plan-key"><Level level="easy" /><Level level="medium" /><Level level="hard" /></p>
          <div className="plan-notes">
            <p><b>Days 1 to 10.</b> Two easy questions a day in each subject, starting with the fundamentals.</p>
            <p><b>Days 11 to 15.</b> One easy, one medium and one hard question a day, followed by daily revision.</p>
            <p><b>Missed days.</b> Your streak resets to 0, but your progress is kept and you continue from the same question.</p>
          </div>
        </section>

        {data && (
          <section aria-labelledby="subjects">
            <h2 id="subjects" className="section-title">Subjects</h2>
            <ul className="subjects">{data.tracks.map((t) => <li key={t.id}><Link to={`/tracks/${t.id}`}>{t.name}</Link><span>{t.blurb}</span></li>)}</ul>
            <Link to="/tracks" className="btn btn-main btn-big">Choose a subject</Link>
          </section>
        )}
      </main>
      <footer className="foot"><span>Roz means “daily” in Hindi.</span><Link to="/privacy">Privacy</Link></footer>
    </div>
  );
}
