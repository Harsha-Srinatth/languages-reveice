import { Link, useLocation, useParams } from 'react-router-dom';
import { Loading, NotFound, Problem, useRoz } from '../App.jsx';
import { plural } from '../dates.js';
import Plan from '../ui/Plan.jsx';
import { useTitle } from '../useTitle.js';
import { useApi } from '../useApi.js';
import { FollowButton } from './Tracks.jsx';

const KIND = { course: 'Course', video: 'Video', read: 'Reading', practice: 'Practice' };

export default function Track() {
  const { trackId } = useParams();
  const { user, today } = useRoz();
  const { state } = useLocation();
  const tracks = useApi('/tracks');
  const learned = useApi(user ? '/learned' : null);
  useTitle(tracks.data?.find((x) => x.id === trackId)?.name ?? 'Subject');
  if (tracks.error || learned.error) return <Problem error={tracks.error ?? learned.error} retry={() => { tracks.load(); learned.load(); }} />;
  if (!tracks.data || (user && !learned.data)) return <Loading />;
  const t = tracks.data.find((x) => x.id === trackId);
  if (!t) return <NotFound what="subject" to="/tracks" link="See all subjects" />;
  const answered = (learned.data ?? []).filter((q) => q.trackId === trackId).length;
  const set = t.active && today?.sets.find((s) => s.id === trackId);
  return (
    <div className="track">
      <div className="page-head">
        <h1>{t.name}</h1>
        <p>{t.blurb}</p>
        {!t.currentDay && <p className="hint">{t.startNote}</p>}
        <div className="track-actions">
          {set && !set.doneToday && <Link className="btn btn-main" to={`/learn/${t.id}`}>Today’s questions</Link>}
          <FollowButton track={t} onChange={tracks.load} open goal={state?.goal} />
          {answered > 0 && <Link to={`/revise?subject=${t.id}`}>Revise {plural(answered, 'question')}</Link>}
        </div>
      </div>
      <section>
        <h2>Daily plan</h2>
        <Plan lessonDays={t.lessonDays} current={t.currentDay ?? 0} />
      </section>
      <section>
        <h2>Learn more</h2>
        <ul className="resources">
          {t.resources.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.title}</a><span>{KIND[r.kind]} by {r.by}</span></li>)}
        </ul>
      </section>
    </div>
  );
}
