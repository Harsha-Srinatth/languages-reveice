import { P, table, flow, bars, steps, cells, vs, tree, check, need, fix, short, big, sum, NAMES, CITIES } from './kit.js';

const ITEMS = ['tea', 'milk', 'rice', 'salt', 'soap', 'sugar', 'bread', 'eggs', 'honey', 'oil'];
const COL = 'ABCDEFGH';
/** Writes rows as a sheet from A1 down, then the formulas. */
const sheet = (rows, formulas) => [...rows.map((x, i) => `A${i + 1}: ${x.join(' | ')}`), ...formulas.map(([c, f]) => `${c}: ${f}`)].join('\n');
const say = (rows) => rows.map((x) => x.join(' ')).join(', ');
const iso = (d) => d.toISOString().slice(0, 10), day = (s, n) => new Date(Date.parse(s) + n * 864e5);

export default [
  P('sumifs', 'medium', (r) => {
    const make = () => { const c = r.some(CITIES, 2), t = r.some(ITEMS, 2), rows = Array.from({ length: 5 }, () => [r.pick(c), r.pick(t), r.int(2, 30) * 5]), hit = rows.filter((x) => x[0] === c[0] && x[1] === t[0]); need(hit.length >= 2 && hit.length < 5); const s = (f) => sum(rows.filter(f).map((x) => x[2])); return { c, t, rows, s: s((x) => x[0] === c[0] && x[1] === t[0]), city: s((x) => x[0] === c[0]), item: s((x) => x[1] === t[0]), all: s(() => true), n: hit.length }; }, A = make(), B = make();
    return {
      q: `The sheet lists city, item and amount. How do you add only ${A.t[0]} from ${A.c[0]}, and what comes out?`,
      a: `=SUMIFS(C2:C6,A2:A6,"${A.c[0]}",B2:B6,"${A.t[0]}") gives ${A.s}. ${A.n} rows fit both rules.`,
      e: ['First the column to add, then pairs of column and rule. All rules must be true.', `The whole of ${A.c[0]} would be ${A.city}, and all ${A.t[0]} together ${A.item}.`],
      v: table(['City', 'Item', 'Amount'], A.rows.map((x) => x.map(String)), A.rows.flatMap((x, i) => (x[0] === A.c[0] && x[1] === A.t[0] ? [i] : []))),
      k: check(`Rows: ${say(B.rows)}. What does SUMIFS give for ${B.c[0]} and ${B.t[0]}?`, B.s, [B.city, B.item, B.all, B.n], 'Only rows in which both the city and the item fit.'),
      c: sheet([['City', 'Item', 'Amount'], ...A.rows], [['E1', `=SUMIFS(C2:C6,A2:A6,"${A.c[0]}",B2:B6,"${A.t[0]}")`]]), o: String(A.s),
    };
  }),
  P('copied-formula', 'medium', (r) => {
    const make = () => {
      const from = [r.int(3, 5), r.int(2, 9)], to = [from[0] + r.int(0, 2), from[1] + r.int(1, 6)], dc = to[0] - from[0], dr = to[1] - from[1];
      const ref = (kind) => { const c = r.int(0, 3), n = r.int(1, 9); const w = (cc, nn) => `${kind[0] ? '$' : ''}${COL[cc]}${kind[1] ? '$' : ''}${nn}`; return [w(c, n), w(kind[0] ? c : c + dc, kind[1] ? n : n + dr), w(c + dc, n + dr)]; };
      const x = ref([0, 0]), y = ref(r.pick([[1, 1], [1, 0], [0, 1]]));
      return { from: COL[from[0]] + from[1], to: COL[to[0]] + to[1], dc, dr, f: `=${x[0]}*${y[0]}`, g: `=${x[1]}*${y[1]}`, w: [`=${x[1]}*${y[2]}`, `=${x[0]}*${y[1]}`, `=${x[0]}*${y[0]}`] };
    }, A = make(), B = make(), pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    need(A.g !== A.f);
    return {
      q: `In ${A.from} stands ${A.f}. You copy it to ${A.to}. What stands there?`,
      a: `${A.g}. It moves ${pl(A.dr, 'row')} down${A.dc ? ` and ${pl(A.dc, 'column')} to the right` : ''}. Whatever has a $ in front of it stays.`,
      e: ['A $ before the letter fixes the column. A $ before the number fixes the row.', 'With F4 you go through the four kinds: $A$1, A$1, $A1, A1.'],
      v: table(['Written', 'When copied'], [['A1', 'both move'], ['$A$1', 'nothing moves'], ['A$1', 'only the column moves'], ['$A1', 'only the row moves']]),
      k: check(`${B.from} holds ${B.f}. You copy it to ${B.to}. What does the copy say?`, B.g, B.w, `${pl(B.dr, 'row')} down, ${pl(B.dc, 'column')} to the right. Parts with a $ stay.`),
      c: null, o: null,
    };
  }),
  P('lookup', 'medium', (r) => {
    const make = () => { const it = r.some(ITEMS, 4), p = r.ints(4, 5, 95), miss = r.int(0, 3) === 0, x = miss ? r.pick(ITEMS.filter((i) => !it.includes(i))) : r.pick(it), n = r.int(2, 12); return { it, p, miss, x, n, v: miss ? null : p[it.indexOf(x)] }; }, A = make(), B = make(); need(!B.miss);
    const i = B.it.indexOf(B.x);
    return {
      q: `Prices: ${A.it.map((x, j) => `${x} ${A.p[j]}`).join(', ')}. Somebody orders ${A.n} × ${A.x}. Which formula calculates the amount, and what if the item is not in the list?`,
      a: `=IFERROR(XLOOKUP("${A.x}",A2:A5,B2:B5)*${A.n},"not in list") gives ${A.miss ? '"not in list"' : A.v * A.n}.`,
      e: ['XLOOKUP needs three parts: what, where to look, what to return. Without a hit it gives #N/A.', 'A clear text is better than a 0. A 0 looks like a real price and gets added up.'],
      v: table(['Item', 'Price'], A.it.map((x, j) => [x, String(A.p[j])]), A.miss ? [] : [A.it.indexOf(A.x)]),
      k: check(`Prices: ${B.it.map((x, j) => `${x} ${B.p[j]}`).join(', ')}. What does =XLOOKUP("${B.x}",A2:A5,B2:B5)*${B.n} give?`, B.v * B.n, [B.v, B.p[(i + 1) % 4] * B.n, '#N/A', B.p[(i + 3) % 4] * B.n], `The price of ${B.x} is ${B.v}, times ${B.n}.`),
      c: sheet([['Item', 'Price'], ...A.it.map((x, j) => [x, A.p[j]])], [['D1', `=IFERROR(XLOOKUP("${A.x}",A2:A5,B2:B5)*${A.n},"not in list")`]]), o: A.miss ? 'not in list' : String(A.v * A.n),
    };
  }),
  P('nested-if', 'medium', (r) => {
    const make = () => { const lo = r.int(2, 10) * 50, hi = lo + r.int(2, 10) * 50, d = r.pick([[5, 10], [3, 8], [4, 12], [5, 15]]), v = r.pick([lo - r.int(1, 40), lo, r.int(lo + 1, hi - 1), hi, hi + r.int(1, 300)]), p = v >= hi ? d[1] : v >= lo ? d[0] : 0; return { lo, hi, d, v, p, pay: v * (100 - p) / 100 }; }, A = make(), B = make();
    return {
      q: `From ${A.lo} on there is a discount of ${A.d[0]}%, from ${A.hi} on ${A.d[1]}%. What does a customer with ${A.v} pay, and how does the formula look?`,
      a: `${short(A.pay)}: the discount is ${A.p}%. =A2*(1-IFS(A2>=${A.hi},${A.d[1]}%,A2>=${A.lo},${A.d[0]}%,TRUE,0)).`,
      e: [`Ask for ${A.hi} first. If you began with ${A.lo}, everybody above it would get only ${A.d[0]}%, because the first hit wins.`, '"From … on" means >=, so the limit itself counts.'],
      v: tree([`${A.v} ≥ ${A.hi}?`, '', [['yes', `${A.d[1]}%`], ['no', `≥ ${A.lo}?`, [['yes', `${A.d[0]}%`], ['no', '0%']]]]]),
      k: check(`From ${B.lo} on ${B.d[0]}% off, from ${B.hi} on ${B.d[1]}% off. How much does somebody with ${B.v} pay?`, short(B.pay), [short(B.v * (100 - B.d[1]) / 100), short(B.v * (100 - B.d[0]) / 100), short(B.v), short(B.v * (100 - B.d[0] - B.d[1]) / 100)], `The discount is ${B.p}%.`),
      c: sheet([['Amount'], [A.v]], [['C1', `=ROUND(A2*(1-IFS(A2>=${A.hi},${A.d[1]}%,A2>=${A.lo},${A.d[0]}%,TRUE,0)),2)`]]), o: short(A.pay),
    };
  }),
  P('days-between', 'medium', (r) => {
    const make = () => { const s = iso(day('2026-01-01', r.int(0, 330))), n = r.int(3, 45), e = iso(day(s, n)); let w = 0; for (let i = 0; i <= n; i++) if (![0, 6].includes(day(s, i).getUTCDay())) w++; return { s, n, e, w, d: iso(day(s, n + 14)) }; }, A = make(), B = make();
    return {
      q: `Ordered on ${A.s}, delivered on ${A.e}. How many days did it take, and how many of them were working days (Monday to Friday, both ends counted)?`,
      a: `${A.n} days, and ${A.w} working days. The invoice must be paid 14 days after delivery, on ${A.d}.`,
      e: ['Dates are numbers, so minus gives the days between them. For working days there is NETWORKDAYS, which counts the first and the last day.', 'NETWORKDAYS takes a list of holidays as its third part.'],
      v: flow([['Ordered', A.s], [`${A.n} days`, `${A.w} working days`], ['Delivered', A.e], ['+ 14', A.d]]),
      k: check(`A2 is ${B.s} and B2 is ${B.e}. What does =B2-A2 give?`, B.n, [B.n + 1, B.w, B.n - 1], 'Excel takes the difference of two day numbers. The first day is not counted.'),
      c: sheet([['Ordered', 'Delivered'], [A.s, A.e]], [['D1', '=B2-A2'], ['D2', '=NETWORKDAYS(A2,B2)'], ['D3', '=TEXT(B2+14,"yyyy-mm-dd")']]), o: `D1: ${A.n}\nD2: ${A.w}\nD3: ${A.d}`,
    };
  }),
  P('top-list', 'hard', (r) => {
    const make = () => { const n = r.some(NAMES, 6), v = r.ints(6, 20, 99), k = r.int(2, 3), s = n.map((x, i) => [x, v[i]]).sort((a, b) => b[1] - a[1]); return { rows: n.map((x, i) => [x, v[i]]), s, k }; }, A = make(), B = make(), p = r.int(2, 4);
    return {
      q: `Sales: ${say(A.rows)}. Which formula always shows the best ${A.k} with their numbers?`,
      a: `=INDEX(SORT(A2:B7,2,-1),SEQUENCE(${A.k}),{1,2}). It shows ${A.s.slice(0, A.k).map((x) => x.join(' ')).join(', ')}.`,
      e: ['SORT sorts by column 2, and -1 puts the largest first. SEQUENCE picks the first rows, and {1,2} takes both columns.', 'If a number changes, the list changes by itself. In newer versions, TAKE(SORT(A2:B7,2,-1),3) is shorter.'],
      v: bars(A.s.map((x) => [x[0], x[1]])),
      k: check(`Sales: ${say(B.rows)}. What does =INDEX(SORT(A2:B7,2,-1),${p},1) give?`, B.s[p - 1][0], [B.s[p][0], B.s[6 - p][0], B.rows[p - 1][0], B.s[0][0]], `Sorted from large to small: ${B.s.slice(0, 4).map((x) => x.join(' ')).join(', ')}.`),
      c: sheet([['Name', 'Sales'], ...A.rows], [['D1', `=INDEX(SORT(A2:B7,2,-1),SEQUENCE(${A.k}),{1,2})`]]), o: A.s.slice(0, A.k).map((x) => x.join(' | ')).join('\n'),
    };
  }),
  P('newest-price', 'hard', (r) => {
    const make = () => { const t = r.some(ITEMS, 2), rows = Array.from({ length: 5 }, (_, i) => [iso(day('2026-01-05', i * r.int(6, 9) + i * 20)), r.pick(t), r.int(10, 90)]), h = rows.filter((x) => x[1] === t[0]); need(h.length >= 2 && new Set(rows.map((x) => x[2])).size === 5 && rows.every((x, i) => !i || x[0] > rows[i - 1][0])); return { t, rows, first: h[0], last: h.at(-1), max: Math.max(...h.map((x) => x[2])), end: rows[4] }; }, A = make(), B = make();
    return {
      q: `A price list is sorted by date: ${say(A.rows)}. How do you find the newest price for ${A.t[0]}?`,
      a: `=XLOOKUP("${A.t[0]}",B2:B6,C2:C6,"none",0,-1) gives ${A.last[2]}, from ${A.last[0]}. The -1 searches from the bottom.`,
      e: [`Without it, XLOOKUP searches from the top and finds the oldest price, ${A.first[2]}.`, 'This works only if the list is sorted by date. If not, sort inside the formula or look for the largest date with MAXIFS first.'],
      v: table(['Date', 'Item', 'Price'], A.rows.map((x) => x.map(String)), [A.rows.indexOf(A.last)]),
      k: check(`Sorted by date: ${say(B.rows)}. What does =XLOOKUP("${B.t[0]}",B2:B6,C2:C6) give, without any further part?`, B.first[2], [B.last[2], B.end[2], B.max, '#N/A', B.rows[1][2]], 'Without -1 it searches from the top and stops at the first hit.'),
      c: sheet([['Date', 'Item', 'Price'], ...A.rows], [['E1', `=XLOOKUP("${A.t[0]}",B2:B6,C2:C6,"none",0,-1)`], ['E2', `=TEXT(MAXIFS(A2:A6,B2:B6,"${A.t[0]}"),"yyyy-mm-dd")`]]), o: `E1: ${A.last[2]}\nE2: ${A.last[0]}`,
    };
  }),
  P('weighted-average', 'hard', (r) => {
    const make = () => { const n = r.int(3, 4), w = Array.from({ length: n }, () => r.int(1, 40) * 5), p = r.ints(n, 4, 60), paid = sum(w.map((x, i) => x * p[i])), a = paid / sum(w), m = sum(p) / n; need(Math.abs(a - m) > 0.5); return { n, w, p, paid, a, m }; }, A = make(), B = make(), M = ['Jan', 'Feb', 'Mar', 'Apr'];
    return {
      q: `You bought ${A.w.map((x, i) => `${x} kg at ${A.p[i]}`).join(', ')}. What did a kilo cost on average?`,
      a: `${short(A.a)}. =SUMPRODUCT(B2:B${A.n + 1},C2:C${A.n + 1})/SUM(B2:B${A.n + 1}) divides the ${big(A.paid)} paid by the ${sum(A.w)} kg.`,
      e: [`AVERAGE(C2:C${A.n + 1}) would give ${short(A.m)}. It treats every purchase alike, however large it was.`, 'The same trap waits with marks, rates and shares. Always ask: how much stands behind each number?'],
      v: table(['Bought', 'Kilos', 'Price', 'Paid'], A.w.map((x, i) => [M[i], String(x), String(A.p[i]), big(x * A.p[i])])),
      k: check(`Bought: ${B.w.map((x, i) => `${x} kg at ${B.p[i]}`).join(', ')}. What is the average price per kilo?`, short(B.a), [short(B.m), short(B.paid / B.n), String(Math.max(...B.p)), short((B.a + B.m) / 2)], `${big(B.paid)} paid for ${sum(B.w)} kg.`),
      c: sheet([['Bought', 'Kilos', 'Price'], ...A.w.map((x, i) => [M[i], x, A.p[i]])], [['E1', `=ROUND(SUMPRODUCT(B2:B${A.n + 1},C2:C${A.n + 1})/SUM(B2:B${A.n + 1}),2)`], ['E2', `=ROUND(AVERAGE(C2:C${A.n + 1}),2)`]]), o: `E1: ${short(A.a)}\nE2: ${short(A.m)}`,
    };
  }),
  P('loan', 'hard', (r) => {
    const pay = (p, i, n) => p * i / (1 - (1 + i) ** -n), make = () => { const p = r.int(4, 60) * 500, y = r.int(4, 24) / 2, t = r.int(1, 7), n = t * 12, m = pay(p, y / 1200, n); return { p, y, t, n, m, all: m * n - p }; }, A = make(), B = make();
    return {
      q: `A loan of ${big(A.p)} at ${A.y}% a year runs for ${A.t} ${A.t === 1 ? 'year' : 'years'} with equal monthly payments. How high is one payment?`,
      a: `${fix(A.m, 2)}. =PMT(${A.y}%/12,${A.n},-${A.p}). Together that is ${fix(A.all, 2)} of interest.`,
      e: ['Everything in months: divide the yearly rate by 12 and take the number of months.', `A quick check: without interest it would be ${fix(A.p / A.n, 2)} a month. The result must be a bit higher.`],
      v: bars([['loan', A.p], ['interest', Math.round(A.all)]]),
      k: check(`Loan ${big(B.p)}, ${B.y}% a year, ${B.t} ${B.t === 1 ? 'year' : 'years'}, monthly payments. Which formula is right?`, `=PMT(${B.y}%/12,${B.n},-${B.p})`, r.some([`=PMT(${B.y}%*12,${B.n},-${B.p})`, `=PMT(${B.y}%/12,${B.n}/12,-${B.p})`, `=PMT(${B.y}%,${B.t},-${B.p})`, `=PMT(${B.y}%,${B.t}*12,-${B.p})`], 4), `Rate per month and ${B.n} months.`),
      c: sheet([['Amount', A.p], ['Rate', `${A.y}%`], ['Years', A.t]], [['D1', '=ROUND(PMT(B2/12,B3*12,-B1),2)']]), o: short(A.m),
    };
  }),
  P('list-difference', 'hard', (r) => {
    const make = () => { const no = r.ints(5, 101, 160).sort((a, b) => a - b), v = r.ints(5, 2, 40).map((x) => x * 5), miss = r.int(0, 4), ch = r.pick([0, 1, 2, 3, 4].filter((i) => i !== miss)), d = r.int(1, 6) * 5 * r.pick([1, -1]); need(v[ch] + d > 0); const a = no.map((n, i) => [n, v[i]]), b = a.map((x, i) => (i === ch ? [x[0], x[1] + d] : x)).filter((_, i) => i !== miss); return { a, b, miss: a[miss], ch: a[ch], d, gap: v[miss] - d }; }, A = make(), B = make(); need(A.gap && B.gap && B.gap !== B.miss[1]);
    return {
      q: `List A: ${A.a.map((x) => x.join(': ')).join(', ')}. List B: ${A.b.map((x) => x.join(': ')).join(', ')}. The totals differ by ${A.gap}. Why?`,
      a: `${A.miss[0]} is missing in B (${A.miss[1]}), and ${A.ch[0]} has ${A.ch[1]} in A but ${A.ch[1] + A.d} in B. Together this explains ${A.miss[1]} ${A.d > 0 ? '-' : '+'} ${Math.abs(A.d)} = ${A.gap}.`,
      e: ['Look for missing numbers with FILTER and COUNTIF, and for different amounts with a lookup.', 'You are finished only when the differences you found add up to the whole gap.'],
      v: table(['Number', 'A', 'B'], A.a.map(([n, v]) => [String(n), String(v), String(A.b.find((x) => x[0] === n)?.[1] ?? '–')]), A.a.flatMap((x, i) => (x === A.miss || x === A.ch ? [i] : []))),
      k: check(`A: ${B.a.map((x) => x.join(': ')).join(', ')}. B: ${B.b.map((x) => x.join(': ')).join(', ')}. What does =SUM(A)-SUM(B) show?`, B.gap, [B.miss[1], B.miss[1] + B.d, -B.gap, Math.abs(B.d)], `${B.miss[0]} is missing (${B.miss[1]}), and ${B.ch[0]} is ${Math.abs(B.d)} ${B.d > 0 ? 'higher' : 'lower'} in B.`),
      c: sheet([['No', 'A', '', 'No', 'B'], ...A.a.map((x, i) => [...x, ...(A.b[i] ? ['', ...A.b[i]] : [])])], [['G1', '=FILTER(A2:A6,COUNTIF(D2:D5,A2:A6)=0)'], ['G2', '=FILTER(A2:A6,IFNA(XLOOKUP(A2:A6,D2:D5,E2:E5),B2:B6)<>B2:B6)'], ['G3', '=SUM(B2:B6)-SUM(E2:E5)']]), o: `G1: ${A.miss[0]}\nG2: ${A.ch[0]}\nG3: ${A.gap}`,
    };
  }),
];
