import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useRoz, Wordmark } from '../App.jsx';
import { api } from '../api.js';
import PasswordField from '../ui/PasswordField.jsx';
import { useTitle } from '../useTitle.js';

export default function Auth({ mode }) {
  const { user, setUser, config } = useRoz();
  const { state } = useLocation();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isNew = mode === 'signup';
  useTitle(isNew ? 'Sign up' : 'Log in');
  if (user && !user.guest) return <Navigate to={state?.from ?? '/today'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    if (isNew) body.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    setBusy(true); setError('');
    try { setUser(await api(`/${mode}`, { method: 'POST', body })); } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <main className="auth">
      <Wordmark />
      <form className="sheet" onSubmit={submit}>
        <h1>{isNew ? 'Create your account' : 'Log in'}</h1>
        {user?.guest && <p>{isNew ? 'Your current progress will be saved to this account.' : 'Your progress as a guest will be added to your account.'}</p>}
        {isNew && <label>Name<input name="name" autoComplete="given-name" required maxLength={60} /></label>}
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
        <PasswordField isNew={isNew} />
        {!isNew && config.canReset && <p><Link to="/forgot">Forgot password?</Link></p>}
        <p className="form-error" role="alert">{error}</p>
        <button className="btn btn-main" disabled={busy}>{busy ? 'Please wait…' : isNew ? 'Create account' : 'Log in'}</button>
      </form>
      {isNew && <p className="hint">Read how we handle your data in our <Link to="/privacy">privacy policy</Link>.</p>}
      <p>{isNew ? <>Already have an account? <Link to="/login" state={state}>Log in</Link></> : <>New to Roz? <Link to="/signup">Create an account</Link></>}</p>
      <p><Link to={user ? '/today' : '/tracks'}>Continue without an account</Link></p>
    </main>
  );
}
