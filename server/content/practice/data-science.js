import { P, table, cells, flow, bars, tree, plot, check, need, fix, short, big, sum, list } from './kit.js';

const pc = (x, d = 0) => `${fix(100 * x, d)}%`, mean = (l) => sum(l) / l.length, mid = (l) => [...l].sort((a, b) => a - b)[(l.length - 1) / 2];

export default [
  P('mean-or-median', 'medium', (r) => {
    const make = () => [...r.ints(4, 20, 60), r.int(20, 80) * 10], A = r.some(make(), 5), B = r.some(make(), 5), k = r.int(0, 1), top = Math.max(...A);
    need(mean(B) !== mid(B));
    return {
      q: `Salaries are ${A.join(', ')} thousand. Does the mean or the median describe a typical one better?`,
      a: `The median, ${mid(A)}. The mean is ${short(mean(A), 1)}, because the single value ${top} pulls it up.`,
      e: ['The median is the middle value after sorting. One extreme value cannot move it far.', 'If the mean is well above the median, the data has a long tail of high values.'],
      v: cells([['sorted', [...A].sort((a, b) => a - b), [2]]], 'The middle value is the median.'),
      k: check(`What is the ${k ? 'median' : 'mean'} of ${B.join(', ')}?`, k ? mid(B) : short(mean(B), 1), [k ? short(mean(B), 1) : mid(B), B[2], short(sum(B) / 4, 1)], k ? `Sorted: ${[...B].sort((a, b) => a - b).join(', ')}. The third one is in the middle.` : `The sum is ${sum(B)}, divided by 5.`),
      c: `from statistics import mean, median\npay = ${list(A)}\nprint(f"{mean(pay):.1f}", median(pay))`, o: `${fix(mean(A), 1)} ${mid(A)}`,
    };
  }),
  P('z-score', 'medium', (r) => {
    const make = () => ({ m: r.int(20, 90), s: r.pick([2, 4, 5, 8, 10]), z: r.pick([-3, -2.5, -2, -1.5, -1, 1, 1.5, 2, 2.5, 3]) }), A = make(), B = make(), x = (o) => o.m + o.s * o.z;
    return {
      q: `The average score is ${A.m} with a standard deviation of ${A.s}. How unusual is ${x(A)}?`,
      a: `Its z-score is ${A.z}: it is ${Math.abs(A.z)} standard ${Math.abs(A.z) === 1 ? 'deviation' : 'deviations'} ${A.z > 0 ? 'above' : 'below'} the average. Subtract the mean and divide by the standard deviation.`,
      e: ['Z-scores let you compare things with different units, such as height and weight.', 'In a bell-shaped distribution, only about 5% of values are more than 2 away from the average.'],
      v: flow([[`${x(A)}`, 'value'], [`- ${A.m}`, `${x(A) - A.m}`], [`÷ ${A.s}`, `z = ${A.z}`]]),
      k: check(`Mean ${B.m}, standard deviation ${B.s}. What is the z-score of ${x(B)}?`, B.z, [-B.z, x(B) - B.m, short(x(B) / B.m)], `(${x(B)} - ${B.m}) / ${B.s} = ${B.z}.`),
      c: `value, mean, sd = ${x(A)}, ${A.m}, ${A.s}\nprint((value - mean) / sd)`, o: Number.isInteger(A.z) ? `${A.z}.0` : `${A.z}`,
    };
  }),
  P('two-events', 'medium', (r) => {
    const [a, b] = r.ints(2, 1, 9).map((n) => n * 10), [c, d] = r.ints(2, 1, 19).map((n) => n * 5), kind = r.int(0, 2), both = c * d / 1e4, none = (100 - c) * (100 - d) / 1e4;
    const [ask, right, why] = [['both happen', both, `${c / 100} × ${d / 100}.`], ['neither happens', none, `${(100 - c) / 100} × ${(100 - d) / 100}.`], ['at least one happens', 1 - none, `1 minus the chance that neither happens, ${pc(none, 1)}.`]][kind];
    return {
      q: `Rain has a ${a}% chance and a late bus ${b}%, with no link between them. What is the chance of both?`,
      a: `${short(a * b / 100)}%. For independent events, multiply the chances: ${a / 100} × ${b / 100}.`,
      e: ['Independent means that one tells you nothing about the other. In real life rain often makes buses late, and then this is wrong.', 'For "at least one", it is easier to work out "none" and subtract from 1.'],
      v: tree([`Rain ${a}%`, [`and late bus ${b}%: ${short(a * b / 100)}%`, `and bus on time ${100 - b}%: ${short(a * (100 - b) / 100)}%`]]),
      k: check(`Two independent events have chances of ${c}% and ${d}%. What is the chance that ${ask}?`, pc(right, 1), [pc([1 - none, both, both][kind], 1), pc(Math.min(0.999, (c + d) / 100), 1), pc(none, 1)], why),
      c: `print(f"{${a / 100} * ${b / 100}:.1%}")`, o: pc(a * b / 1e4, 1),
    };
  }),
  P('expected-value', 'medium', (r) => {
    const make = () => ({ p: r.int(1, 9) * 10, w: r.int(2, 40) * 10, c: r.int(1, 30) * 5 }), f = (m) => m.p * m.w / 100 - m.c, A = make(), B = make();
    return {
      q: `An offer costs ${A.c} to send and earns ${A.w} with a ${A.p}% chance. Is it worth it?`,
      a: `${f(A) > 0 ? 'Yes' : f(A) < 0 ? 'No' : 'It breaks even'}. On average it brings ${short(A.p * A.w / 100)} and costs ${A.c}, so the expected result is ${short(f(A))}.`,
      e: ['The expected value is the average over many tries. A single try can go either way.', 'If a loss could ruin you, the average alone is not enough. Look at the worst case too.'],
      v: table(['Outcome', 'Chance', 'Result'], [['Sale', `${A.p}%`, A.w - A.c], ['No sale', `${100 - A.p}%`, -A.c]]),
      k: check(`An action costs ${B.c} and earns ${B.w} with a ${B.p}% chance. What is the expected result?`, short(f(B)), [short(B.p * B.w / 100), short(-f(B)), B.w - B.c], `${B.p / 100} × ${B.w} - ${B.c} = ${short(f(B))}.`),
      c: `chance, earns, costs = ${A.p}, ${A.w}, ${A.c}\nprint(chance * earns // 100 - costs)`, o: String(Math.floor(A.p * A.w / 100) - A.c),
    };
  }),
  P('bell-range', 'medium', (r) => {
    const make = () => ({ m: r.int(20, 200), s: r.int(2, 15) }), A = make(), B = make(), k = r.int(1, 2), share = ['', '68%', '95%'][k], at = (o, n) => `${o.m - n * o.s} to ${o.m + n * o.s}`;
    return {
      q: `Test scores are bell-shaped with mean ${A.m} and standard deviation ${A.s}. Where do about 95% of them fall?`,
      a: `Between ${A.m - 2 * A.s} and ${A.m + 2 * A.s}: two standard deviations on each side of the mean.`,
      e: ['About 68% are within one standard deviation, 95% within two, and 99.7% within three.', 'The rule is only for bell-shaped data. Incomes and waiting times do not follow it.'],
      v: bars([['within 1', 68], ['within 2', 95], ['within 3', 99.7]], '%', 'Share of values within 1, 2 and 3 standard deviations.'),
      k: check(`Bell-shaped data has mean ${B.m} and standard deviation ${B.s}. Which range holds about ${share} of it?`, at(B, k), [at(B, 3 - k), at(B, 3)], `${share} is within ${k === 1 ? 'one standard deviation' : 'two standard deviations'}: ${B.m} ± ${k * B.s}.`),
      c: `mean, sd = ${A.m}, ${A.s}\nprint(mean - 2 * sd, mean + 2 * sd)`, o: `${A.m - 2 * A.s} ${A.m + 2 * A.s}`,
    };
  }),
  P('bayes-test', 'hard', (r) => {
    const make = () => ({ p: r.int(1, 10), s: r.int(16, 19) * 5, f: r.int(2, 12) }), f = (m) => { const ill = m.p * m.s, well = (100 - m.p) * m.f; return { ill, well, share: ill / (ill + well) }; }, A = make(), B = make(), a = f(A), b = f(B);
    return {
      q: `${A.p}% of people are ill. A test finds ${A.s}% of them, but also flags ${A.f}% of healthy people. You test positive. How likely are you ill?`,
      a: `About ${pc(a.share)}. Of 10,000 people, ${big(a.ill)} are ill and flagged, but ${big(a.well)} healthy people are flagged too.`,
      e: ['When something is rare, even a small error rate on the large healthy group gives many false alarms.', 'A second, independent test raises the chance a lot. That is why doctors repeat it.'],
      v: tree(['10,000 people', [[`${A.p * 100} ill`, [`${a.ill} flagged`]], [`${big((100 - A.p) * 100)} healthy`, [`${a.well} flagged`]]]]),
      k: check(`${B.p}% have a disease. The test finds ${B.s}% of them and wrongly flags ${B.f}% of the others. What share of positive tests are real?`, pc(b.share), [`${B.s}%`, `${100 - B.f}%`, `${B.p}%`], `Of 10,000 people: ${big(b.ill)} real and ${big(b.well)} false. ${big(b.ill)} / ${big(b.ill + b.well)} = ${pc(b.share)}.`),
      c: `ill = ${A.p / 100} * ${A.s / 100}\nhealthy = ${(100 - A.p) / 100} * ${A.f / 100}\nprint(f"{ill / (ill + healthy):.0%}")`, o: pc(a.share),
    };
  }),
  P('error-shrinks', 'hard', (r) => {
    const make = () => { const k = r.int(2, 5), e = r.int(1, 6); return { k, e, n: r.int(2, 30) * 50, from: e * k }; }, A = make(), B = make();
    return {
      q: `A survey of ${A.n} people has an error of ±${A.from} points. How many people do you need for ±${A.e}?`,
      a: `${big(A.n * A.k * A.k)}. The error shrinks with the square root of the sample, so ${A.k} times less error needs ${A.k * A.k} times more people.`,
      e: ['The first answers teach you the most. After that, each extra bit of precision gets more expensive.', 'More people do not fix a biased sample. They only make you more sure of a wrong answer.'],
      v: plot('people asked (1 to 5 times as many)', 'error', [['error', [1, 2, 3, 4, 5].map((n) => Number((A.from / Math.sqrt(n)).toFixed(2)))]]),
      k: check(`With ${big(B.n)} people the error is ±${B.from}. How many are needed for ±${B.e}?`, big(B.n * B.k * B.k), [big(B.n * B.k), big(B.n * B.k * B.k * 2), big(B.n * (B.k + 1))], `${B.k} times less error needs ${B.k}² = ${B.k * B.k} times more people.`),
      c: `people, error, goal = ${A.n}, ${A.from}, ${A.e}\nprint(people * (error // goal) ** 2)`, o: String(A.n * A.k * A.k),
    };
  }),
  P('confidence-range', 'hard', (r) => {
    const make = () => { const q = r.pick([5, 10, 20]), se = r.int(1, 5); return { m: r.int(30, 200), q, n: q * q, sd: se * q, se }; }, A = make(), B = make(), at = (m, d) => `${m - d} to ${m + d}`;
    return {
      q: `${A.n} orders average ${A.m} with a standard deviation of ${A.sd}. What is the 95% confidence interval?`,
      a: `About ${at(A.m, 2 * A.se)}. The standard error is ${A.sd} / √${A.n} = ${A.se}. Go two of them to each side.`,
      e: ['It describes the average, not single orders. Single orders spread much wider.', '"95%" means that if you repeated this many times, about 95% of the intervals would contain the true average.'],
      v: flow([['Spread', `sd ${A.sd}`], [`÷ √${A.n}`, `error ${A.se}`], ['± 2 errors', at(A.m, 2 * A.se)]]),
      k: check(`${B.n} values have mean ${B.m} and standard deviation ${B.sd}. What is the 95% confidence interval for the mean, using 2 standard errors?`, at(B.m, 2 * B.se), [at(B.m, 2 * B.sd), at(B.m, B.se), at(B.m, 3 * B.se)], `Standard error: ${B.sd} / ${B.q} = ${B.se}. Then ${B.m} ± ${2 * B.se}.`),
      c: `import math\nmean, sd, n = ${A.m}, ${A.sd}, ${A.n}\nerror = sd / math.sqrt(n)\nprint(mean - 2 * error, mean + 2 * error)`, o: `${A.m - 2 * A.se}.0 ${A.m + 2 * A.se}.0`,
    };
  }),
  P('false-alarms', 'hard', (r) => {
    const n = r.int(3, 40), l = r.pick([1, 2, 5, 10]), a = r.pick([1, 2, 3, 5, 10]), m = r.int(2, 60), f = (x, k) => 1 - (1 - x / 100) ** k;
    return {
      q: `You check ${n} metrics at the ${l}% level and nothing has really changed. How likely is at least one false alarm?`,
      a: `${pc(f(l, n))}. Each test stays quiet ${100 - l}% of the time, and all ${n} must stay quiet: 1 - ${short(1 - l / 100)} to the power ${n}.`,
      e: ['So pick one main metric before the test starts.', 'If you need many, use a stricter limit. The Bonferroni rule divides the level by the number of tests.'],
      v: plot('tests', 'chance of a false alarm', [['at least one', [1, 5, 10, 20, 40].map((k) => Number(f(l, k).toFixed(2)))]], 'Points at 1, 5, 10, 20 and 40 tests.'),
      k: check(`${m} independent tests run at the ${a}% level with no real effect. What is the chance of at least one false alarm?`, pc(f(a, m)), [`${a}%`, pc((1 - a / 100) ** m), pc(f(a, m + 6))], `1 - ${short(1 - a / 100)} to the power ${m}.`),
      c: `print(f"{1 - ${short(1 - l / 100)} ** ${n}:.0%}")`, o: pc(f(l, n)),
    };
  }),
  P('ab-lift', 'hard', (r) => {
    const make = () => { const n = r.int(1, 10) * 1000, a = r.int(20, 90), b = a + r.int(1, 25); return { n, a: a * n / 1000, b: b * n / 1000, ra: a / 10, rb: b / 10 }; }, A = make(), B = make(), k = r.int(0, 1), lift = (m) => `${short(100 * (m.rb - m.ra) / m.ra, 1)}%`, pts = (m) => `${short(m.rb - m.ra, 1)} points`;
    return {
      q: `Group A: ${A.a} of ${big(A.n)} people buy. Group B: ${A.b} of ${big(A.n)}. How much better is B?`,
      a: `Sales go from ${A.ra}% to ${A.rb}%. That is ${pts(A)} more, or a relative lift of ${lift(A)}.`,
      e: ['Always say which one you mean. "Up 20%" sounds very different from "up 1 point", and both can be true.', 'Then check whether the difference could be chance, with a significance test or a confidence interval.'],
      v: bars([['A', A.ra], ['B', A.rb]], '%'),
      k: check(`Out of ${big(B.n)} people in each group, ${B.a} buy in A and ${B.b} in B. What is the ${k ? 'relative lift' : 'difference in percentage points'}?`, k ? lift(B) : pts(B), [k ? pts(B) : lift(B), k ? `${short(100 * (B.rb - B.ra) / B.rb, 1)}%` : `${B.b - B.a} points`, k ? `${short(B.rb, 1)}%` : `${short(B.rb, 1)} points`], k ? `(${B.rb} - ${B.ra}) / ${B.ra}.` : `${B.rb}% - ${B.ra}%.`),
      c: `a, b, n = ${A.a}, ${A.b}, ${A.n}\nprint(f"{(b - a) / a:.1%}")`, o: `${fix(100 * (A.b - A.a) / A.a, 1)}%`,
    };
  }),
];
