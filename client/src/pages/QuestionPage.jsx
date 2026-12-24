import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Loading, NotFound, Problem, useRoz } from '../App.jsx';
import { api } from '../api.js';
import { Check, Lesson } from '../ui/Question.jsx';
import Report from '../ui/Report.jsx';
import { useTitle } from '../useTitle.js';
import { useApi } from '../useApi.js';

export default function QuestionPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const back = state?.from ?? '/revise';
  const [answered, setAnswered] = useState(false);
  const again = params.get('again') === '1';
  const { refresh } = useRoz();
  const { data: q, error, load } = useApi(`/questions/${id}${again ? '?again=1' : ''}`);
  useTitle(q?.title ?? 'Question');
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  useEffect(() => { if (q) setSaved(q.saved); }, [q]);

  if (error?.status === 404) return <NotFound what="question" to="/revise" link="See your questions" />;
  if (error) return <Problem error={error} retry={load} />;
  if (!q) return <Loading />;
  const toggle = async () => {
    setSaveError('');
    try { await api(`/questions/${id}/saved`, { method: 'PUT', body: { saved: !saved } }); setSaved(!saved); } catch (e) { setSaveError(e.message); }
  };
  return (
    <div className="learn">
      <div className="learn-top"><Link to={back}>Back</Link>
        {q.answered !== null && <button type="button" className="btn btn-line" aria-pressed={saved} onClick={toggle}>{saved ? 'Saved' : 'Save'}</button>}</div>
      {saveError && <p className="form-error" role="alert">{saveError}</p>}
      <article className="sheet">
        <Lesson q={q} />
        <Check key={String(again)} q={q} onAnswered={() => { setAnswered(true); refresh(); }} />
        {answered && <Link className="btn btn-main" to={back}>{back === '/today' ? 'Back to today' : 'Back to Revise'}</Link>}
        {!again && q.answered !== null && <button type="button" className="btn btn-line" onClick={() => setParams({ again: '1' }, { state })}>Try again</button>}
        {q.answered !== null && <Report id={q.id} />}
      </article>
    </div>
  );
}
