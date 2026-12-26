import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { areas } from '../../../server/content/roles.js';
import { useRoz } from '../App.jsx';
import { api } from '../api.js';
import { plural } from '../dates.js';
import { useTitle } from '../useTitle.js';

export default function Goals() {
  const { user, setUser, refresh } = useRoz();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useTitle('Choose a goal');
  const choose = async (id) => {
    setBusy(true); setError('');
    try {
      // A visitor's goal stays in the address until they start their first subject.
      if (user) { setUser(await api('/me', { method: 'PATCH', body: { goal: id } })); await refresh(); }
      navigate(`/tracks?goal=${id}`);
    } catch (e) { setError(e.message); setBusy(false); }
  };
  return (
    <>
      <div className="page-head">
        <h1>What is your goal?</h1>
        <p>We show you the subjects it needs, in the right order.</p>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
      {areas.map((a) => (
        <section key={a.name} className="goal-area" aria-labelledby={`area-${a.name}`}>
          <h2 id={`area-${a.name}`}>{a.name}</h2>
          <ul className="sheet track-list">
            {a.roles.map((r) => (
              <li key={r.id}>
                <div>
                  <h3>{r.name}</h3>
                  <p>{r.blurb} {plural(r.subjects.length, 'subject')}.</p>
                </div>
                <button type="button" className={`btn ${user?.goal === r.id ? 'btn-line' : 'btn-main'}`} disabled={busy} onClick={() => choose(r.id)}>{user?.goal === r.id ? 'Chosen' : 'Choose'}<span className="sr"> {r.name}</span></button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="page-end"><Link to="/tracks?goal=all">See all subjects</Link></p>
    </>
  );
}
