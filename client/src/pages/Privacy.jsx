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
        <p>No ads, no tracking tools, and we never sell your data.</p>
        <h2>What we store</h2>
        <ul>
          <li><b>Everyone:</b> your subjects, answers, saved questions, completed days, time zone and any problem reports.</li>
          <li><b>With an account:</b> also your name, email and a protected form of your password that nobody can read.</li>
          <li><b>In your browser:</b> one cookie to recognise you, and a copy of today’s page so it opens quickly.</li>
        </ul>
        <h2>How we use it</h2>
        <ul>
          <li>To show your questions and streak. We email you only when you request a password reset.</li>
          <li>Our hosting, database and email providers process it for us.</li>
          <li>Your IP address is used briefly to prevent abuse.</li>
        </ul>
        <h2>Deleting it</h2>
        <ul>
          <li>You can delete everything at any time in Settings. Problem reports are kept without your name.</li>
          <li>Without an account, your data is deleted within 60 days of your last visit.</li>
        </ul>
        {config.contact && <><h2>Contact</h2><p>Email <a href={`mailto:${config.contact}`}>{config.contact}</a>.</p></>}
      </article>
    </main>
  );
}
