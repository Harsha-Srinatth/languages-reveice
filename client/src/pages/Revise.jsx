import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loading, Problem } from '../App.jsx';
import { shortDate } from '../dates.js';
import { Level } from '../ui/Question.jsx';
import { useTitle } from '../useTitle.js';
import { useApi } from '../useApi.js';

const VIEWS = { all: ['All', () => true], wrong: ['Got wrong', (q) => !q.lastCorrect], saved: ['Saved', (q) => q.saved] };
const EMPTY = { all: 'Nothing matches. Try another word or subject.', wrong: 'Nothing here. You have every check right.', saved: 'Nothing saved yet. Open a question and choose “Save for later”.' };

export default function Revise() {
  const { data, error, load } = useApi('/learned');
  useTitle('Revise');
  const [view, setView] = useState('all');
  const [track, setTrack] = useState('');
  const [text, setText] = useState('');
  if (error) return <Problem error={error} retry={load} />;
  if (!data) return <Loading />;
  if (!data.length) return <div className="empty"><h1>Your questions will collect here</h1><p>Each question you answer is kept, so you can go over it whenever you like.</p><Link className="btn btn-main" to="/today">Go to today’s questions</Link></div>;
  const tracks = [...new Map(data.map((q) => [q.trackId, q.trackName]))];
  const shown = data.filter((q) => VIEWS[view][1](q) && (!track || q.trackId === track) && q.title.toLowerCase().includes(text.trim().toLowerCase()));
  return (
    <>
      <div className="page-head"><h1>Revise</h1><p>Every question you have answered so far.</p></div>
      <div className="filters">
        <div role="group" aria-label="Show" className="segments">
          {Object.entries(VIEWS).map(([k, [name, test]]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)}>{name} <span>{data.filter(test).length}</span></button>)}
        </div>
        <label><span className="sr">Subject</span><select value={track} onChange={(e) => setTrack(e.target.value)}><option value="">All subjects</option>{tracks.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label><span className="sr">Search</span><input type="search" placeholder="Search questions" value={text} onChange={(e) => setText(e.target.value)} /></label>
      </div>
      {shown.length ? (
        <ul className="sheet revise-list">
          {shown.map((q) => (
            <li key={q.id}><Link to={`/question/${q.id}?again=1`}>{q.title}</Link>
              <span className="revise-meta">{q.trackName}, {shortDate(q.answeredOn)}{!q.lastCorrect && <b>Got wrong</b>}</span><Level level={q.level} /></li>
          ))}
        </ul>
      ) : <p className="sheet revise-none">{EMPTY[text || track ? 'all' : view]}</p>}
    </>
  );
}
