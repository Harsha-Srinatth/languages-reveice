import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { roleById } from '../../../server/content/roles.js';
import { Loading, Problem, useRoz } from '../App.jsx';
import { api } from '../api.js';
import { say } from '../ui/toast.jsx';
import { useTitle } from '../useTitle.js';
import { useApi } from '../useApi.js';

const MAX = 3;

/** `open` goes straight to the first lesson when a subject is new. `goal` is remembered when someone starts from its list. */
export function FollowButton({ track, onChange, open = false, full = false, quiet = false, goal }) {
  const { user, setUser, beGuest, refresh } = useRoz();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const starting = open && !track.currentDay;
  const set = async (active) => { await api(`/tracks/${track.id}`, { method: 'PUT', body: { active } }); await Promise.all([onChange?.(), refresh()]); };
  const toggle = async () => {
    setBusy(true); setError('');
    try {
      if (!user) await beGuest(goal);
      else if (goal && goal !== user.goal) setUser(await api('/me', { method: 'PATCH', body: { goal } }));
      await set(!track.active);
      if (starting) navigate(`/learn/${track.id}`);
      else if (track.active) say(`${track.name} is paused. Your place is kept.`, () => set(true).catch((e) => setError(e.message)));
      else say(`${track.name} is in your daily plan.`);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const label = track.active ? 'Pause' : track.currentDay ? 'Resume' : starting ? 'Start' : 'Add';
  return (
    <div className="follow">
      <button type="button" className={`btn ${track.active || quiet ? 'btn-line' : 'btn-main'}`} disabled={busy || (full && !track.active)} onClick={toggle} aria-label={`${label} ${track.name}`}>{label}</button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}

const about = (t) => (!t.currentDay ? t.blurb : `Day ${t.currentDay}${t.active ? '' : ', paused'}`);

export default function Tracks() {
  const { user } = useRoz();
  const [params] = useSearchParams();
  const { data: tracks, error, load } = useApi('/tracks');
  const role = roleById(params.get('goal') ?? user?.goal);
  useTitle(role?.name ?? 'Subjects');
  if (error) return <Problem error={error} retry={load} />;
  if (!tracks) return <Loading />;
  const active = tracks.filter((t) => t.active).length;
  const full = active >= MAX;
  const row = (t, Name, props) => (
    <li key={t.id}>
      <div>
        <Name><Link to={`/tracks/${t.id}`} state={{ goal: role?.id }}>{t.name}</Link></Name>
        <p>{about(t)}</p>
      </div>
      <FollowButton track={t} onChange={load} open={!active} full={full} goal={role?.id} {...props} />
    </li>
  );
  const limit = full ? 'You are following three subjects. Pause one to add another.' : active ? 'Follow up to three at a time.' : '';

  if (role) {
    const list = role.subjects.map((id) => tracks.find((t) => t.id === id)).filter(Boolean);
    const next = list.find((t) => !t.currentDay);
    return (
      <>
        <div className="page-head">
          <h1>{role.name}</h1>
          <p>{limit || `Learn these in order. Start with ${next?.name ?? list[0].name}.`}</p>
        </div>
        <ol className="sheet track-list">{list.map((t) => row(t, 'h2', { quiet: !t.currentDay && t !== next }))}</ol>
        <p className="page-end"><Link to="/goals">Change goal</Link><Link to="/tracks?goal=all">See all subjects</Link></p>
      </>
    );
  }
  const fields = [...new Set(tracks.map((t) => t.field))];
  return (
    <>
      <div className="page-head">
        <h1>{active ? 'Subjects' : 'Choose a subject'}</h1>
        <p>{limit || 'New to programming? Start with Python.'} <Link to="/goals">Choose a goal</Link></p>
      </div>
      {fields.map((f) => (
        <section key={f} className="field">
          <h2>{f}</h2>
          <ul className="sheet track-list">{tracks.filter((t) => t.field === f).map((t) => row(t, 'h3'))}</ul>
        </section>
      ))}
    </>
  );
}
