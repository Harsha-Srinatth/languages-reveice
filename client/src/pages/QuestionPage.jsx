import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Loading, Problem, useRoz } from '../App.jsx';
import { api } from '../api.js';
import { Check, Lesson } from '../ui/Question.jsx';
import Report from '../ui/Report.jsx';
import { useTitle } from '../useTitle.js';
import { useApi } from '../useApi.js';

export default function QuestionPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const again = params.get('again') === '1';
  const { refresh } = useRoz();
  const { data: q, error, load } = useApi(`/questions/${id}${again ? '?again=1' : ''}`);
  useTitle(q?.title ?? 'Question');
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  useEffect(() => { if (q) setSaved(q.saved); }, [q]);

  if (error) return <Problem error={error} retry={load} />;
  if (!q) return <Loading />;
  const toggle = async () => {
    setSaveError('');
    try { await api(`/questions/${id}/saved`, { method: 'PUT', body: { saved: !saved } }); setSaved(!saved); } catch (e) { setSaveError(e.message); }
  };
  return (
    <div className="learn">
      <div className="learn-top"><Link to="/revise">All my questions</Link>
        {q.answered !== null && <button type="button" className="btn btn-line" aria-pressed={saved} onClick={toggle}>{saved ? 'Saved' : 'Save for later'}</button>}</div>
      {saveError && <p className="form-error" role="alert">{saveError}</p>}
      <article className="sheet">
        <Lesson q={q} />
        <Check key={String(again)} q={q} onAnswered={refresh} />
        {!again && q.answered !== null && <button type="button" className="btn btn-line" onClick={() => setParams({ again: '1' })}>Try this check again</button>}
        {q.answered !== null && <Report id={q.id} />}
      </article>
    </div>
  );
}
