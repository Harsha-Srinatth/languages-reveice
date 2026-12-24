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
        <div className="top-end"><Link to="/login">Log in</Link><Link to="/signup" className="btn btn-main">Start free</Link></div>
      </header>
      <main>
        <section className="hero">
          <div>
            <h1>A few interview questions a day, in plain English</h1>
            <p>Roz means “daily” in Hindi. Pick a subject, learn two or three questions each day with pictures, and cross off the date.</p>
            <Link to="/signup" className="btn btn-main btn-big">Start with today’s questions</Link>
            <p className="hero-note">Free. No experience needed.</p>
          </div>
          <Pad date={today}><Week today={today} days={[]} /></Pad>
        </section>

        {error && <Problem error={error} retry={load} />}
        {!data && !error && <Loading />}
        {data?.question && (
          <section aria-labelledby="try">
            <h2 id="try" className="section-title">Try one now</h2>
            <article className="sheet"><Lesson q={data.question} heading="h3" /><Check q={data.question} demo /></article>
          </section>
        )}

        <section aria-labelledby="plan">
          <h2 id="plan" className="section-title">How the days work</h2>
          <ol className="plan">
            {DAYS.map((d) => (
              <li key={d}><span className="plan-day">{d}</span><span className="plan-dots" aria-hidden="true"><i className="is-easy" /><i className={d <= 10 ? 'is-easy' : 'is-medium'} />{d > 10 && <i className="is-hard" />}</span>
                <span className="sr">{d <= 10 ? 'two easy questions' : 'one easy, one medium, one hard'}</span></li>
            ))}
          </ol>
          <p className="plan-key"><Level level="easy" /><Level level="medium" /><Level level="hard" /></p>
          <div className="plan-notes">
            <p><b>Ten gentle days.</b> Two easy questions a day in each subject, starting from “what is it?”.</p>
            <p><b>Then a real mix.</b> One easy, one medium and one hard question, like an interview.</p>
            <p><b>Life happens.</b> Miss a day and your streak goes back to 0, but your place is kept. You carry on from the same question.</p>
          </div>
        </section>

        {data && (
          <section aria-labelledby="subjects">
            <h2 id="subjects" className="section-title">What you can learn</h2>
            <ul className="subjects">{data.tracks.map((t) => <li key={t.id}><b>{t.name}</b><span>{t.blurb}</span></li>)}</ul>
            <Link to="/signup" className="btn btn-main btn-big">Pick your first subject</Link>
          </section>
        )}
      </main>
      <footer className="foot"><span>Roz. A little every day.</span><Link to="/privacy">Privacy</Link></footer>
    </div>
  );
}
