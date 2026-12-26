import { P, table, cells, steps, vs, flow, bars, check, need, list, sum, NAMES, WORDS, CITIES } from './kit.js';

const textSort = (xs) => [...xs].sort(), numSort = (xs) => [...xs].sort((a, b) => a - b);

export default [
  P('array-chain', 'medium', (r) => {
    const xs = r.ints(6, 1, 20), t = r.int(5, 12), m = r.int(2, 5), t2 = r.int(6, 14), m2 = r.int(2, 6);
    const run = (l, a, b) => l.filter((n) => n > a).map((n) => n * b), A = run(xs, t, m), B = run(xs, t2, m2);
    need(A.length > 1 && A.length < 6 && B.length > 1 && B.length < 6 && t !== t2);
    return {
      q: `What do filter, map and reduce give for ${list(xs)}, keeping numbers above ${t} and multiplying by ${m}?`,
      a: `${sum(A)}. \`filter\` keeps some items, \`map\` changes each one, and \`reduce\` combines them into one value.`,
      e: ['Each step returns a new array, so the original is not changed.', 'Filter first when you can. Later steps then have fewer items to work on.'],
      v: cells([['start', xs, xs.map((n, i) => (n > t ? i : -1)).filter((i) => i >= 0)], [`× ${m}`, A], ['sum', [sum(A)]]]),
      k: check(`Same array ${list(xs)}. Keep numbers above ${t2}, multiply by ${m2}, then add them up. What is the result?`, sum(B), [sum(xs) * m2, sum(xs.filter((n) => n > t2)), sum(B) + m2], `${B.join(' + ')} = ${sum(B)}.`),
      c: `const nums = ${list(xs)};\nconst total = nums.filter(n => n > ${t}).map(n => n * ${m}).reduce((a, b) => a + b, 0);\nconsole.log(total);`, o: String(sum(A)),
    };
  }),
  P('splice', 'medium', (r) => {
    const xs = r.ints(6, 1, 50), at = r.int(1, 2), n = r.int(2, 3), ys = r.ints(6, 1, 50), a2 = r.int(1, 2), n2 = a2 === 1 ? 3 : 2;
    const cut = (l, s, c) => [l.slice(s, s + c), [...l.slice(0, s), ...l.slice(s + c)]];
    const [out, left] = cut(xs, at, n), [, left2] = cut(ys, a2, n2);
    return {
      q: `What does splice(${at}, ${n}) do to ${list(xs)}?`,
      a: `It removes ${n} items starting at position ${at}, and returns them. The array itself changes to \`${list(left)}\`.`,
      e: ['The second number of `splice` is how many to remove. The second number of `slice` is the position to stop before.', '`slice` never changes the array. `splice` always works on the original.'],
      v: cells([['before', xs, xs.map((_, i) => i).filter((i) => i >= at && i < at + n)], ['removed', out], ['after', left]]),
      k: check(`a is ${list(ys)}. After a.splice(${a2}, ${n2}), what is in a?`, list(left2), [list(ys.slice(a2, a2 + n2)), list(cut(ys, a2, 1)[1]), list(ys)], `${n2} items are removed, starting at position ${a2}. The rest stay in a.`),
      c: `const a = ${list(xs)};\nconst out = a.splice(${at}, ${n});\nconsole.log(out.join(', '));\nconsole.log(a.join(', '));`, o: `${out.join(', ')}\n${left.join(', ')}`,
    };
  }),
  P('text-plus-number', 'medium', (r) => {
    const [a, b] = r.ints(2, 2, 12), [c, d, e] = r.ints(3, 1, 12), kind = r.int(0, 2);
    const [code, right, wrongs, why] = [
      [`${c} + ${d} + '${e}'`, `'${c + d}${e}'`, [`${c + d + e}`, `'${c}${d}${e}'`], `It goes left to right: ${c} + ${d} is ${c + d}, then adding text joins them.`],
      [`'${c}' + ${d} + ${e}`, `'${c}${d}${e}'`, [`${c + d + e}`, `'${c}${d + e}'`], 'It goes left to right. The first part is already text, so everything after it is joined.'],
      [`'${c}' * ${d} + ${e}`, `${c * d + e}`, [`'${c * d}${e}'`, `${c * (d + e)}`], `* turns the text into a number: ${c * d}. Then ${c * d} + ${e} is normal addition.`],
    ][kind];
    return {
      q: `Why is '${a}' + ${b} equal to '${a}${b}', but '${a}' * ${b} equal to ${a * b}?`,
      a: '`+` joins when either side is text. `*`, `-` and `/` have no meaning for text, so JavaScript turns both sides into numbers.',
      e: ['Form fields always give text, so this often shows up when adding prices.', 'Convert first to be safe: `Number(value)`.'],
      v: vs([`'${a}' + ${b}`, 'One side is text', `Joins: '${a}${b}'`], [`'${a}' * ${b}`, 'Only works on numbers', `Multiplies: ${a * b}`]),
      k: check(`What does ${code} give?`, right, wrongs, why),
      c: `console.log('${a}' + ${b});\nconsole.log('${a}' * ${b});`, o: `${a}${b}\n${a * b}`,
    };
  }),
  P('spread-order', 'medium', (r) => {
    const [n1, n2] = r.some(NAMES, 2), [c1, c2] = r.some(CITIES, 2), [a1, a2, a3] = r.ints(3, 18, 60);
    return {
      q: `user is ${n1} from ${c1}, changes has ${c2} and age ${a1}. What is { ...user, ...changes }?`,
      a: 'The one written last wins. Keys that are only in one object are kept as they are.',
      e: ['The result is a new object. `user` and `changes` stay the same.', 'This is a common way to update state in React.'],
      v: table(['Key', 'user', 'changes', 'Result'], [['name', n1, '', n1], ['city', c1, c2, c2], ['age', '', a1, a1]], [1]),
      k: check(`a = { name: '${n2}', age: ${a2} } and b = { age: ${a3}, city: '${c1}' }. What is the age in { ...b, ...a }?`, a2, [a3, a2 + a3], `a is written last, so its age, ${a2}, wins.`),
      c: `const user = { name: '${n1}', city: '${c1}' };\nconst changes = { city: '${c2}', age: ${a1} };\nconsole.log(JSON.stringify({ ...user, ...changes }));`, o: JSON.stringify({ name: n1, city: c2, age: a1 }),
    };
  }),
  P('sort-numbers', 'medium', (r) => {
    const make = () => r.some([r.int(1, 9), r.int(10, 19), r.int(20, 99), r.int(100, 300)], 4), A = make(), B = make(), up = r.int(0, 1);
    need(`${textSort(A)}` !== `${numSort(A)}` && `${textSort(B)}` !== `${numSort(B)}`);
    const right = up ? textSort(B) : numSort(B);
    return {
      q: `Why does ${list(A)}.sort() give ${list(textSort(A))}?`,
      a: 'Without a compare function, `sort` turns the items into text and orders them like words. "100" comes before "2" because "1" comes before "2".',
      e: ['For numbers, write `sort((a, b) => a - b)`. A negative result puts a first.', '`sort` changes the original array. `toSorted` returns a new one.'],
      v: cells([['start', A], ['as text', textSort(A)], ['as numbers', numSort(A)]]),
      k: check(`What does ${list(B)}.sort(${up ? '' : '(a, b) => a - b'}) give?`, list(right), [list(up ? numSort(B) : textSort(B)), list([...right].reverse()), list(B)], up ? 'With no compare function, the numbers are ordered like words.' : 'The compare function orders them by value, smallest first.'),
      c: `const nums = ${list(A)};\nconsole.log([...nums].sort().join(', '));\nconsole.log([...nums].sort((a, b) => a - b).join(', '));`, o: `${textSort(A).join(', ')}\n${numSort(A).join(', ')}`,
    };
  }),
  P('async-order', 'hard', (r) => {
    const [a, b, c, d] = r.some(WORDS, 4), [x, y, z, w] = r.some(WORDS, 4);
    const items = r.some([['timeout', x, `setTimeout logs ${x}`], ['promise', y, `a promise .then logs ${y}`], ['sync', z, `console.log prints ${z}`], ['sync', w, `console.log prints ${w}`]], 4);
    const of = (...kinds) => kinds.flatMap((k) => items.filter(([t]) => t === k).map(([, n]) => n)).join(', ');
    return {
      q: `In what order are ${a}, ${b}, ${c} and ${d} printed here?`,
      a: `${a}, ${d}, ${c}, ${b}. Normal code runs first, then finished promises, then timers, even with a delay of 0.`,
      e: ['Promise callbacks wait in the microtask queue, which is emptied before the next timer runs.', 'A delay of 0 means "as soon as possible after the current work", not "now".'],
      v: flow([['Normal code', `${a}, ${d}`], ['Promises', c], ['Timers', b]]),
      k: check(`Code runs in this order: ${items.map(([, , t]) => t).join('; ')}. The delay is 0. What is printed?`, of('sync', 'promise', 'timeout'), [of('sync', 'timeout', 'promise'), items.map(([, n]) => n).join(', '), of('promise', 'sync', 'timeout')], 'Normal code first, then the promise, then the timer.'),
      c: `console.log('${a}');\nsetTimeout(() => console.log('${b}'), 0);\nPromise.resolve().then(() => console.log('${c}'));\nconsole.log('${d}');`, o: `${a}\n${d}\n${c}\n${b}`,
    };
  }),
  P('counter-closure', 'hard', (r) => {
    const by = r.int(2, 9), s1 = r.int(1, 20), s2 = r.int(1, 20), by2 = r.int(2, 12), n = r.int(2, 5), m = r.int(1, 4);
    need(n !== m && s1 !== s2);
    return {
      q: `Counters a and b start at ${s1} and add ${by}. After two calls to a, what does b return?`,
      a: `${s1 + by}. They do not share a total: each call to the outer function makes a new variable, and the inner function keeps it. This is a closure.`,
      e: ['The variable stays alive after the outer function ends, because the inner function still uses it.', 'It is also private: nothing outside can change it directly.'],
      v: steps([['const a = counter()', 'a gets its own total', `a: ${s1}`], ['a()', `adds ${by}`, `a: ${s1 + by}`], ['a()', `adds ${by}`, `a: ${s1 + 2 * by}`], ['const b = counter()', 'b starts fresh', `a: ${s1 + 2 * by}, b: ${s1}`], ['b()', `adds ${by}`, `a: ${s1 + 2 * by}, b: ${s1 + by}`]]),
      k: check(`Now total starts at ${s2} and each call adds ${by2}. a() runs ${n} times, then b() runs ${m === 1 ? 'once' : `${m} times`}. What does the last b() return?`, s2 + m * by2, [s2 + (n + m) * by2, s2 + n * by2, m * by2], `b has its own total: ${s2} + ${m} × ${by2} = ${s2 + m * by2}.`),
      c: `function counter() {\n  let total = ${s1};\n  return () => (total += ${by});\n}\nconst a = counter(), b = counter();\na();\nconsole.log(a());\nconsole.log(b());`, o: `${s1 + 2 * by}\n${s1 + by}`,
    };
  }),
  P('var-in-loop', 'hard', (r) => {
    const n = r.int(3, 5), at = r.int(0, 60), from = r.int(0, 90), len = r.int(3, 5), kind = r.pick(['var', 'let']);
    const own = Array.from({ length: len }, (_, i) => from + i).join(' '), same = Array(len).fill(from + len).join(' ');
    return {
      q: `Why does a loop with var i from ${at} print ${Array(n).fill(at + n).join(' ')} from setTimeout?`,
      a: `\`var\` makes one \`i\` for the whole loop. The timers run after the loop ends, when \`i\` is already ${at + n}. With \`let\`, each round gets its own \`i\`.`,
      e: ['The timer function does not copy the value. It looks up `i` when it runs.', 'Before `let` existed, people wrapped the body in a function to get the same effect.'],
      v: vs(['var i', 'One shared variable', `Prints ${Array(n).fill(at + n).join(' ')}`], ['let i', 'A new variable each round', `Prints ${Array.from({ length: n }, (_, i) => at + i).join(' ')}`]),
      k: check(`for (${kind} i = ${from}; i < ${from + len}; i++) setTimeout(() => console.log(i)). What is printed?`, kind === 'var' ? same : own, [kind === 'var' ? own : same, Array(len).fill(from + len - 1).join(' ')], kind === 'var' ? `All the timers read the same i, which stopped at ${from + len}.` : 'Each round has its own i, so every timer prints its own number.'),
      c: `const out = [];\nfor (var i = ${at}; i < ${at + n}; i++) setTimeout(() => out.push(i));\nsetTimeout(() => console.log(out.join(' ')), 20);`, o: Array(n).fill(at + n).join(' '),
    };
  }),
  P('shallow-copy', 'hard', (r) => {
    const [a, b, c, d] = r.ints(4, 1, 60), [p, q, s, t] = r.ints(4, 1, 60);
    return {
      q: `copy = { ...cart }. Why does changing copy.box.qty to ${c} also change cart?`,
      a: 'Spread copies only the first level. `box` is an object inside, so both carts still point to the same box.',
      e: ['Plain values such as numbers are copied. Inner objects and arrays are shared.', 'For a full copy, use `structuredClone(cart)`.'],
      v: table(['Change made on copy', 'cart after'], [[`copy.price = ${d}`, `price stays ${a}`], [`copy.box.qty = ${c}`, `qty becomes ${c}`]], [1]),
      k: check(`x = { n: ${p}, in: { m: ${q} } } and y = { ...x }. After y.n = ${s} and y.in.m = ${t}, what are x.n and x.in.m?`, `${p} and ${t}`, [`${p} and ${q}`, `${s} and ${t}`], `n was copied, so x keeps ${p}. The inner object is shared, so x sees ${t}.`),
      c: `const cart = { price: ${a}, box: { qty: ${b} } };\nconst copy = { ...cart };\ncopy.price = ${d};\ncopy.box.qty = ${c};\nconsole.log(cart.price, cart.box.qty);`, o: `${a} ${c}`,
    };
  }),
  P('await-together', 'hard', (r) => {
    const make = (n) => Array.from({ length: n }, () => r.step(100, 900, 50)), A = make(3), B = make(r.int(3, 4)), all = r.int(0, 1);
    return {
      q: `Three requests take ${A.join(', ')} ms. How long do you wait with Promise.all?`,
      a: `About ${Math.max(...A)} ms, the time of the slowest one. With one \`await\` after another it would be ${sum(A)} ms.`,
      e: ['`Promise.all` starts nothing by itself. The requests start when you call the functions, so call them all before you await.', 'Use one after another only when a request needs the result of the one before.'],
      v: bars([['one by one', sum(A)], ['Promise.all', Math.max(...A)]], ' ms'),
      k: check(`Requests take ${B.join(', ')} ms and do not depend on each other. ${all ? 'You start them together and await Promise.all' : 'You await each one before starting the next'}. How long is the wait?`, `${all ? Math.max(...B) : sum(B)} ms`, [`${all ? sum(B) : Math.max(...B)} ms`, `${Math.round(sum(B) / B.length)} ms`, `${Math.min(...B)} ms`], all ? 'Together, you wait only for the slowest.' : 'One after another, the times add up.'),
      c: `const wait = (ms) => new Promise((done) => setTimeout(() => done(ms), ms / 10));\nconst times = await Promise.all([${A.map((n) => `wait(${n})`).join(', ')}]);\nconsole.log(Math.max(...times));`, o: String(Math.max(...A)),
    };
  }),
];
