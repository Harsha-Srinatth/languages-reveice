import { P, table, vs, bars, check, need, short, big, sum, and, NAMES, CITIES } from './kit.js';
import model from '../dax-data.js';

// The lesson part uses the sample model, so its code can be run. The check uses new random numbers.
const byId = (t, i) => new Map(model[t].rows.map((x) => [x[0], x[i]]));
const product = byId('Products', 1), category = byId('Products', 2), cost = byId('Products', 3), city = byId('Stores', 1);
const SALES = model.Sales.rows.map(([date, , s, p, customer, units, amount]) => ({ year: +date.slice(0, 4), month: date.slice(0, 7), city: city.get(s), product: product.get(p), category: category.get(p), cost: cost.get(p), customer, units, amount }));
const DIMS = {
  city: { col: 'Stores[City]', all: 'Stores', one: 'city', many: 'cities' },
  product: { col: 'Products[Product]', all: 'Products', one: 'product', many: 'products' },
  customer: { col: 'Sales[Customer]', all: 'Sales[Customer]', one: 'customer', many: 'customers' },
};
const values = (d) => (d === 'city' ? [...city.values()] : d === 'product' ? [...product.values()] : [...new Set(SALES.map((x) => x.customer))]).sort();

/** What is chosen on the page: nothing, a year, a city or a category. Never something from the table in the rows. */
function choice(r, d, years = true) {
  const pool = [['', '', () => true]];
  if (years) for (const y of [2025, 2026]) pool.push([`, only Dates[Year] = ${y}`, ` in ${y}`, (x) => x.year === y]);
  if (d !== 'city') for (const c of city.values()) pool.push([`, only Stores[City] = "${c}"`, ` in ${c}`, (x) => x.city === c]);
  if (d !== 'product') for (const c of ['Drinks', 'Food']) pool.push([`, only Products[Category] = "${c}"`, ` (only ${c.toLowerCase()})`, (x) => x.category === c]);
  const [only, say, f] = r.pick(pool);
  return { only, say, rows: SALES.filter(f) };
}
const total = (rows) => sum(rows.map((x) => x.amount));
const num = (x) => (x == null || Number.isNaN(x) ? '' : short(x, 4));
/** The result as text: rows in which every measure is empty are left out, as in Power BI. */
const result = (head, rows) => [head, ...rows.filter((x) => x.slice(1).some((v) => v !== ''))].map((x) => x.join(' | ')).join('\n');
const card = (head, row) => `${head.join(' | ')}\n${row.map(num).join(' | ')}`;
const pct = (x) => `${short(x * 100, 1)}%`;
const say = (pairs) => pairs.map(([n, v]) => `${n} ${v}`).join(', ');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June'];

