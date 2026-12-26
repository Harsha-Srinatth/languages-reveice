import { P, table, cells, vs, flow, steps, tree, check, need, sum, and, big, NAMES, WORDS } from './kit.js';

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const union = (xs) => xs.map((x) => `'${x}'`).join(' | ');

export default [
  P('enum-numbers', 'medium', (r) => {
    const make = () => { const n = r.some(WORDS, 5).map(cap), at = r.int(1, 3), v = r.int(4, 60), val = n.map((_, i) => (i < at ? i : v + i - at)); return { n, at, v, val, code: n.map((x, i) => (i === at ? `${x} = ${v}` : x)).join(', ') }; };
    const A = make(), B = make(), i = r.int(0, 4);
    return {
      q: `Which numbers do the members of enum Item { ${A.code} } get?`,
      a: `${A.val.join(', ')}. Counting starts at 0, and after \`${A.n[A.at]} = ${A.v}\` it goes on from there.`,
      e: ['Adding a member in the middle changes all numbers after it. If they are saved in a database, old rows then mean something else.', 'Safer: give each member its own text, `Paid = "paid"`, or use a union of texts.', 'Number enums also work backwards: `Item[0]` gives the name.'],
      v: table(['Member', 'Value'], A.n.map((x, j) => [x, A.val[j]]), [A.at]),
      k: check(`enum Item { ${B.code} }. What is Item.${B.n[i]}?`, B.val[i], [i, B.val[i] + 1, i + 1, `'${B.n[i]}'`], `The numbers are ${B.val.join(', ')}.`),
      c: `enum Item { ${A.code} }\nconsole.log(Item.${A.n[4]}, Item[${A.val[A.at]}]);`, o: `${A.val[4]} ${A.n[A.at]}`,
    };
  }),
  P('default-value', 'medium', (r) => {
    const V = [['0', 0], ["''", ''], ['null', null], ['undefined', undefined], ['false', false]], make = () => { const [t, v] = r.pick(V), d = r.int(2, 90), e = r.int(2, 90); need(d !== e); return { t, v, d, e, nn: v ?? d, or: v || e }; }, js = (x) => (x === '' ? "''" : String(x));
    const A = make(), B = make(), kind = r.int(0, 1), C = kind ? B.nn : B.or, n = kind ? B.d : B.e;
    return {
      q: `value is ${A.t}. What do value ?? ${A.d} and value || ${A.e} give?`,
      a: `\`${js(A.nn)}\` and \`${js(A.or)}\`. \`??\` uses the second value only for null and undefined. \`||\` uses it also for 0, empty text and false.`,
      e: ['A setting such as volume 0 is a real value. With `||`, it is silently replaced. This is a very common mistake.', 'TypeScript helps here: if a value can never be null, it reports that `??` is not needed.'],
      v: table(['value', `?? ${A.d}`, `|| ${A.e}`], V.map(([t, v]) => [t, js(v ?? A.d), js(v || A.e)]), [V.findIndex((x) => x[0] === A.t)]),
      k: check(`const value: number | string | boolean | null | undefined = ${B.t}; What is value ${kind ? '??' : '||'} ${n}?`, js(C), [js(kind ? (B.v || n) : (B.v ?? n)), js(n), js(B.v), n + 1, 'an error'], kind ? '?? replaces only null and undefined.' : '|| replaces everything that counts as false.'),
      c: `const value = ${A.t} as number | string | boolean | null | undefined;\nconsole.log(JSON.stringify(value ?? ${A.d}), JSON.stringify(value || ${A.e}));`, o: `${JSON.stringify(A.nn)} ${JSON.stringify(A.or)}`,
    };
  }),
  P('narrow-sum', 'medium', (r) => {
    const make = () => { const l = Array.from({ length: 4 }, () => (r.int(0, 1) ? r.int(2, 30) : r.pick(WORDS))); need(l.filter((x) => typeof x === 'string').length % 4 && true); return { l, f: sum(l.map((x) => (typeof x === 'string' ? x.length : x))) }; };
    const A = make(), B = make(), m = r.int(2, 5), js = (l) => `[${l.map((x) => (typeof x === 'string' ? `'${x}'` : x)).join(', ')}]`, g = sum(B.l.map((x) => (typeof x === 'string' ? x.length : x * m)));
    return {
      q: `A function takes (string | number)[] and adds text lengths and numbers. What does it give for ${js(A.l)}?`,
      a: `${A.f}. Inside \`typeof x === 'string'\`, TypeScript knows that x is a text, so \`x.length\` is allowed.`,
      e: ['After the `return` in the if, only `number` is left. No `else` and no cast are needed.', 'Without the check, `x.length` is an error, because a number has no length.', 'For objects, narrow with `"key" in x` or a shared `kind` field.'],
      v: table(['x', 'Type in the branch', 'Adds'], A.l.map((x) => [String(x), typeof x, typeof x === 'string' ? x.length : x])),
      k: check(`Texts count with their length, and numbers are multiplied by ${m}. What is the sum for ${js(B.l)}?`, g, [B.f, g + m, B.f * m, g - 1], B.l.map((x) => (typeof x === 'string' ? `${x.length}` : `${x} × ${m}`)).join(' + ') + '.'),
      c: `function size(x: string | number): number {\n  if (typeof x === 'string') return x.length;\n  return x;\n}\nconst items: (string | number)[] = ${js(A.l)};\nconsole.log(items.reduce<number>((s, x) => s + size(x), 0));`, o: String(A.f),
    };
  }),
  P('pick-omit', 'medium', (r) => {
    const make = () => { const k = r.some(WORDS, 5), p = r.some(k, 2), kind = r.pick(['Pick', 'Omit']); return { k, p: k.filter((x) => p.includes(x)), kind, out: k.filter((x) => p.includes(x) === (kind === 'Pick')) }; };
    const A = make(), B = make(), rest = B.k.filter((x) => !B.out.includes(x));
    return {
      q: `Item has the properties ${A.k.join(', ')}. What is left in ${A.kind}<Item, ${union(A.p)}>?`,
      a: `${and(A.out)}. ${A.kind === 'Pick' ? '`Pick` keeps only what you name.' : '`Omit` leaves out what you name and keeps the rest.'}`,
      e: ['If you add a property to `Item`, `Omit` types get it by themselves, and `Pick` types do not. For data sent to users, `Pick` is safer.', '`Omit` does not check spelling: `Omit<Item, "nmae">` is accepted. `Pick` reports an unknown name.'],
      v: table(['Property', 'In the new type?'], A.k.map((x) => [x, A.out.includes(x) ? 'yes' : 'no'])),
      k: check(`interface Item has ${B.k.join(', ')}. Which properties has ${B.kind}<Item, ${union(B.p)}>?`, and(B.out), [and(rest), and(B.k), and(B.out.slice(1))], B.kind === 'Pick' ? 'Pick keeps these names.' : 'Omit removes these names.'),
      c: `interface Item { ${A.k.map((x) => `${x}: number`).join('; ')} }\ntype Small = ${A.kind}<Item, ${union(A.p)}>;\nconst s: Small = { ${A.out.map((x, i) => `${x}: ${i + 1}`).join(', ')} };\nconsole.log(Object.keys(s).join(', '));`, o: A.out.join(', '),
    };
  }),
  P('optional-chain', 'medium', (r) => {
    const make = () => { const n = r.some(NAMES, 3), a = n.map(() => (r.int(0, 2) ? r.int(1, 90) : null)); need(a.some((x) => x === null) && a.some((x) => x !== null)); const d = r.int(1, 9); return { n, a, d, s: sum(a.map((x) => x ?? d)) }; };
    const A = make(), B = make(), js = (m) => m.n.map((x, i) => (m.a[i] === null ? `{ name: '${x}' }` : `{ name: '${x}', cart: { total: ${m.a[i]} } }`)).join(', ');
    return {
      q: `Some users have no cart. What is the sum of user.cart?.total ?? ${A.d} for totals ${A.a.map((x) => x ?? 'none').join(', ')}?`,
      a: `${A.s}. \`?.\` stops and gives undefined when there is no cart, and \`??\` then puts in ${A.d}.`,
      e: ['The type of `user.cart?.total` is `number | undefined`. After `?? …`, it is `number` again, so you can add it.', 'Use `?.` only where something may really be missing. Everywhere else it hides mistakes.'],
      v: table(['User', 'Cart', 'Counts as'], A.n.map((x, i) => [x, A.a[i] ?? 'none', A.a[i] ?? A.d])),
      k: check(`Totals: ${B.n.map((x, i) => `${x} ${B.a[i] ?? 'has no cart'}`).join(', ')}. What is the sum of u.cart?.total ?? ${B.d}?`, B.s, [sum(B.a.map((x) => x ?? 0)), 'NaN, because undefined is added', B.s + B.d], `Each missing cart counts as ${B.d}.`),
      c: `interface User { name: string; cart?: { total: number } }\nconst users: User[] = [${js(A)}];\nconsole.log(users.reduce((s, u) => s + (u.cart?.total ?? ${A.d}), 0));`, o: String(A.s),
    };
  }),
  P('shape-union', 'hard', (r) => {
    const make = () => Array.from({ length: 3 }, () => { const k = r.pick(['square', 'rect', 'triangle']), a = r.int(2, 12), b = r.int(2, 12); return k === 'square' ? { k, t: `{ kind: 'square', side: ${a} }`, n: `square with side ${a}`, v: a * a } : k === 'rect' ? { k, t: `{ kind: 'rect', w: ${a}, h: ${b} }`, n: `rect ${a} by ${b}`, v: a * b } : { k, t: `{ kind: 'triangle', w: ${a}, h: ${b * 2} }`, n: `triangle with base ${a} and height ${b * 2}`, v: a * b }; });
    const A = make(), B = make(), s = (l) => sum(l.map((x) => x.v)); need(new Set(B.map((x) => x.k)).size > 1);
    return {
      q: `Shapes are a union with a kind field. What is the total area of ${and(A.map((x) => x.n))}?`,
      a: `${s(A)}. The \`switch\` on \`kind\` tells TypeScript which properties exist in each case.`,
      e: ['`square` has no `w`. Reading `s.w` in that case is an error before the program runs.', 'Put `const missed: never = s` into `default`. When someone adds a circle, every switch that forgets it is marked.', 'The same pattern describes loading, error and success, or the steps of an order.'],
      v: table(['Shape', 'Area'], A.map((x) => [x.n, x.v])),
      k: check(`What is the total area: ${B.map((x) => x.n).join(', ')}?`, s(B), [s(B) + sum(B.filter((x) => x.k === 'triangle').map((x) => x.v)), s(B) + B[0].v, s(B) - B[2].v, s(B) * 2], `${B.map((x) => x.v).join(' + ')}. A triangle is base × height ÷ 2.`),
      c: `type Shape =\n  | { kind: 'square'; side: number }\n  | { kind: 'rect'; w: number; h: number }\n  | { kind: 'triangle'; w: number; h: number };\n\nfunction area(s: Shape): number {\n  switch (s.kind) {\n    case 'square': return s.side ** 2;\n    case 'rect': return s.w * s.h;\n    case 'triangle': return (s.w * s.h) / 2;\n    default: { const missed: never = s; return missed; }\n  }\n}\nconst shapes: Shape[] = [\n${A.map((x) => `  ${x.t},`).join('\n')}\n];\nconsole.log(shapes.reduce((t, s) => t + area(s), 0));`, o: String(s(A)),
    };
  }),
  P('exclude-extract', 'hard', (r) => {
    const make = () => { const u = r.some(WORDS, 5), x = [...r.some(u, 2), r.pick(WORDS.filter((w) => !u.includes(w)))], kind = r.pick(['Exclude', 'Extract']); return { u, x, kind, out: u.filter((w) => x.includes(w) === (kind === 'Extract')) }; };
    const A = make(), B = make();
    return {
      q: `Goods is ${union(A.u)}. What is ${A.kind}<Goods, ${union(A.x)}>?`,
      a: `\`${union(A.out)}\`. ${A.kind === 'Exclude' ? '`Exclude` removes the members that are in the second union.' : '`Extract` keeps only members that are in both.'}`,
      e: ['Both are conditional types: `T extends U ? never : T`. With a union, each member is checked on its own, and `never` disappears.', `\`'${A.x[2]}'\` is not in Goods. That is no error, and it changes nothing.`, '`Exclude` works on unions, and `Omit` on properties of an object. People often mix them up.'],
      v: table(['Member', 'In the second?', 'Kept?'], A.u.map((w) => [w, A.x.includes(w) ? 'yes' : 'no', A.out.includes(w) ? 'yes' : 'no'])),
      k: check(`type Goods = ${union(B.u)}. What is ${B.kind}<Goods, ${union(B.x)}>?`, union(B.out), [union(B.u.filter((w) => !B.out.includes(w))), union(B.x), union([...B.out, B.x[2]])], B.kind === 'Exclude' ? 'These are left after removing.' : 'Only these are in both.'),
      c: `type Goods = ${union(A.u)};\ntype Some = ${A.kind}<Goods, ${union(A.x)}>;\nconst all: Some[] = [${A.out.map((x) => `'${x}'`).join(', ')}];\nconsole.log(all.length);`, o: String(A.out.length),
    };
  }),
  P('key-rename', 'hard', (r) => {
    const PRE = ['get', 'set', 'on', 'has', 'load'], make = () => { const k = r.some(WORDS, 3), p = r.pick(PRE); return { k, p, out: k.map((x) => p + cap(x)) }; };
    const A = make(), B = make();
    return {
      q: `Which keys has { [K in keyof T as \`${A.p}\${Capitalize<K>}\`]: () => T[K] } for T with ${A.k.join(', ')}?`,
      a: `${and(A.out)}. The type goes through each key, makes the first letter large, and puts "${A.p}" in front.`,
      e: ['`as` in a mapped type renames keys. If it gives `never`, the key is dropped. So you can also filter.', 'Types only describe the object. The code that makes it must still build the same names, and there you usually need one cast.', 'In real code, write `K & string`, because keys can also be numbers or symbols.'],
      v: table(['Key', 'New key'], A.k.map((x, i) => [x, A.out[i]])),
      k: check(`T has ${B.k.join(', ')}. Which keys does [K in keyof T as \`${B.p}\${Capitalize<K>}\`] make?`, B.out.join(', '), [B.k.map((x) => B.p + x).join(', '), B.k.map((x) => cap(B.p) + cap(x)).join(', '), B.k.map((x) => `${B.p}_${x}`).join(', ')], `Capitalize changes only the first letter of the key, and "${B.p}" stays small.`),
      c: `type Wrap<T> = { [K in keyof T as \`${A.p}\${Capitalize<K & string>}\`]: () => T[K] };\nconst data = { ${A.k.map((x, i) => `${x}: ${i + 1}`).join(', ')} };\nconst cap = (s: string) => s[0].toUpperCase() + s.slice(1);\nconst out = Object.fromEntries(Object.entries(data).map(([k, v]) => ['${A.p}' + cap(k), () => v])) as Wrap<typeof data>;\nconsole.log(Object.keys(out).join(', '), out.${A.out[1]}());`, o: `${A.out.join(', ')} 2`,
    };
  }),
  P('generic-group', 'hard', (r) => {
    const make = () => { const n = r.ints(7, 1, 60), m = r.int(3, 5), g = {}; for (const x of n) (g[x % m] ??= []).push(x); need(Object.keys(g).length >= 3); return { n, m, g }; };
    const A = make(), B = make(), key = r.pick(Object.keys(B.g).filter((k) => B.g[k].length > 1).concat(Object.keys(B.g)[0])), show = (l) => l.join(', '), others = Object.keys(B.g).filter((k) => k !== key).map((k) => show(B.g[k]));
    return {
      q: `groupBy<T, K>(items, key) puts ${show(A.n)} into groups by n % ${A.m}. What do you get?`,
      a: `${Object.entries(A.g).map(([k, v]) => `${k}: ${show(v)}`).join('; ')}. T and K are found from the arguments, so the result has exact types.`,
      e: ['`K extends PropertyKey` means that a group name can be a text, number or symbol.', 'The result is `Partial<Record<K, T[]>>`: a group can be missing. That forces you to handle this case.', 'Newer JavaScript has this built in as `Object.groupBy`, with the same type.'],
      v: table(['Rest', 'Numbers'], Object.entries(A.g).map(([k, v]) => [k, show(v)])),
      k: check(`Group ${show(B.n)} by n % ${B.m}. What is in group ${key}?`, show(B.g[key]), [...others, show([...B.g[key], 0])], `These numbers leave a rest of ${key} when divided by ${B.m}.`),
      c: `function groupBy<T, K extends PropertyKey>(items: T[], key: (item: T) => K): Partial<Record<K, T[]>> {\n  const out: Partial<Record<K, T[]>> = {};\n  for (const item of items) (out[key(item)] ??= []).push(item);\n  return out;\n}\nconst groups = groupBy([${show(A.n)}], (n) => n % ${A.m});\nfor (const [k, v] of Object.entries(groups)) console.log(k, v?.join(', '));`, o: Object.entries(A.g).map(([k, v]) => `${k} ${show(v)}`).join('\n'),
    };
  }),
  P('type-size', 'hard', (r) => {
    const make = () => { const [a, b, c] = [r.int(2, 6), r.int(2, 6), r.int(2, 5)], w = r.some(WORDS, 13); return { a, b, c, A: w.slice(0, a), B: w.slice(6, 6 + b) }; };
    const A = make(), B = make(), f = (m) => m.a * m.b, kind = r.int(0, 2), n = B.a, m = B.b;
    const [ask, right, wrongs, why] = [
      [`Size has ${n} members, Color has ${m}, and Side has ${B.c}. How many texts are in \`\${Size}-\${Color}-\${Side}\`?`, n * m * B.c, [n + m + B.c, n * m, n * m + B.c], `Every combination: ${n} × ${m} × ${B.c}.`],
      [`Size has ${n * 7 + B.c} members and Color has ${m}. How many texts are in the type \`\${Size}-\${Color}\`?`, (n * 7 + B.c) * m, [n * 7 + B.c + m, (n * 7 + B.c) * m * 2, (n * 7 + B.c) ** 2], `Every combination: ${n * 7 + B.c} × ${m}.`],
      [`A route type is \`/\${Lang}/\${Page}\` or \`/\${Page}\`, with ${n * 3 + B.c} languages and ${m * 5} pages. How many routes?`, (n * 3 + B.c + 1) * m * 5, [(n * 3 + B.c) * m * 5, n * 3 + B.c + m * 5, (n * 3 + B.c + 1) * m * 5 * 2], `${(n * 3 + B.c) * m * 5} with a language, plus ${m * 5} without.`],
    ][kind];
    return {
      q: `Size is ${union(A.A)}, and Color is ${union(A.B)}. How many texts does \`\${Size}-\${Color}\` allow?`,
      a: `${f(A)}: ${A.a} × ${A.b}. A template type makes every combination, such as '${A.A[0]}-${A.B[0]}'.`,
      e: ['The editor suggests all of them, and a wrong one is an error. Good for CSS classes, event names and routes.', `It grows quickly: three unions with 50 members make ${big(125000)}, and above 100,000 TypeScript gives up with "union type too complex".`],
      v: cells(A.A.slice(0, 3).map((x) => [x, A.B.slice(0, 3).map((y) => `${x}-${y}`)]), f(A) > 9 ? 'A part of the combinations.' : undefined),
      k: check(ask, right, wrongs, why),
      c: `type Size = ${union(A.A)};\ntype Color = ${union(A.B)};\ntype Variant = \`\${Size}-\${Color}\`;\nconst v: Variant = '${A.A[1]}-${A.B[1]}';\nconsole.log(v);`, o: `${A.A[1]}-${A.B[1]}`,
    };
  }),
];
