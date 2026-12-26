import { Q, flow, steps, table, vs, bars, tree } from '../kit.js';

export default [
  Q('long-list', 'A list with 10,000 rows makes the page slow. What do you do?',
    'Draw only the rows that can be seen, about 30, and swap them while the user scrolls. This is called virtualization or windowing.',
    ['First measure with the React Profiler. Often the problem is not the number of rows, but that all of them render again on each key press. Then `memo` and stable props are enough.',
      'The trick: one tall empty box has the height of the whole list, so the scrollbar looks right. The visible rows are placed inside it at the correct position.',
      'It has a price. Ctrl+F finds only visible rows, screen readers need `aria-rowcount`, and rows with different heights are harder. Use a library such as TanStack Virtual. Pages or a good search are often the better answer for people, because nobody reads 10,000 rows.'],
    bars([['all rows', 10000], ['virtualized', 30]], ' rows in the page'),
    ['Rows are 40 px high, and the window is 600 px. How many rows must be drawn, with 5 extra above and below?', '25', '15', '10,000', '600 ÷ 40 = 15 visible rows, plus 10 extra ones.'],
    `function List({ rows, height = 600, row = 40, extra = 5 }) {
  const [top, setTop] = useState(0);
  const first = Math.max(0, Math.floor(top / row) - extra);
  const last = Math.min(rows.length, Math.ceil((top + height) / row) + extra);
  return (
    <div style={{ height, overflow: 'auto' }} onScroll={(e) => setTop(e.currentTarget.scrollTop)}>
      <div style={{ height: rows.length * row, position: 'relative' }}>
        {rows.slice(first, last).map((r, i) => (
          <div key={r.id} style={{ position: 'absolute', top: (first + i) * row, height: row }}>{r.name}</div>
        ))}
      </div>
    </div>
  );
}`),
  Q('optimistic', 'A like button should react at once, although the server needs a second. How do you build it?',
    'Show the new state immediately, send the request, and go back if it fails. React has `useOptimistic` for this.',
    ['With `useOptimistic`, the temporary value lives only as long as the action runs. After that, React shows the real state again. So a failure takes the like back without extra code.',
      'Tell the user when it fails. A like that quietly disappears looks like a bug.',
      'Use it where success is almost certain and a mistake is harmless: likes, sorting, marking as read. Do not use it for payments or bookings. There, "Processing" is the honest answer. Fast double clicks also need care: send "liked: true" and not "change it", so a repeated request does no harm.'],
    steps([['Click', 'The heart is red at once.', '13 likes (temporary)'], ['Request fails', 'React shows the real state.', '12 likes'], ['Message', '"Could not save"', '12 likes']]),
    ['Where is an optimistic update a bad idea?', 'Paying an invoice', 'Marking a message as read', 'Moving a card on a board', 'Showing "paid" before it is true can cause real damage.'],
    `function Like({ post, saveLike }) {
  const [likes, addLike] = useOptimistic(post.likes, (n) => n + 1);
  const [error, setError] = useState('');
  const [, start] = useTransition();
  const like = () => start(async () => {
    addLike();
    try { await saveLike(post.id); } catch { setError('Could not save. Try again.'); }
  });
  return <><button onClick={like}>♥ {likes}</button><p role="alert">{error}</p></>;
}`),
  Q('error-boundary', 'One broken widget makes the whole page white. How do you prevent this?',
    'Put an error boundary around each part that can fail alone. It catches errors while rendering and shows something else instead.',
    ['Without a boundary, React removes the whole page after such an error, because a half broken page could show wrong things.',
      'It is still a class component with `getDerivedStateFromError`, or the small package `react-error-boundary`. It does not catch errors in event handlers, in `setTimeout` or on the server. Use `try/catch` there.',
      'Choose the places well: one around each route, and one around independent parts such as a chart or a chat. Give people a "Try again" button that resets the boundary with a new `key`, and send the error to your monitoring in `componentDidCatch`.'],
    tree(['Page', [['Boundary: header', ['Header works']], ['Boundary: chart', ['Chart is broken: show a message']], ['Boundary: orders', ['Orders work']]]]),
    ['An onClick handler throws an error. What does the error boundary do?', 'Nothing, it only catches errors while rendering', 'It shows the replacement', 'It removes the button', 'The page itself was already drawn correctly, so React keeps it.'],
    `class Boundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { report(error, info.componentStack); }
  render() {
    if (!this.state.error) return this.props.children;
    return <div role="alert">This part does not work right now.
      <button onClick={() => this.setState({ error: null })}>Try again</button></div>;
  }
}

<Boundary><SalesChart /></Boundary>`),
  Q('tiny-store', 'How do libraries such as Zustand or Redux connect to React? Build a small one.',
    'The state lives outside React. Components subscribe to it with `useSyncExternalStore`, and each reads only the piece it needs.',
    ['That is the difference from context: a component renders again only when its own piece changes, not with every change.',
      'Why not simply `useState` and `useEffect`? While React renders in several steps, the store could change in between. One half of the page would show the old value, and the other half the new one. This is called tearing, and `useSyncExternalStore` prevents it.',
      'The function that reads must return the same thing as long as nothing has changed. `(s) => s.items.filter(…)` makes a new array every time and leads to an endless loop. Read the whole list and filter it with `useMemo`.'],
    flow([['set()', 'new state'], ['Tell all subscribers', ''], ['Compare each piece', 'Object.is'], ['Changed?', 'only those render']]),
    ['Why does useStore((s) => s.items.filter(x => x.done)) cause trouble?', 'filter gives a new array on every read', 'filter changes the store', 'Hooks cannot receive functions', 'React compares with the last value and always sees a change.'],
    `function createStore(initial) {
  let state = initial;
  const listeners = new Set();
  const set = (change) => { state = { ...state, ...change(state) }; listeners.forEach((fn) => fn()); };
  const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
  const useStore = (pick) => useSyncExternalStore(subscribe, () => pick(state));
  return { set, useStore };
}

const cart = createStore({ count: 0, open: false });
function Badge() {
  const count = cart.useStore((s) => s.count);      // does not care about "open"
  return <button onClick={() => cart.set((s) => ({ count: s.count + 1 }))}>{count}</button>;
}`),
  Q('hydration', 'React reports a "hydration mismatch". What does it mean, and how do you find the cause?',
    'The HTML from the server is different from what React draws first in the browser. Something in the component depends on where or when it runs.',
    ['The usual causes: `new Date()` and time zones, `Math.random()`, `window` or `localStorage` while rendering, and wrong HTML such as a `<div>` inside a `<p>`. Browser extensions can do it too.',
      'It is more than a warning. React throws the server HTML of this part away and draws it again. That is slow, and people see it jump.',
      'Fix the cause: read browser things in an effect, or with `useSyncExternalStore` and its server value. Use `useId` for ids. For a theme, a tiny script in the head sets the class before the first drawing. `suppressHydrationWarning` is only for a single text that must differ, such as a clock.'],
    vs(['Server (UTC)', 'renders "09:00"', 'has no localStorage', 'light theme'], ['Browser (India)', 'renders "14:30"', 'has localStorage', 'dark theme']),
    ['A component shows new Date().toLocaleTimeString(). Why is there a mismatch?', 'Server and browser run at another time and zone', 'Dates cannot be sent as HTML', 'React does not allow dates in components', 'The two drawings give different texts.'],
    `function LastSeen({ iso }) {
  const [text, setText] = useState(iso.slice(0, 10));             // the same on both sides
  useEffect(() => setText(new Date(iso).toLocaleString()), [iso]); // only in the browser
  return <time dateTime={iso}>{text}</time>;
}`),
];
