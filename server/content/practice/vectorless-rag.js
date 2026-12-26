import { P, table, flow, bars, steps, tree, plot, check, need, fix, short, big, sum, list, quoted, and, WORDS, NAMES } from './kit.js';

const idf = (N, n) => Math.log(1 + (N - n + 0.5) / (n + 0.5));
const bm = (f, len, avg, k1 = 1.5, b = 0.75) => f * (k1 + 1) / (f + k1 * (1 - b + b * len / avg));

/** Texts made of words, and the inverted index over them. */
function library(r, texts, size, pool) {
  const words = r.some(WORDS, pool), docs = Array.from({ length: texts }, () => r.some(words, size));
  const index = Object.fromEntries(words.map((w) => [w, docs.flatMap((d, i) => (d.includes(w) ? [i + 1] : []))]));
  return { words, docs, index };
}
const say = (l) => (l.length ? l.join(', ') : 'none');

export default [
  P('both-words', 'medium', (r) => {
    const make = () => { const L = library(r, 5, 3, 6), [a, b] = r.some(L.words, 2), both = L.index[a].filter((d) => L.index[b].includes(d)); need(both.length > 0 && L.index[a].length < 5); return { a, b, A: L.index[a], B: L.index[b], both }; }, A = make(), B = make(), or = [...new Set([...B.A, ...B.B])].sort();
    return {
      q: `The index says ${A.a}: ${say(A.A)} and ${A.b}: ${say(A.B)}. Which texts contain both words?`,
      a: `${say(A.both)}. Take the numbers that are in both lists.`,
      e: ['The program compares two short lists and does not open a single text. This is why keyword search is so fast.', 'If you search for one word or the other, take all numbers from both lists instead, and let the ranking decide.'],
      v: table(['Word', 'Texts'], [[A.a, say(A.A)], [A.b, say(A.B)], ['both', say(A.both)]], [2]),
      k: check(`${B.a}: ${say(B.A)}. ${B.b}: ${say(B.B)}. Which texts contain both words?`, say(B.both), [say(or), say(B.A), say(B.B), say(B.both.slice(1)), say(or.filter((d) => !B.both.includes(d)))], 'Only the numbers that are in both lists count.'),
      c: `index = {'${A.a}': {${A.A.join(', ')}}, '${A.b}': {${A.B.join(', ')}}}\nprint(sorted(index['${A.a}'] & index['${A.b}']))`, o: list(A.both),
    };
  }),
  P('word-weight', 'medium', (r) => {
    const make = () => { const N = r.int(1, 20) * 100, n = r.ints(3, 1, Math.floor(N * 0.8)), w = r.some(WORDS, 3); need(new Set(n.map((x) => fix(idf(N, x), 1))).size === 3); return { N, n, w, top: w[n.indexOf(Math.min(...n))] }; }, A = make(), B = make();
    return {
      q: `Of ${big(A.N)} texts, ${A.w.map((w, i) => `${big(A.n[i])} contain "${w}"`).join(', ')}. Which word counts most in a search?`,
      a: `"${A.top}", because it is the rarest. A rare word separates the texts best.`,
      e: ['This weight is called IDF. It grows slowly: ten times rarer does not mean ten times more points.', 'So you do not have to delete words such as "the" and "is". Their weight is almost zero anyway.'],
      v: bars(A.w.map((w, i) => [w, Number(fix(idf(A.N, A.n[i])))]), '', 'Weight (IDF) of each word.'),
      k: check(`${big(B.N)} texts: ${B.w.map((w, i) => `"${w}" is in ${big(B.n[i])}`).join(', ')}. Which word has the highest weight?`, B.top, B.w.filter((w) => w !== B.top), 'The rarest word has the highest weight.'),
      c: `import math\ntexts = ${A.N}\nfor word, n in [${A.w.map((w, i) => `('${w}', ${A.n[i]})`).join(', ')}]:\n    print(word, f"{math.log(1 + (texts - n + 0.5) / (n + 0.5)):.2f}")`, o: A.w.map((w, i) => `${w} ${fix(idf(A.N, A.n[i]))}`).join('\n'),
    };
  }),
  P('open-section', 'medium', (r) => {
    const TITLES = ['Products', 'Markets', 'Profit', 'Debt', 'Risks', 'People', 'Strategy', 'Outlook'];
    const make = () => { let p = r.int(2, 9); const s = r.some(TITLES, 4).map((t) => { const from = p; p += r.int(4, 30); return { t, from, to: p - 1 }; }), at = r.int(0, 3), page = r.int(s[at].from, s[at].to); return { s, at, page }; }, A = make(), B = make(), read = (m) => m.s[m.at].to - m.s[m.at].from + 1, all = sum(A.s.map((x) => x.to - x.from + 1));
    return {
      q: `Sections start on pages: ${A.s.map((x) => `${x.t} ${x.from}`).join(', ')}. The answer is on page ${A.page}. Which section must be opened?`,
      a: `${A.s[A.at].t}, pages ${A.s[A.at].from} to ${A.s[A.at].to}. A section ends one page before the next one starts.`,
      e: [`The model then reads ${read(A)} pages and not all ${all}.`, 'If a section is very long, split it into smaller ones. The last step should open only a few pages.'],
      v: tree(['Report', A.s.map((x) => `${x.t}, pages ${x.from}–${x.to}`)]),
      k: check(`Start pages: ${B.s.map((x) => `${x.t} ${x.from}`).join(', ')}. Page ${B.page} belongs to which section?`, B.s[B.at].t, [B.s[(B.at + 1) % 4].t, B.s[(B.at + 3) % 4].t, B.s[(B.at + 2) % 4].t], `${B.s[B.at].t} starts on page ${B.s[B.at].from}${B.at < 3 ? `, and the next section only on page ${B.s[B.at + 1].from}` : ' and is the last one'}.`),
      c: `starts = [${A.s.map((x) => `(${x.from}, '${x.t}')`).join(', ')}]\nprint([title for page, title in starts if page <= ${A.page}][-1])`, o: A.s[A.at].t,
    };
  }),
  P('weighted-fields', 'medium', (r) => {
    const make = () => { const w = r.int(2, 6), names = r.some(['Refunds', 'Shipping', 'Shop news', 'Warranty', 'Payment', 'Contact'], 3), p = names.map((n) => ({ n, t: r.int(0, 2), x: r.int(0, 9) })), s = p.map((m) => m.t * w + m.x); need(new Set(s).size === 3); const best = p[s.indexOf(Math.max(...s))]; return { w, p, s, best }; }, A = make(), B = make();
    return {
      q: `A hit in the title counts ${A.w}, in the text 1. ${A.p.map((m) => `${m.n}: ${m.t} and ${m.x}`).join('. ')}. Which page comes first?`,
      a: `${A.best.n}, with ${Math.max(...A.s)} points. Multiply the title hits by ${A.w} and add the text hits.`,
      e: ['A word in the title says much more about a page than a word somewhere in the text.', 'Choose the weights with test questions. A weight that is too high brings pages with a good title and little content.'],
      v: table(['Page', `Title × ${A.w}`, 'Text × 1', 'Points'], A.p.map((m, i) => [m.n, String(m.t), String(m.x), String(A.s[i])]), [A.p.indexOf(A.best)]),
      k: check(`Title hits count ${B.w}, text hits 1. ${B.p.map((m) => `${m.n}: ${m.t} and ${m.x}`).join('. ')}. Which page is first?`, B.best.n, B.p.filter((m) => m !== B.best).map((m) => m.n), `Points: ${B.p.map((m, i) => `${m.n} ${B.s[i]}`).join(', ')}.`),
      c: `pages = {${A.p.map((m) => `'${m.n}': (${m.t}, ${m.x})`).join(', ')}}\npoints = {p: title * ${A.w} + text for p, (title, text) in pages.items()}\nprint(max(points, key=points.get), max(points.values()))`, o: `${A.best.n} ${Math.max(...A.s)}`,
    };
  }),
  P('tree-reading', 'medium', (r) => {
    const make = () => ({ b: r.int(4, 12), d: r.int(2, 4), e: r.int(3, 12) * 10, p: r.int(2, 9), t: r.int(4, 9) * 100, P: r.int(10, 60) * 10 }), walk = (m) => m.b * m.d * m.e + m.p * m.t, A = make(), B = make(); need(A.P * A.t > 3 * walk(A));
    return {
      q: `A tree has ${A.d} levels with ${A.b} entries each to choose from, ${A.e} tokens per entry. The section has ${A.p} pages of ${A.t} tokens. What does the model read?`,
      a: `${big(walk(A))} tokens: ${big(A.b * A.d * A.e)} for choosing and ${big(A.p * A.t)} for the pages.`,
      e: [`The whole report of ${A.P} pages would be ${big(A.P * A.t)} tokens.`, 'Choosing is cheap. Most of the cost is in the pages that are opened, so keep the last sections short.'],
      v: bars([['tree search', walk(A)], ['whole report', A.P * A.t]], ' tokens'),
      k: check(`${B.d} levels, ${B.b} entries each, ${B.e} tokens per entry. Then ${B.p} pages of ${B.t} tokens. How many tokens are read?`, big(walk(B)), [big(B.b * B.e + B.p * B.t), big(B.b ** B.d * B.e + B.p * B.t), big(B.p * B.t), big(B.b * B.d * B.e)], `${B.d} × ${B.b} × ${B.e} + ${B.p} × ${B.t}.`),
      c: `levels, entries, tokens = ${A.d}, ${A.b}, ${A.e}\nprint(levels * entries * tokens + ${A.p} * ${A.t})`, o: String(walk(A)),
    };
  }),
  P('bm25-points', 'hard', (r) => {
    const make = () => ({ f: r.int(1, 8), len: r.int(5, 40) * 10, avg: r.int(8, 30) * 10, w: r.int(10, 60) / 10 }), pt = (m) => m.w * bm(m.f, m.len, m.avg), A = make(), B = make();
    need(A.len !== A.avg);
    return {
      q: `A word has weight ${A.w} and appears ${A.f === 1 ? 'once' : `${A.f} times`} in a text of ${A.len} words. The average length is ${A.avg}. How many BM25 points (k1 = 1.5, b = 0.75)?`,
      a: `${fix(pt(A))}. The count is squeezed to ${fix(bm(A.f, A.len, A.avg))} and multiplied by the weight.`,
      e: [`The text is ${A.len > A.avg ? 'longer' : 'shorter'} than average, so it is ${A.len > A.avg ? 'held back a little' : 'helped a little'}.`, 'However often the word appears, the squeezed count never goes above k1 + 1 = 2.5.'],
      v: plot('how often the word appears', 'points', [[`${A.len} words`, [1, 2, 3, 5, 8, 12].map((f) => Number(fix(A.w * bm(f, A.len, A.avg))))]], 'Points at 1, 2, 3, 5, 8 and 12 times.'),
      k: check(`Weight ${B.w}, ${B.f} times, ${B.len} words, average ${B.avg}, k1 = 1.5, b = 0.75. How many BM25 points?`, fix(pt(B)), [fix(B.w * B.f), fix(B.w * B.f * 2.5 / (B.f + 1.5)), fix(pt(B) / B.w), fix(B.w * 2.5)], `${B.w} × ${B.f} × 2.5 / (${B.f} + 1.5 × (0.25 + 0.75 × ${B.len} / ${B.avg})).`),
      c: `weight, freq, length, average, k1, b = ${A.w}, ${A.f}, ${A.len}, ${A.avg}, 1.5, 0.75\npoints = weight * freq * (k1 + 1) / (freq + k1 * (1 - b + b * length / average))\nprint(f"{points:.2f}")`, o: fix(pt(A)),
    };
  }),
  P('follow-hops', 'hard', (r) => {
    const TEAMS = ['Falcon', 'Tiger', 'Lotus', 'Comet'], APPS = ['Pay app', 'Chat app', 'Map app', 'Shop app'];
    const make = () => { const t = r.some(TEAMS, 3), a = r.some(APPS, 3), p = r.some(NAMES, 3), i = r.int(0, 2), back = r.int(0, 1); return { t, a, p, i, back, facts: r.some([...t.map((x, k) => [x, 'built', a[k]]), ...t.map((x, k) => [p[k], 'leads', x])], 6) }; }, A = make(), B = make(), others = [0, 1, 2].filter((k) => k !== B.i);
    const ask = (m) => (m.back ? `Which app did ${m.p[m.i]}’s team build` : `Who leads the team that built the ${m.a[m.i]}`), ans = (m) => (m.back ? m.a[m.i] : m.p[m.i]), text = (m) => m.facts.map((f) => f.join(' ')).join(', ');
    return {
      q: `Facts: ${text(A)}. ${ask(A)}?`,
      a: `${ans(A)}. Two hops: ${A.back ? `${A.p[A.i]} leads ${A.t[A.i]}, and ${A.t[A.i]} built the ${A.a[A.i]}` : `the ${A.a[A.i]} was built by ${A.t[A.i]}, and ${A.p[A.i]} leads ${A.t[A.i]}`}.`,
      e: ['No single fact holds the answer. The graph joins two facts that may come from two different documents.', 'Each hop multiplies the number of possible ways. So limit the hops, and name the connections clearly.'],
      v: flow(A.back ? [[A.p[A.i], 'leads'], [A.t[A.i], 'built'], [A.a[A.i], 'answer']] : [[A.a[A.i], 'built by'], [A.t[A.i], 'led by'], [A.p[A.i], 'answer']]),
      k: check(`Facts: ${text(B)}. ${ask(B)}?`, ans(B), others.map((k) => (B.back ? B.a[k] : B.p[k])), `The team in the middle is ${B.t[B.i]}.`),
      c: `built = {${A.t.map((x, k) => `'${x}': '${A.a[k]}'`).join(', ')}}\nleads = {${A.p.map((x, k) => `'${x}': '${A.t[k]}'`).join(', ')}}\n${A.back ? `print(built[leads['${A.p[A.i]}']])` : `team = next(t for t, app in built.items() if app == '${A.a[A.i]}')\nprint(next(p for p, t in leads.items() if t == team))`}`, o: ans(A),
    };
  }),
  P('query-result', 'hard', (r) => {
    const make = () => { const n = r.some(NAMES, 3), rows = Array.from({ length: 6 }, () => [r.pick(n), r.int(1, 9) * 100, r.pick(['paid', 'paid', 'returned'])]), who = r.pick(n), tot = (w, s) => sum(rows.filter((x) => x[0] === w && (!s || x[2] === s)).map((x) => x[1])); need(tot(who, 'returned') > 0 && tot(who, 'paid') > 0); return { rows, who, paid: tot(who, 'paid'), all: tot(who) }; }, A = make(), B = make(), text = (m) => m.rows.map((x) => `${x[0]} ${x[1]} ${x[2]}`).join(', ');
    return {
      q: `Orders: ${text(A)}. A model writes SUM(amount) for ${A.who} and forgets returned orders. How wrong is it?`,
      a: `It says ${big(A.all)}, but ${big(A.paid)} is right. Returned orders must not count as sales.`,
      e: ['The query runs without an error, so nobody notices. Wrong rules are more dangerous than wrong grammar.', 'Give the model a view in which this rule is already built in. Then it cannot forget it.'],
      v: table(['Customer', 'Amount', 'State'], A.rows.map((x) => x.map(String)), A.rows.flatMap((x, i) => (x[0] === A.who && x[2] === 'returned' ? [i] : [])), `Marked: returned orders of ${A.who}.`),
      k: check(`Orders: ${text(B)}. What are the real sales to ${B.who}, without returned orders?`, big(B.paid), [big(B.all), big(B.all - B.paid), big(B.paid + 100), big(Math.abs(2 * B.paid - B.all))], `Add only the paid orders of ${B.who}.`),
      c: `import sqlite3\ndb = sqlite3.connect(':memory:')\ndb.execute('create table orders(name, amount, state)')\ndb.executemany('insert into orders values (?, ?, ?)', [\n${A.rows.map((x) => `    ('${x[0]}', ${x[1]}, '${x[2]}'),`).join('\n')}\n])\nsql = "select sum(amount) from orders where name = '${A.who}'"\nprint(db.execute(sql).fetchone()[0], db.execute(sql + " and state = 'paid'").fetchone()[0])`, o: `${A.all} ${A.paid}`,
    };
  }),
  P('two-stage', 'hard', (r) => {
    const make = () => { const d = r.int(70, 98), s = r.int(70, 98), a = r.int(80, 98); return { d, s, a, all: d * s * a / 1e4 }; }, A = make(), B = make(), weak = A.d <= A.s && A.d <= A.a ? 'choosing the document' : A.s <= A.a ? 'choosing the section' : 'writing the answer'; need(new Set([A.d, A.s, A.a]).size === 3);
    return {
      q: `The right document is chosen in ${A.d}% of cases, the right section in ${A.s}%, and the answer is then right in ${A.a}%. How often is all of it right?`,
      a: `About ${short(A.all, 1)}%. All three steps must work, so multiply them.`,
      e: [`The weakest step is ${weak}. Start there, because the other steps cannot repair it.`, 'Measure each step alone. The final number tells you that something is wrong, but not where.'],
      v: steps([['Document', `${A.d}% right`, `${A.d}% left`], ['Section', `${A.s}% right`, `${short(A.d * A.s / 100, 1)}% left`], ['Answer', `${A.a}% right`, `${short(A.all, 1)}% left`]]),
      k: check(`Document right ${B.d}%, section right ${B.s}%, answer right ${B.a}%. How often is the final answer right?`, `${short(B.all, 1)}%`, [`${short((B.d + B.s + B.a) / 3, 1)}%`, `${Math.min(B.d, B.s, B.a)}%`, `${short(B.d * B.s / 100, 1)}%`], `${B.d / 100} × ${B.s / 100} × ${B.a / 100}.`),
      c: `print(f"{${A.d / 100} * ${A.s / 100} * ${A.a / 100}:.1%}")`, o: `${fix(A.all, 1)}%`,
    };
  }),
  P('search-rank', 'hard', (r) => {
    const make = () => {
      const w = r.some(WORDS, 3), weight = r.ints(3, 5, 50).map((x) => x / 10), docs = ['A', 'B', 'C'].map((n) => ({ n, f: w.map(() => r.pick([0, 0, 1, 1, 2, 3])) }));
      const pts = docs.map((d) => sum(d.f.map((f, i) => (f ? weight[i] * bm(f, 1, 1) : 0)))), plain = docs.map((d) => sum(d.f)), order = [0, 1, 2].sort((a, b) => pts[b] - pts[a]);
      need(pts[order[0]] - pts[order[1]] > 0.1 && pts[order[1]] - pts[order[2]] > 0.1 && Math.max(...pts) > 0);
      return { w, weight, docs, pts, plain, order };
    }, A = make(), B = make(), show = (m) => m.docs.map((d) => `${d.n} ${d.f.join('/')}`).join(', ');
    return {
      q: `Weights: ${A.w.map((w, i) => `${w} ${A.weight[i]}`).join(', ')}. Counts in this order: ${show(A)}. All texts are equally long. Which text wins with BM25?`,
      a: `${A.docs[A.order[0]].n}, with ${fix(A.pts[A.order[0]])} points. A count of 1, 2 or 3 is worth 1, 1.43 or 1.67 times the weight.`,
      e: ['A second hit of the same word adds less than a first hit of another word with the same weight.', 'So texts that contain all words of the question usually win against texts that repeat a single one.'],
      v: table(['Text', ...A.w, 'Points'], A.docs.map((d, i) => [d.n, ...d.f.map(String), fix(A.pts[i])]), [A.order[0]]),
      k: check(`Weights: ${B.w.map((w, i) => `${w} ${B.weight[i]}`).join(', ')}. Counts: ${show(B)}. A count of 1, 2, 3 is worth 1, 1.43, 1.67 times the weight. What is the order?`, B.order.map((i) => B.docs[i].n).join(', '), [B.order.toReversed().map((i) => B.docs[i].n).join(', '), [B.order[1], B.order[0], B.order[2]].map((i) => B.docs[i].n).join(', '), 'A, B, C'], `Points: ${B.docs.map((d, i) => `${d.n} ${fix(B.pts[i])}`).join(', ')}.`),
      c: `weights = ${list(A.weight)}\ntexts = {${A.docs.map((d) => `'${d.n}': ${list(d.f)}`).join(', ')}}\nsqueeze = lambda n: n * 2.5 / (n + 1.5)\npoints = {t: sum(w * squeeze(n) for w, n in zip(weights, counts)) for t, counts in texts.items()}\nprint(sorted(points, key=points.get, reverse=True))`, o: quoted(A.order.map((i) => A.docs[i].n)),
    };
  }),
];
