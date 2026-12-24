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
        <p>Roz collects only the information it needs to provide your daily questions and track your streak.</p>
        <h2>What we store</h2>
        <ul>
          <li>Without an account: your subjects, answers, completed days and time zone, linked to a random ID and not to your name or email. They are deleted within 60 days of your last visit.</li>
          <li>With an account: your name, email and time zone as well.</li>
          <li>Your password in a protected form that nobody can read, including us.</li>
          <li>The subjects you follow, your answers, saved questions and completed days.</li>
          <li>Any problem reports you send.</li>
        </ul>
        <h2>What we do not do</h2>
        <ul>
          <li>We do not show ads, use tracking tools or sell your data.</li>
          <li>We use one cookie, to recognise you when you return. A copy of today’s page is also kept in your browser so that it opens quickly.</li>
          <li>We do not send emails, except a password reset link when you request one.</li>
        </ul>
        <h2>Service providers</h2>
        <p>Our hosting, database and email providers process this data on our behalf. Your IP address is used briefly to prevent abuse, such as password guessing.</p>
        <h2>Deleting your data</h2>
        <p>Open Settings and select “Delete my account”, or “Delete my progress” if you have no account. Your details, answers and streak are deleted immediately. Problem reports are kept without your name.</p>
        {config.contact && <><h2>Contact</h2><p>Email <a href={`mailto:${config.contact}`}>{config.contact}</a>.</p></>}
      </article>
    </main>
  );
}
