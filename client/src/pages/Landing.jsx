import { Link } from 'react-router-dom';
import { Loading, Problem, Wordmark } from '../App.jsx';
import { deviceToday } from '../dates.js';
import Pad, { Week } from '../ui/Pad.jsx';
import { Check, Lesson } from '../ui/Question.jsx';
import { useTitle } from '../useTitle.js';
import { useApi } from '../useApi.js';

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
            <p>Two or three short questions a day.</p>
            <Link to="/tracks" className="btn btn-main btn-big">Start learning</Link>
            <p className="hero-note">Free. No account needed.</p>
          </div>
          <Pad date={today}><Week today={today} days={[]} /></Pad>
        </section>

        {error && <Problem error={error} retry={load} />}
        {!data && !error && <Loading />}
        {data && (
          <section aria-labelledby="subjects">
            <h2 id="subjects" className="section-title">Subjects</h2>
            <ul className="subjects">{data.tracks.map((t) => <li key={t.id}><Link to={`/tracks/${t.id}`}>{t.name}</Link></li>)}</ul>
          </section>
        )}

        <section aria-labelledby="how">
          <h2 id="how" className="section-title">How it works</h2>
          <ol className="how">
            <li><b>Choose a subject</b><span>Start with easy questions.</span></li>
            <li><b>Practise every day</b><span>Harder questions begin on day 11.</span></li>
            <li><b>Keep your streak</b><span>Miss a day and it resets, but your place is kept.</span></li>
          </ol>
        </section>

        {data?.question && (
          <section aria-labelledby="try">
            <h2 id="try" className="section-title">Try a question</h2>
            <article className="sheet"><Lesson q={data.question} heading="h3" brief /><Check q={data.question} demo /></article>
          </section>
        )}
      </main>
      <footer className="foot"><span>Roz means “daily” in Hindi.</span><Link to="/privacy">Privacy</Link></footer>
    </div>
  );
}
