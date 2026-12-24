import { Link } from 'react-router-dom';

/** Shown to guests once they have progress worth keeping. It never blocks learning. */
export default function SaveProgress() {
  return (
    <section className="save">
      <h2>Save your progress</h2>
      <p>Create a free account to keep your streak on any device.</p>
      <div className="settings-row"><Link className="btn btn-main" to="/signup">Create account</Link><Link to="/login">Log in</Link></div>
    </section>
  );
}
