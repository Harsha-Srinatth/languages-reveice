import { P, table, cells, vs, flow, steps, tree, bars, plot, check, need, sum, and, list, big, NAMES } from './kit.js';

const asc = (xs) => [...xs].sort((a, b) => a - b);

export default [
  P('search-steps', 'medium', (r) => {
    const make = () => { const a = asc(r.ints(r.int(7, 13), 1, 99)), t = r.int(0, 4) ? r.pick(a) : r.int(1, 99); let lo = 0, hi = a.length - 1; const seen = []; while (lo <= hi) { const m = (lo + hi) >> 1; seen.push([lo, hi, a[m]]); if (a[m] === t) break; if (a[m] < t) lo = m + 1; else hi = m - 1; } return { a, t, seen, found: a.includes(t) }; };
    const A = make(), B = make(), looks = (m) => m.seen.map((x) => x[2]).join(', '); need(A.seen.length > 1 && B.seen.length > 1);
    return {
      q: `Binary search looks for ${A.t} in ${list(A.a)}. Which numbers does it look at?`,
      a: `${looks(A)}. Each step looks at the middle and drops the half that cannot contain ${A.t}. ${A.found ? 'Then it is found.' : 'Then nothing is left, so it is not there.'}`,
      e: [`${A.a.length} items need at most ${Math.floor(Math.log2(A.a.length)) + 1} steps, and a billion only 30. Each doubling of the list adds a single step.`, 'With an even number of items, there are two middles. Here the left one is used. Others use the right one, and both are correct.', 'Typical mistakes: `lo = mid` instead of `mid + 1` (never ends), and `<` instead of `<=` (misses the last item).'],
      v: table(['Step', 'From', 'To', 'Middle'], A.seen.map(([l, h, m], i) => [i + 1, A.a[l], A.a[h], m]), [A.seen.length - 1]),
      k: check(`Binary search for ${B.t} in ${list(B.a)}, with mid = (lo + hi) // 2. Which numbers are looked at?`, looks(B), [B.a.slice(0, B.a.indexOf(B.t) + 1 || B.a.length).join(', '), B.seen.slice(1).map((x) => x[2]).join(', '), [B.a[(B.a.length >> 1) + 1], ...B.seen.slice(1).map((x) => x[2])].join(', ')], `The first middle is at position ${(B.a.length - 1) >> 1}.`),
      c: `a, target = ${list(A.a)}, ${A.t}\nlo, hi, looked = 0, len(a) - 1, []\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    looked.append(a[mid])\n    if a[mid] == target:\n        break\n    if a[mid] < target:\n        lo = mid + 1\n    else:\n        hi = mid - 1\nprint(looked)`, o: list(A.seen.map((x) => x[2])),
    };
  }),
  P('stack-queue', 'medium', (r) => {
    const make = () => { const v = r.ints(6, 1, 60), ops = []; let i = 0, size = 0; while (i < 6) { if (size > 1 && r.int(0, 2) === 0) { ops.push(null); size--; } else { ops.push(v[i++]); size++; } } ops.push(null); const run = (q) => { const s = [], out = []; for (const o of ops) if (o === null) out.push(q ? s.shift() : s.pop()); else s.push(o); return { s, out }; }; return { ops, st: run(0), qu: run(1) }; };
    const A = make(), B = make(), say = (m) => m.ops.map((o) => (o === null ? 'take' : `add ${o}`)).join(', '), kind = r.pick(['stack', 'queue']), X = kind === 'stack' ? B.st : B.qu, Y = kind === 'stack' ? B.qu : B.st; need(A.st.out.length > 1);
    return {
      q: `You do: ${say(A)}. What comes out of a stack, and what out of a queue?`,
      a: `Stack: ${A.st.out.join(', ')}. Queue: ${A.qu.out.join(', ')}. A stack gives the newest item, and a queue the oldest.`,
      e: ['Stack: undo, back button, brackets, depth-first search. Queue: jobs, printers, breadth-first search.', 'A classic task: build a queue from two stacks. Pour one into the other, and the order turns around. Each item moves at most twice, so it is O(1) on average.'],
      v: table(['', 'Comes out', 'Still inside'], [['Stack', A.st.out.join(', '), A.st.s.join(', ')], ['Queue', A.qu.out.join(', '), A.qu.s.join(', ')]]),
      k: check(`With a ${kind}: ${say(B)}. What is still inside at the end, oldest first?`, X.s.join(', '), [Y.s.join(', '), X.s.slice(1).join(', ') || 'nothing', X.out.join(', ')], `Taken out: ${X.out.join(', ')}.`),
      c: `from collections import deque\nstack, queue = [], deque()\nfor op in [${A.ops.map((o) => (o === null ? 'None' : o)).join(', ')}]:  # None means "take"\n    if op is None:\n        print(stack.pop(), queue.popleft())\n    else:\n        stack.append(op)\n        queue.append(op)`, o: A.st.out.map((x, i) => `${x} ${A.qu.out[i]}`).join('\n'),
    };
  }),
  P('grid-bfs', 'medium', (r) => {
    const make = () => { const g = Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => (r.int(0, 9) < 3 ? '#' : '.'))); g[0][0] = g[3][4] = '.'; const d = { '0,0': 0 }, q = [[0, 0]]; while (q.length) { const [y, x] = q.shift(); for (const [a, b] of [[y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]]) if (g[a]?.[b] === '.' && !(`${a},${b}` in d)) { d[`${a},${b}`] = d[`${y},${x}`] + 1; q.push([a, b]); } } return { g, d: d['3,4'], all: d }; };
    const A = make(), B = make(); need(A.d && B.d);
    const reach = Object.keys(B.all).length, far = Math.max(...Object.values(B.all)), kind = r.int(0, 1), txt = B.g.map((x) => x.join('')).join(' / ');
    return {
      q: `In the grid ${A.g.map((x) => x.join('')).join(' / ')}, how many steps is the shortest way from the top left to the bottom right?`,
      a: `${A.d}. BFS goes out like a wave: first all cells one step away, then two steps, and so on. "#" is a wall.`,
      e: [A.d === 7 ? 'Without walls it would also be 7: 3 down and 4 right.' : 'Without walls it would be 7. The walls force a detour.', 'Every cell enters the queue at most once, so the cost is O(rows × columns).', 'DFS would also find a way, but not surely the shortest. If steps cost different amounts, use Dijkstra.'],
      v: cells(A.g.map((row, y) => [`row ${y + 1}`, row.map((c, x) => (c === '#' ? '#' : A.all[`${y},${x}`] ?? '-')), row.map((c, x) => (c === '#' ? x : -1)).filter((x) => x >= 0)]), 'Steps from the start. Marked cells are walls.'),
      k: kind
        ? check(`Rows: ${txt}. "#" is a wall, and you move up, down, left and right. How many steps from the top left to the bottom right?`, B.d, [7, B.d + 2, B.d + 1, reach], 'Fill in the distances like a wave.')
        : check(`Rows: ${txt}. "#" is a wall. How many cells can BFS reach from the top left, with the start itself?`, reach, [B.g.flat().filter((x) => x === '.').length, reach - 1, reach + 1, far], 'Count all open cells that are connected with the start.'),
      c: `from collections import deque\ngrid = [${A.g.map((x) => `'${x.join('')}'`).join(', ')}]\ndist, q = {(0, 0): 0}, deque([(0, 0)])\nwhile q:\n    y, x = q.popleft()\n    for a, b in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):\n        if 0 <= a < 4 and 0 <= b < 5 and grid[a][b] == '.' and (a, b) not in dist:\n            dist[a, b] = dist[y, x] + 1\n            q.append((a, b))\nprint(dist[3, 4])`, o: String(A.d),
    };
  }),
  P('window-sum', 'medium', (r) => {
    const make = () => { const n = r.int(6, 8), a = Array.from({ length: n }, () => r.int(1, 20)), k = r.int(2, 4), w = Array.from({ length: n - k + 1 }, (_, i) => sum(a.slice(i, i + k))); return { a, k, w, best: Math.max(...w) }; };
    const A = make(), B = make();
    return {
      q: `What is the largest sum of ${A.k} neighbours in ${list(A.a)}?`,
      a: `${A.best}. Move a window of ${A.k} over the list. At each step, add the new number and take away the one that leaves.`,
      e: [`Counting every window again costs O(n × k). The sliding window costs O(n), because each step is one plus and one minus.`, 'The same idea with a window that grows and shrinks solves "longest part with …" tasks.', 'It needs a condition that changes in one direction only. With negative numbers and "sum at least S", it does not work. Use prefix sums there.'],
      v: table(['Window', 'Sum'], A.w.map((s, i) => [A.a.slice(i, i + A.k).join(' + '), s]), [A.w.indexOf(A.best)]),
      k: check(`What is the largest sum of ${B.k} neighbours in ${list(B.a)}?`, B.best, [sum(asc(B.a).slice(-B.k)), B.w[0], Math.min(...B.w), B.best + 1, B.best - 1], `The window sums are ${B.w.join(', ')}.`),
      c: `a, k = ${list(A.a)}, ${A.k}\ns = best = sum(a[:k])\nfor i in range(k, len(a)):\n    s += a[i] - a[i - k]\n    best = max(best, s)\nprint(best)`, o: String(A.best),
    };
  }),
  P('two-pointer-steps', 'medium', (r) => {
    const make = () => { const a = asc(r.ints(r.int(6, 9), 1, 40)), i = r.int(0, a.length - 2), j = r.int(i + 1, a.length - 1), t = a[i] + a[j]; let l = 0, h = a.length - 1; const s = []; while (l < h) { const x = a[l] + a[h]; s.push([a[l], a[h], x]); if (x === t) break; if (x < t) l++; else h--; } return { a, t, s }; };
    const A = make(), B = make(), hit = B.s.at(-1); need(A.s.length > 1 && B.s.length > 1);
    const pairs = B.a.flatMap((x, i) => B.a.slice(i + 1).map((y) => [x, y])).filter(([x, y]) => x + y !== B.t), near = pairs.sort((x, y) => Math.abs(x[0] + x[1] - B.t) - Math.abs(y[0] + y[1] - B.t)), kind = r.int(0, 1);
    return {
      q: `In the sorted list ${list(A.a)}, which two numbers add up to ${A.t}?`,
      a: `${A.s.at(-1)[0]} and ${A.s.at(-1)[1]}, found after ${A.s.length} steps. Start at both ends. Sum too small: move the left one. Too large: move the right one.`,
      e: ['Why is nothing missed? If the sum is too large, the right number is too large with every other left number as well. So it can go.', 'Cost: O(n) and no extra memory. A dict also needs O(n), and works without sorting, but takes memory.', 'For three numbers, fix one and use two pointers for the rest: O(n²).'],
      v: table(['Left', 'Right', 'Sum', 'Next'], A.s.map((x) => [...x, x[2] === A.t ? 'found' : x[2] < A.t ? 'move left' : 'move right']), [A.s.length - 1]),
      k: kind
        ? check(`Two pointers search for the sum ${B.t} in ${list(B.a)}. Which pair do they find first?`, `${hit[0]} and ${hit[1]}`, near.slice(0, 2).map((x) => `${x[0]} and ${x[1]}`), `${hit[0]} + ${hit[1]} = ${B.t}.`)
        : check(`Two pointers start at the ends of ${list(B.a)} and search for the sum ${B.t}. How many sums do they calculate, with the one that fits?`, B.s.length, [B.s.length + 1, B.s.length - 1, B.a.length], `The sums are ${B.s.map((x) => x[2]).join(', ')}.`),
      c: `a, target = ${list(A.a)}, ${A.t}\nlo, hi = 0, len(a) - 1\nwhile a[lo] + a[hi] != target:\n    if a[lo] + a[hi] < target:\n        lo += 1\n    else:\n        hi -= 1\nprint(a[lo], a[hi])`, o: `${A.s.at(-1)[0]} ${A.s.at(-1)[1]}`,
    };
  }),
  P('coin-change', 'hard', (r) => {
    const make = () => { const c = asc([1, ...r.ints(2, 3, 12)]), t = r.int(12, 45), d = [0], from = [0]; for (let i = 1; i <= t; i++) { d[i] = Infinity; for (const x of c) if (x <= i && d[i - x] + 1 < d[i]) { d[i] = d[i - x] + 1; from[i] = x; } } let g = 0, left = t; for (const x of [...c].reverse()) { g += Math.floor(left / x); left %= x; } const used = []; for (let i = t; i; i -= from[i]) used.push(from[i]); return { c, t, best: d[t], g, used: asc(used).reverse(), d }; };
    const A = make(), B = make(); need(A.g > A.best);
    return {
      q: `Coins are ${and(A.c)}. What is the smallest number of coins for ${A.t}?`,
      a: `${A.best}: ${A.used.join(' + ')}. Taking the largest coin first gives ${A.g}, so greedy is wrong here.`,
      e: ['best[x] = 1 + the smallest of best[x − coin], over all coins. Start with best[0] = 0 and go up.', `The cost is O(amount × coins): here ${A.t} × 3 = ${A.t * 3} small steps. Trying every combination would grow exponentially.`, 'To see which coins were used, also save the last coin for each amount and walk back.'],
      v: bars([['greedy', A.g], ['dynamic programming', A.best]], ' coins'),
      k: check(`Coins ${and(B.c)}, as many as you like. What is the smallest number of coins for ${B.t}?`, B.best, [B.g, B.best + 1, B.best - 1, B.best + 2], `${B.used.join(' + ')} = ${B.t}.`),
      c: `coins, amount = ${list(A.c)}, ${A.t}\nbest = [0] + [float('inf')] * amount\nfor x in range(1, amount + 1):\n    for coin in coins:\n        if coin <= x:\n            best[x] = min(best[x], best[x - coin] + 1)\nprint(best[amount])`, o: String(A.best),
    };
  }),
  P('heap-array', 'hard', (r) => {
    const push = (h, x) => { h.push(x); let i = h.length - 1; while (i && h[(i - 1) >> 1] > h[i]) { const p = (i - 1) >> 1; [h[p], h[i]] = [h[i], h[p]]; i = p; } }, make = () => { const v = r.ints(6, 1, 60), h = []; const all = v.map((x) => (push(h, x), [...h])); return { v, h, all }; };
    const A = make(), B = make(), x = r.int(1, 60); need(!B.v.includes(x)); const after = [...B.h]; push(after, x);
    return {
      q: `You add ${A.v.join(', ')} to an empty min-heap. How does its array look at the end?`,
      a: `${list(A.h)}. A new value goes to the end and changes places with its parent as long as it is smaller.`,
      e: ['The tree needs no pointers. The parent of position i is at (i − 1) // 2, and the children are at 2i + 1 and 2i + 2.', 'The array is not sorted. Only this is certain: every parent is smaller than its children.', 'Adding costs O(log n), because the tree has only about log n levels. Building a heap from a full list at once costs just O(n).'],
      v: tree([String(A.h[0]), [[String(A.h[1]), [String(A.h[3]), String(A.h[4])]], [String(A.h[2]), [String(A.h[5])]]]]),
      k: check(`A min-heap is stored as ${list(B.h)}. You add ${x}. How does the array look now?`, list(after), [list([...B.h, x]), list(asc([...B.h, x])), list([x, ...B.h])], `${x} starts at the end and moves up while its parent is larger.`),
      c: `import heapq\nh = []\nfor x in ${list(A.v)}:\n    heapq.heappush(h, x)\nprint(h)`, o: list(A.h),
    };
  }),
  P('bst-height', 'hard', (r) => {
    const make = () => { const v = r.ints(r.int(6, 7), 1, 60); let root = null; const par = {}, dep = {}; for (const x of v) { let n = root, p = null, d = 1; while (n) { p = n; n = x < n.v ? n.l : n.r; d++; } const nn = { v: x, l: null, r: null }; if (!p) root = nn; else if (x < p.v) p.l = nn; else p.r = nn; par[x] = p?.v; dep[x] = d; } return { v, root, par, dep, h: Math.max(...Object.values(dep)) }; };
    const show = (n) => { const kids = [n.l && ['left: ', n.l], n.r && ['right: ', n.r]].filter(Boolean); return (p = '') => (kids.length ? [`${p}${n.v}`, kids.map(([s, k]) => show(k)(s))] : `${p}${n.v}`); };
    const A = make(), B = make(), x = r.pick(B.v.slice(2)), kind = r.int(0, 1), best = Math.floor(Math.log2(A.v.length)) + 1;
    return {
      q: `You insert ${A.v.join(', ')} into an empty binary search tree. How high is it?`,
      a: `${A.h} levels. Each value walks from the root: smaller goes left, larger goes right, until there is a free place.`,
      e: [`The best possible height for ${A.v.length} values is ${best}. Sorted input gives the worst: ${A.v.length}, just a line.`, 'The order of inserting decides the shape. That is why databases and libraries use trees that balance themselves, such as red-black trees or B-trees.', 'Searching costs as many steps as the value is deep.'],
      v: tree(show(A.root)()),
      k: kind
        ? check(`Insert ${B.v.join(', ')} into an empty binary search tree. Which value is the parent of ${x}?`, B.par[x], [B.v[B.v.indexOf(x) - 1], B.v[0], ...r.some(B.v, B.v.length)].filter((y) => y !== x), `${x} walks down from ${B.v[0]} and ends below ${B.par[x]}.`)
        : check(`Insert ${B.v.join(', ')} into an empty binary search tree. How many levels has it?`, B.h, [B.v.length, B.h + 1, B.h - 1], `The deepest value is ${B.v.find((y) => B.dep[y] === B.h)}, on level ${B.h}.`),
      c: `def insert(node, x):\n    if node is None:\n        return [x, None, None]\n    side = 1 if x < node[0] else 2\n    node[side] = insert(node[side], x)\n    return node\n\ndef height(node):\n    return 0 if node is None else 1 + max(height(node[1]), height(node[2]))\n\nroot = None\nfor x in ${list(A.v)}:\n    root = insert(root, x)\nprint(height(root))`, o: String(A.h),
    };
  }),
  P('edit-distance', 'hard', (r) => {
    const L = ['kitten', 'sitting', 'mitten', 'planet', 'plant', 'plane', 'panel', 'market', 'basket', 'racket', 'rocket', 'pocket', 'garden', 'harden', 'ladder', 'letter', 'better', 'butter', 'bitten', 'silent', 'listen', 'tinsel', 'stone', 'store', 'shore', 'horse', 'house', 'mouse', 'moist', 'paint', 'point', 'print', 'sprint', 'spring', 'string', 'strong', 'throne', 'phone', 'prone', 'drone'];
    const f = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); return d; };
    const [a, b] = r.some(L, 2), [c, d] = r.some(L, 2), D = f(a, b), x = D.at(-1).at(-1), y = f(c, d).at(-1).at(-1), same = [...c].filter((ch, i) => ch !== d[i]).length + Math.max(0, d.length - c.length);
    return {
      q: `How many letters must you change, add or delete to turn "${a}" into "${b}"?`,
      a: `${x}. This is the edit distance. A table saves the answer for every pair of beginnings of the two words.`,
      e: ['Each cell takes the smallest of three neighbours plus 1: delete, add, or replace. If the letters are the same, the diagonal costs nothing.', `The table has ${a.length + 1} × ${b.length + 1} cells, so the cost is O(n × m). You need only two rows in memory if you want just the number.`, 'It is used for spelling help ("did you mean …?"), in `git diff` in a similar form, and to compare DNA.'],
      v: cells(D.map((row, i) => [i ? a[i - 1] : 'start', row, i === a.length ? [b.length] : []]), `Columns: start, ${[...b].join(', ')}.`),
      k: check(`What is the edit distance between "${c}" and "${d}" (change, add or delete one letter costs 1)?`, y, [same, y + 1, y - 1, y + 2], 'The smallest number of single steps from one word to the other.'),
      c: `def distance(a, b):\n    row = list(range(len(b) + 1))\n    for i, x in enumerate(a, 1):\n        old, row[0] = row[0], i\n        for j, y in enumerate(b, 1):\n            old, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, old + (x != y))\n    return row[-1]\n\nprint(distance('${a}', '${b}'))`, o: String(x),
    };
  }),
  P('longest-rising', 'hard', (r) => {
    const f = (a) => { const d = a.map(() => 1), p = a.map(() => -1); a.forEach((x, i) => { for (let j = 0; j < i; j++) if (a[j] < x && d[j] + 1 > d[i]) { d[i] = d[j] + 1; p[i] = j; } }); const n = Math.max(...d); let i = d.indexOf(n); const s = []; for (; i >= 0; i = p[i]) s.unshift(a[i]); return { d, n, s }; };
    const run = (a) => { let best = 1, c = 1; for (let i = 1; i < a.length; i++) { c = a[i] > a[i - 1] ? c + 1 : 1; best = Math.max(best, c); } return best; };
    const a = r.ints(8, 1, 50), b = r.ints(r.int(8, 9), 1, 50), A = f(a), B = f(b); need(A.n >= 3 && A.n <= 6 && B.n >= 3);
    return {
      q: `What is the longest rising sequence in ${list(a)}, if you may skip numbers?`,
      a: `Length ${A.n}, for example ${A.s.join(', ')}. For each number, look at all smaller ones before it, and take the best length plus 1.`,
      e: ['This way costs O(n²). It is dynamic programming: the answer for one place is built from earlier places.', 'With a sorted helper list and binary search, it takes O(n log n). For each length, keep the smallest possible last number.', 'The numbers do not have to stand next to each other. For neighbours only, one loop is enough.'],
      v: cells([['number', a, a.map((x, i) => (A.s.includes(x) ? i : -1)).filter((i) => i >= 0)], ['length', A.d]]),
      k: check(`How long is the longest rising sequence in ${list(b)}? Numbers may be skipped, but the order stays.`, B.n, [run(b), B.n + 1, B.n - 1, B.n + 2], `For example ${B.s.join(', ')}.`),
      c: `from bisect import bisect_left\nends = []  # smallest last number for each length\nfor x in ${list(a)}:\n    i = bisect_left(ends, x)\n    ends[i:i + 1] = [x]\nprint(len(ends))`, o: String(A.n),
    };
  }),
];
