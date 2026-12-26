import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { areas, findRoles, popular, roles } from '../../../server/content/roles.js';
import { useRoz } from '../App.jsx';
import { api } from '../api.js';
import { plural } from '../dates.js';
import { AnimatePresence, GLIDE, LEAVE, m, useStart } from '../ui/motion.jsx';
import { useTitle } from '../useTitle.js';

const TABS = [{ id: 'popular', name: 'Popular', roles: popular }, ...areas];

export default function Goals() {
  const { user, setUser, refresh } = useRoz();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const start = useStart({ opacity: 0, y: 12 });
  useTitle('Choose a goal');
  const searching = text.trim() !== '';
  const tab = TABS.find((t) => t.id === params.get('area')) ?? TABS[0];
  const shown = searching ? findRoles(text) : tab.roles;
  const open = (id) => { setText(''); setParams(id === 'popular' ? {} : { area: id }, { replace: true, preventScrollReset: true }); };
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
      <div className="find">
        <label><span className="sr">Search goals</span><input type="search" name="goal" placeholder="Search a role or skill, like Java or AWS" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" /></label>
        <div className="pills" role="group" aria-label="Kinds of goals">
          {TABS.map((t) => {
            const on = !searching && t === tab;
            return <button key={t.id} type="button" aria-pressed={on} onClick={() => open(t.id)}>{on && <m.i layoutId="goal-tab" transition={GLIDE} />}<span>{t.name}</span></button>;
          })}
        </div>
      </div>
      <p className="sr" role="status">{searching && plural(shown.length, 'goal')}</p>
      {shown.length > 0 ? (
        <ul key={tab.id} className="sheet track-list goal-list">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((r) => (
              <m.li key={r.id} layout="position" initial={start} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: LEAVE }}>
                <div>
                  <h2>{r.name}</h2>
                  <p>{r.blurb} {plural(r.subjects.length, 'subject')}.</p>
                </div>
                <button type="button" className={`btn ${user?.goal === r.id ? 'btn-line' : 'btn-main'}`} disabled={busy} onClick={() => choose(r.id)}>{user?.goal === r.id ? 'Chosen' : 'Choose'}<span className="sr"> {r.name}</span></button>
              </m.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : <p className="find-none">No goal fits “{text.trim()}”. Try another word, or pick subjects yourself.</p>}
      <p className="page-end">{!searching && tab.id === 'popular' && <span>{roles.length} goals in all.</span>}<Link to="/tracks?goal=all">See all subjects</Link></p>
    </>
  );
}