export default [
  P('replace-or-keep', 'medium', (r) => {
    const d = r.pick(['city', 'product', 'customer']), D = DIMS[d], s = choice(r, d), T = (v) => total(s.rows.filter((x) => x[d] === v)) || null;
    const [t, o] = r.some(values(d).filter(T), 2); need(o);
    const names = r.some(CITIES, 3), n = r.ints(3, 4, 60).map((x) => x * 10), keep = r.int(0, 1), row = r.int(0, 2);
    return {
      q: `A table has one row for each ${D.one}. What does CALCULATE([Total], ${D.col} = "${t}") show in the row ${o}, and what changes with KEEPFILTERS?`,
      a: `${T(t)}, the total of ${t}. With KEEPFILTERS the cell is empty.`,
      e: [`The new filter replaces the one of the row, so ${t} stands in every row.`, `KEEPFILTERS keeps both filters. Nothing is ${o} and ${t} at the same time.`],
      v: table([D.one, 'Total', 'Replace', 'Keep'], [[t, T(t), T(t), T(t)], [o, T(o), T(t), '']].map((x) => x.map(String)), [1]),
      k: check(`Totals: ${say(names.map((c, i) => [c, n[i]]))}. What does CALCULATE([Total], ${keep ? `KEEPFILTERS(Stores[City] = "${names[0]}")` : `Stores[City] = "${names[0]}"`}) show in the row ${names[row]}?`,
        keep && row ? 'Nothing' : n[0], r.some([n[row], n[1], sum(n), 'Nothing'], 4), keep ? 'Both filters must be true at the same time.' : `The filter on the city is replaced by ${names[0]}.`),
      c: `Total = SUM(Sales[Amount])\nReplace = CALCULATE([Total], ${D.col} = "${t}")\nKeep = CALCULATE([Total], KEEPFILTERS(${D.col} = "${t}"))\n// Table by ${D.col}${s.only}`,
      o: result([D.col.match(/\[(.+)\]/)[1], 'Total', 'Replace', 'Keep'], values(d).map((v) => [v, num(T(v)), num(T(t)), v === t ? num(T(t)) : ''])),
    };
  }),
  P('share', 'medium', (r) => {
    const d = r.pick(['city', 'product', 'customer']), D = DIMS[d], s = choice(r, d), T = (v) => total(s.rows.filter((x) => x[d] === v)) || null, all = total(s.rows);
    const t = r.pick(values(d).filter(T)); need(T(t) < all);
    const [a, b] = r.some(CITIES, 2), x = r.ints(4, 2, 40).map((i) => i * 10), y = r.pick([0, 1]), now = x.slice(y * 2, y * 2 + 2);
    return {
      q: `The page shows the sales${s.say || ' of all years'}. How do you calculate the share of ${t}, and what comes out?`,
      a: `${pct(T(t) / all)}. ${T(t)} for ${t}, divided by ${big(all)} for all ${D.many}.`,
      e: [`REMOVEFILTERS(${D.all}) takes only the filter of the ${D.one} away. What is chosen on the page stays.`, 'So the shares always add up to 100% of what is on the page.'],
      v: bars(values(d).filter(T).map((v) => [v, T(v)])),
      k: check(`2025: ${a} ${x[0]}, ${b} ${x[1]}. 2026: ${a} ${x[2]}, ${b} ${x[3]}. The year ${2025 + y} is chosen. What share does the measure show for ${a}?`, pct(now[0] / sum(now)), [pct((x[0] + x[2]) / sum(x)), pct(now[0] / sum(x)), pct(now[1] / sum(now)), '100%'], `${now[0]} of ${sum(now)}. The other year is filtered out, above and below the line.`),
      c: `Total = SUM(Sales[Amount])\nShare = DIVIDE([Total], CALCULATE([Total], REMOVEFILTERS(${D.all})))\n// Table by ${D.col}${s.only}`,
      o: result([D.col.match(/\[(.+)\]/)[1], 'Total', 'Share'], values(d).filter(T).map((v) => [v, num(T(v)), num(T(v) / all)])),
    };
  }),
  P('row-by-row', 'medium', (r) => {
    const d = r.pick(['city', 'customer']), D = DIMS[d], s = choice(r, d), of = (v) => s.rows.filter((x) => x[d] === v), C = (v) => sum(of(v).map((x) => x.units * x.cost));
    const t = r.pick(values(d).filter((v) => of(v).length > 1)), mine = of(t); need(new Set(mine.map((x) => x.cost)).size > 1);
    const u = r.ints(3, 2, 12), p = r.ints(3, 2, 15), right = sum(u.map((x, i) => x * p[i]));
    return {
      q: `Sales has the pieces, and Products has the cost of one piece. What did the goods for ${t}${s.say} cost, and which formula calculates it?`,
      a: `${big(C(t))}. SUMX goes through the sales, multiplies in each row, and adds at the end.`,
      e: ['RELATED brings the cost from the Products table into the row of the sale.', `SUM(pieces) × SUM(cost) would be ${big(sum(mine.map((x) => x.units)) * sum(mine.map((x) => x.cost)))}, which means nothing.`],
      v: table(['Product', 'Pieces', 'Cost', 'Pieces × cost'], mine.map((x) => [x.product, x.units, x.cost, x.units * x.cost].map(String))),
      k: check(`Three sales: ${u.map((x, i) => `${x} pieces at a cost of ${p[i]}`).join(', ')}. What does SUMX of pieces × cost give?`, big(right), r.some([big(sum(u) * sum(p)), big(right - u[2] * p[2]), big(sum(u) + sum(p)), big(right + u[0] * p[0])], 4), `${u.map((x, i) => `${x} × ${p[i]}`).join(' + ')}.`),
      c: `Total = SUM(Sales[Amount])\nCost = SUMX(Sales, Sales[Units] * RELATED(Products[Cost]))\nProfit = [Total] - [Cost]\n// Table by ${D.col}${s.only}`,
      o: result([D.col.match(/\[(.+)\]/)[1], 'Total', 'Cost', 'Profit'], values(d).filter((v) => of(v).length).map((v) => [v, num(total(of(v))), num(C(v)), num(total(of(v)) - C(v))])),
    };
  }),
  P('since-january', 'medium', (r) => {
    const s = choice(r, 'none', false), M = (y, m) => total(s.rows.filter((x) => x.month === `${y}-0${m}`)) || null, upTo = (m) => sum([1, 2, 3].slice(0, m).map((i) => M(2026, i) ?? 0)) || null;
    const m = r.int(2, 3); need(M(2026, m) && upTo(m) !== M(2026, m));
    const n = r.int(4, 6), x = r.ints(n, 2, 40).map((i) => i * 10), k = r.int(2, n - 1), old = r.int(2, 40) * 10, growth = r.int(0, 1), now = x[k];
    const g = (a, b) => { const v = (a - b) / b * 100; return `${v > 0 ? '+' : ''}${short(v, 0)}%`; };
    need(!growth || now !== old);
    return {
      q: `Look at the sales of 2026${s.say}. What does TOTALYTD show in ${MONTHS[m - 1]}, and with what do you compare it?`,
      a: `${upTo(m)}, everything from January to ${MONTHS[m - 1]}. Compare it with the same months of 2025, not with the whole year.`,
      e: ['TOTALYTD starts again at zero each January.', 'SAMEPERIODLASTYEAR moves the days of the cell back by one year. Both need a table with every day.'],
      v: table(['Month', '2026', 'Since January', '2025'], [1, 2, 3].map((i) => [MONTHS[i - 1], num(M(2026, i)), num(upTo(i)), num(M(2025, i))]), [m - 1]),
      k: growth
        ? check(`${MONTHS[k]} 2026: ${now}. ${MONTHS[k]} 2025: ${old}. ${MONTHS[k - 1]} 2026: ${x[k - 1]}. What growth against last year does the report show?`, g(now, old), [g(old, now), g(now, x[k - 1]), `${short(now / old * 100, 0)}%`, '0%'], `The difference of ${now - old}, divided by last year's ${old}.`)
        : check(`Sales in 2026: ${say(x.map((v, i) => [MONTHS[i], v]))}. What does TOTALYTD show in ${MONTHS[k]}?`, sum(x.slice(0, k + 1)), [sum(x.slice(0, k)), x[k], sum(x), sum(x.slice(k - 1, k + 1))], `All months from January up to and including ${MONTHS[k]}.`),
      c: `Total = SUM(Sales[Amount])\nThis year = TOTALYTD([Total], Dates[Date])\nLast year = CALCULATE([Total], SAMEPERIODLASTYEAR(Dates[Date]))\n// Table by Dates[Month], only Dates[Month] >= "2026-01" and Dates[Month] <= "2026-03"${s.only.replace(', only', ' and')}`,
      o: result(['Month', 'Total', 'This year', 'Last year'], [1, 2, 3].map((i) => [`2026-0${i}`, num(M(2026, i)), num(upTo(i)), num(M(2025, i))])),
    };
  }),
  P('count-once', 'medium', (r) => {
    const d = r.pick(['city', 'product']), D = DIMS[d], s = choice(r, d), who = (rows) => new Set(rows.map((x) => x.customer)).size, W = (v) => who(s.rows.filter((x) => x[d] === v)), all = who(s.rows), added = sum(values(d).map(W));
    need(added > all);
    const names = r.some(NAMES, 7), a = r.some(names, r.int(2, 5)), b = r.some(names, r.int(2, 5)), both = a.filter((x) => b.includes(x)).length, right = new Set([...a, ...b]).size; need(both);
    return {
      q: `DISTINCTCOUNT shows these customers${s.say}: ${say(values(d).filter(W).map((v) => [v, W(v)]))}. How many are there in total?`,
      a: `${all}, and not ${added}. Some of them bought in more than one row, and the total counts each person once.`,
      e: ['The total line does not add the rows. It counts again, without the filter of the row.', `If a total of ${added} is wanted, it must have another name, for example "customers per ${D.one}, added up".`],
      v: table([D.one, 'Customers'], [...values(d).filter(W).map((v) => [v, String(W(v))]), ['Total', String(all)]], [values(d).filter(W).length]),
      k: check(`January: ${and(a)}. February: ${and(b)}. What does DISTINCTCOUNT of the customers show in the total?`, right, [a.length + b.length, Math.max(a.length, b.length), both, right + 1], `${both === 1 ? 'One person' : `${both} people`} came in both months and count${both === 1 ? 's' : ''} only once.`),
      c: `Customers = DISTINCTCOUNT(Sales[Customer])\nAll customers = CALCULATE([Customers], REMOVEFILTERS(${D.all}))\n// Table by ${D.col}${s.only}`,
      o: result([D.col.match(/\[(.+)\]/)[1], 'Customers', 'All customers'], values(d).map((v) => [v, W(v) ? String(W(v)) : '', String(all)])),
    };
  }),
  P('rank', 'hard', (r) => {
    const d = r.pick(['product', 'customer']), D = DIMS[d], s = choice(r, d), T = (v) => total(s.rows.filter((x) => x[d] === v)) || null, seen = values(d).filter(T), place = (v) => 1 + seen.filter((x) => T(x) > T(v)).length, dense = (v) => 1 + new Set(seen.map(T).filter((x) => x > T(v))).size;
    need(seen.length > 2); const t = r.pick(seen.filter((v) => place(v) > 1));
    const names = r.some(NAMES, 5), n = r.ints(4, 2, 40).map((x) => x * 10).sort((x, y) => y - x), tie = r.int(0, 2), vals = [...n.slice(0, tie + 1), ...n.slice(tie)], ask = r.int(tie + 2, 4), isDense = r.int(0, 1), order = r.some([0, 1, 2, 3, 4], 5);
    const pr = ask + 1, de = ask;
    return {
      q: `Give the ${D.many} a place by their sales${s.say}. Which place does ${t} get, and what does DENSE change?`,
      a: `Place ${place(t)}. ${dense(t) === place(t) ? 'DENSE changes nothing here, because nobody above has an equal value.' : `With DENSE it is place ${dense(t)}, because equal values above use up only one place.`}`,
      e: [`ALL(${D.col}) is needed, or each ${D.one} is compared only with itself and gets place 1.`, `IF(NOT ISBLANK([Total]), …) leaves out ${D.many} without sales. Otherwise they all stand at the end with a place.`],
      v: table([D.one, 'Total', 'Place', 'Dense'], [...seen].sort((x, y) => T(y) - T(x)).map((v) => [v, T(v), place(v), dense(v)].map(String)), [[...seen].sort((x, y) => T(y) - T(x)).indexOf(t)]),
      k: check(`Sales: ${say(order.map((i) => [names[i], vals[i]]))}. Which place does RANKX${isDense ? ' with DENSE' : ', without any further part,'} give to ${names[ask]}?`, isDense ? de : pr, [isDense ? pr : de, ask + 2, ask - 1, 1], isDense ? `${names[tie]} and ${names[tie + 1]} share one place, and no number is left out.` : `${names[tie]} and ${names[tie + 1]} share a place, and the next number is left out.`),
      c: `Total = SUM(Sales[Amount])\nPlace = IF(NOT ISBLANK([Total]), RANKX(ALL(${D.col}), [Total]))\nDense = IF(NOT ISBLANK([Total]), RANKX(ALL(${D.col}), [Total],, DESC, DENSE))\n// Table by ${D.col}${s.only}`,
      o: result([D.col.match(/\[(.+)\]/)[1], 'Total', 'Place', 'Dense'], seen.map((v) => [v, T(v), place(v), dense(v)].map(String))),
    };
  }),
  P('total-line', 'hard', (r) => {
    const d = r.pick(['city', 'product', 'customer']), D = DIMS[d], s = choice(r, d), best = (rows) => Math.max(...[...new Set(rows.map((x) => x.month))].map((m) => total(rows.filter((x) => x.month === m)))), of = (v) => s.rows.filter((x) => x[d] === v), seen = values(d).filter((v) => of(v).length), all = best(s.rows), added = sum(seen.map((v) => best(of(v))));
    need(seen.length > 1 && added !== all);
    const [a, b] = r.some(CITIES, 2), x = r.ints(3, 2, 30).map((i) => i * 10), y = r.ints(3, 2, 30).map((i) => i * 10), both = x.map((v, i) => v + y[i]), adds = r.int(0, 1), one = Math.max(...both), two = Math.max(...x) + Math.max(...y); need(one !== two);
    return {
      q: `[Best month] shows${s.say ? ` for the sales${s.say}` : ''}: ${say(seen.map((v) => [v, best(of(v))]))}. The total line says ${all}. Where does this number come from?`,
      a: `The total line looks for the best month of all ${D.many} together, and that is ${all}. Added up, the rows would be ${added}.`,
      e: ['A measure never adds the rows above it. The same formula runs again, with fewer filters.', `If the sum is wanted: SUMX(VALUES(${D.col}), [Best month]).`],
      v: table([D.one, 'Best month'], [...seen.map((v) => [v, String(best(of(v)))]), ['Total', String(all)]], [seen.length]),
      k: check(`January, February, March: ${a} ${x.join(', ')}; ${b} ${y.join(', ')}. What does ${adds ? 'SUMX(VALUES(Stores[City]), [Best month])' : '[Best month]'} show in the total line?`, adds ? two : one, [adds ? one : two, Math.max(...x, ...y), sum(both), Math.min(...both)], adds ? `The best month of ${a} and the best month of ${b}, added.` : `Together the months are ${both.join(', ')}. The largest counts.`),
      c: `Total = SUM(Sales[Amount])\nBest month = MAXX(VALUES(Dates[Month]), [Total])\nAdded up = SUMX(VALUES(${D.col}), [Best month])\n// Card${s.only}`,
      o: card(['Total', 'Best month', 'Added up'], [total(s.rows), all, added]),
    };
  }),
  P('old-ones-only', 'hard', (r) => {
    const d = r.pick(['city', 'product', 'customer']), D = DIMS[d], s = choice(r, d, false), T = (v, y) => total(s.rows.filter((x) => x.year === y && (v == null || x[d] === v)));
    const both = values(d).filter((v) => T(v, 2025) && T(v, 2026)), fresh = values(d).filter((v) => !T(v, 2025) && T(v, 2026)), gone = values(d).filter((v) => T(v, 2025) && !T(v, 2026)); need(both.length && fresh.length + gone.length);
    const g = (a, b) => (b - a) / a, B = [2025, 2026].map((y) => sum(both.map((v) => T(v, y)))), sign = (v) => `${v > 0 ? '+' : ''}${pct(v)}`;
    const n = r.some(CITIES, 3), x = r.ints(2, 8, 50).map((i) => i * 10), y = x.map((v) => v + r.int(-6, 9) * 5), z = r.int(5, 40) * 10; need(sum(x) !== sum(y));
    return {
      q: `Sales${s.say} went from ${T(null, 2025)} to ${T(null, 2026)}. How much did only those ${D.many} grow that sold in both years?`,
      a: `${sign(g(...B))}, from ${B[0]} to ${B[1]}. The total says ${sign(g(T(null, 2025), T(null, 2026)))}, because ${and([...(fresh.length ? [`${and(fresh)} ${fresh.length > 1 ? 'are' : 'is'} new`] : []), ...(gone.length ? [`${and(gone)} ${gone.length > 1 ? 'are' : 'is'} gone`] : [])])}.`,
      e: ['This is called like-for-like. FILTER builds the list of those with sales in both years, and CALCULATE uses the list as a filter.', 'Show both numbers together. Growth that comes only from new shops says nothing about the old ones.'],
      v: table([D.one, '2025', '2026'], values(d).filter((v) => T(v, 2025) + T(v, 2026)).map((v) => [v, String(T(v, 2025) || ''), String(T(v, 2026) || '')])),
      k: check(`2025: ${n[0]} ${x[0]}, ${n[1]} ${x[1]}. 2026: ${n[0]} ${y[0]}, ${n[1]} ${y[1]}, and ${n[2]} ${z}, which has just opened. What is the like-for-like growth?`, sign(g(sum(x), sum(y))), [sign(g(sum(x), sum(y) + z)), sign(z / sum(x)), sign(g(sum(y), sum(x))), '0%'], `Without the new store: from ${sum(x)} to ${sum(y)}.`),
      c: `Total = SUM(Sales[Amount])\nIn 2025 = CALCULATE([Total], Dates[Year] = 2025)\nIn 2026 = CALCULATE([Total], Dates[Year] = 2026)\nGrowth = DIVIDE([In 2026] - [In 2025], [In 2025])\nOld ones only =\nVAR both = FILTER(VALUES(${D.col}), [In 2025] > 0 && [In 2026] > 0)\nRETURN DIVIDE(CALCULATE([In 2026], both) - CALCULATE([In 2025], both), CALCULATE([In 2025], both))\n// Card${s.only}`,
      o: card(['Total', 'In 2025', 'In 2026', 'Growth', 'Old ones only'], [total(s.rows), T(null, 2025), T(null, 2026), g(T(null, 2025), T(null, 2026)), g(...B)]),
    };
  }),
  P('running-share', 'hard', (r) => {
    const d = r.pick(['product', 'customer']), D = DIMS[d], s = choice(r, d), T = (v) => total(s.rows.filter((x) => x[d] === v)) || null, seen = values(d).filter(T).sort((a, b) => T(b) - T(a)), all = total(s.rows), run = (v) => sum(seen.filter((x) => T(x) >= T(v)).map(T)) / all, letter = (x) => (x <= 0.8 ? 'A' : x <= 0.95 ? 'B' : 'C');
    need(seen.length > 2); const t = r.pick(seen.slice(1));
    const names = r.some(NAMES, 4), n = r.ints(4, 2, 50).map((x) => x * 10).sort((x, y) => y - x), k = r.int(1, 2), S = sum(n), cum = sum(n.slice(0, k + 1)), order = r.some([0, 1, 2, 3], 4);
    return {
      q: `Sort the ${D.many} by their sales${s.say}, the best first. Which share is reached with ${t}, and which letter does it get (A up to 80%, B up to 95%, C the rest)?`,
      a: `${pct(run(t))}, so it is ${letter(run(t))}. All ${D.many} that sell at least as much are added and divided by ${big(all)}.`,
      e: ['VAR keeps the own value. FILTER then takes everybody with at least this value.', 'The letters change with the filter. If they should stay for a year, calculate them when the data are loaded.'],
      v: table([D.one, 'Total', 'Running share', 'Letter'], seen.map((v) => [v, String(T(v)), pct(run(v)), letter(run(v))]), [seen.indexOf(t)]),
      k: check(`Sales: ${say(order.map((i) => [names[i], n[i]]))}. What is the running share of ${names[k]}, if the best comes first?`, pct(cum / S), [pct(n[k] / S), pct((S - cum + n[k]) / S), pct(sum(n.slice(0, k)) / S), pct(n[0] / S)], `${n.slice(0, k + 1).join(' + ')} = ${cum}, divided by ${big(S)}.`),
      c: `Total = SUM(Sales[Amount])\nRunning share =\nVAR own = [Total]\nVAR everyone = ALL(${D.col})\nVAR better = SUMX(FILTER(everyone, [Total] >= own), [Total])\nRETURN IF(NOT ISBLANK(own), DIVIDE(better, SUMX(everyone, [Total])))\n// Table by ${D.col}${s.only}`,
      o: result([D.col.match(/\[(.+)\]/)[1], 'Total', 'Running share'], [...seen].sort().map((v) => [v, num(T(v)), num(run(v))])),
    };
  }),
  P('row-to-filter', 'hard', (r) => {
    const d = r.pick(['city', 'product']), t = d === 'city' ? 'Stores' : 'Products', s = choice(r, d), n = model[t].rows.length, all = total(s.rows);
    const names = r.some(CITIES, r.int(3, 5)), x = r.ints(names.length, 2, 40).map((i) => i * 10), good = r.int(0, 1), S = sum(x);
    return {
      q: `${t} has ${n} rows, and the sales${s.say} are ${big(all)}. Why does SUMX(${t}, SUM(Sales[Amount])) show ${big(all * n)}?`,
      a: `SUM does not see the current row. It adds everything, ${n} times. With the measure [Total] inside, the result is ${big(all)}.`,
      e: ['Around every measure there is a hidden CALCULATE. It turns the current row into a filter. This is called context transition.', 'CALCULATE(SUM(Sales[Amount])) does the same without a measure.'],
      v: vs([`SUMX(${t}, SUM(…))`, 'the row is no filter', `${n} × ${big(all)} = ${big(all * n)}`], [`SUMX(${t}, [Total])`, 'the row is a filter', big(all)]),
      k: check(`Stores has one row for each city. Sales: ${say(names.map((c, i) => [c, x[i]]))}. What does ${good ? 'SUMX(Stores, [Total])' : 'SUMX(Stores, SUM(Sales[Amount]))'} give without any filter?`, big(good ? S : S * x.length), [big(good ? S * x.length : S), big(Math.max(...x)), big(Math.max(...x) * x.length)], good ? 'Each row becomes a filter, so every city counts once.' : `The total of ${big(S)} is added ${x.length} times, once for each row.`),
      c: `Total = SUM(Sales[Amount])\nWrong = SUMX(${t}, SUM(Sales[Amount]))\nRight = SUMX(${t}, [Total])\n// Card${s.only}`,
      o: card(['Total', 'Wrong', 'Right'], [all, all * n, all]),
    };
  }),
];
