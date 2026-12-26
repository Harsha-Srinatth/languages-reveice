import { P, table, cells, steps, vs, flow, check, need, list, quoted, sum, NAMES, WORDS } from './kit.js';

const count = (word, ch) => [...word].filter((c) => c === ch).length;
const FRUIT = ['banana', 'mango', 'papaya', 'apple', 'cherry', 'guava', 'tomato', 'carrot', 'pepper', 'coconut', 'avocado', 'potato', 'lemon', 'melon', 'orange', 'raisin', 'almond', 'cocoa', 'coffee', 'cashew'];

export default [
  P('slice', 'medium', (r) => {
    const nums = r.ints(7, 1, 40), a = r.int(0, 3), b = a + r.int(2, 3), c = r.int(1, 3), d = c + r.int(2, 3);
    need(a !== c || b !== d);
    return {
      q: `What does nums[${a}:${b}] give when nums is ${list(nums)}?`,
      a: `\`${list(nums.slice(a, b))}\`. A slice starts at the first number and stops just before the second.`,
      e: ['Positions count from 0, so the first item is at position 0.', `The length of a slice is the second number minus the first. Here that is ${b} - ${a} = ${b - a} items.`],
      v: cells([['nums', nums, nums.map((_, i) => i).filter((i) => i >= a && i < b)], ['position', nums.map((_, i) => i)]]),
      k: check(`nums is ${list(nums)}. What does nums[${c}:${d}] give?`, list(nums.slice(c, d)), [list(nums.slice(c, d + 1)), list(nums.slice(c + 1, d + 1))], `It takes positions ${c} to ${d - 1}. Position ${d} is not included.`),
      c: `nums = ${list(nums)}\nprint(nums[${a}:${b}])`, o: list(nums.slice(a, b)),
    };
  }),
  P('divide-remainder', 'medium', (r) => {
    const b = r.int(3, 9), a = b * r.int(2, 9) + r.int(1, b - 1), d = r.int(4, 12), c = d * r.int(3, 12) + r.int(1, d - 1);
    return {
      q: `What do ${a} // ${b} and ${a} % ${b} give?`,
      a: `\`${a} // ${b}\` is ${Math.floor(a / b)}, the whole part of the division. \`${a} % ${b}\` is ${a % b}, what is left over.`,
      e: [`${b} fits into ${a} ${Math.floor(a / b)} times, which makes ${a - (a % b)}. The rest is ${a % b}.`, '`%` is handy for checking even numbers (`n % 2 == 0`) and for going round in a circle, like hours on a clock.'],
      v: flow([[`${a}`, 'start'], [`${b} × ${Math.floor(a / b)} = ${a - (a % b)}`, 'whole part'], [`${a % b}`, 'left over']]),
      k: check(`What does ${c} % ${d} give?`, c % d, [Math.floor(c / d), d - (c % d), (c % d) + 1], `${d} × ${Math.floor(c / d)} = ${c - (c % d)}, and ${c} - ${c - (c % d)} = ${c % d}.`),
      c: `print(${a} // ${b})\nprint(${a} % ${b})`, o: `${Math.floor(a / b)}\n${a % b}`,
    };
  }),
  P('comprehension', 'medium', (r) => {
    const nums = r.ints(6, 1, 20), m = r.int(2, 5), t = r.int(5, 14), add = r.int(1, 9);
    const even = nums.filter((n) => n % 2 === 0).map((n) => n * m), over = nums.filter((n) => n > t).map((n) => n + add);
    need(even.length > 1 && over.length > 1 && over.length < 6);
    return {
      q: `How do you multiply only the even numbers in ${list(nums)} by ${m}, in one line?`,
      a: `Use a list comprehension: \`[n * ${m} for n in nums if n % 2 == 0]\`. The \`if\` picks the items, and the first part changes them.`,
      e: ['Read it as: for each n in nums, if n is even, keep n multiplied.', 'The test runs on the original number, before it is changed.'],
      v: cells([['nums', nums, nums.map((n, i) => (n % 2 ? -1 : i)).filter((i) => i >= 0)], ['result', even]]),
      k: check(`nums is ${list(nums)}. What does [n + ${add} for n in nums if n > ${t}] give?`, list(over), [list(nums.map((n) => n + add).filter((n) => n > t)), list(nums.filter((n) => n > t)), list(nums.map((n) => n + add))], `Keep the numbers above ${t} first, then add ${add} to each.`),
      c: `nums = ${list(nums)}\nprint([n * ${m} for n in nums if n % 2 == 0])`, o: list(even),
    };
  }),
  P('count-dict', 'medium', (r) => {
    const [w0, w1, x, y] = r.some(FRUIT, 4), w = `${w0}${w1}`, text = `${x} ${y}`, ch = r.pick([...new Set(x + y)].filter((c) => count(text, c) > 1).concat('a'));
    const first = w[0], n = count(text, ch);
    return {
      q: `How do you count each letter in "${w}" with a dictionary?`,
      a: 'Go through the letters and add 1 each time. `counts.get(ch, 0)` gives 0 the first time a letter appears.',
      e: ['Without the 0, the first look-up would fail, because the letter is not in the dictionary yet.', '`collections.Counter` does the same job in one call.'],
      v: cells([['letter', [...new Set(w)]], ['count', [...new Set(w)].map((c) => count(w, c))]]),
      k: check(`The same loop runs on "${text}". What is counts["${ch}"] at the end?`, n, [n + 1, n - 1, n + 2], `The letter ${ch} appears ${n === 1 ? 'once' : `${n} times`} in the text.`),
      c: `counts = {}\nfor ch in "${w}":\n    counts[ch] = counts.get(ch, 0) + 1\nprint(counts["${first}"])`, o: String(count(w, first)),
    };
  }),
  P('split-join', 'medium', (r) => {
    const w = r.some(WORDS, 4), x = r.some(WORDS, 4), [s, j] = r.some(['-', '/', '+', '|'], 2);
    return {
      q: `How do you reverse the order of the words in "${w.join(s)}"?`,
      a: `Split the text into a list, reverse the list, then join it: \`"${s}".join(parts[::-1])\`.`,
      e: ['`split` turns one text into a list. `join` turns a list back into one text.', 'The text before `.join` is what goes between the items.'],
      v: flow([[w.join(s), 'one text'], ['split', 'four items'], ['[::-1]', 'reversed'], [[...w].reverse().join(s), 'joined again']]),
      k: check(`parts = "${x.join(s)}".split("${s}"). What is "${j}".join(parts[1:3])?`, x.slice(1, 3).join(j), [x.slice(1, 4).join(j), x.slice(0, 2).join(j)], `parts[1:3] takes positions 1 and 2. They are joined with ${j}`),
      c: `parts = "${w.join(s)}".split("${s}")\nprint("${s}".join(parts[::-1]))`, o: [...w].reverse().join(s),
    };
  }),
  P('shared-list', 'hard', (r) => {
    const [a, b, c, d, e, f, g, h] = r.ints(8, 1, 30);
    return {
      q: `a = ${list([a, b])} and b = a. If you append ${c} to b, does a change?`,
      a: `Yes. \`b = a\` does not copy the list. Both names point to the same list, so a becomes \`${list([a, b, c])}\`.`,
      e: ['To get a separate list, copy it with `a[:]`, `list(a)` or `a.copy()`.', 'These copies are shallow: lists inside the list are still shared. `copy.deepcopy` copies everything.'],
      v: vs(['b = a', 'One list, two names', 'Changing b changes a'], ['c = a[:]', 'Two separate lists', 'Changing c leaves a alone']),
      k: check(`a = ${list([d, e])}, b = a, c = a[:]. Then b.append(${f}) and c.append(${g}). What is a?`, list([d, e, f]), [list([d, e]), list([d, e, f, g]), list([d, e, h])], 'b is the same list as a, so a changes too. c is a copy, so its change stays in c.'),
      c: `a = ${list([a, b])}\nb = a\nb.append(${c})\nprint(a)`, o: list([a, b, c]),
    };
  }),
  P('enumerate-sum', 'hard', (r) => {
    const xs = r.ints(3, 2, 15), ys = r.ints(3, 2, 15), from = r.int(1, 3);
    const total = (l, s) => sum(l.map((n, i) => n * (i + s)));
    return {
      q: `What is sum(i * n for i, n in enumerate(${list(xs)}))?`,
      a: `${total(xs, 0)}. \`enumerate\` gives each item with its position, starting from 0.`,
      e: [`The first item is multiplied by 0, so it adds nothing. The sum is ${xs.map((n, i) => `${i}×${n}`).join(' + ')}.`, 'The part inside `sum()` is a generator. It makes one value at a time and never builds a list.'],
      v: table(['Position i', 'Item n', 'i × n'], xs.map((n, i) => [i, n, i * n])),
      k: check(`What is sum(i * n for i, n in enumerate(${list(ys)}, ${from}))?`, total(ys, from), [total(ys, 0), total(ys, from + 1), sum(ys)], `The second argument is where counting starts: ${ys.map((n, i) => `${i + from}×${n}`).join(' + ')}.`),
      c: `nums = ${list(xs)}\nprint(sum(i * n for i, n in enumerate(nums)))`, o: String(total(xs, 0)),
    };
  }),
  P('late-lambda', 'hard', (r) => {
    const n = r.int(3, 6), x = r.int(2, 12), m = r.int(3, 9), y = r.int(2, 15), at = r.int(0, m - 2);
    return {
      q: `fns holds one lambda x: x * i for each i in range(${n}). What does fns[0](${x}) give?`,
      a: `${(n - 1) * x}, not 0. A lambda looks up \`i\` when it is called, and by then the loop has ended with i = ${n - 1}.`,
      e: ['All the lambdas share the same `i`, so they all give the same answer.', 'To keep the value from each round, save it as a default: `lambda x, i=i: x * i`.'],
      v: steps([['Loop runs', 'Each lambda remembers the name i, not its value', `i goes 0 to ${n - 1}`], ['Loop ends', 'i keeps its last value', `i = ${n - 1}`], [`fns[0](${x})`, 'Now i is looked up', `${x} × ${n - 1} = ${(n - 1) * x}`]]),
      k: check(`The loop uses range(${m}) instead. What does fns[${at}](${y}) give?`, (m - 1) * y, [at * y, m * y, y], `i stopped at ${m - 1}, so every function multiplies by ${m - 1}.`),
      c: `fns = [lambda x: x * i for i in range(${n})]\nprint(fns[0](${x}))`, o: String((n - 1) * x),
    };
  }),
  P('trace-recursion', 'hard', (r) => {
    const by = r.int(2, 4), base = r.int(1, 9), n = r.int(7, 13), m = r.int(8, 24), b2 = r.int(1, 12);
    const f = (x, b) => (x <= 0 ? b : x + f(x - by, b)), trail = (x) => (x <= 0 ? [] : [x, ...trail(x - by)]);
    return {
      q: `What does f(${n}) return, if f(n) is n + f(n - ${by}) and gives ${base} once n is 0 or less?`,
      a: `${f(n, base)}. Each call adds its own n and passes on a smaller one, until the stopping rule gives ${base}.`,
      e: [`Written out: ${trail(n).join(' + ')} + ${base}.`, 'Every recursive function needs a stopping rule. Without one, Python ends with a RecursionError.'],
      v: flow([...trail(n).slice(0, 5).map((x) => [`f(${x})`, `adds ${x}`]), ['stop', trail(n).length > 5 ? 'and so on' : `gives ${base}`]]),
      k: check(`Now f gives ${b2} at the end instead. What is f(${m})?`, f(m, b2), [f(m, 0), f(m, b2) - m, f(m, b2) + by], `${trail(m).join(' + ')} + ${b2} = ${f(m, b2)}.`),
      c: `def f(n):\n    if n <= 0:\n        return ${base}\n    return n + f(n - ${by})\n\nprint(f(${n}))`, o: String(f(n, base)),
    };
  }),
  P('sort-key', 'hard', (r) => {
    const make = () => { const s = r.ints(3, 40, 95); return r.some(NAMES, 4).map((n, i) => [n, s[i === 3 ? 0 : i]]); };
    const sort = (l) => [...l].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)), A = r.some(make(), 4), B = r.some(make(), 4);
    const names = (l) => l.map(([n]) => n).join(', '), py = (l) => `[${l.map(([n, s]) => `("${n}", ${s})`).join(', ')}]`;
    return {
      q: `How do you sort ${A.map(([n, s]) => `${n} (${s})`).join(', ')} by score, highest first, with ties in A to Z order?`,
      a: 'Sort with a key that returns a pair: `key=lambda p: (-p[1], p[0])`. The minus puts high scores first, and the name breaks ties.',
      e: ['Python compares pairs from left to right. It looks at the second part only when the first parts are equal.', 'The minus trick works for numbers. For text in reverse order, sort twice or use `reverse=True`.'],
      v: table(['Name', 'Score', 'Key'], sort(A).map(([n, s]) => [n, s, `(-${s}, ${n})`])),
      k: check(`Same key. What is the order for ${B.map(([n, s]) => `${n} ${s}`).join(', ')}?`, names(sort(B)), [names([...B].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1))), names([...B].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))), names(B)], 'Highest score first. The two equal scores are in A to Z order.'),
      c: `people = ${py(A)}\npeople.sort(key=lambda p: (-p[1], p[0]))\nprint([name for name, score in people])`, o: quoted(sort(A).map(([n]) => n)),
    };
  }),
];
