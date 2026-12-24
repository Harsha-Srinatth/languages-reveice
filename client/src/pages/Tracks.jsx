import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loading, Problem, useRoz } from '../App.jsx';
import { api } from '../api.js';
import { useTitle } from '../useTitle.js';
import { useApi } from '../useApi.js';

const MAX = 3;

/** `open` goes straight to the first lesson when a subject is new. */
export function FollowButton({ track, onChange, open = false, full = false }) {
  const { user, beGuest, refresh } = useRoz();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const starting = open && !track.currentDay;
  const toggle = async () => {
    setBusy(true); setError('');
    try {
      if (!user) await beGuest();
      await api(`/tracks/${track.id}`, { method: 'PUT', body: { active: !track.active } });
      await Promise.all([onChange(), refresh()]);
      if (starting) navigate(`/learn/${track.id}`);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const label = track.active ? 'Pause' : track.currentDay ? 'Resume' : starting ? 'Start' : 'Add';
  return (
    <div className="follow">
      <button type="button" className={`btn ${track.active ? 'btn-line' : 'btn-main'}`} disabled={busy || (full && !track.active)} onClick={toggle} aria-label={`${label} ${track.name}`}>{label}</button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}

export default function Tracks() {
  const { data: tracks, error, load } = useApi('/tracks');
  useTitle('Subjects');
  if (error) return <Problem error={error} retry={load} />;
  if (!tracks) return <Loading />;
  const active = tracks.filter((t) => t.active).length;
  const fields = [...new Set(tracks.map((t) => t.field))];
  return (
    <>
      <div className="page-head">
        <h1>{active ? 'Subjects' : 'Choose a subject'}</h1>
        <p>{active >= MAX ? 'You are following three subjects. Pause one to add another.' : active ? 'Choose up to three at a time.' : 'New to programming? Start with Python.'}</p>
      </div>
      {fields.map((f) => (
        <section key={f} className="field">
          <h2>{f}</h2>
          <ul className="sheet track-list">
            {tracks.filter((t) => t.field === f).map((t) => (
              <li key={t.id}>
                <div>
                  <h3><Link to={`/tracks/${t.id}`}>{t.name}</Link></h3>
                  <p>{!t.currentDay ? t.blurb : t.currentDay > t.totalDays ? 'All days complete' : `Day ${t.currentDay} of ${t.totalDays}${t.active ? '' : ', paused'}`}</p>
                </div>
                <FollowButton track={t} onChange={load} open={!active} full={active >= MAX} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
