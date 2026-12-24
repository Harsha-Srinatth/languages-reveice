import { useRoz, Wordmark } from '../App.jsx';
import { useTitle } from '../useTitle.js';

export default function Privacy() {
  useTitle('Privacy');
  const { config } = useRoz();
  return (
    <main className="page plain">
      <Wordmark />
      <article className="sheet">
        <h1>Privacy</h1>
        <p>Roz keeps only what it needs to teach you and count your streak.</p>
        <h2>What we keep</h2>
        <ul>
          <li>Your name, email and time zone.</li>
          <li>Your password, scrambled so that nobody can read it, including us.</li>
          <li>The subjects you follow, your answers, saved questions and the days you finished.</li>
          <li>Any mistake reports you send.</li>
        </ul>
        <h2>What we do not do</h2>
        <ul>
          <li>No ads, no tracking tools, and we never sell your details.</li>
          <li>One cookie, only to keep you logged in. A copy of today’s page also stays in your browser, so it opens fast, until you log out.</li>
          <li>No emails, apart from a password link when you ask for one.</li>
        </ul>
        <h2>Who else handles it</h2>
        <p>The companies that run our website, database and email store or pass on this data for us, and use it for nothing else. Your internet address is used for a short time to stop password guessing.</p>
        <h2>Deleting it</h2>
        <p>Open Settings and choose “Delete my account”. Your details, answers and streak are removed straight away. Mistake reports stay, without your name.</p>
        {config.contact && <><h2>Questions</h2><p>Write to <a href={`mailto:${config.contact}`}>{config.contact}</a>.</p></>}
      </article>
    </main>
  );
}
