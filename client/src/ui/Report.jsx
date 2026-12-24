import { useState } from 'react';
import { api } from '../api.js';

/** Lets learners point out a mistake in a question. */
export default function Report({ id }) {
  const [state, setState] = useState('closed');
  const [error, setError] = useState('');
  const send = async (e) => {
    e.preventDefault(); setError('');
    try { await api(`/questions/${id}/report`, { method: 'POST', body: Object.fromEntries(new FormData(e.currentTarget)) }); setState('sent'); } catch (err) { setError(err.message); }
  };
  if (state === 'sent') return <p className="report" role="status">Thank you. We will review this question.</p>;
  if (state === 'closed') return <p className="report"><button type="button" className="link" onClick={() => setState('open')}>Report a problem with this question</button></p>;
  return (
    <form className="report" onSubmit={send}>
      <label>What is incorrect?<textarea name="note" rows={3} required minLength={5} maxLength={500} autoFocus /></label>
      <p className="form-error" role="alert">{error}</p>
      <div className="settings-row"><button className="btn btn-main">Send report</button><button type="button" className="btn btn-quiet" onClick={() => setState('closed')}>Cancel</button></div>
    </form>
  );
}
