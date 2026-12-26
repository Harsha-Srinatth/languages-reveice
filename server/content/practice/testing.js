import { P, table, bars, steps, cells, check, need, short, big, sum } from './kit.js';

const FIELDS = [['An age field', 'years', 1, 90], ['The number of tickets', 'tickets', 1, 20], ['A password length', 'characters', 6, 40], ['A discount', 'percent', 1, 80], ['The weight of a parcel', 'kg', 1, 60], ['A delivery time', 'days', 1, 30]];
const pct = (x, d = 1) => `${short(x * 100, d)}%`;
const time = (s) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`);

export default [
  P('edges', 'medium', (r) => {
    const make = () => { const [name, unit, lo, hi] = r.pick(FIELDS), a = r.int(lo, Math.floor((lo + hi) / 2)), b = r.int(a + 4, hi); return { name, unit, a, b }; }, A = make(), B = make(), m = Math.floor((B.a + B.b) / 2);
    return {
      q: `${A.name} accepts ${A.a} to ${A.b} ${A.unit}. Which values do you test?`,
      a: `${A.a - 1}, ${A.a}, ${A.b} and ${A.b + 1}, and one in the middle, such as ${Math.floor((A.a + A.b) / 2)}.`,
      e: ['Mistakes sit at the edges, where somebody wrote `>` where `>=` was needed.', `${A.a - 1} and ${A.b + 1} must be refused. Add empty, a letter and a very long number as wrong input.`],
      v: cells([['Value', [A.a - 1, A.a, Math.floor((A.a + A.b) / 2), A.b, A.b + 1].map(String), [0, 1, 3, 4]], ['Expected', ['no', 'yes', 'yes', 'yes', 'no']]]),
      k: check(`${B.name} accepts ${B.a} to ${B.b} ${B.unit}. Which four values find the most mistakes?`, `${B.a - 1}, ${B.a}, ${B.b}, ${B.b + 1}`, r.some([`${B.a}, ${B.a + 1}, ${B.b - 1}, ${B.b}`, `${m - 1}, ${m}, ${m + 1}, ${m + 2}`, `${B.a + 1}, ${B.a + 2}, ${B.b - 2}, ${B.b - 1}`], 3), 'One step outside and exactly on each of the two limits.'),
      c: `def allowed(x):\n    return ${A.a} <= x <= ${A.b}\n\nfor x in (${A.a - 1}, ${A.a}, ${A.b}, ${A.b + 1}):\n    print(x, allowed(x))`, o: `${A.a - 1} False\n${A.a} True\n${A.b} True\n${A.b + 1} False`,
    };
  }),
  P('which-input', 'medium', (r) => {
    const ops = { '>': (x, n) => x > n, '>=': (x, n) => x >= n, '<': (x, n) => x < n, '<=': (x, n) => x <= n };
    const RULE = [['from {n} on', '>=', '>'], ['more than {n}', '>', '>='], ['up to and including {n}', '<=', '<'], ['less than {n}', '<', '<=']];
    const make = () => { const [text, good, bad] = r.pick(RULE), n = r.int(3, 120); return { text: text.replace('{n}', n), good, bad, n }; }, A = make(), B = make(), far = r.int(5, 40);
    return {
      q: `The rule says "${A.text}". The code says \`x ${A.bad} ${A.n}\`. Which input shows the mistake?`,
      a: `Only ${A.n}. The rule says ${ops[A.good](A.n, A.n) ? 'yes' : 'no'}, and the code says ${ops[A.bad](A.n, A.n) ? 'yes' : 'no'}.`,
      e: [`For ${A.n - 1} and ${A.n + 1}, the rule and the code agree. A test with only these values stays green.`, 'So always test the limit itself.'],
      v: table(['x', 'Rule', 'Code'], [A.n - 1, A.n, A.n + 1].map((x) => [String(x), ops[A.good](x, A.n) ? 'yes' : 'no', ops[A.bad](x, A.n) ? 'yes' : 'no']), [1]),
      k: check(`Rule: "${B.text}". Code: x ${B.bad} ${B.n}. Which test finds the mistake?`, `x = ${B.n}`, r.some([`x = ${B.n + 1}`, `x = ${B.n - 1}`, `x = ${B.n + far}`], 3), `Only at ${B.n} do the rule and the code give different answers.`),
      c: `for x in (${A.n - 1}, ${A.n}, ${A.n + 1}):\n    rule, code = x ${A.good} ${A.n}, x ${A.bad} ${A.n}\n    print(x, "ok" if rule == code else "BUG")`, o: `${A.n - 1} ok\n${A.n} BUG\n${A.n + 1} ok`,
    };
  }),
  P('combinations', 'medium', (r) => {
    const make = () => { const n = [r.int(2, 6), r.int(2, 5), r.int(2, 6)], s = r.pick([10, 15, 20, 30, 45]); return { n, s, all: n[0] * n[1] * n[2], pairs: [...n].sort((a, b) => b - a) }; }, A = make(), B = make(), k = r.int(0, 1);
    const tests = (m) => `${m.n[0]} browsers, ${m.n[1]} systems and ${m.n[2]} languages`;
    return {
      q: `The page must work with ${tests(A)}. How many tests are all combinations, and is there a shorter way?`,
      a: `${A.all}. With ${A.s} seconds for each, that is ${time(A.all * A.s)}. If each pair appears at least once, about ${A.pairs[0] * A.pairs[1]} tests are enough.`,
      e: ['Most mistakes come from one thing alone or from two together. So testing every pair finds nearly all of them.', `At least ${A.pairs[0]} × ${A.pairs[1]} tests are needed, because each pair of the two longest lists needs its own test. Sometimes it takes a few more. Tools find the list for you.`],
      v: bars([['all combinations', A.all], ['each pair once, at least', A.pairs[0] * A.pairs[1]]], ' tests'),
      k: k ? check(`${tests(B)}, and ${B.s} seconds for each test. How long do all combinations take?`, time(B.all * B.s), [time(sum(B.n) * B.s), time(B.all), time(B.pairs[0] * B.pairs[1] * B.s)], `${B.n.join(' × ')} = ${B.all} tests, times ${B.s} seconds.`)
        : check(`${tests(B)}. How many tests are all combinations?`, B.all, [sum(B.n), B.pairs[0] * B.pairs[1], B.n[0] * B.n[1] + B.n[2]], `${B.n.join(' × ')}.`),
      c: `from itertools import product\n\nbrowsers, systems, languages = range(${A.n[0]}), range(${A.n[1]}), range(${A.n[2]})\nprint(len(list(product(browsers, systems, languages))), "tests")`, o: `${A.all} tests`,
    };
  }),
  P('found-in-time', 'medium', (r) => {
    const make = () => { const a = r.int(20, 180), b = r.int(2, 30); return { a, b, e: a / (a + b) }; }, A = make(), B = make(); need(pct(B.e) !== pct(B.b / B.a));
    return {
      q: `The testers found ${A.a} bugs before the release. Users found ${A.b} more afterwards. How good was the testing?`,
      a: `${pct(A.e)} of the bugs were found in time: ${A.a} of ${A.a + A.b}.`,
      e: ['This number is called defect removal efficiency. Compare it between releases, not between people.', 'It only counts what is known today. Wait some weeks after the release before you calculate it. And look at the bugs one by one: a single lost payment weighs more than ten spelling mistakes.'],
      v: bars([['before the release', A.a], ['by users', A.b]], ' bugs'),
      k: check(`${B.a} bugs were found before the release and ${B.b} by users. Which share was found in time?`, pct(B.e), [pct(B.b / B.a), pct((B.a - B.b) / B.a), pct(B.b / (B.a + B.b))], `${B.a} of ${B.a + B.b}.`),
      c: `before, after = ${A.a}, ${A.b}\nprint(f"{before / (before + after):.1%}")`, o: `${(A.e * 100).toFixed(1)}%`,
    };
  }),
  P('covered', 'medium', (r) => {
    const make = () => { const files = r.some(['cart.py', 'pay.py', 'login.py', 'mail.py', 'search.py'], 2).map((f) => { const all = r.int(2, 40) * 10; return [f, all, Math.round(all * r.int(1, 10) / 10)]; }), all = sum(files.map((f) => f[1])), hit = sum(files.map((f) => f[2])); return { files, all, hit, p: hit / all, avg: sum(files.map((f) => f[2] / f[1])) / 2 }; }, A = make(), B = make(); need(pct(A.p) !== pct(A.avg));
    return {
      q: `Lines run by the tests: ${A.files.map(([f, a, h]) => `${f} ${h} of ${a}`).join(', ')}. What is the coverage of both together?`,
      a: `${pct(A.p)}: ${A.hit} of ${A.all} lines. The average of the two percentages, ${pct(A.avg)}, would be wrong.`,
      e: ['Large files count more, so add the lines first and divide afterwards.', 'Coverage says that a line ran. It does not say that a test checked its result. Look at what is missing, and ask if it matters.'],
      v: table(['File', 'Lines', 'Run', 'Coverage'], [...A.files.map(([f, a, h]) => [f, String(a), String(h), pct(h / a)]), ['Together', String(A.all), String(A.hit), pct(A.p)]], [2]),
      k: check(`${B.files.map(([f, a, h]) => `${f}: ${h} of ${a} lines`).join('. ')}. What is the coverage together?`, pct(B.p), [pct(B.avg), pct(1 - B.p), pct(B.files[0][2] / B.files[0][1]), pct(B.files[1][2] / B.files[1][1])], `${B.hit} of ${B.all} lines.`),
      c: `files = {${A.files.map(([f, a, h]) => `"${f}": (${h}, ${a})`).join(', ')}}\nrun = sum(h for h, a in files.values())\nlines = sum(a for h, a in files.values())\nprint(run, "of", lines)`, o: `${A.hit} of ${A.all}`,
    };
  }),
  P('green-by-chance', 'hard', (r) => {
    const make = () => ({ n: r.step(20, 800, 10), f: r.pick([500, 1000, 2000, 5000]) }), A = make(), B = make(), g = (m) => (1 - 1 / m.f) ** m.n; need(g(A) > 0.2 && g(B) > 0.2);
    return {
      q: `${A.n} tests, and each fails by chance once in ${big(A.f)} runs. How often is a complete run green, if there is no bug at all?`,
      a: `In ${pct(g(A), 0)} of the runs. All tests must pass at once, so you multiply: ${short(1 - 1 / A.f, 4)} to the power of ${A.n}.`,
      e: [`So ${pct(1 - g(A), 0)} of all runs send somebody searching for a bug that does not exist.`, 'Soon people press "run again" without looking, also when the bug is real. So take such a test out on the same day and repair it.'],
      v: bars([['green', Number(short(g(A) * 100, 0))], ['red without a reason', 100 - Number(short(g(A) * 100, 0))]], '%'),
      k: check(`${B.n} tests, each fails by chance once in ${big(B.f)} runs. How many complete runs are green?`, pct(g(B), 0), [pct(1 - 1 / B.f, 2), pct(1 - g(B), 0), pct(g(B) ** 2, 0), pct(Math.sqrt(g(B)), 0)], `${short(1 - 1 / B.f, 4)} to the power of ${B.n}.`),
      c: `green = (1 - 1 / ${A.f}) ** ${A.n}\nprint(f"{green:.0%}")`, o: `${(g(A) * 100).toFixed(0)}%`,
    };
  }),
  P('machines', 'hard', (r) => {
    const plan = (ts, m) => { const load = Array.from({ length: m }, () => []); for (const t of [...ts].sort((a, b) => b - a)) load.sort((a, b) => sum(a) - sum(b))[0].push(t); return load.sort((a, b) => sum(b) - sum(a)); };
    const make = () => { const ts = Array.from({ length: r.int(5, 7) }, () => r.int(2, 14)), m = r.int(2, 3), p = plan(ts, m); return { ts, m, p, end: sum(p[0]), all: sum(ts) }; }, A = make(), B = make(), max = Math.max(...B.ts); need(A.m < A.ts.length);
    return {
      q: `Test groups take ${A.ts.join(', ')} minutes. You have ${A.m} machines and always give the longest remaining group to the machine that is free first. When is everything finished?`,
      a: `After ${A.end} minutes. The slowest machine decides. On one machine it would be ${A.all}.`,
      e: [`It can never be quicker than the longest group, ${Math.max(...A.ts)} minutes, or than ${A.all} / ${A.m} = ${short(A.all / A.m, 1)} minutes.`, 'So split long groups before you buy more machines. Beginning with the longest is a simple rule that gets close to the best plan.'],
      v: table(['Machine', 'Groups', 'Minutes'], A.p.map((g, i) => [String(i + 1), g.join(' + '), String(sum(g))]), [0]),
      k: check(`Groups of ${B.ts.join(', ')} minutes on ${B.m} machines, the longest first. When is everything finished?`, `${B.end} minutes`, [B.all, max === B.end ? B.end + 1 : max, B.end + 2, Math.max(1, sum(B.p.at(-1)) - 1)].map((x) => `${x} minutes`), `The fullest machine gets ${B.p[0].join(' + ')} = ${B.end}.`),
      c: `import heapq\n\nload = [0] * ${A.m}\nfor t in sorted([${A.ts.join(', ')}], reverse=True):\n    heapq.heapreplace(load, load[0] + t)\nprint(max(load), "minutes")`, o: `${A.end} minutes`,
    };
  }),
  P('p95', 'hard', (r) => {
    const make = () => { const n = r.pick([10, 20]), p = r.pick([50, 90]), xs = Array.from({ length: n }, (_, i) => (i < n * 0.85 ? r.step(80, 300, 10) : r.step(900, 4000, 100))).sort((a, b) => a - b); return { n, p, xs, v: xs[Math.ceil(n * p / 100) - 1], avg: sum(xs) / n }; }, A = make(), B = make(), mixed = (m) => r.some(m.xs, m.n);
    const a = mixed(A), b = mixed(B); need(Math.round(B.avg) !== B.v && A.avg % 1 !== 0.5);
    return {
      q: `${A.n} answers of the server, in ms: ${a.join(', ')}. What is p${A.p}, and why not simply take the average?`,
      a: `p${A.p} is ${big(A.v)} ms: ${A.p}% of the answers took at most this long. The average is ${big(Math.round(A.avg))} ms.`,
      e: [`Sort the times and take number ${Math.ceil(A.n * A.p / 100)} of ${A.n}.`, 'A few very slow answers pull the average up, and it fits nobody. p50 shows the usual user, and p90 or p95 shows those who are about to leave.'],
      v: cells([['Sorted', A.xs.map(String), [Math.ceil(A.n * A.p / 100) - 1]]]),
      k: check(`Times in ms: ${b.join(', ')}. What is p${B.p}?`, big(B.v), [big(Math.round(B.avg)), big(B.xs[Math.min(B.n - 1, Math.ceil(B.n * B.p / 100))]), big(B.xs.at(-1)), big(B.xs[Math.max(0, Math.ceil(B.n * B.p / 100) - 3)])], `Sorted, it is number ${Math.ceil(B.n * B.p / 100)} of ${B.n}.`),
      c: `import math\n\ntimes = sorted([${a.join(', ')}])\nprint(times[math.ceil(len(times) * ${A.p} / 100) - 1])`, o: String(A.v),
    };
  }),
  P('paths', 'hard', (r) => {
    const make = () => { const n = r.int(2, 8), loops = r.int(2, 60); return { n, loops, all: 2 ** n }; }, A = make(), B = make(), k = r.int(0, 1);
    return {
      q: `A function has ${A.n} if-statements, one after the other, and none depends on another. How many tests are needed to go into each branch once, and how many for each path?`,
      a: `2 tests for the branches: once all true, once all false. ${big(A.all)} tests for all paths, because each if doubles the number.`,
      e: ['Branch coverage asks if each side of each `if` was used. Path coverage asks for each combination.', `So 100% branch coverage can miss a bug that appears only when two certain sides meet. With ${A.loops} independent functions of this kind, all paths would already be ${big(A.all * A.loops)} tests. Take the combinations that belong together, and keep functions small.`],
      v: table(['if-statements', 'Tests for branches', 'Tests for paths'], [1, 2, 3, A.n].filter((x, i, l) => l.indexOf(x) === i).sort((x, y) => x - y).map((x) => [String(x), '2', big(2 ** x)])),
      k: k ? check(`${B.loops} functions each have ${B.n} independent if-statements. How many tests cover all paths of each function?`, big(B.all * B.loops), [big(2 * B.loops), big(B.n * 2 * B.loops), big(B.all + B.loops)], `2 to the power of ${B.n} is ${B.all}, times ${B.loops} functions.`)
        : check(`${B.loops} functions each have ${B.n} independent if-statements in a row. How many tests reach every branch at least once?`, big(2 * B.loops), [big(B.all * B.loops), big(B.n * 2 * B.loops), big(B.loops)], 'Two for each function: everything true, and everything false.'),
      c: `from itertools import product\n\nprint(len(list(product([True, False], repeat=${A.n}))), "paths")`, o: `${A.all} paths`,
    };
  }),
  P('lock-after', 'hard', (r) => {
    const run = (seq, max) => { let bad = 0; const log = []; for (const s of seq) { if (bad >= max) { log.push([s, 'locked']); continue; } if (s === 'right') bad = 0; else bad++; log.push([s, bad >= max ? 'locked' : `${max - bad} left`]); } return { log, locked: bad >= max, left: max - bad, at: log.findIndex((x) => x[1] === 'locked') + 1 }; };
    const make = () => { const max = r.int(3, 5), seq = Array.from({ length: r.int(6, 10) }, () => (r.int(1, 10) <= 7 ? 'wrong' : 'right')); return { max, seq, ...run(seq, max), total: seq.filter((s) => s === 'wrong').length }; }, A = make(), B = make(); need(A.seq.includes('right') && B.seq.includes('right') && A.total >= A.max && B.total >= B.max);
    const ans = (m) => (m.locked ? `Locked at attempt ${m.at}` : `Open, ${m.left} wrong attempts left`), first = (m) => { let n = 0; return m.seq.findIndex((s) => s === 'wrong' && ++n === m.max) + 1; };
    return {
      q: `An account is locked after ${A.max} wrong passwords in a row. A right one starts the count again. The attempts are: ${A.seq.join(', ')}. What should the test expect at the end?`,
      a: `${ans(A)}. ${A.locked ? 'After that, even the right password does not help.' : 'There were enough wrong ones, but never that many in a row.'}`.replace('1 wrong attempts', '1 wrong attempt'),
      e: ['Draw the states and the arrows between them. Then test each arrow at least once, also those that must not exist.', 'The two classic mistakes: the counter is not set back after a right password, and a locked account can still be opened.'],
      v: steps(A.log.map(([s, st], i) => [`${i + 1}. ${s}`, st === 'locked' ? 'locked' : 'open', st])),
      k: check(`Locked after ${B.max} wrong in a row, and a right one resets. Attempts: ${B.seq.join(', ')}. What is the state at the end?`, ans(B).replace('1 wrong attempts', '1 wrong attempt'), [`Locked at attempt ${first(B)}`, B.locked ? `Locked at attempt ${Math.min(B.seq.length, B.at + 1)}` : `Locked at attempt ${B.seq.length}`, B.locked ? `Open, ${B.max - 1} wrong attempts left` : `Open, ${B.left === B.max ? B.max - 1 : B.max} wrong attempts left`].map((s) => s.replace('1 wrong attempts', '1 wrong attempt')), 'Count only the wrong ones since the last right one.'),
      c: `attempts = "${A.seq.map((s) => s[0]).join('')}"      # w = wrong, r = right\nbad = 0\nfor a in attempts:\n    if bad >= ${A.max}:\n        break\n    bad = 0 if a == "r" else bad + 1\nprint("locked" if bad >= ${A.max} else f"open, {${A.max} - bad} left")`, o: A.locked ? 'locked' : `open, ${A.left} left`,
    };
  }),
];
