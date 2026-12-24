import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRoz, Wordmark } from '../App.jsx';
import { api } from '../api.js';
import PasswordField from '../ui/PasswordField.jsx';
import { useTitle } from '../useTitle.js';

export function Forgot() {
  useTitle('Forgot password');
  const [sentTo, setSentTo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const { email } = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError('');
    try { await api('/forgot', { method: 'POST', body: { email } }); setSentTo(email); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <main className="auth">
      <Wordmark />
      {sentTo ? (
        <div className="sheet" role="status">
          <h1>Check your email</h1>
          <p>If {sentTo} has a Roz account, a link is on its way. It works for 30 minutes.</p>
          <p className="hint">Nothing after a few minutes? Look in the spam folder.</p>
        </div>
      ) : (
        <form className="sheet" onSubmit={submit}>
          <h1>Forgot your password?</h1>
          <p>Enter your email and we will send a link to choose a new one.</p>
          <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
          <p className="form-error" role="alert">{error}</p>
          <button className="btn btn-main" disabled={busy}>{busy ? 'One moment…' : 'Send the link'}</button>
        </form>
      )}
      <p><Link to="/login">Back to log in</Link></p>
    </main>
  );
}

export function Reset() {
  useTitle('Choose a new password');
  const { setUser } = useRoz();
  const navigate = useNavigate();
  const [token] = useState(() => location.hash.slice(1));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const { password } = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError('');
    try { const user = await api('/reset', { method: 'POST', body: { token, password } }); setUser(user); navigate('/today', { replace: true }); } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <main className="auth">
      <Wordmark />
      {token ? (
        <form className="sheet" onSubmit={submit}>
          <h1>Choose a new password</h1>
          <PasswordField label="New password" isNew />
          <p className="form-error" role="alert">{error}</p>
          <button className="btn btn-main" disabled={busy}>{busy ? 'One moment…' : 'Save new password'}</button>
        </form>
      ) : <div className="sheet"><h1>This link is not complete</h1><p>Open the full link from your email, or ask for a new one.</p></div>}
      <p><Link to="/forgot">Ask for a new link</Link></p>
    </main>
  );
}
