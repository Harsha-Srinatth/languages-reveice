import { P, table, cells, vs, check, need, sum, and, NAMES, CITIES } from './kit.js';

const v = (x) => (x === null ? 'NULL' : typeof x === 'number' ? x : `'${x}'`);
const rows = (name, cols, data) => `WITH ${name}(${cols}) AS (\n  VALUES ${data.map((d) => `(${d.map(v).join(', ')})`).join(', ')}\n)\n`;
const said = (data) => data.map(([a, b]) => `${a} ${b ?? 'NULL'}`).join(', ');

export default [
  P('where-edge', 'medium', (r) => {
    const amounts = r.ints(6, 2, 90).map((n) => n * 10), who = r.some(NAMES, 6), data = who.map((n, i) => [n, amounts[i]]), [t, u] = r.some(amounts, 2);
    const over = (x) => amounts.filter((n) => n > x).length;
    need(over(u) > 0);
    return {
      q: `Amounts are ${amounts.join(', ')}. How many rows does WHERE amount > ${t} find?`,
      a: `${over(t)} of the 6. \`>\` leaves out the row with exactly ${t}. \`>=\` would include it.`,
      e: ['Read the question carefully for words like "at least" (`>=`) and "more than" (`>`).', '`BETWEEN 10 AND 20` includes both ends.'],
      v: table(['name', 'amount'], data, data.map(([, n], i) => (n > t ? i : -1)).filter((i) => i >= 0), `Marked rows have an amount above ${t}.`),
      k: check(`The amounts are ${amounts.join(', ')}. How many rows match WHERE amount >= ${u}?`, over(u) + 1, [over(u), 6 - over(u) - 1, over(u) + 2], `${over(u)} are larger, and the row with exactly ${u} counts too.`),
      c: `${rows('sales', 'name, amount', data)}SELECT COUNT(*) AS found FROM sales WHERE amount > ${t};`, o: `found\n${over(t)}`,
    };
  }),
  P('group-having', 'medium', (r) => {
    const make = () => { const c = r.some(CITIES, 3); return [c[0], c[1], c[0], c[2], c[1]].map((x) => [x, r.int(2, 30) * 10]); };
    const group = (d) => Object.entries(d.reduce((m, [c, n]) => ({ ...m, [c]: (m[c] ?? 0) + n }), {})).sort(([a], [b]) => (a < b ? -1 : 1));
    const A = make(), B = make(), t = r.int(20, 40) * 10, keep = group(B).filter(([, n]) => n > t).map(([c]) => c);
    need(keep.length === 1 || keep.length === 2);
    return {
      q: `Sales are ${said(A)}. How do you get the total for each city?`,
      a: '`GROUP BY city` puts the rows of each city together, and `SUM(amount)` adds them up. You get one row per city.',
      e: ['Every column in SELECT must be in GROUP BY or inside a function such as SUM.', 'To keep only some groups, use HAVING. WHERE runs too early for that.'],
      v: table(['city', 'amount'], A),
      k: check(`The rows are ${said(B)}. Which cities are left after GROUP BY city HAVING SUM(amount) > ${t}?`, and(keep), [and(group(B).filter(([, n]) => n <= t).map(([c]) => c)), and(group(B).map(([c]) => c)), and([group(B)[0][0]])], `The totals are ${said(group(B))}. Only those above ${t} stay.`),
      c: `${rows('sales', 'city, amount', A)}SELECT city, SUM(amount) AS total FROM sales GROUP BY city ORDER BY city;`, o: `city | total\n${group(A).map((x) => x.join(' | ')).join('\n')}`,
    };
  }),
  P('null-average', 'medium', (r) => {
    const make = (n) => { const avg = r.int(4, 30) * 10, d = r.int(1, 3) * 10; return r.some([avg - d, avg + d, ...Array(n - 2).fill(avg), null], n + 1); };
    const A = make(2), B = make(3), known = (l) => l.filter((x) => x !== null), mean = (l) => sum(known(l)) / known(l).length;
    const kind = r.int(0, 1), show = (l) => l.map((x) => x ?? 'NULL').join(', ');
    return {
      q: `What is the average of ${show(A)} in SQL?`,
      a: `${mean(A)}. AVG, SUM and COUNT(column) skip NULL. Only \`COUNT(*)\` counts every row.`,
      e: [`So the total is divided by ${known(A).length}, not by ${A.length}.`, 'If a missing value should count as zero, say so: `AVG(COALESCE(score, 0))`.'],
      v: table(['Function', 'Result'], [['COUNT(*)', A.length], ['COUNT(score)', known(A).length], ['AVG(score)', mean(A)]]),
      k: kind
        ? check(`score has the values ${show(B)}. What is AVG(score)?`, mean(B), [sum(known(B)) / B.length, 'NULL'], `NULL is skipped: ${sum(known(B))} divided by ${known(B).length}.`)
        : check(`score has the values ${show(B)}. What is SUM(score) / COUNT(*)?`, sum(known(B)) / B.length, [mean(B), 'NULL'], `SUM skips NULL, but COUNT(*) counts all ${B.length} rows: ${sum(known(B))} / ${B.length}.`),
      c: `${rows('marks', 'id, score', A.map((x, i) => [i + 1, x]))}SELECT COUNT(*) AS all_rows, COUNT(score) AS known, ROUND(AVG(score)) AS average FROM marks;`, o: `all_rows | known | average\n${A.length} | ${known(A).length} | ${mean(A)}`,
    };
  }),
  P('left-join-rows', 'medium', (r) => {
    const who = r.some(NAMES, 4), ids = [1, 1, 2, r.int(2, 3)], people = who.map((n, i) => [i + 1, n]), sales = ids.map((id) => [id, r.int(1, 9) * 100]);
    const none = 4 - new Set(ids).size, C = r.int(6, 40), withO = r.int(3, C - 1), O = withO + r.int(1, 30), left = r.int(0, 2);
    return {
      q: `${and(who.filter((_, i) => !ids.includes(i + 1)))} bought nothing, and ${4 - none} others made 4 purchases. How many rows does a LEFT JOIN give?`,
      a: `${4 + none}: one row for each sale, plus one for each buyer with no sale. An INNER JOIN gives only the 4 matches.`,
      e: ['A buyer with two sales appears twice. A join can make the result longer than either table.', 'For buyers without a sale, the sales columns are NULL.'],
      v: table(['buyer', 'sales'], people.map(([id, n]) => [n, ids.filter((x) => x === id).length || 'none'])),
      k: check(`There are ${C} buyers. ${withO} of them have sales, ${O} sales in total. How many rows does ${left ? 'buyers LEFT JOIN sales' : 'buyers INNER JOIN sales'} give?`, left ? O + C - withO : O, [left ? O : O + C - withO, C, O + C], left ? `${O} matches, plus ${C - withO} buyers without a sale.` : `Only matches stay, one row for each of the ${O} sales.`),
      c: `WITH buyers(id, name) AS (\n  VALUES ${people.map((p) => `(${p.map(v).join(', ')})`).join(', ')}\n), sales(buyer_id, amount) AS (\n  VALUES ${sales.map((p) => `(${p.join(', ')})`).join(', ')}\n)\nSELECT COUNT(*) AS all_rows FROM buyers b LEFT JOIN sales s ON s.buyer_id = b.id;`, o: `all_rows\n${4 + none}`,
    };
  }),
  P('pages', 'medium', (r) => {
    const who = r.some(NAMES, 6), pts = r.ints(6, 10, 99).sort((a, b) => b - a), data = who.map((n, i) => [n, pts[i]]), mixed = r.some(data, 6), size = r.int(10, 60), page = r.int(3, 12);
    return {
      q: `Points are ${mixed.map((x) => x.join(' ')).join(', ')}. How do you show page 2, with 2 rows a page?`,
      a: 'Sort the rows, skip the first page and take the next: `ORDER BY points DESC LIMIT 2 OFFSET 2`. OFFSET is how many rows to skip.',
      e: ['Always use ORDER BY with LIMIT. Without it, the database can return any rows.', 'A large OFFSET is slow, because the skipped rows are still read. Big sites continue from the last row they showed.'],
      v: table(['name', 'points', 'page'], data.map(([n, p], i) => [n, p, Math.floor(i / 2) + 1]), [2, 3]),
      k: check(`Each page shows ${size} rows. What gives page ${page}?`, `LIMIT ${size} OFFSET ${size * (page - 1)}`, [`LIMIT ${size} OFFSET ${size * page}`, `LIMIT ${size * page} OFFSET ${size}`], `Skip the ${page - 1} pages before it: ${page - 1} × ${size} = ${size * (page - 1)}.`),
      c: `${rows('players', 'name, points', mixed)}SELECT name FROM players ORDER BY points DESC LIMIT 2 OFFSET 2;`, o: `name\n${data[2][0]}\n${data[3][0]}`,
    };
  }),
  P('ranks', 'hard', (r) => {
    const p = r.ints(3, 40, 99).sort((a, b) => b - a), who = r.some(NAMES, 4), scores = [p[0], p[1], p[1], p[2]], ranks = [1, 2, 2, 4], dense = [1, 2, 2, 3];
    const s = r.ints(3, 40, 99).sort((a, b) => b - a), first = r.int(2, 4), second = r.int(1, 3), all = [...Array(first).fill(s[0]), ...Array(second).fill(s[1]), s[2]];
    const kind = r.pick(['RANK', 'DENSE_RANK']), rank = first + second + 1;
    return {
      q: `Two players both have ${p[1]} points. What do RANK and DENSE_RANK give the next player?`,
      a: 'RANK skips numbers after a tie: 1, 2, 2, 4. DENSE_RANK does not: 1, 2, 2, 3. ROW_NUMBER ignores ties and always counts 1, 2, 3, 4.',
      e: ['Use DENSE_RANK for questions like "the third highest salary", where equal values share a place.', 'Use ROW_NUMBER when you need exactly one row, such as the latest order for each customer.'],
      v: table(['name', 'points', 'RANK', 'DENSE_RANK'], who.map((n, i) => [n, scores[i], ranks[i], dense[i]]), [3]),
      k: check(`Points are ${all.join(', ')}. What is the ${kind}, highest first, of the player with ${s[2]}?`, kind === 'RANK' ? rank : 3, [kind === 'RANK' ? 3 : rank, rank - 1, rank + 1], kind === 'RANK' ? `${rank - 1} players are ahead, so the rank is ${rank}.` : 'There are two different scores above it, so it gets 3.'),
      c: `${rows('players', 'name, points', who.map((n, i) => [n, scores[i]]))}SELECT points, RANK() OVER w AS rank, DENSE_RANK() OVER w AS dense\nFROM players WINDOW w AS (ORDER BY points DESC) ORDER BY points DESC;`, o: `points | rank | dense\n${scores.map((x, i) => `${x} | ${ranks[i]} | ${dense[i]}`).join('\n')}`,
    };
  }),
  P('running-sum', 'hard', (r) => {
    const A = Array.from({ length: 4 }, () => r.int(1, 20) * 5), B = Array.from({ length: 5 }, () => r.int(1, 20) * 5), at = r.int(3, 4), run = (l) => l.map((_, i) => sum(l.slice(0, i + 1)));
    return {
      q: `How do you add a running total to daily sales of ${A.join(', ')}?`,
      a: 'Use `SUM(amount) OVER (ORDER BY day)`. Each row shows the sum of all days up to and including that one.',
      e: ['Unlike GROUP BY, a window function keeps every row.', 'To start again for each city, add `PARTITION BY city`.'],
      v: cells([['day', [1, 2, 3, 4]], ['amount', A], ['running', run(A)]]),
      k: check(`Sales on days 1 to 5 are ${B.join(', ')}. What is SUM(amount) OVER (ORDER BY day) on day ${at}?`, run(B)[at - 1], [sum(B), B[at - 1], run(B)[at - 2]], `It adds days 1 to ${at}: ${B.slice(0, at).join(' + ')}.`),
      c: `${rows('sales', 'day, amount', A.map((n, i) => [i + 1, n]))}SELECT day, SUM(amount) OVER (ORDER BY day) AS running FROM sales ORDER BY day;`, o: `day | running\n${run(A).map((n, i) => `${i + 1} | ${n}`).join('\n')}`,
    };
  }),
  P('lag', 'hard', (r) => {
    const A = r.ints(4, 10, 99), B = r.ints(4, 10, 99), at = r.int(2, 4), diff = (l) => l.slice(1).map((n, i) => n - l[i]);
    return {
      q: `Sales were ${A.join(', ')} on four days. How do you show the change from the day before?`,
      a: 'Use `amount - LAG(amount) OVER (ORDER BY day)`. LAG reads the value from the row before, and LEAD reads the one after.',
      e: ['The first row has nothing before it, so LAG gives NULL there.', 'Without LAG you would join the table to itself, which is longer and slower.'],
      v: cells([['amount', A], ['LAG', ['', ...A.slice(0, 3)]], ['change', ['', ...diff(A)]]]),
      k: check(`Amounts for days 1 to 4 are ${B.join(', ')}. What is amount - LAG(amount) on day ${at}?`, diff(B)[at - 2], [-diff(B)[at - 2], B[at - 1], at < 4 ? diff(B)[at - 1] : B[0]], `Day ${at} minus day ${at - 1}: ${B[at - 1]} - ${B[at - 2]}.`),
      c: `${rows('sales', 'day, amount', A.map((n, i) => [i + 1, n]))}SELECT * FROM (\n  SELECT day, amount - LAG(amount) OVER (ORDER BY day) AS change FROM sales\n) d WHERE day > 1 ORDER BY day;`, o: `day | change\n${diff(A).map((n, i) => `${i + 2} | ${n}`).join('\n')}`,
    };
  }),
  P('double-count', 'hard', (r) => {
    const [a, b, c, d] = r.ints(4, 1, 9).map((n) => n * 100), n1 = r.int(2, 3), n2 = r.int(2, 4), n3 = r.int(1, 3);
    return {
      q: `Orders of ${a} (${n1} items) and ${b} (1 item) are joined to items. Why is the total ${a * n1 + b}?`,
      a: `The join repeats the order once for each item, so ${a} is added ${n1} times. Add up the orders before you join.`,
      e: ['This is called fan-out, and it is a very common cause of wrong reports.', 'Always compare the total before and after a join. `SUM(DISTINCT amount)` is not a fix: two different orders can have the same amount.'],
      v: vs(['Before the join', `Order 1: ${a}`, `Order 2: ${b}`, `Total ${a + b}`], ['After the join', `Order 1 appears ${n1} times`, 'Order 2 appears once', `Total ${a * n1 + b}`]),
      k: check(`One order of ${c} has ${n2} items and one of ${d} has ${n3 === 1 ? '1 item' : `${n3} items`}. After joining items, what is SUM(orders.amount)?`, c * n2 + d * n3, [c + d, (c + d) * 2, (c + d) * (n2 + n3)], `${c} × ${n2} + ${d} × ${n3} = ${c * n2 + d * n3}. The real total is ${c + d}.`),
      c: `WITH bills(id, amount) AS (VALUES (1, ${a}), (2, ${b})),\nitems(bill_id) AS (VALUES ${Array(n1).fill('(1)').join(', ')}, (2))\nSELECT SUM(b.amount) AS wrong_total FROM bills b JOIN items i ON i.bill_id = b.id;`, o: `wrong_total\n${a * n1 + b}`,
    };
  }),
  P('union-rows', 'hard', (r) => {
    const two = () => { const c = r.ints(4, 1, 20); return [[c[0], c[1], c[1]], [c[1], c[2], c[3]]]; }, [A, B] = two(), [C, D] = r.int(0, 1) ? two() : two().reverse();
    const all = r.int(0, 3) === 0, uniq = (x, y) => new Set([...x, ...y]).size;
    return {
      q: `How many rows do UNION and UNION ALL give for (${A.join(', ')}) and (${B.join(', ')})?`,
      a: `UNION ALL gives ${A.length + B.length}, every row from both. UNION gives ${uniq(A, B)}, because it removes repeats, even those inside one list.`,
      e: ['UNION has to compare all rows to find repeats, so it is slower.', 'Use UNION ALL unless you really need repeats removed.'],
      v: cells([['first', A], ['second', B], ['UNION', [...new Set([...A, ...B])]]]),
      k: check(`One query returns ${C.join(', ')} and another ${D.join(', ')}. ${all ? 'What do you get by adding all rows of the UNION ALL?' : 'What do you get by adding all rows of the UNION?'}`, all ? sum([...C, ...D]) : sum([...new Set([...C, ...D])]), [all ? sum([...new Set([...C, ...D])]) : sum([...C, ...D]), sum([...new Set(C)]) + sum(D), sum(C) + sum(D) + 1], all ? 'UNION ALL keeps every row, including repeats.' : `Repeats are removed first, which leaves ${[...new Set([...C, ...D])].join(', ')}.`),
      c: `SELECT COUNT(*) AS found FROM (\n  (VALUES ${A.map((n) => `(${n})`).join(', ')}) UNION (VALUES ${B.map((n) => `(${n})`).join(', ')})\n) t;`, o: `found\n${uniq(A, B)}`,
    };
  }),
];
