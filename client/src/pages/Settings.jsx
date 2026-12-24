import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRoz } from '../App.jsx';
import { forgetLastVisit } from '../lastVisit.js';
import { api } from '../api.js';
import PasswordField from '../ui/PasswordField.jsx';
import Reminder from '../ui/Reminder.jsx';
import SaveProgress from '../ui/SaveProgress.jsx';
import { useTitle } from '../useTitle.js';

function ChangePassword() {
  const [state, setState] = useState('closed');
  const [error, setError] = useState('');
  const save = async (e) => {
    e.preventDefault(); setError('');
    try { await api('/me/password', { method: 'PUT', body: Object.fromEntries(new FormData(e.currentTarget)) }); setState('saved'); } catch (err) { setError(err.message); }
  };
  if (state !== 'open') return <section className="sheet"><h2>Password</h2>{state === 'saved' && <p role="status">Password changed. You have been logged out on your other devices.</p>}<button type="button" className="btn btn-line" onClick={() => setState('open')}>Change password</button></section>;
  return (
    <form className="sheet" onSubmit={save}>
      <h2>Change password</h2>
      <PasswordField label="Current password" />
      <PasswordField label="New password" name="next" isNew />
      <p className="form-error" role="alert">{error}</p>
      <div className="settings-row"><button className="btn btn-main">Change password</button><button type="button" className="btn btn-quiet" onClick={() => setState('closed')}>Cancel</button></div>
    </form>
  );
}

export default function Settings() {
  useTitle('Settings');
  const { user, setUser, refresh } = useRoz();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const zones = [...new Set([user.timezone, 'UTC', ...Intl.supportedValuesOf('timeZone')])].sort();

  const save = async (e) => {
    e.preventDefault(); setNote(''); setError('');
    try { setUser(await api('/me', { method: 'PATCH', body: Object.fromEntries(new FormData(e.currentTarget)) })); await refresh(); setNote('Changes saved'); } catch (err) { setError(err.message); }
  };
  // Loading the home page afresh also clears everything held in memory.
  const goHome = () => { forgetLastVisit(); location.replace('/'); };
  const leave = async () => { try { await api('/logout', { method: 'POST' }); goHome(); } catch (err) { setError(err.message); } };
  const remove = async (e) => {
    e.preventDefault(); setDeleteError('');
    try { await api('/me', { method: 'DELETE', body: Object.fromEntries(new FormData(e.currentTarget)) }); goHome(); } catch (err) { setDeleteError(err.message); }
  };
  return (
    <div className="settings">
      <h1>Settings</h1>
      {user.guest && <SaveProgress />}
      <form className="sheet" onSubmit={save}>
        {!user.guest && <><label>Name<input name="name" defaultValue={user.name} required maxLength={60} /></label>
        <label>Email<input value={user.email} readOnly /></label></>}
        <label>Time zone<select name="timezone" defaultValue={user.timezone} aria-describedby="tz">{zones.map((z) => <option key={z}>{z}</option>)}</select></label>
        <p id="tz" className="hint">New questions open at midnight in this time zone.</p>
        <div className="settings-row"><button className="btn btn-main">Save changes</button><span role="status">{note}</span></div>
        <p className="form-error" role="alert">{error}</p>
      </form>
      <Reminder timezone={user.timezone} />
      {!user.guest && <ChangePassword />}
      <div className="settings-end">
        {!user.guest && <button type="button" className="btn btn-line" onClick={leave}>Log out</button>}
        {!deleting && <button type="button" className="btn btn-quiet" onClick={() => setDeleting(true)}>{user.guest ? 'Delete my progress' : 'Delete my account'}</button>}
      </div>
      <p><Link to="/privacy">Privacy</Link></p>
      {deleting && (
        <form className="sheet" onSubmit={remove}>
          <h2>{user.guest ? 'Delete your progress?' : 'Delete your account?'}</h2>
          <p>Your streak and answers will be permanently deleted. This cannot be undone.</p>
          {!user.guest && <PasswordField label="Enter your password to confirm" />}
          <p className="form-error" role="alert">{deleteError}</p>
          <div className="settings-row"><button className="btn btn-danger">{user.guest ? 'Delete my progress' : 'Delete my account'}</button><button type="button" className="btn btn-quiet" onClick={() => setDeleting(false)}>Cancel</button></div>
        </form>
      )}
    </div>
  );
}
