import { P, table, flow, bars, steps, plot, check, need, fix, short, big, sum, list, quoted, and } from './kit.js';

const pc = (x, d = 1) => `${fix(100 * x, d)}%`;
const CASES = ['refund', 'address', 'cancel', 'status', 'invoice', 'login', 'coupon', 'warranty', 'repair', 'gift card', 'opening hours', 'postage'];
const GROUPS = ['English', 'Hindi', 'Tamil', 'German', 'Spanish', 'phone', 'laptop', 'new users', 'old users'];

export default [
  P('better-worse', 'medium', (r) => {
    const make = () => { const c = r.some(CASES, 6), a = c.map(() => r.int(0, 2) > 0), b = c.map((_, i) => (r.int(0, 2) ? a[i] : !a[i])); const up = c.filter((_, i) => b[i] && !a[i]), down = c.filter((_, i) => a[i] && !b[i]); need(up.length && down.length && up.length + down.length < 5); return { c, a, b, up, down }; }, A = make(), B = make(), t = (m, l) => m.c.filter((_, i) => l[i]).join(', ');
    return {
      q: `Of six cases, the old version gets these right: ${t(A, A.a)}. The new one: ${t(A, A.b)}. What got better, and what got worse?`,
      a: `Better: ${and(A.up)}. Worse: ${and(A.down)}. The score goes from ${sum(A.a.map(Number))} to ${sum(A.b.map(Number))} of 6.`,
      e: ['Never look at the score alone. Two versions with the same score can fail in quite different cases.', 'Read the ones that got worse first. If one of them is about money or safety, the change must wait.'],
      v: table(['Case', 'Old', 'New'], A.c.map((x, i) => [x, A.a[i] ? 'right' : 'wrong', A.b[i] ? 'right' : 'wrong']), A.c.flatMap((_, i) => (A.a[i] !== A.b[i] ? [i] : []))),
      k: check(`Right before: ${t(B, B.a)}. Right now: ${t(B, B.b)}. What got worse?`, and(B.down), [and(B.up), and([...B.down, ...B.up]), 'nothing', and(B.c.filter((_, i) => !B.b[i]))], 'It was right before and is missing now.'),
      c: `old = set(${quoted(A.c.filter((_, i) => A.a[i]))})\nnew = set(${quoted(A.c.filter((_, i) => A.b[i]))})\nprint(sorted(new - old), sorted(old - new))`, o: `${quoted([...A.up].sort())} ${quoted([...A.down].sort())}`,
    };
  }),
  P('group-average', 'medium', (r) => {
    const make = () => { const g = r.some(GROUPS, 2), n = [r.int(5, 19) * 50, r.int(1, 8) * 25], p = [r.int(80, 97), r.int(35, 75)], w = (n[0] * p[0] + n[1] * p[1]) / sum(n); return { g, n, p, w }; }, A = make(), B = make();
    return {
      q: `${A.g[0]}: ${A.n[0]} questions, ${A.p[0]}% passed. ${A.g[1]}: ${A.n[1]} questions, ${A.p[1]}% passed. What is the score of all together?`,
      a: `${fix(A.w, 1)}%. The larger group counts more. It hides that ${A.g[1]} only reaches ${A.p[1]}%.`,
      e: [`The plain average of the two would be ${short((A.p[0] + A.p[1]) / 2, 1)}%. That is only right if both groups are equally large.`, 'So always show the groups next to the total. If the mix of the groups changes, the total changes too, although nothing got better or worse.'],
      v: bars([[A.g[0], A.p[0]], [A.g[1], A.p[1]], ['all', Number(fix(A.w, 1))]], '%'),
      k: check(`${B.g[0]}: ${B.n[0]} questions, ${B.p[0]}%. ${B.g[1]}: ${B.n[1]} questions, ${B.p[1]}%. What is the total score?`, `${fix(B.w, 1)}%`, [`${fix((B.p[0] + B.p[1]) / 2, 1)}%`, `${fix((B.n[1] * B.p[0] + B.n[0] * B.p[1]) / sum(B.n), 1)}%`, `${fix(B.p[0], 1)}%`], `(${B.n[0]} × ${B.p[0]} + ${B.n[1]} × ${B.p[1]}) ÷ ${sum(B.n)}.`),
      c: `groups = [(${A.n[0]}, ${A.p[0]}), (${A.n[1]}, ${A.p[1]})]\ntotal = sum(n * p for n, p in groups) / sum(n for n, p in groups)\nprint(f"{total:.1f}%")`, o: `${fix(A.w, 1)}%`,
    };
  }),
  P('slow-ones', 'medium', (r) => {
    const make = () => { const t = [...Array.from({ length: 17 }, () => r.int(8, 40) / 10), ...Array.from({ length: 3 }, () => r.int(50, 200) / 10)].sort((a, b) => a - b); need(new Set(t.slice(-4)).size === 4); return { t, p: t[18], h: t[9], avg: sum(t) / 20 }; }, A = make(), B = make(), end = (m) => m.t.slice(-4).map((x) => short(x, 1)).join(', ');
    return {
      q: `20 answers, sorted by time. The last four took ${end(A)} s. Below which time are 95% of them?`,
      a: `${short(A.p, 1)} s. 95% of 20 is 19, so take the 19th value.`,
      e: [`The average is ${fix(A.avg, 1)} s and half of the answers are done after ${short(A.h, 1)} s. Both hide the slow ones.`, 'This value is called p95. Watch it over time, because users remember the slow answers.'],
      v: bars([['half (p50)', A.h], ['average', Number(fix(A.avg, 1))], ['p95', A.p], ['slowest', A.t[19]]], ' s'),
      k: check(`20 times, sorted. The last four: ${end(B)} s. What is the p95?`, `${short(B.p, 1)} s`, [`${short(B.t[19], 1)} s`, `${short(B.t[17], 1)} s`, `${short(B.t[16], 1)} s`], 'It is the 19th of 20, so the second from the end.'),
      c: `import math\ntimes = ${list(A.t.map((x) => short(x, 1)))}\nprint(sorted(times)[math.ceil(0.95 * len(times)) - 1])`, o: Number.isInteger(A.p) ? short(A.p, 1) : short(A.p, 1),
    };
  }),
  P('solved-cost', 'medium', (r) => {
    const make = () => { const m = [r.int(2, 8), r.int(9, 30)], s = [r.int(20, 70), r.int(60, 95)], h = r.int(5, 40) * 10, c = m.map((x, i) => x + (1 - s[i] / 100) * h); need(Math.abs(c[0] - c[1]) > 1); return { m, s, h, c, best: c[0] < c[1] ? 0 : 1 }; }, A = make(), B = make(), N = ['small', 'large'];
    return {
      q: `A small model costs ${A.m[0]} cents per case and solves ${A.s[0]}%. A large one costs ${A.m[1]} cents and solves ${A.s[1]}%. Each unsolved case goes to a person for ${A.h} cents. Which is cheaper?`,
      a: `The ${N[A.best]} one: ${fix(A.c[A.best], 1)} cents per case and not ${fix(A.c[1 - A.best], 1)}. Add the cost of the people.`,
      e: ['The price of the model is often the smallest part. What remains unsolved is expensive.', 'Also count the anger of users who had to ask twice. It is hard to put into cents, but it is real.'],
      v: table(['Model', 'Model cost', 'People', 'Total'], N.map((x, i) => [x, `${A.m[i]}`, fix(A.c[i] - A.m[i], 1), fix(A.c[i], 1)]), [A.best]),
      k: check(`Model cost ${B.m[1]} cents, solves ${B.s[1]}%. An unsolved case costs ${B.h} cents more. What does a case cost on average?`, `${fix(B.c[1], 1)} cents`, [`${fix(B.m[1] + B.h, 1)} cents`, `${fix(B.m[1] + B.s[1] / 100 * B.h, 1)} cents`, `${fix(B.m[1] / (B.s[1] / 100), 1)} cents`], `${B.m[1]} + ${short(1 - B.s[1] / 100)} × ${B.h}.`),
      c: `for name, cost, solved in [('small', ${A.m[0]}, ${short(A.s[0] / 100)}), ('large', ${A.m[1]}, ${short(A.s[1] / 100)})]:\n    print(name, f"{cost + (1 - solved) * ${A.h}:.1f}")`, o: `small ${fix(A.c[0], 1)}\nlarge ${fix(A.c[1], 1)}`,
    };
  }),
  P('judge-check', 'medium', (r) => {
    const make = () => { const bad = r.int(8, 40), good = 100 - bad, f = r.int(2, bad - 1), w = r.int(1, Math.min(20, good - 1)); return { bad, good, f, w, agree: f + good - w }; }, A = make(), B = make();
    return {
      q: `An expert marks 100 answers: ${A.good} good, ${A.bad} bad. The judge finds ${A.f} of the bad ones and calls ${A.w} good ones bad. How often do they agree, and how many bad ones does it find?`,
      a: `They agree in ${A.agree}%, and it finds ${pc(A.f / A.bad, 0)} of the bad ones.`,
      e: [`A judge that always says "good" would agree in ${A.good}%. So agreement alone proves little.`, 'Look at both: the share of the bad ones that it finds, and the share of the good ones that it leaves alone.'],
      v: table(['', 'Judge: good', 'Judge: bad'], [[`Expert: good (${A.good})`, String(A.good - A.w), String(A.w)], [`Expert: bad (${A.bad})`, String(A.bad - A.f), String(A.f)]], [1]),
      k: check(`${B.good} good and ${B.bad} bad answers. The judge finds ${B.f} bad ones and calls ${B.w} good ones bad. In how many of the 100 does it agree with the expert?`, B.agree, [B.f + B.good, 100 - B.f, B.good - B.w, 100 - B.w], `${B.f} bad ones and ${B.good} - ${B.w} good ones.`),
      c: `good, bad, found, wrong = ${A.good}, ${A.bad}, ${A.f}, ${A.w}\nprint(found + good - wrong, f"{found / bad:.0%}", f"{(good - wrong) / good:.0%}")`, o: `${A.agree} ${pc(A.f / A.bad, 0)} ${pc((A.good - A.w) / A.good, 0)}`,
    };
  }),
  P('beyond-luck', 'hard', (r) => {
    const make = () => { const a = r.int(20, 80), d = r.int(2, 14), b = r.int(2, 14), c = 100 - a - d - b; need(c >= 3); const po = (a + c) / 100, e1 = a + b, e2 = a + d, pe = (e1 * e2 + (100 - e1) * (100 - e2)) / 1e4; return { a, b, d, c, po, pe, k: (po - pe) / (1 - pe) }; }, A = make(), B = make();
    need(B.k > 0.05 && A.k > 0.05);
    return {
      q: `Two people judge 100 answers. Both say good: ${A.a}. Both say bad: ${A.c}. They differ in ${A.b + A.d} (${A.b} and ${A.d}). How much better than luck do they agree?`,
      a: `Kappa is ${fix(A.k)}. They agree in ${pc(A.po, 0)}, but luck alone would give ${pc(A.pe)}.`,
      e: ['Kappa is 1 for perfect agreement and 0 for no better than luck. Many teams want at least 0.6 to 0.8.', 'If two people reach only a low value, the rule is unclear. Repair the rule before you train a judge with it.'],
      v: flow([['Agree', pc(A.po, 0)], ['By luck', pc(A.pe)], ['Above luck', pc(A.po - A.pe)], ['Of what is possible', `${pc(1 - A.pe)}: ${fix(A.k)}`]]),
      k: check(`Two judges agree in ${pc(B.po, 0)} of the cases. By luck it would be ${pc(B.pe)}. What is kappa?`, fix(B.k), [fix(B.po), fix(B.po - B.pe), fix(B.pe)], `(${short(B.po)} - ${short(B.pe, 3)}) ÷ (1 - ${short(B.pe, 3)}).`),
      c: `both_good, both_bad, x, y = ${A.a}, ${A.c}, ${A.b}, ${A.d}\nagree = (both_good + both_bad) / 100\ngood1, good2 = (both_good + x) / 100, (both_good + y) / 100\nluck = good1 * good2 + (1 - good1) * (1 - good2)\nprint(f"{(agree - luck) / (1 - luck):.2f}")`, o: fix(A.k),
    };
  }),
  P('margin', 'hard', (r) => {
    const m = (p, n) => 1.96 * Math.sqrt(p * (1 - p) / n), make = () => { const n = r.pick([50, 100, 150, 200, 300, 400, 500, 800, 1000]), p = r.int(55, 95) / 100; need(Number.isInteger(Math.round(100 * p) * n / 100)); return { n, p, m: m(p, n) }; }, A = make(), B = make();
    return {
      q: `A version passes ${pc(A.p, 0)} of ${A.n} cases. In which range is the true value, with 95% certainty?`,
      a: `About ${pc(A.p - A.m)} to ${pc(Math.min(1, A.p + A.m))}. The margin is ${fix(100 * A.m, 1)} points.`,
      e: [`With four times as many cases (${big(4 * A.n)}), the margin is half as large.`, 'So do not celebrate a gain that is smaller than the margin. When both versions run on the same cases, compare case by case. That shows differences sooner.'],
      v: bars([A.n, A.n * 4, A.n * 16].map((n) => [`${big(n)} cases`, Number(fix(100 * m(A.p, n), 1))]), ' points'),
      k: check(`${pc(B.p, 0)} of ${B.n} cases pass. How large is the margin (95%)?`, `±${fix(100 * B.m, 1)} points`, [`±${fix(200 * B.m, 1)} points`, `±${fix(100 * B.m / 3, 1)} points`, `±${fix(50 * B.m, 1)} points`], `1.96 × √(${short(B.p)} × ${short(1 - B.p)} ÷ ${B.n}).`),
      c: `import math\np, n = ${short(A.p)}, ${A.n}\nm = 1.96 * math.sqrt(p * (1 - p) / n)\nprint(f"{100 * m:.1f}")`, o: fix(100 * A.m, 1),
    };
  }),
  P('true-share', 'hard', (r) => {
    const make = () => { const t = r.int(2, 30) / 100, f = r.int(60, 95) / 100, w = r.int(1, 12) / 100, m = Math.round(1000 * (t * f + (1 - t) * w)) / 1000; return { f, w, m, x: (m - w) / (f - w) }; }, A = make(), B = make(); need(A.x > 0 && B.x > 0);
    return {
      q: `A judge calls ${pc(A.m)} of all answers bad. It finds ${pc(A.f, 0)} of the bad ones and calls ${pc(A.w, 0)} of the good ones bad. How many are really bad?`,
      a: `About ${pc(A.x)}. Take away the false alarms and divide by what is left: (${short(100 * A.m, 1)} - ${short(100 * A.w)}) ÷ (${short(100 * A.f)} - ${short(100 * A.w)}).`,
      e: [`Even if nothing were bad, this judge would report ${pc(A.w, 0)}.`, 'You know the two numbers of the judge from comparing it with an expert. Measure them again when the app or the judge changes.'],
      v: bars([['reported', Number(short(100 * A.m, 1))], ['really', Number(short(100 * A.x, 1))]], '%'),
      k: check(`Reported: ${pc(B.m)} bad. The judge finds ${pc(B.f, 0)} of the bad ones and calls ${pc(B.w, 0)} of the good ones bad. What is the true share?`, pc(B.x), [pc(B.m), pc(B.m - B.w), pc(B.m * B.f), pc(B.m / B.f)], `(${short(B.m, 3)} - ${short(B.w)}) ÷ (${short(B.f)} - ${short(B.w)}).`),
      c: `reported, finds, alarm = ${short(A.m, 3)}, ${short(A.f)}, ${short(A.w)}\nprint(f"{(reported - alarm) / (finds - alarm):.1%}")`, o: pc(A.x),
    };
  }),
  P('how-many-read', 'hard', (r) => {
    const n = (p, c) => Math.ceil(Math.log(1 - c) / Math.log(1 - p)), [x, y] = r.ints(2, 2, 150).map((v) => v / 1000), cA = r.pick([0.9, 0.95, 0.99]), cB = r.pick([0.9, 0.95, 0.99]);
    return {
      q: `A mistake happens in ${short(100 * x, 1)}% of the conversations. How many random ones must you read to see it at least once with ${pc(cA, 0)} certainty?`,
      a: `${n(x, cA)}. The chance to miss it in all of them must fall below ${pc(1 - cA, 0)}.`,
      e: [`With only ${Math.round(n(x, cA) / 4)} conversations, you would miss it in about ${pc((1 - x) ** Math.round(n(x, cA) / 4), 0)} of the cases.`, 'A quick rule for 95%: divide 3 by the share. If you read 100 and find nothing, the share can still be up to 3%.'],
      v: plot('conversations read', 'chance to see the mistake', [[`${short(100 * x, 1)}%`, [25, 50, 100, 200, 400].map((k) => Number(short(1 - (1 - x) ** k)))]], 'Points at 25, 50, 100, 200 and 400.'),
      k: check(`A mistake happens in ${short(100 * y, 1)}% of the cases. How many random ones do you need to see it at least once with ${pc(cB, 0)} certainty?`, n(y, cB), [Math.round(1 / y), Math.round(cB / y), n(y, cB) * 2, Math.round(n(y, cB) / 3)], `${short(1 - y, 3)} to the power n must be at most ${short(1 - cB)}.`),
      c: `import math\nprint(math.ceil(math.log(${short(1 - cA)}) / math.log(1 - ${short(x, 3)})))`, o: String(n(x, cA)),
    };
  }),
  P('win-or-luck', 'hard', (r) => {
    const comb = (n, k) => { let c = 1; for (let i = 0; i < k; i++) c = c * (n - i) / (i + 1); return Math.round(c); };
    const pv = (a, b) => { const n = a + b; let s = 0; for (let k = Math.max(a, b); k <= n; k++) s += comb(n, k); return Math.min(1, 2 * s / 2 ** n); };
    const make = () => { const b = r.int(6, 26), a = r.int(0, b - 1), same = r.int(8, 40) * 5; return { a, b, n: a + b + same, p: pv(a, b) }; }, A = make(), B = make(); need(Math.abs(A.p - 0.05) > 0.004 && Math.abs(B.p - 0.05) > 0.004 && A.p > 0.0002 && B.p > 0.0002);
    const say = (p) => (p < 0.05 ? 'yes, luck is unlikely' : 'no, it can be luck');
    return {
      q: `Two versions run on the same ${A.n} cases. In ${A.b} only the new one is right, in ${A.a} only the old one. Is the new one really better?`,
      a: `${A.p < 0.05 ? 'Yes, very likely' : 'You cannot be sure'}. If both were equal, such a difference would come in ${pc(A.p, A.p < 0.01 ? 2 : 1)} of the tests.`,
      e: [`Only the ${A.a + A.b} cases where they differ count. With equal versions, each one is like throwing a coin.`, 'People often take 5% as the limit. If the result is above it, test more cases and do not simply choose what you like.'],
      v: table(['Cases', 'How many', 'Do they count?'], [['same result', String(A.n - A.a - A.b), 'no'], ['only new right', String(A.b), 'yes'], ['only old right', String(A.a), 'yes']], [1, 2]),
      k: check(`Same ${B.n} cases. Only new right: ${B.b}. Only old right: ${B.a}. Equal versions would show this in ${pc(B.p, B.p < 0.01 ? 2 : 1)} of the tests. Is it better (limit 5%)?`, say(B.p), [say(0.01), say(0.5), 'yes, because the new one won more often', 'no, because most cases are the same'], `${pc(B.p, B.p < 0.01 ? 2 : 1)} is ${B.p < 0.05 ? 'below' : 'above'} 5%.`),
      c: `from math import comb\nnew, old = ${A.b}, ${A.a}\nn = new + old\np = 2 * sum(comb(n, k) for k in range(max(new, old), n + 1)) / 2 ** n\nprint(f"{min(1, p):.4f}")`, o: fix(A.p, 4),
    };
  }),
];
