import { useState } from 'react';

export default function PasswordField({ label = 'Password', name = 'password', isNew = false }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="password">
      <label>{label}<input name={name} type={shown ? 'text' : 'password'} autoComplete={isNew ? 'new-password' : 'current-password'} required minLength={isNew ? 8 : undefined} maxLength={128} aria-describedby={isNew ? `${name}-hint` : undefined} /></label>
      <button type="button" className="password-show" aria-pressed={shown} aria-label="Show password" onClick={() => setShown(!shown)}>{shown ? 'Hide' : 'Show'}</button>
      {isNew && <p id={`${name}-hint`} className="hint">At least 8 characters.</p>}
    </div>
  );
}
