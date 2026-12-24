import { Link, useParams } from 'react-router-dom';
import { Loading, Problem, useRoz } from '../App.jsx';
import { useTitle } from '../useTitle.js';
import { useApi } from '../useApi.js';
import { FollowButton } from './Tracks.jsx';

const KIND = { course: 'Course', video: 'Video', read: 'Reading', practice: 'Practice' };

export default function Track() {
  const { trackId } = useParams();
  const tracks = useApi('/tracks');
  const { user } = useRoz();
  const learned = useApi(user ? '/learned' : null);
  useTitle(tracks.data?.find((x) => x.id === trackId)?.name ?? 'Subject');
  if (tracks.error || learned.error) return <Problem error={tracks.error ?? learned.error} retry={() => { tracks.load(); learned.load(); }} />;
  if (!tracks.data || (user && !learned.data)) return <Loading />;
  const t = tracks.data.find((x) => x.id === trackId);
  if (!t) return <div className="empty"><h1>This subject does not exist</h1><Link className="btn btn-main" to="/tracks">See all subjects</Link></div>;
  const mine = (learned.data ?? []).filter((q) => q.trackId === trackId);
  const days = Array.from({ length: t.totalDays }, (_, i) => i + 1);
  const now = t.currentDay ?? 1;
  return (
    <>
      <div className="page-head">
        <h1>{t.name}</h1>
        <p>{t.blurb}</p>
        <FollowButton track={t} onChange={tracks.load} open />
      </div>
      <div className="track">
        <section className="sheet">
          <h2>Daily plan</h2>
          <ol className="day-list">
            {days.map((d) => {
              const qs = mine.filter((q) => q.day === d);
              const state = d < now ? 'is-done' : d === now && t.currentDay ? 'is-now' : '';
              return (
                <li key={d} className={state}>
                  <span className="day-num">{d}</span>
                  <div>{qs.length
                    ? <ul>{qs.map((q) => <li key={q.id}><Link to={`/question/${q.id}`}>{q.title}</Link></li>)}</ul>
                    : <p>{d <= 10 ? 'Two easy questions' : 'One easy, one medium, one hard'}</p>}</div>
                </li>
              );
            })}
          </ol>
        </section>
        <section className="track-help">
          <h2>New to {t.name}?</h2>
          <p>{t.startNote}</p>
          <h3>Further learning</h3>
          <ul className="resources">
            {t.resources.map((r) => (
              <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.title}</a><p>{KIND[r.kind]} by {r.by}. {r.why}.</p></li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
