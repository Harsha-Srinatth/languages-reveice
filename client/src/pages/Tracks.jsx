import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loading, Problem, useRoz } from '../App.jsx';
import { api } from '../api.js';
import { useTitle } from '../useTitle.js';
import { useApi } from '../useApi.js';

/** `open` goes straight to the first lesson when a subject is new. */
export function FollowButton({ track, onChange, open = false }) {
  const { user, beGuest, refresh } = useRoz();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toggle = async () => {
    setBusy(true); setError('');
    try {
      if (!user) await beGuest();
      await api(`/tracks/${track.id}`, { method: 'PUT', body: { active: !track.active } });
      await Promise.all([onChange(), refresh()]);
      if (starting) navigate(`/learn/${track.id}`);
    }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const starting = open && !track.currentDay;
  const label = track.active ? 'Pause' : track.currentDay ? 'Resume' : starting ? 'Start learning' : 'Add';
  return (
    <div className="follow">
      <button type="button" className={`btn ${track.active ? 'btn-line' : 'btn-main'}`} disabled={busy} onClick={toggle} aria-label={`${label} ${track.name}`}>{label}</button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}

const status = (t) => {
  if (!t.currentDay) return `${t.totalDays} days, ${t.totalQuestions} questions`;
  if (t.currentDay > t.totalDays) return 'All days complete';
  return `${t.active ? 'Day' : 'Paused at day'} ${t.currentDay} of ${t.totalDays}`;
};

export default function Tracks() {
  const { data: tracks, error, load } = useApi('/tracks');
  useTitle('Subjects');
  const newcomer = useRef(null);
  if (error) return <Problem error={error} retry={load} />;
  if (!tracks) return <Loading />;
  const active = tracks.filter((t) => t.active);
  // Decided once per visit, so the guide does not vanish and shift the list after the first Add.
  newcomer.current ??= tracks.every((t) => !t.currentDay);
  const isNew = newcomer.current;
  const fields = [...new Set(tracks.map((t) => t.field))];
  return (
    <>
      <div className="page-head">
        <h1>{isNew ? 'Choose your subjects' : 'Subjects'}</h1>
        <p>{isNew ? 'Select up to three. You can change them at any time.' : 'Follow up to three at a time. Your progress is kept when you pause a subject.'}</p>
      </div>
      {isNew && (
        <dl className="guide">
          <div><dt>New to programming</dt><dd>Python</dd></div>
          <div><dt>Preparing for placements</dt><dd>Java or Python, then SQL</dd></div>
          <div><dt>Data roles</dt><dd>SQL and Data Analysis</dd></div>
          <div><dt>Learning AI</dt><dd>Machine Learning, then Transformers</dd></div>
          <div><dt>Experienced developers</dt><dd>System Design and Agentic AI</dd></div>
        </dl>
      )}
      {fields.map((f) => (
        <section key={f} className="field">
          <h2>{f}</h2>
          <ul className="sheet track-list">
            {tracks.filter((t) => t.field === f).map((t) => (
              <li key={t.id}>
                <div><h3><Link to={`/tracks/${t.id}`}>{t.name}</Link></h3><p>{t.blurb}</p><p className="track-status">{status(t)}</p></div>
                <FollowButton track={t} onChange={load} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {isNew && active.length > 0 && (
        <div className="ready"><p role="status">{active.map((t) => t.name).join(', ')} added</p><Link className="btn btn-main" to="/today">Go to today’s questions</Link></div>
      )}
    </>
  );
}
