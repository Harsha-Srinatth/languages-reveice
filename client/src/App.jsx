import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { api } from './api.js';
import Auth from './pages/Auth.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import Goals from './pages/Goals.jsx';
import Landing from './pages/Landing.jsx';
import Learn from './pages/Learn.jsx';
import { readLastVisit, saveLastVisit } from './lastVisit.js';
import { useTitle } from './useTitle.js';
import { GLIDE, Motion, Roll, m } from './ui/motion.jsx';
import { Toasts } from './ui/toast.jsx';
import Privacy from './pages/Privacy.jsx';
import QuestionPage from './pages/QuestionPage.jsx';
import { Forgot, Reset } from './pages/Reset.jsx';
import Revise from './pages/Revise.jsx';
import Settings from './pages/Settings.jsx';
import Today from './pages/Today.jsx';
import Track from './pages/Track.jsx';
import Tracks from './pages/Tracks.jsx';

const Ctx = createContext(null);
export const useRoz = () => useContext(Ctx);

export function Problem({ error, retry }) {
  return <div className="problem" role="alert"><p>{error.message ?? error}</p>{retry && <button className="btn btn-line" onClick={retry}>Try again</button>}</div>;
}

export function NotFound({ what = 'page', to = '/', link = 'Go to the home page' }) {
  useTitle('Not found');
  return <div className="empty"><h1>This {what} does not exist</h1><Link className="btn btn-main" to={to}>{link}</Link></div>;
}

export const Loading = () => <p className="loading" role="status">Loading…</p>;

export const Wordmark = ({ to = '/' }) => (
  <Link to={to} className="wordmark" aria-label="Roz, home"><img src="/icon.svg" alt="" width="30" height="30" />Roz</Link>
);

const LINKS = [['/today', 'Today'], ['/tracks', 'Subjects'], ['/revise', 'Revise'], ['/calendar', 'Calendar']];

// Pages about a learner's own progress. Everything else is open to visitors.
const OWN = /^\/(today|learn|question|revise|calendar|settings)(\/|$)/;

function Shell() {
  const { user, today } = useRoz();
  const { pathname, search } = useLocation();
  const place = `${pathname} ${new URLSearchParams(search).get('goal') ?? ''}`;
  const main = useRef(null);
  const first = useRef(true);
  useEffect(() => {
    window.scrollTo(0, 0);
    // After a link is followed, start keyboard and screen reader users at the new page, not the old link.
    if (first.current) first.current = false; else main.current?.focus({ preventScroll: true });
  }, [place]);
  if (!user && OWN.test(pathname)) return <Navigate to="/login" replace state={{ from: pathname + search }} />;
  // The red line glides to the page that was opened. The top and the bottom menu each have their own.
  const links = (menu) => LINKS.map(([to, name]) => <NavLink key={to} to={to}>{({ isActive }) => <>{isActive && <m.i className="nav-line" layoutId={menu} transition={GLIDE} />}{name}</>}</NavLink>);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <Wordmark to={user ? '/today' : '/'} />
        {user && <nav className="top-nav" aria-label="Main">{links('top')}</nav>}
        <div className="top-end">
          {user && today && <Link to="/calendar" className="top-streak"><b><Roll value={today.streak.current} /></b> day<span> streak</span></Link>}
          {user && <NavLink to="/settings" className={user.guest ? 'top-wide' : undefined}>Settings</NavLink>}
          {!user && <Link to="/login">Log in</Link>}
          {(!user || user.guest) && <Link to="/signup" className="btn btn-main">Sign up</Link>}
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1} className="page"><Outlet /></main>
      {user && <m.nav layoutRoot className="tabs" aria-label="Main">{links('tabs')}</m.nav>}
      <Toasts />
    </>
  );
}

const PUBLIC = ['/', '/login', '/signup', '/forgot', '/reset', '/privacy'];

export default function App() {
  const [last] = useState(readLastVisit);
  const [user, setUser] = useState(last.user); // undefined = still checking
  const [today, setToday] = useState(last.today);
  const { pathname } = useLocation();
  const [error, setError] = useState(null);
  const [config, setConfig] = useState({ canReset: false, contact: '' });

  const asked = useRef(0);
  const refresh = useCallback(async () => {
    setError(null);
    const turn = ++asked.current;
    // Two refreshes can overlap. Only the newest answer counts.
    try { const data = await api('/today'); if (turn === asked.current) setToday(data); } catch (e) { if (e.status === 401) setUser(null); else setError(e); }
  }, []);
  const check = useCallback(async () => {
    setError(null);
    try { setUser(await api('/me')); } catch (e) { setError(e); }
  }, []);

  useEffect(() => { check(); api('/config').then(setConfig, () => {}); }, [check]);
  useEffect(() => {
    const out = () => setUser(null);
    addEventListener('roz:signed-out', out);
    return () => removeEventListener('roz:signed-out', out);
  }, []);
  /** Gives a visitor a private guest space when they start learning, so nobody has to sign up first. */
  const beGuest = useCallback(async (goal) => {
    setUser(await api('/guest', { method: 'POST', body: { goal, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } }));
  }, []);
  const who = user && `${user.email} ${user.timezone}`;
  const shownFor = useRef(who);
  useEffect(() => {
    if (shownFor.current !== who) { shownFor.current = who; setToday(null); }
    if (who) refresh();
  }, [who, refresh]);
  useEffect(() => { if (user !== undefined) saveLastVisit(user, today); }, [user, today]);
  // A tab left open overnight should show the new day when the learner comes back to it.
  useEffect(() => {
    const onShow = () => { if (user && document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [user, refresh]);

  // Visitors see public pages straight away. Only a learner's own pages wait for the login check.
  if (user === undefined && !PUBLIC.includes(pathname)) return error ? <main className="page"><Problem error={error} retry={check} /></main> : <Loading />;
  return (
    <Ctx value={{ user, setUser, beGuest, today, refresh, error, config }}>
      <Motion>
      <Routes>
        <Route path="/" element={user ? <Navigate to="/today" replace /> : <Landing />} />
        <Route path="/login" element={<Auth key="login" mode="login" />} />
        <Route path="/signup" element={<Auth key="signup" mode="signup" />} />
        <Route path="/forgot" element={<Forgot />} />
        <Route path="/reset" element={<Reset />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route element={<Shell />}>
          <Route path="/today" element={<Today />} />
          <Route path="/learn/:trackId" element={<Learn />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/tracks" element={<Tracks />} />
          <Route path="/tracks/:trackId" element={<Track />} />
          <Route path="/question/:id" element={<QuestionPage />} />
          <Route path="/revise" element={<Revise />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      </Motion>
    </Ctx>
  );
}
