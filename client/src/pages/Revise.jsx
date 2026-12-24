import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Loading, Problem } from '../App.jsx';
import { useTitle } from '../useTitle.js';
import { useApi } from '../useApi.js';

const PAGE = 20;
const VIEWS = { all: ['All', () => true], wrong: ['Incorrect', (q) => !q.lastCorrect], saved: ['Saved', (q) => q.saved] };
const EMPTY = { all: 'No matching questions.', wrong: 'No incorrect answers.', saved: 'No saved questions yet.' };

export default function Revise() {
  const { data, error, load } = useApi('/learned');
  useTitle('Revise');
  const { pathname, search } = useLocation();
  // The filters live in the address, so coming back from a question keeps them.
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState('');
  const [count, setCount] = useState(PAGE);
  if (error) return <Problem error={error} retry={load} />;
  if (!data) return <Loading />;
  if (!data.length) return <div className="empty"><h1>Nothing to revise yet</h1><p>Questions you answer appear here.</p><Link className="btn btn-main" to="/today">Today’s questions</Link></div>;
  const view = VIEWS[params.get('show')] ? params.get('show') : 'all';
  const tracks = [...new Map(data.map((q) => [q.trackId, q.trackName]))];
  const track = tracks.some(([id]) => id === params.get('subject')) ? params.get('subject') : '';
  const change = (next) => {
    setCount(PAGE);
    setParams(Object.fromEntries(Object.entries({ show: view === 'all' ? '' : view, subject: track, ...next }).filter(([, v]) => v)), { replace: true });
  };
  const inTrack = data.filter((q) => !track || q.trackId === track);
  const shown = inTrack.filter((q) => VIEWS[view][1](q) && q.title.toLowerCase().includes(text.trim().toLowerCase()));
  return (
    <>
      <div className="page-head"><h1>Revise</h1></div>
      <div className="filters">
        <div role="group" aria-label="Show" className="segments">
          {Object.entries(VIEWS).map(([k, [name, test]]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => change({ show: k === 'all' ? '' : k })}>{name} <span>{inTrack.filter(test).length}</span></button>)}
        </div>
        {tracks.length > 1 && <label><span className="sr">Subject</span><select value={track} onChange={(e) => change({ subject: e.target.value })}><option value="">All subjects</option>{tracks.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>}
        {data.length > 10 && <label><span className="sr">Search</span><input type="search" placeholder="Search" value={text} onChange={(e) => { setText(e.target.value); setCount(PAGE); }} /></label>}
      </div>
      {shown.length ? (
        <ul className="sheet revise-list">
          {shown.slice(0, count).map((q) => (
            <li key={q.id}><Link to={`/question/${q.id}?again=1`} state={{ from: pathname + search }}>{q.title}</Link>
              <span>{!track && q.trackName}{!q.lastCorrect && view !== 'wrong' && <b>Incorrect</b>}</span></li>
          ))}
        </ul>
      ) : <p className="sheet">{EMPTY[text || track ? 'all' : view]}</p>}
      {shown.length > count && <p className="revise-more"><button type="button" className="btn btn-line" onClick={() => setCount(count + PAGE)}>Show more</button></p>}
    </>
  );
}
