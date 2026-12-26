import { P, table, cells, vs, flow, steps, tree, bars, check, need, sum, and, list, NAMES, WORDS } from './kit.js';

const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

export default [
  P('batching', 'medium', (r) => {
    const make = () => ({ s: r.int(0, 20), add: Array.from({ length: r.int(2, 4) }, () => r.int(1, 9)), up: r.int(0, 1) }), f = (m) => (m.up ? m.s + sum(m.add) : m.s + m.add.at(-1));
    const A = make(), B = make(), line = (m) => m.add.map((x) => (m.up ? `setN((n) => n + ${x})` : `setN(n + ${x})`));
    return {
      q: `n is ${A.s}. One click runs ${line(A).join('; ')}. What is n after that?`,
      a: `${f(A)}. ${A.up ? 'Each function gets the result of the one before, so all steps count.' : `In this draw, n is ${A.s} in every line. The last line wins.`}`,
      e: ['State does not change in the middle of a click. React collects all updates and draws once at the end.', A.up ? 'Use the function form whenever the new value depends on the old one.' : `With \`setN((n) => n + …)\`, the result would be ${A.s + sum(A.add)}.`, 'This also holds after an `await` and in timers, since React 18.'],
      v: steps(A.add.map((x, i) => [line(A)[i], A.up ? `gets ${A.s + sum(A.add.slice(0, i))}` : `n is still ${A.s}`, `next: ${A.up ? A.s + sum(A.add.slice(0, i + 1)) : A.s + x}`])),
      k: check(`n is ${B.s}. One click runs: ${line(B).join('; ')}. What is shown next?`, f(B), [B.up ? B.s + B.add.at(-1) : B.s + sum(B.add), B.s, B.s + B.add[0]], B.up ? 'Every function gets the newest value.' : `Each line uses n = ${B.s}, and the last one wins.`),
      c: `const [n, setN] = useState(${A.s});\n\nfunction click() {\n${line(A).map((x) => `  ${x};`).join('\n')}\n}`,
    };
  }),
  P('effect-runs', 'medium', (r) => {
    const make = () => { const a = r.some(WORDS, 3), l = [a[0]]; for (let i = 0; i < r.int(4, 6); i++) l.push(r.pick(a)); return { l, runs: l.filter((x, i) => !i || x !== l[i - 1]).length }; };
    const A = make(), B = make(), kind = r.pick(['runs', 'cleans']), n = kind === 'runs' ? B.runs : B.runs - 1; need(B.runs > 1);
    return {
      q: `A component is drawn with room = ${A.l.join(', ')}. How often does an effect with [room] run?`,
      a: `${times(A.runs)[0].toUpperCase()}${times(A.runs).slice(1)}: after the first draw, and each time the room differs from the draw before.`,
      e: [`The clean-up runs ${times(A.runs - 1)} in that time: always just before the next run. It runs once more when the component leaves the page.`, 'React compares with `Object.is`. A new object or array with the same content counts as changed.', 'In development, StrictMode adds one extra clean-up and run at the start.'],
      v: cells([['room', A.l, A.l.map((x, i) => (!i || x !== A.l[i - 1] ? i : -1)).filter((i) => i >= 0)]], 'Marked: the effect runs.'),
      k: check(`Draws with id = ${B.l.join(', ')} (the component stays on the page, no StrictMode). How often does ${kind === 'runs' ? 'the effect with [id] run' : 'the clean-up of an effect with [id] run'}?`, n, [B.l.length, kind === 'runs' ? n - 1 : n + 1, new Set(B.l).size, n + 2], kind === 'runs' ? 'The first draw, and every change after it.' : 'Once before each new run, so one less than the runs.'),
      c: `useEffect(() => {\n  const chat = connect(room);\n  return () => chat.close(); // before the next run\n}, [room]);`,
    };
  }),
  P('reducer', 'medium', (r) => {
    const make = () => { const s = r.int(0, 10), a = Array.from({ length: 4 }, () => r.pick([['add', r.int(2, 9)], ['take', r.int(1, 5)], ['double'], ['reset']])); let x = s; const seq = a.map(([t, n]) => (x = t === 'add' ? x + n : t === 'take' ? Math.max(0, x - n) : t === 'double' ? x * 2 : 0)); need(a.filter((y) => y[0] === 'reset').length < 2 && a[3][0] !== 'reset'); return { s, a, seq, out: x }; };
    const A = make(), B = make(), say = (m) => m.a.map(([t, n]) => (n ? `${t} ${n}` : t)).join(', ');
    return {
      q: `A cart counter starts at ${A.s}. What do the actions ${say(A)} make of it?`,
      a: `${A.out}. The reducer takes the state and one action and returns the new state. The next action starts from there.`,
      e: ['The rules are in one place. Buttons only say what happened, not how the state changes.', 'A reducer must be pure: no requests, no timers, no change of the old state. React may call it twice to check that.', '"take" never goes below 0. Such rules belong in the reducer, not in every button.'],
      v: steps([['start', '', String(A.s)], ...A.a.map(([t, n], i) => [n ? `${t} ${n}` : t, '', String(A.seq[i])])]),
      k: check(`Start: ${B.s}. "take" never goes below 0, "double" is times 2, "reset" sets 0. Actions: ${say(B)}. What is the state?`, B.out, [B.out + 1, B.out * 2 + 1, B.seq[2], B.s, B.out + 3], `Step by step: ${[B.s, ...B.seq].join(' → ')}.`),
      c: `function reducer(n, action) {\n  switch (action.type) {\n    case 'add': return n + action.by;\n    case 'take': return Math.max(0, n - action.by);\n    case 'double': return n * 2;\n    case 'reset': return 0;\n    default: throw new Error('Unknown action');\n  }\n}`,
    };
  }),
  P('index-keys', 'medium', (r) => {
    const make = () => { const n = r.some(NAMES, 4), t = r.some(WORDS, 4), i = r.int(0, 2); return { n, t, i, left: n.filter((_, j) => j !== i) }; };
    const A = make(), B = make(), look = r.int(B.i, 2);
    return {
      q: `Rows for ${A.n.join(', ')} have key={index} and an input with a typed note. You remove ${A.n[A.i]}. What goes wrong?`,
      a: `The notes stay at their positions. ${A.n[A.i + 1]} now shows "${A.t[A.i]}", the note of ${A.n[A.i]}.`,
      e: [`React sees keys 0, 1, 2 instead of 0, 1, 2, 3. So it removes the last row and gives the others new names.`, 'With `key={person.id}`, React knows which row is gone, and each note stays with its person.', 'The index is fine only when the list never changes its order and nothing is removed.'],
      v: table(['Before', 'Note', 'After (key = index)', 'Note'], A.n.map((x, j) => [x, A.t[j], A.left[j] ?? '(removed)', j < 3 ? A.t[j] : '-']), [A.i]),
      k: check(`Rows with key={index}: ${B.n.map((x, j) => `${x} "${B.t[j]}"`).join(', ')}. The notes are typed into normal inputs. After removing ${B.n[B.i]}, which note stands beside ${B.left[look]}?`, B.t[look], [B.t[look + 1], ...B.t.filter((_, j) => j !== look), 'none'], `${B.left[look]} moves to position ${look}, and the input there keeps its text.`),
      c: `{people.map((p, index) => (\n  <li key={index}>        {/* better: key={p.id} */}\n    {p.name} <input />\n  </li>\n))}`,
    };
  }),
  P('new-list', 'medium', (r) => {
    const make = () => { const ids = r.ints(4, 1, 40), kind = r.pick(['remove', 'add', 'swap']), x = r.pick(ids), y = r.int(41, 60); return { ids, kind, x, y, out: kind === 'remove' ? ids.filter((i) => i !== x) : kind === 'add' ? [...ids, y] : ids.map((i) => (i === x ? y : i)) }; };
    const code = (m) => (m.kind === 'remove' ? `ids.filter((i) => i !== ${m.x})` : m.kind === 'add' ? `[...ids, ${m.y}]` : `ids.map((i) => (i === ${m.x} ? ${m.y} : i))`), A = make(), B = make();
    return {
      q: `ids is ${list(A.ids)}. What does setIds(${code(A)}) do?`,
      a: `The next draw gets ${list(A.out)}. It is a new array, so React sees the change.`,
      e: ['`filter` removes, spread adds, and `map` replaces. All three leave the old array as it is.', '`push`, `splice` and `sort` change the old array. React then sees the same one and may draw nothing. Use `toSorted` for sorting.', 'Because old arrays stay as they were, undo is easy: keep the earlier ones.'],
      v: cells([['old', A.ids, A.ids.map((x, i) => (x === A.x && A.kind !== 'add' ? i : -1)).filter((i) => i >= 0)], ['new', A.out]]),
      k: check(`ids is ${list(B.ids)}. After setIds(${code(B)}), what is in ids on the next draw?`, list(B.out), [list(B.ids), list(B.kind === 'add' ? [B.y, ...B.ids] : B.kind === 'remove' ? [B.x] : [...B.ids, B.y]), list(B.out.slice(1))], B.kind === 'remove' ? 'filter keeps all others.' : B.kind === 'add' ? 'The new one comes at the end.' : 'map replaces only this one.'),
      c: `setIds(${code(A)});`,
    };
  }),
  P('stale-timer', 'hard', (r) => {
    const make = () => ({ s: r.int(0, 30), a: r.int(1, 9), b: r.int(1, 9), step: r.int(1, 5) }), A = make(), B = make(), seen = (m) => m.s + m.a * m.step, now = (m) => m.s + (m.a + m.b) * m.step, ref = r.int(0, 1);
    return {
      q: `Each click adds ${A.step} to a count of ${A.s}. After ${A.a} clicks you start a 3-second timer that shows the count, then click ${A.b} more times. What does it show?`,
      a: `${seen(A)}, although the page shows ${now(A)}. The function was made in an earlier draw and keeps the count of that draw.`,
      e: ['This is a closure. It is not a bug of React: every draw has its own `count`, which never changes.', 'Do you need the newest value later? Keep it in a ref and read `ref.current` inside the timer.', 'Often the old value is right. "Message sent to Asha" should not change its name when you switch to another chat.'],
      v: steps([['Start', '', `count ${A.s}`], [`${A.a} clicks`, 'timer starts here', `count ${seen(A)}`], [`${A.b} more clicks`, `timer still knows ${seen(A)}`, `count ${now(A)}`], ['3 seconds later', '', `shows ${seen(A)}`]]),
      k: check(`count starts at ${B.s}, and each click adds ${B.step}. After ${B.a} clicks, a timer starts that will show ${ref ? 'countRef.current (updated after every draw)' : 'count'}. Then come ${B.b} more clicks. What does the timer show?`, ref ? now(B) : seen(B), [ref ? seen(B) : now(B), B.s, now(B) + B.step], ref ? 'A ref always holds the newest value.' : 'It keeps the count from the draw in which it was made.'),
      c: `function showLater() {\n  setTimeout(() => alert(count), 3000); // the count of this draw\n}\n// newest value: setTimeout(() => alert(countRef.current), 3000)`,
    };
  }),
  P('memo-rows', 'hard', (r) => {
    const make = () => { const n = r.int(5, 400), ch = r.int(1, 4), kind = r.pick(['plain', 'memo', 'broken']); return { n, ch, kind, d: kind === 'memo' ? ch : n }; };
    const TXT = { plain: 'without memo', memo: 'with memo and a stable callback', broken: 'with memo, but onPick={() => pick(id)} as a prop' }, A = make(), B = make();
    return {
      q: `A list has ${A.n} rows ${TXT[A.kind]}. The data of ${A.ch} ${A.ch === 1 ? 'row changes' : 'rows changes'.replace('changes', 'change')}. How many rows are drawn again?`,
      a: `${A.d}. ${A.kind === 'plain' ? 'When a parent is drawn, all its children are drawn too.' : A.kind === 'memo' ? '`memo` compares the props and skips rows where they are the same.' : 'The arrow function is new on every draw, so no row has the same props.'}`,
      e: ['Drawing a row does not mean that the page changes. React still changes only what is different. The cost is running your functions.', 'The React Compiler adds this kind of memory by itself. Without it, measure first with the Profiler in React DevTools.', 'For thousands of rows, draw only the visible ones.'],
      v: bars([['without memo', A.n], ['memo, new function each time', A.n], ['memo, stable props', A.ch]], ' rows'),
      k: check(`${B.n} rows ${TXT[B.kind]} (no React Compiler). The parent is drawn because the data of ${B.ch} changed. How many rows are drawn again?`, B.d, [B.kind === 'memo' ? B.n : B.ch, B.kind === 'memo' ? B.ch + 1 : B.n - B.ch, 0], B.kind === 'memo' ? 'Only rows with new props.' : B.kind === 'plain' ? 'All children are drawn with the parent.' : 'A new function each time makes all props new.'),
      c: `const Row = memo(function Row({ item, onPick }) {\n  return <li onClick={() => onPick(item.id)}>{item.name}</li>;\n});\n\nconst onPick = useCallback((id) => setPicked(id), []); // stable`,
    };
  }),
  P('update-queue', 'hard', (r) => {
    const make = () => { const s = r.int(1, 9), q = Array.from({ length: 4 }, () => { const x = r.int(2, 9), k = r.int(0, 2); return k === 0 ? [`setN(n + ${x})`, () => s + x] : k === 1 ? [`setN((n) => n + ${x})`, (v) => v + x] : [`setN((n) => n * ${x > 4 ? 3 : 2})`, (v) => v * (x > 4 ? 3 : 2)]; }); let v = s; const seq = q.map((x) => (v = x[1](v))); need(q.some((x) => x[0].startsWith('setN(n +')) && q.some((x) => x[0].startsWith('setN((n)')) && !q[3][0].startsWith('setN(n +')); return { s, q, seq, out: v }; };
    const A = make(), B = make(); let all = B.s; for (const x of B.q) all = x[0].startsWith('setN(n +') ? all + (x[1](0) - B.s) : x[1](all);
    return {
      q: `n is ${A.s}. What is n after ${A.q.map((x) => x[0]).join('; ')} in one click?`,
      a: `${A.out}. React goes through the queue in order. A plain value replaces everything before it, and a function changes the newest value.`,
      e: [`In \`setN(n + …)\`, n is always the ${A.s} of this draw. So the line means "replace with this number".`, 'This is how `useState` works inside: a queue of updates, worked through before the next draw.', 'Do not mix both forms in real code. It is right by the rules, but hard to read.'],
      v: steps([['start', '', String(A.s)], ...A.q.map((x, i) => [x[0], x[0].startsWith('setN(n +') ? 'replaces' : 'changes the newest', String(A.seq[i])])]),
      k: check(`n is ${B.s}. One click runs: ${B.q.map((x) => x[0]).join('; ')}. What is n on the next draw?`, B.out, [all, B.q[3][1](B.s), B.out + 1, B.s], `Queue: ${[B.s, ...B.seq].join(' → ')}.`),
      c: `function click() {\n${A.q.map((x) => `  ${x[0]};`).join('\n')}\n}`,
    };
  }),
  P('debounce', 'hard', (r) => {
    const make = () => { const d = r.pick([200, 300, 400, 500]), t = [0]; for (let i = 0; i < r.int(4, 6); i++) t.push(t.at(-1) + r.int(1, 14) * 50); const fire = t.filter((x, i) => i === t.length - 1 || t[i + 1] - x > d); need(t.every((x, i) => !i || x - t[i - 1] !== d)); return { d, t, fire }; };
    const A = make(), B = make(); need(A.fire.length < A.t.length);
    return {
      q: `Keys are pressed at ${A.t.join(', ')} ms. A search waits ${A.d} ms after the last key. How many requests are sent?`,
      a: `${A.fire.length}, instead of ${A.t.length}. A request starts only when no key follows for ${A.d} ms.`,
      e: ['In React: start a timer in an effect with `[text]`, and stop it in the clean-up. Every key press stops the timer of the one before.', 'This is called debounce. Throttle is different: it sends at most one per time span, also while you are still typing.', 'Answers can still arrive in the wrong order, so also ignore old ones.'],
      v: table(['Key at', 'Next key after', 'Request?'], A.t.map((x, i) => [`${x} ms`, i === A.t.length - 1 ? 'none' : `${A.t[i + 1] - x} ms`, A.fire.includes(x) ? `yes, at ${x + A.d} ms` : 'no'])),
      k: check(`Keys at ${B.t.join(', ')} ms, debounce ${B.d} ms. How many requests are sent?`, B.fire.length, [B.t.length, B.fire.length + 1, B.fire.length + 2, 1], `After the ${B.fire.length === 1 ? 'key' : 'keys'} at ${and(B.fire)} ms, there is a pause of more than ${B.d} ms.`),
      c: `useEffect(() => {\n  const id = setTimeout(() => search(text), ${A.d});\n  return () => clearTimeout(id);\n}, [text]);`,
    };
  }),
  P('virtual-list', 'hard', (r) => {
    const make = () => { const row = r.pick([20, 24, 30, 32, 40, 48, 50, 60]), vis = r.int(6, 20), o = r.int(2, 6), first = r.int(20, 900), all = r.int(2, 90) * 1000; return { row, vis, o, first, all, h: row * vis, top: row * first, from: first - o, n: vis + 2 * o }; };
    const A = make(), B = make(), kind = r.int(0, 1);
    return {
      q: `A list of ${A.all.toLocaleString('en-US')} rows (${A.row}px each) is shown in a box ${A.h}px high. How many rows must be drawn, with ${A.o} extra above and below?`,
      a: `${A.n}: ${A.h} ÷ ${A.row} = ${A.vis} visible, plus 2 × ${A.o}. The number does not depend on the length of the list.`,
      e: [`After scrolling ${A.top.toLocaleString('en-US')}px, the first visible row is number ${A.first} (counted from 0). So rows ${A.from} to ${A.from + A.n - 1} are drawn.`, `One tall empty box of ${(A.all * A.row).toLocaleString('en-US')}px keeps the scrollbar right, and the rows are placed inside it.`, 'Libraries such as TanStack Virtual do this. The price: the search of the browser (Ctrl+F) does not find rows that are not drawn.'],
      v: bars([['all rows', A.all], ['drawn', A.n]], ' rows'),
      k: kind
        ? check(`Row height ${B.row}px, box ${B.h}px, ${B.o} extra rows above and below, scrolled by ${B.top}px. Which row (counted from 0) is the first one drawn?`, B.from, [B.first, B.first + B.o, B.from - 1], `${B.top} ÷ ${B.row} = ${B.first} is the first visible one, minus ${B.o}.`)
        : check(`Row height ${B.row}px, box ${B.h}px, ${B.o} extra rows above and below, ${B.all} rows in total, scrolled by ${B.top}px. How many rows are drawn?`, B.n, [B.vis, B.vis + B.o, B.n + 2], `${B.h} ÷ ${B.row} = ${B.vis}, plus 2 × ${B.o}.`),
      c: `const first = Math.max(0, Math.floor(scrollTop / ${A.row}) - ${A.o});\nconst rows = items.slice(first, first + ${A.n});`,
    };
  }),
];
