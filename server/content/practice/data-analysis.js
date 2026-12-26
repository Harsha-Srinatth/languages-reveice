import { P, table, cells, flow, bars, vs, check, need, fix, short, big, sum } from './kit.js';

const one = (name, expr) => `SELECT ${expr} AS ${name};`;
const COLS = [...'ABCDEFGHJKLMN'];

export default [
  P('percent-change', 'medium', (r) => {
    const make = () => ({ a: r.int(4, 60) * 50, b: r.int(4, 60) * 50 }), f = (m) => 100 * (m.b - m.a) / m.a, s = (x, d = 1) => `${x > 0 ? '+' : ''}${short(x, d)}%`, A = make(), B = make();
    need(A.a !== A.b && B.a !== B.b);
    return {
      q: `Sales went from ${big(A.a)} to ${big(A.b)}. What is the percentage change?`,
      a: `${s(f(A))}. Take the difference and divide it by the old value: ${A.b - A.a} / ${A.a}.`,
      e: ['Always divide by the starting value, never by the new one.', 'If the old value is 0, there is no percentage change. Show the plain difference instead.'],
      v: flow([['Difference', `${A.b - A.a}`], [`÷ ${A.a}`, 'the old value'], ['Change', s(f(A))]]),
      k: check(`A number goes from ${big(B.a)} to ${big(B.b)}. What is the change?`, s(f(B)), [s(100 * (B.b - B.a) / B.b), s(-f(B)), s(100 * B.b / B.a)], `(${big(B.b)} - ${big(B.a)}) / ${big(B.a)}.`),
      c: one('change', `ROUND(100.0 * (${A.b} - ${A.a}) / ${A.a}, 1)`), o: `change\n${fix(f(A), 1)}`,
    };
  }),
  P('funnel-step', 'medium', (r) => {
    const make = () => { const v = r.int(10, 80) * 100, c = Math.round(v * r.int(20, 60) / 100), b = Math.round(c * r.int(15, 80) / 100); return { v, c, b }; }, p = (x, y) => `${short(100 * x / y, 1)}%`, A = make(), B = make(), k = r.int(0, 1), first = A.c / A.v < A.b / A.c;
    return {
      q: `${big(A.v)} people visit, ${big(A.c)} add to the cart and ${big(A.b)} buy. Which step is weaker?`,
      a: `${first ? 'Adding to the cart' : 'Buying after the cart'}. ${p(A.c, A.v)} of visitors add something, and ${p(A.b, A.c)} of those buy. Overall ${p(A.b, A.v)} buy.`,
      e: ['Compare each step with the one before it, not with the start.', 'Then split the weak step by device, country or traffic source to find the reason.'],
      v: bars([['visit', A.v], ['cart', A.c], ['buy', A.b]], ''),
      k: check(`${big(B.v)} visit, ${big(B.c)} add to the cart, ${big(B.b)} buy. What is the ${k ? 'overall conversion rate' : 'conversion from cart to buying'}?`, k ? p(B.b, B.v) : p(B.b, B.c), [k ? p(B.b, B.c) : p(B.b, B.v), p(B.c, B.v)], k ? `${big(B.b)} / ${big(B.v)}.` : `${big(B.b)} / ${big(B.c)}.`),
      c: one('overall', `ROUND(100.0 * ${A.b} / ${A.v}, 1)`), o: `overall\n${fix(100 * A.b / A.v, 1)}`,
    };
  }),
  P('moving-mean', 'medium', (r) => {
    const make = () => Array.from({ length: 5 }, () => r.int(2, 40) * 3), f = (l, i) => sum(l.slice(i - 2, i + 1)) / 3, A = make(), B = make(), at = r.int(3, 5);
    return {
      q: `Daily orders are ${A.join(', ')}. What is the 3-day moving average on day 5?`,
      a: `${f(A, 4)}: the average of days 3, 4 and 5. Each day uses itself and the two days before.`,
      e: ['It smooths out noise, so you can see the direction.', 'It reacts late. For weekly patterns, use 7 days, so every weekday is included once.'],
      v: cells([['orders', A, [2, 3, 4]], ['average', ['', '', f(A, 2), f(A, 3), f(A, 4)]]]),
      k: check(`Orders are ${B.join(', ')}. What is the 3-day moving average on day ${at}?`, f(B, at - 1), [f(B, at === 3 ? 3 : at - 2), short(sum(B) / 5, 1), B[at - 1]], `(${B.slice(at - 3, at).join(' + ')}) / 3.`),
      c: `WITH daily(day, orders) AS (VALUES ${A.map((n, i) => `(${i + 1}, ${n})`).join(', ')})\nSELECT * FROM (\n  SELECT day, ROUND(AVG(orders) OVER (ORDER BY day ROWS 2 PRECEDING)) AS average FROM daily\n) d WHERE day = 5;`, o: `day | average\n5 | ${f(A, 4)}`,
    };
  }),
  P('weighted-average', 'medium', (r) => {
    const make = () => ({ n: r.int(1, 20) * 10, m: r.int(1, 20) * 10, a: r.int(2, 20) * 10, b: r.int(2, 20) * 10 }), f = (o) => (o.n * o.a + o.m * o.b) / (o.n + o.m), A = make(), B = make(), bad = (o) => o.n === o.m || o.a === o.b;
    need(!bad(A) && !bad(B));
    return {
      q: `Shop A sells ${A.n} items at ${A.a} on average, and shop B sells ${A.m} at ${A.b}. What is the average price overall?`,
      a: `${short(f(A), 1)}, not ${(A.a + A.b) / 2}. Averaging two averages is wrong when the groups have different sizes.`,
      e: [`Go back to the totals: (${A.n * A.a} + ${A.m * A.b}) / ${A.n + A.m}.`, 'The same mistake happens with conversion rates, ratings and pivot table totals.'],
      v: table(['Shop', 'Items', 'Average', 'Total'], [['A', A.n, A.a, big(A.n * A.a)], ['B', A.m, A.b, big(A.m * A.b)], ['Both', A.n + A.m, short(f(A), 1), big(A.n * A.a + A.m * A.b)]], [2]),
      k: check(`${B.n} orders average ${B.a} and ${B.m} orders average ${B.b}. What is the average of all orders?`, short(f(B), 1), [(B.a + B.b) / 2, short((B.n * B.b + B.m * B.a) / (B.n + B.m), 1), B.a + B.b], `(${big(B.n * B.a)} + ${big(B.m * B.b)}) / ${B.n + B.m}.`),
      c: one('average', `ROUND((${A.n} * ${A.a} + ${A.m} * ${A.b}) / ${A.n + A.m}.0, 1)`), o: `average\n${fix(f(A), 1)}`,
    };
  }),
  P('share-points', 'medium', (r) => {
    const make = () => { const t = r.int(4, 20) * 100, u = r.int(4, 20) * 100, p = r.int(5, 60), q = r.int(5, 60); need(p !== q); return { t, u, p, q, x: t * p / 100, y: u * q / 100 }; }, A = make(), B = make(), say = (o) => `${o.q > o.p ? 'up' : 'down'} ${Math.abs(o.q - o.p)} points`;
    return {
      q: `Phones made ${big(A.x)} of ${big(A.t)} last year and ${big(A.y)} of ${big(A.u)} this year. Did their share grow?`,
      a: `${A.q > A.p ? 'Yes' : 'No'}. The share went from ${A.p}% to ${A.q}%, ${say(A)}. Compare shares, not only the amounts.`,
      e: ['A product can sell more and still lose share, if the rest grew faster.', 'The gap between two percentages is in percentage points.'],
      v: bars([['last year', A.p], ['this year', A.q]], '%'),
      k: check(`A product made ${big(B.x)} of ${big(B.t)}, then ${big(B.y)} of ${big(B.u)}. What happened to its share?`, `It went ${say(B)}`, [`It went ${B.q > B.p ? 'down' : 'up'} ${Math.abs(B.q - B.p)} points`, `It went ${say(B)}`.replace(/\d+/, (n) => Number(n) + 7), 'It stayed the same'], `${B.p}% before, ${B.q}% after.`),
      c: one('before, ' + `ROUND(100.0 * ${A.y} / ${A.u}) AS after`, `ROUND(100.0 * ${A.x} / ${A.t})`), o: `before | after\n${A.p} | ${A.q}`,
    };
  }),
  P('cohort-kept', 'hard', (r) => {
    const make = () => { const n = r.int(2, 20) * 100, a = r.int(40, 75), b = r.int(20, a - 5); return { n, a, b, x: n * a / 100, y: n * b / 100 }; }, A = make(), B = make(), k = r.int(0, 1);
    return {
      q: `${big(A.n)} people joined in January. ${big(A.x)} came back in month 1 and ${big(A.y)} in month 2. What is the retention?`,
      a: `${A.a}% in month 1 and ${A.b}% in month 2. Always divide by the size of the group at the start, ${big(A.n)}.`,
      e: ['A cohort is a group that started at the same time. Comparing cohorts shows whether the product is getting better.', 'A healthy curve drops first and then becomes flat. A curve that keeps falling to zero is a warning.'],
      v: bars([['start', 100], ['month 1', A.a], ['month 2', A.b]], '%'),
      k: check(`A group of ${big(B.n)} has ${big(B.x)} active in month 1 and ${big(B.y)} in month 2. ${k ? 'What is month 2 retention?' : 'What share of the group is lost by month 2?'}`, `${k ? B.b : 100 - B.b}%`, [`${short(k ? 100 * B.b / B.a : 100 - 100 * B.b / B.a, 1)}%`, `${k ? B.a : 100 - B.a}%`, `${k ? 100 - B.b : B.b}%`], `${big(B.y)} of ${big(B.n)} are still active: ${B.b}%.`),
      c: one('month_1, ' + `ROUND(100.0 * ${A.y} / ${A.n}) AS month_2`, `ROUND(100.0 * ${A.x} / ${A.n})`), o: `month_1 | month_2\n${A.a} | ${A.b}`,
    };
  }),
  P('churn-value', 'hard', (r) => {
    const make = () => ({ c: r.pick([2, 2.5, 4, 5, 8, 10, 12.5, 20]), p: r.int(2, 60) * 5 }), A = make(), B = make(), life = (o) => 100 / o.c;
    return {
      q: `${A.c}% of customers leave each month and each pays ${A.p}. How long do they stay, and what is one worth?`,
      a: `About ${life(A)} months, so about ${big(A.p * life(A))}. Divide 1 by the monthly churn (1 / ${A.c / 100}), then multiply by the price.`,
      e: ['The total a customer brings is called the lifetime value. Compare it with what it costs to win a new customer.', 'It assumes churn stays the same. New customers usually leave faster than old ones, so check by cohort.'],
      v: flow([['Churn', `${A.c}% a month`], ['Lifetime', `${life(A)} months`], ['Value', big(A.p * life(A))]]),
      k: check(`Monthly churn is ${B.c}% and customers pay ${B.p} a month. What is the lifetime value?`, big(B.p * life(B)), [big(B.p * 12), big(B.p * B.c), big(B.p * life(B) / 2)], `${life(B)} months × ${B.p}.`),
      c: one('months', `ROUND(100 / ${A.c.toFixed(1)}, 1)`), o: `months\n${fix(life(A), 1)}`,
    };
  }),
  P('copied-formula', 'hard', (r) => {
    const make = () => { const c = r.int(3, 8), row = r.int(2, 12); return { c, row, dc: r.int(1, 4), dr: r.int(1, 9), k: r.int(0, 2) }; };
    const show = (o, c, w) => [`=$A${w}*${COLS[c]}$1`, `=$A$1*${COLS[c]}${w}`, `=${COLS[c - 1]}${w}+$B${w}`][o.k], A = make(), B = make(), cell = (c, w) => `${COLS[c]}${w}`, end = (o) => show(o, o.c + o.dc, o.row + o.dr);
    const m = (n, w) => `${n} ${n === 1 ? w : `${w}s`}`;
    return {
      q: `Cell ${cell(A.c, A.row)} holds ${show(A, A.c, A.row)}. You copy it to ${cell(A.c + A.dc, A.row + A.dr)}. What does it become?`,
      a: `${end(A)}. A part with $ in front stays fixed. The other parts move with the copy: ${m(A.dc, 'column')} right and ${m(A.dr, 'row')} down.`,
      e: ['$A1 fixes the column, A$1 fixes the row, and $A$1 fixes both.', 'Press F4 while editing a formula to switch between them.'],
      v: vs(['Fixed, with $', 'Stays the same when copied'], ['No $', `Column moves ${A.dc} right`, `Row moves ${A.dr} down`]),
      k: check(`Cell ${cell(B.c, B.row)} holds ${show(B, B.c, B.row)}. What is it after copying to ${cell(B.c + B.dc, B.row + B.dr)}?`, end(B), [show(B, B.c, B.row), show(B, B.c + B.dc, B.row), show(B, B.c, B.row + B.dr)], `Only parts without $ move: ${m(B.dc, 'column')} right and ${m(B.dr, 'row')} down.`),
    };
  }),
  P('up-then-down', 'hard', (r) => {
    const x = r.int(5, 60), z = r.int(5, 60), a = r.pick([-1, 1]) * r.int(1, 10) * 5, b = r.pick([-1, 1]) * r.int(1, 10) * 5, f = (p, q) => ((100 + p) * (100 + q)) / 100 - 100, s = (n) => `${n > 0 ? '+' : ''}${short(n)}%`;
    return {
      q: `Sales rise ${x}% and then fall ${z}%. Where do you end up?`,
      a: `At ${short(100 + f(x, -z))}% of the start, not ${100 + x - z}%. The fall is taken from the bigger number after the rise.`,
      e: [`Multiply the changes: ${short(1 + x / 100)} × ${short(1 - z / 100)} = ${short(1 + f(x, -z) / 100, 4)}.`, 'Never add percentages that follow each other. For a yearly rate, multiply the twelve months.'],
      v: bars([['start', 100], [`+${x}%`, 100 + x], [`-${z}%`, Number(short(100 + f(x, -z)))]], ''),
      k: check(`A price changes by ${s(a)} and then by ${s(b)}. What is the total change?`, s(f(a, b)), [s(a + b), s(2 * (a + b) - f(a, b)), s(f(a, b) + 5)], `${short(1 + a / 100)} × ${short(1 + b / 100)} = ${short(1 + f(a, b) / 100, 4)}.`),
      c: one('left_over', `ROUND(100 * ${fix(1 + x / 100)} * ${fix(1 - z / 100)}, 2)`), o: `left_over\n${fix(100 + f(x, -z))}`,
    };
  }),
  P('who-drove-it', 'hard', (r) => {
    const make = () => { const b = r.ints(3, 2, 30).map((n) => n * 10), d = [-r.int(5, 19) * 10, -r.int(1, 4) * 5, r.int(1, 4) * 5]; const l = b.map((n, i) => [200 + n, 200 + n + d[i]]); return { l, d, t: sum(d) }; }, A = make(), B = make(), R = r.some(['North', 'South', 'East', 'West'], 3), share = (o) => `${short(100 * o.d[0] / o.t, 0)}%`;
    return {
      q: `Sales fell by ${-A.t}: ${R.map((n, i) => `${n} ${A.l[i].join(' to ')}`).join(', ')}. Which region caused it?`,
      a: `Compare each region with its own earlier number. ${R[0]} fell by ${-A.d[0]}, which is ${share(A)} of the total drop.`,
      e: ['A share above 100% is possible: other regions grew and hid part of the loss.', 'Then go one level deeper inside that region: products, channels, days.'],
      v: table(['Region', 'Before', 'After', 'Change'], R.map((n, i) => [n, ...A.l[i], A.d[i]]), [0]),
      k: check(`Before and after: ${R.map((n, i) => `${n} ${B.l[i].join(' to ')}`).join(', ')}. How much of the total drop comes from ${R[0]}?`, share(B), [`${short(100 * -B.d[0] / B.l[0][0], 0)}%`, `${short(100 * B.d[0] / sum(B.d.map((x) => -Math.abs(x))), 0)}%`, `${-B.d[0]}%`], `The total change is ${B.t}, and ${R[0]} changed by ${B.d[0]}.`),
      c: `WITH sales(region, before, after) AS (VALUES ${R.map((n, i) => `('${n}', ${A.l[i].join(', ')})`).join(', ')})\nSELECT region, after - before AS change FROM sales ORDER BY change LIMIT 1;`, o: `region | change\n${R[0]} | ${A.d[0]}`,
    };
  }),
];
