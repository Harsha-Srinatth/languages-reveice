import { P, table, cells, steps, vs, flow, check, need, list, sum, WORDS } from './kit.js';

const toByte = (n) => ((n + 128) & 255) - 128;

export default [
  P('whole-division', 'medium', (r) => {
    const b = r.pick([2, 4, 5]), a = b * r.int(2, 12) + r.int(1, b - 1), d = r.pick([2, 4, 5, 8]), c = d * r.int(2, 14) + r.int(1, d - 1), cast = r.int(0, 1);
    const whole = Math.trunc(c / d);
    return {
      q: `Why does ${a} / ${b} give ${Math.trunc(a / b)} in Java, not ${a / b}?`,
      a: `Both numbers are \`int\`, so the result is an \`int\` too and the decimal part is dropped. Make one side a \`double\` to keep it.`,
      e: ['The decimals are cut off, not rounded.', '`(double) (a / b)` is too late: the division has already happened. Write `(double) a / b`.'],
      v: vs([`${a} / ${b}`, 'int and int', `${Math.trunc(a / b)}`], [`(double) ${a} / ${b}`, 'double and int', `${a / b}`]),
      k: check(`What does ${cast ? `(double) (${c} / ${d})` : `(double) ${c} / ${d}`} give?`, cast ? `${whole}.0` : `${c / d}`, [cast ? `${c / d}` : `${whole}.0`, `${whole + 1}.0`], cast ? 'The brackets divide two ints first, so the decimals are already gone.' : `The cast changes ${c} to a double before dividing.`),
      c: `System.out.println(${a} / ${b});\nSystem.out.println((double) ${a} / ${b});`, o: `${Math.trunc(a / b)}\n${a / b}`,
    };
  }),
  P('substring', 'medium', (r) => {
    const [w1, w2, w3, w4] = r.some(WORDS, 4), s = w1 + w2, t = w3 + w4, a = r.int(1, 2), b = a + r.int(2, 4), c = r.int(0, 2), d = c + r.int(2, 4);
    return {
      q: `What does "${s}".substring(${a}, ${b}) return?`,
      a: `"${s.slice(a, b)}". It starts at position ${a} and stops just before position ${b}.`,
      e: ['Positions count from 0.', 'A String never changes, so `substring` returns a new one. If a position is outside the text, Java throws StringIndexOutOfBoundsException.'],
      v: cells([['text', [...s], [...s].map((_, i) => i).filter((i) => i >= a && i < b)], ['position', [...s].map((_, i) => i)]]),
      k: check(`What does "${t}".substring(${c}, ${d}) return?`, `"${t.slice(c, d)}"`, [`"${t.slice(c, d + 1)}"`, `"${t.slice(c + 1, d + 1)}"`], `Positions ${c} to ${d - 1}, because the end is not included.`),
      c: `System.out.println("${s}".substring(${a}, ${b}));`, o: s.slice(a, b),
    };
  }),
  P('plus-plus', 'medium', (r) => {
    const a = r.int(2, 400), c = r.int(2, 60), m = r.int(2, 5), pre = r.int(0, 1);
    return {
      q: `int a = ${a}. What do b = a++ and then c = ++a give?`,
      a: `b is ${a} and c is ${a + 2}. \`a++\` gives the old value and then adds 1. \`++a\` adds 1 first and gives the new value.`,
      e: ['On a line of its own, both do the same thing.', 'Avoid mixing them into longer expressions. It is easy to misread.'],
      v: steps([[`int a = ${a};`, 'Start', `a = ${a}`], ['int b = a++;', 'b takes the old value, then a grows', `a = ${a + 1}, b = ${a}`], ['int c = ++a;', 'a grows first, then c takes it', `a = ${a + 2}, c = ${a + 2}`]]),
      k: check(`int x = ${c}; int y = ${pre ? '++x' : 'x++'} * ${m}; What is y?`, (c + pre) * m, [(c + 1 - pre) * m, c * m + 1, (c + 2) * m], pre ? `x becomes ${c + 1} first, then ${c + 1} × ${m}.` : `The old value, ${c}, is used: ${c} × ${m}. Then x becomes ${c + 1}.`),
      c: `int a = ${a};\nint b = a++;\nint c = ++a;\nSystem.out.println(a + " " + b + " " + c);`, o: `${a + 2} ${a} ${a + 2}`,
    };
  }),
  P('list-remove', 'medium', (r) => {
    const make = () => { const at = r.int(0, 2), xs = r.some([at, ...r.ints(3, 4, 20)], 4); return [xs, at]; };
    const [A, i] = make(), [B, j] = make(), byValue = r.int(0, 1);
    need(A.indexOf(i) !== i && B.indexOf(j) !== j);
    const at = (l, n) => l.filter((_, k) => k !== n), val = (l, n) => l.filter((x) => x !== n);
    return {
      q: `nums is an ArrayList with ${list(A)}. What does nums.remove(${i}) take out?`,
      a: `The item at position ${i}, which is ${A[i]}. To remove the number ${i} itself, write \`nums.remove(Integer.valueOf(${i}))\`.`,
      e: ['A plain `int` picks the version of `remove` that takes a position. An `Integer` object picks the version that takes a value.', 'This only confuses people with lists of whole numbers.'],
      v: cells([['nums', A, [i]], ['position', [0, 1, 2, 3], [i]]]),
      k: check(`nums is an ArrayList with ${list(B)}. What is left after nums.remove(${byValue ? `Integer.valueOf(${j})` : j})?`, list(byValue ? val(B, j) : at(B, j)), [list(byValue ? at(B, j) : val(B, j)), list(at(B, 3)), list(at(B, 0))], byValue ? `An Integer object means "the value ${j}".` : `A plain int means "position ${j}", which holds ${B[j]}.`),
      c: `List<Integer> nums = new ArrayList<>(List.of(${A.join(', ')}));\nnums.remove(${i});\nSystem.out.println(nums);`, o: list(at(A, i)),
    };
  }),
  P('map-merge', 'medium', (r) => {
    const tally = (xs) => xs.reduce((m, [k, n]) => ({ ...m, [k]: (m[k] ?? 0) + n }), {});
    const make = () => { const [a, b] = r.some(WORDS, 2); return [[a, r.int(2, 20)], [b, r.int(2, 20)], [a, r.int(2, 20)]]; };
    const A = make(), B = make(), key = A[0][0], k2 = B[0][0];
    return {
      q: `How do you add up amounts per item with a HashMap: ${A.map(([k, n]) => `${k} ${n}`).join(', ')}?`,
      a: 'Use `map.merge(key, amount, Integer::sum)`. It stores the amount the first time, and adds to it after that.',
      e: ['`put` would replace the old value and lose the earlier amount.', '`map.put(key, map.getOrDefault(key, 0) + amount)` does the same in a longer way.'],
      v: steps(A.map(([k, n], i) => [`merge("${k}", ${n})`, i === 2 ? 'Already there, so it adds' : 'New key, so it stores', Object.entries(tally(A.slice(0, i + 1))).map(([x, y]) => `${x}: ${y}`).join(', ')])),
      k: check(`merge with Integer::sum runs for ${B.map(([k, n]) => `${k} ${n}`).join(', ')}. What is get("${k2}")?`, tally(B)[k2], [B[2][1], B[0][1], sum(B.map(([, n]) => n))], `${B[0][1]} + ${B[2][1]} = ${tally(B)[k2]}.`),
      c: `Map<String, Integer> map = new HashMap<>();\n${A.map(([k, n]) => `map.merge("${k}", ${n}, Integer::sum);`).join('\n')}\nSystem.out.println(map.get("${key}"));`, o: String(tally(A)[key]),
    };
  }),
  P('byte-overflow', 'hard', (r) => {
    const a = r.int(128, 255), b = r.int(128, 900);
    return {
      q: `What does (byte) ${a} give in Java?`,
      a: `${toByte(a)}. A byte holds -128 to 127. Bigger numbers wrap around, so ${a} becomes ${a} - 256.`,
      e: ['The cast keeps only the last 8 bits and says nothing about the lost part.', '`int` wraps the same way: `Integer.MAX_VALUE + 1` is a large negative number. `Math.addExact` throws an error instead.'],
      v: flow([[`${a}`, 'too big for a byte'], ['subtract 256', 'one full turn'], [`${toByte(a)}`, 'fits']]),
      k: check(`What does (byte) ${b} give?`, toByte(b), [127, b & 255, b - 128, toByte(b) + 1], `Subtract 256 until it is between -128 and 127: ${b} - ${b - toByte(b)} = ${toByte(b)}.`),
      c: `System.out.println((byte) ${a});`, o: String(toByte(a)),
    };
  }),
  P('stream-chain', 'hard', (r) => {
    const xs = Array.from({ length: 6 }, () => r.int(1, 9)), ys = Array.from({ length: 6 }, () => r.int(1, 9)), t = r.int(2, 4), m = r.int(2, 6);
    const run = (l, a, b) => sum([...new Set(l)].filter((n) => n > a).map((n) => n * b));
    need(new Set(xs).size < 6 && new Set(ys).size < 6);
    return {
      q: `A stream of ${list(xs)} goes through distinct, filter (above ${t}) and sum. What comes out?`,
      a: `${run(xs, t, 1)}. \`distinct\` drops repeats, \`filter\` keeps the numbers above ${t}, and \`sum\` adds them.`,
      e: ['Nothing runs until the last step, here `sum`. The steps before it only describe the work.', 'A stream can be used once. For a second pass, make a new stream.'],
      v: cells([['start', xs], ['distinct', [...new Set(xs)]], ['filter', [...new Set(xs)].filter((n) => n > t)], ['sum', [run(xs, t, 1)]]]),
      k: check(`Now the numbers are ${list(ys)}, with map(n -> n * ${m}) added after the same filter. What is the sum?`, run(ys, t, m), [sum(ys.filter((n) => n > t).map((n) => n * m)), run(ys, t, 1), run(ys, 0, m)], `Different numbers above ${t}: ${[...new Set(ys)].filter((n) => n > t).join(', ')}. Each is multiplied by ${m}, then added.`),
      c: `int total = Stream.of(${xs.join(', ')}).distinct().filter(n -> n > ${t}).mapToInt(n -> n).sum();\nSystem.out.println(total);`, o: String(run(xs, t, 1)),
    };
  }),
  P('field-or-method', 'hard', (r) => {
    const [a, b, c, d] = r.ints(4, 1, 90), [e, f, g, h] = r.ints(4, 1, 90);
    return {
      q: `Base b = new Sale(). Base has rate ${a} and price() ${b}, Sale has ${c} and ${d}. Which are used?`,
      a: 'The method comes from the real object, Sale. The field comes from the type of the variable, Base. Only methods can be overridden.',
      e: ['Java picks the method while the program runs, by looking at the object. This is dynamic dispatch.', 'Fields are picked when the code is compiled. Keep them private and this problem never appears.'],
      v: table(['', 'Base', 'Sale', 'Used'], [['rate (field)', a, c, a], ['price() (method)', b, d, d]]),
      k: check(`Base has rate ${e} and price() returning ${f}. Sale has rate ${g} and price() returning ${h}. For Base b = new Sale(), what are b.rate and b.price()?`, `${e} and ${h}`, [`${g} and ${h}`, `${e} and ${f}`], 'The field follows the variable type, Base. The method follows the object, Sale.'),
      c: `class Base { int rate = ${a}; int price() { return ${b}; } }\nclass Sale extends Base { int rate = ${c}; int price() { return ${d}; } }\nBase b = new Sale();\nSystem.out.println(b.rate + " " + b.price());`, o: `${a} ${d}`,
    };
  }),
  P('integer-cache', 'hard', (r) => {
    const small = r.int(1, 127), large = r.int(128, 900), n = r.int(-100, 700);
    const same = n >= -128 && n <= 127;
    return {
      q: `Two Integer objects hold ${large}. Why is a == b false?`,
      a: '`==` compares the objects, not the numbers. Java reuses the same object only for values from -128 to 127.',
      e: [`That is why the same test with ${small} is true, which hides the mistake in small tests.`, 'Always compare Integer objects with `equals`.'],
      v: table(['Value', 'a == b', 'a.equals(b)'], [[small, 'true', 'true'], [large, 'false', 'true']], [1]),
      k: check(`Integer a = ${n}, b = ${n}; What are a == b and a.equals(b), with normal Java settings?`, same ? 'true and true' : 'false and true', [same ? 'false and true' : 'true and true', 'false and false'], same ? `${n} is between -128 and 127, so both names share one object.` : `${n} is outside -128 to 127, so there are two objects with the same number.`),
      c: `Integer a = ${large}, b = ${large};\nSystem.out.println(a == b);\nSystem.out.println(a.equals(b));`, o: 'false\ntrue',
    };
  }),
  P('hash-bucket', 'hard', (r) => {
    const a = r.int(20, 200), b = r.int(33, 999), size = r.pick([16, 32, 64]);
    need(b > size);
    return {
      q: `In which bucket does a HashMap with 16 buckets put the Integer key ${a}?`,
      a: `Bucket ${a % 16}. The hash of a small Integer is the number itself, and the map keeps its last bits: \`hash & (16 - 1)\`.`,
      e: ['With a power of two, this gives the same answer as the remainder after dividing by 16, but faster.', 'When the map grows to 32 buckets, some keys move to a new place.'],
      v: flow([[`key ${a}`, `hash ${a}`], ['& 15', 'same as % 16'], [`bucket ${a % 16}`, '']]),
      k: check(`The map has ${size} buckets. Where does the Integer key ${b} go?`, `Bucket ${b % size}`, [`Bucket ${Math.floor(b / size)}`, `Bucket ${b % (size - 1)}`, `Bucket ${(b % size) + 1}`], `${b} % ${size} = ${b % size}.`),
      c: `int hash = Integer.valueOf(${a}).hashCode();\nSystem.out.println(hash & (16 - 1));`, o: String(a % 16),
    };
  }),
];
