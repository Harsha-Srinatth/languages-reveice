import { Link } from 'react-router-dom';

/** Shown to guests once they have progress worth keeping. It never blocks learning. */
export default function SaveProgress() {
  return (
    <section className="save">
      <h2>Save your progress</h2>
      <p>You are learning as a guest, so your streak is available only in this browser. Create a free account to keep it and continue on any device.</p>
      <div className="settings-row"><Link className="btn btn-main" to="/signup">Create account</Link><Link to="/login">I already have an account</Link></div>
    </section>
  );
}
