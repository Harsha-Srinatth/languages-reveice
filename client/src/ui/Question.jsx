import { useState } from 'react';
import { api } from '../api.js';
import Code from './Code.jsx';
import { m, useStart } from './motion.jsx';
import Visual from './Visual.jsx';

/** Turns `code` inside a sentence into real code text. */
export const Rich = ({ text }) => text.split(/(`[^`]+`)/).map((p, i) => (p.length > 2 && p.startsWith('`') && p.endsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p));

export const Level = ({ level }) => (
  <span className={`level is-${level}`}><svg viewBox="0 0 18 14" aria-hidden="true"><rect x="0" y="9" width="4" height="5" /><rect x="7" y="5" width="4" height="9" /><rect x="14" y="0" width="4" height="14" /></svg>{level[0].toUpperCase() + level.slice(1)}</span>
);

/** `brief` leaves out the explanation and code, for the home page. */
export function Lesson({ q, heading: H = 'h1', brief = false }) {
  return (
    <>
      <Level level={q.level} />
      <H className="q-title">{q.title}</H>
      <p className="q-short"><mark><Rich text={q.short} /></mark></p>
      <Visual v={q.visual} />
      {!brief && q.code && <Code code={q.code} output={q.output} lang={q.lang} />}
      {!brief && <details className="q-more"><summary>Explanation</summary>{q.explain.map((p) => <p key={p}><Rich text={p} /></p>)}</details>}
    </>
  );
}

export function Check({ q, onAnswered, demo = false }) {
  const known = !demo && q.check.answer != null;
  const [picked, setPicked] = useState(null);
  const [result, setResult] = useState(known ? { answer: q.check.answer, why: q.check.why } : null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const start = useStart({ opacity: 0, height: 0 });
  const fresh = result && 'correct' in result; // answered just now, not on an earlier visit

  const submit = async (e) => {
    e.preventDefault();
    if (picked === null) return setError('Select an answer.');
    setError('');
    if (demo) return setResult({ correct: picked === q.check.answer, answer: q.check.answer, why: q.check.why });
    setBusy(true);
    try {
      const r = await api(`/questions/${q.id}/answer`, { method: 'POST', body: { choice: picked } });
      setResult(r);
      onAnswered?.(r);
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <form className="check" onSubmit={submit}>
      <fieldset disabled={Boolean(result) || busy}>
        <legend>{q.check.ask}</legend>
        {q.check.options.map((o, i) => {
          const state = result && i === result.answer ? 'is-right' : result && i === picked ? 'is-wrong' : '';
          return (
            <label key={o} className={`${state} ${fresh ? 'is-fresh' : ''}`}>
              <input type="radio" name={`check-${q.id}`} checked={picked === i} onChange={() => { setPicked(i); setError(''); }} />
              <span>{o}</span>
              {state && <b>{state === 'is-right' ? 'Correct answer' : 'Your answer'}</b>}
            </label>
          );
        })}
      </fieldset>
      <div aria-live="polite">
        {error && <p className="form-error">{error}</p>}
        {result && <m.div className="check-why" initial={fresh && start} animate={{ opacity: 1, height: 'auto' }}><p>{fresh && <strong>{result.correct ? 'Correct. ' : 'Incorrect. '}</strong>}<Rich text={result.why} /></p></m.div>}
      </div>
      {!result && <button className="btn btn-main" disabled={busy}>{busy ? 'Checking…' : 'Check answer'}</button>}
    </form>
  );
}
