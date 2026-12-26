import { P, table, flow, bars, steps, layers, plot, check, need, fix, short, big, sum, list, and } from './kit.js';

const usd = (x, d = 2) => `$${Number(fix(x, d)).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const pc = (x, d = 1) => `${fix(100 * x, d)}%`;
const PRICES = [[0.5, 2.5], [1, 5], [2, 10], [3, 15], [5, 25]];

export default [
  P('call-cost', 'medium', (r) => {
    const make = () => { const [i, o] = r.pick(PRICES), a = r.int(2, 60) * 100, b = r.int(1, 20) * 50, n = r.int(1, 20) * 1000; return { i, o, a, b, n, c: (a * i + b * o) * n / 1e6, x: a * i * n / 1e6, y: b * o * n / 1e6 }; }, A = make(), B = make();
    return {
      q: `A model costs $${A.i} per million tokens sent and $${A.o} per million written. ${big(A.n)} requests send ${big(A.a)} and write ${big(A.b)} tokens each. What do you pay?`,
      a: `${usd(A.c)}: ${usd(A.x)} for the tokens sent and ${usd(A.y)} for the tokens written.`,
      e: ['Take tokens times price for each kind, add them, and divide by a million.', A.x > A.y ? 'Here the text you send is the larger part. So a shorter prompt or caching helps most.' : 'Here the written text is the larger part. So shorter answers help most.'],
      v: bars([['sent', Number(short(A.x))], ['written', Number(short(A.y))]], ' $'),
      k: check(`Price per million: $${B.i} sent, $${B.o} written. ${big(B.n)} requests with ${big(B.a)} sent and ${big(B.b)} written tokens. What is the bill?`, usd(B.c), [usd((B.a + B.b) * B.i * B.n / 1e6), usd((B.a * B.o + B.b * B.i) * B.n / 1e6), usd((B.a + B.b) * B.o * B.n / 1e6)], `${usd(B.x)} for sending plus ${usd(B.y)} for writing.`),
      c: `requests, sent, written = ${A.n}, ${A.a}, ${A.b}\ncost = requests * (sent * ${A.i} + written * ${A.o}) / 1_000_000\nprint(f"{cost:.2f}")`, o: fix(A.c),
    };
  }),
  P('history-tokens', 'medium', (r) => {
    const make = () => { const s = r.int(1, 15) * 100, u = r.int(2, 12) * 10, a = r.int(3, 30) * 10, n = r.int(3, 6); const t = Array.from({ length: n }, (_, i) => s + u + i * (u + a)); return { s, u, a, n, t, all: sum(t) }; }, A = make(), B = make();
    return {
      q: `Rules take ${A.s} tokens, each question ${A.u}, each answer ${A.a}. The whole history is sent each time. How many tokens does request ${A.n} send?`,
      a: `${big(A.t.at(-1))}: the rules, ${A.n} questions and ${A.n - 1} earlier answers. All ${A.n} requests together send ${big(A.all)}.`,
      e: ['The model keeps nothing between two requests. So the program sends everything again.', 'The old part is the same each time. That is what prompt caching is made for.'],
      v: bars(A.t.map((x, i) => [`request ${i + 1}`, x]), ' tokens'),
      k: check(`Rules ${B.s} tokens, question ${B.u}, answer ${B.a}, whole history each time. How many tokens does request ${B.n} send?`, big(B.t.at(-1)), [big(B.s + B.u), big(B.t.at(-1) + B.a), big(B.all), big(B.n * (B.s + B.u))], `${B.s} + ${B.n} × ${B.u} + ${B.n - 1} × ${B.a}.`),
      c: `rules, question, answer = ${A.s}, ${A.u}, ${A.a}\nsent = [rules + question + i * (question + answer) for i in range(${A.n})]\nprint(sent, sum(sent))`, o: `${list(A.t)} ${A.all}`,
    };
  }),
  P('fits-window', 'medium', (r) => {
    const make = () => { const w = r.pick([8000, 16000, 32000]), out = r.int(1, 4) * 500, rules = r.int(2, 15) * 100, doc = r.int(4, 20) * 100, free = w - out - rules; return { w, out, rules, doc, free, n: Math.floor(free / doc) }; }, A = make(), B = make();
    need(A.free % A.doc && B.free % B.doc && A.n > 1 && B.n > 1);
    return {
      q: `A model has room for ${big(A.w)} tokens. The answer needs ${big(A.out)}, rules and question ${big(A.rules)}. How many documents of ${big(A.doc)} tokens fit?`,
      a: `${A.n}. ${big(A.free)} tokens are free, and ${A.n + 1} documents would need ${big((A.n + 1) * A.doc)}.`,
      e: ['Take away the space for the answer first. Here it counts towards the same limit.', 'Do not fill it to the edge. The estimate of the tokens is never exact, and a few good documents help more than many average ones.'],
      v: layers([['Answer', `${big(A.out)} reserved`], ['Rules and question', big(A.rules)], [`${A.n} documents`, big(A.n * A.doc)], ['Left over', big(A.free - A.n * A.doc)]]),
      k: check(`Room for ${big(B.w)} tokens. Answer ${big(B.out)}, rules and question ${big(B.rules)}, each document ${big(B.doc)}. How many documents fit?`, B.n, [Math.floor(B.w / B.doc), B.n + 1, Math.floor((B.w - B.rules) / B.doc), B.n - 1], `${big(B.free)} tokens are free. Divide by ${big(B.doc)} and round down.`),
      c: `free = ${A.w} - ${A.out} - ${A.rules}\nprint(free // ${A.doc}, free % ${A.doc})`, o: `${A.n} ${A.free - A.n * A.doc}`,
    };
  }),
  P('rate-limit', 'medium', (r) => {
    const make = () => { const rq = r.int(1, 20) * 50, tk = r.int(2, 40) * 10000, t = r.int(3, 50) * 100, byT = Math.floor(tk / t), n = Math.min(rq, byT); return { rq, tk, t, byT, n, tok: byT < rq }; }, A = make(), B = make(), jobs = r.int(5, 60) * 1000;
    need(A.byT !== A.rq && B.byT !== B.rq);
    return {
      q: `A service allows ${A.rq} requests and ${big(A.tk)} tokens a minute. Each request needs ${big(A.t)} tokens. How many requests can you send a minute?`,
      a: `${A.n}. The limit for ${A.tok ? 'tokens' : 'requests'} is reached first. ${big(jobs)} requests take about ${big(Math.ceil(jobs / A.n))} minutes.`,
      e: [`Tokens alone would allow ${big(A.byT)}, requests alone ${A.rq}. The smaller number counts.`, A.tok ? 'Shorter prompts make you faster here, not only cheaper.' : 'Here it helps to put several small tasks into one request.'],
      v: bars([['by tokens', A.byT], ['by requests', A.rq]], ' a minute'),
      k: check(`Allowed: ${B.rq} requests and ${big(B.tk)} tokens a minute. One request needs ${big(B.t)} tokens. How many requests a minute?`, B.n, [Math.max(B.rq, B.byT), Math.round((B.rq + B.byT) / 2), B.n * 2, Math.floor(B.n / 2)], `Tokens allow ${big(B.byT)}, requests ${B.rq}. Take the smaller one.`),
      c: `requests, tokens, each = ${A.rq}, ${A.tk}, ${A.t}\nprint(min(requests, tokens // each))`, o: String(A.n),
    };
  }),
  P('answer-time', 'medium', (r) => {
    const make = () => { const f = r.int(3, 20) / 10, s = r.pick([40, 50, 80, 100, 125]), n = r.int(2, 20) * 50, m = r.int(1, Math.max(1, n / 50 - 1)) * 50; need(m < n); return { f, s, n, m, t: f + n / s, u: f + m / s }; }, A = make(), B = make();
    return {
      q: `The first token comes after ${A.f} s, then ${A.s} tokens a second. How long does an answer of ${big(A.n)} tokens take, and one of ${big(A.m)}?`,
      a: `${fix(A.t, 1)} s and ${fix(A.u, 1)} s. The time for writing is tokens divided by speed.`,
      e: [`With streaming, the user reads the first words after ${A.f} s in both cases.`, 'If nobody reads along, such as in a step between two calls, only the total time counts. Then ask for short answers.'],
      v: bars([[`${big(A.n)} tokens`, Number(fix(A.t, 1))], [`${big(A.m)} tokens`, Number(fix(A.u, 1))]], ' s'),
      k: check(`First token after ${B.f} s, then ${B.s} tokens a second. How long do ${big(B.n)} tokens take?`, `${fix(B.t, 1)} s`, [`${fix(B.n / B.s, 1)} s`, `${fix(B.f * B.n / B.s, 1)} s`, `${fix(B.t + B.f, 1)} s`, `${fix(B.t * 2, 1)} s`], `${B.f} + ${B.n} ÷ ${B.s}.`),
      c: `for tokens in (${A.n}, ${A.m}):\n    print(f"{${A.f} + tokens / ${A.s}:.1f} s")`, o: `${fix(A.t, 1)} s\n${fix(A.u, 1)} s`,
    };
  }),
  P('cached-cost', 'hard', (r) => {
    const make = () => { const p = r.pick([1, 2, 3, 5]), f = r.int(2, 40) * 1000, q = r.int(1, 20) * 50, n = r.int(3, 80), full = n * (f + q) * p / 1e6, c = (f * 1.25 + (n - 1) * f * 0.1 + n * q) * p / 1e6; return { p, f, q, n, full, c }; }, A = make(), B = make();
    return {
      q: `${big(A.f)} fixed and ${A.q} new tokens per request, ${A.n} requests in a row, $${A.p} per million. Saving to the cache costs 1.25 times, reading 0.1 times the price. What do you pay for the input?`,
      a: `${usd(A.c, 4)} and not ${usd(A.full, 4)}. That is ${pc(1 - A.c / A.full, 0)} less.`,
      e: [`The first request saves the fixed part. The other ${A.n - 1} read it. The new tokens always cost the full price.`, 'With only one request, the cache would cost a little more. From the second one on it pays off, if it comes before the cache runs out.'],
      v: bars([['without cache', Number(short(A.full, 4))], ['with cache', Number(short(A.c, 4))]], ' $'),
      k: check(`Fixed ${big(B.f)}, new ${B.q} tokens, ${B.n} requests, $${B.p} per million. Saving 1.25 times, reading 0.1 times. What does the input cost?`, usd(B.c, 4), [usd(B.full, 4), usd(B.n * (B.f + B.q) * B.p * 0.1 / 1e6, 4), usd(B.n * (B.f * 1.25 + B.q) * B.p / 1e6, 4)], `Once ${big(B.f)} × 1.25, then ${B.n - 1} times ${big(B.f)} × 0.1, and ${B.n} times ${B.q} at the full price.`),
      c: `fixed, new, n = ${A.f}, ${A.q}, ${A.n}\ntokens = fixed * 1.25 + (n - 1) * fixed * 0.1 + n * new\nprint(f"{tokens * ${A.p} / 1_000_000:.4f}", f"{n * (fixed + new) * ${A.p} / 1_000_000:.4f}")`, o: `${fix(A.c, 4)} ${fix(A.full, 4)}`,
    };
  }),
  P('router-saving', 'hard', (r) => {
    const make = () => { const s = r.int(1, 9) / 10, l = r.int(2, 12), p = r.int(8, 18) * 5, c = s + (1 - p / 100) * l; need(c < l && l > 3 * s); return { s, l, p, c }; }, A = make(), B = make();
    return {
      q: `A small model costs ${A.s} cents per request, a large one ${A.l}. The small one always tries first. In ${A.p}% of the cases its answer passes the check, otherwise the large one answers. What is the average cost?`,
      a: `${short(A.c, 3)} cents. Everyone pays the small one, and ${100 - A.p}% also pay the large one. With the large one alone it would be ${A.l}.`,
      e: [`This saves ${pc(1 - A.c / A.l, 0)}. It would only cost more if the small one passed in less than ${pc(A.s / A.l, 0)} of the cases.`, 'The check must be good. If it lets wrong answers through, you save money and lose trust. And the hard cases take longer, because they wait for two models.'],
      v: bars([['only large', A.l], ['small first', Number(short(A.c, 3))]], ' cents'),
      k: check(`Small model ${B.s} cents, large ${B.l} cents. The small one tries first and passes in ${B.p}%. What does a request cost on average?`, `${short(B.c, 3)} cents`, [`${short(B.s * B.p / 100 + B.l * (1 - B.p / 100), 3)} cents`, `${short((B.s + B.l) / 2, 3)} cents`, `${short(B.s + B.l * B.p / 100, 3)} cents`], `${B.s} + ${short(1 - B.p / 100)} × ${B.l}. The small one is paid in every case.`),
      c: `small, large, passes = ${A.s}, ${A.l}, ${short(A.p / 100)}\nprint(f"{small + (1 - passes) * large:.3f}")`, o: fix(A.c, 3),
    };
  }),
  P('sum-up-calls', 'hard', (r) => {
    const make = () => { const pages = r.int(5, 90) * 10, t = r.int(4, 8) * 100, part = r.int(2, 8) * 1000, g = r.pick([5, 8, 10, 12]), first = Math.ceil(pages * t / part), lv = [first]; while (lv.at(-1) > 1) lv.push(Math.ceil(lv.at(-1) / g)); return { pages, t, part, g, first, lv, all: sum(lv) }; }, A = make(), B = make();
    need(A.lv.length > 2 && B.lv.length > 2 && A.lv.length < 6);
    return {
      q: `A book has ${A.pages} pages of ${A.t} tokens. Each part has at most ${big(A.part)} tokens, and ${A.g} summaries are put together at a time. How many model calls do you need for one summary?`,
      a: `${A.all}: ${A.lv.join(' + ')}. The first level reads the ${A.first} parts, and each further one puts ${A.g} together.`,
      e: [`All calls of one level can run at the same time. So the time depends on the ${A.lv.length} levels and not on the ${A.all} calls.`, 'With each level, details get lost. Tell every step what must survive, such as numbers and names.'],
      v: steps(A.lv.map((n, i) => [`Level ${i + 1}`, `${n} ${n === 1 ? 'call' : 'calls'}`, i ? `${A.lv[i - 1]} summaries go in` : `${big(A.pages * A.t)} tokens go in`])),
      k: check(`${B.pages} pages of ${B.t} tokens, parts of ${big(B.part)} tokens, ${B.g} summaries put together at a time. How many calls in total?`, B.all, [B.first, B.first + 1, B.all + B.g, B.lv.length], `Levels: ${B.lv.join(' + ')}. Always round up.`),
      c: `import math\nn = math.ceil(${A.pages} * ${A.t} / ${A.part})\nlevels = [n]\nwhile n > 1:\n    n = math.ceil(n / ${A.g})\n    levels.append(n)\nprint(levels, sum(levels))`, o: `${list(A.lv)} ${A.all}`,
    };
  }),
  P('ask-three', 'hard', (r) => {
    const v3 = (p) => p ** 3 + 3 * p * p * (1 - p), v5 = (p) => p ** 5 + 5 * p ** 4 * (1 - p) + 10 * p ** 3 * (1 - p) ** 2, [x, y] = r.ints(2, 220, 485).map((n) => n * 2 / 1000), n = r.pick([500, 1000, 2000, 5000, 10000]);
    return {
      q: `A model is right in ${short(100 * x, 1)}% of the cases. You ask three times and take the majority. How often is that right, if the mistakes are independent?`,
      a: `In about ${pc(v3(x))}. ${v3(x) > x ? 'It gets better' : 'It gets worse'}, because at least two of three must be right.`,
      e: [`With five questions it would be ${pc(v5(x))}. Below 50%, the majority makes it worse and not better.`, 'Real mistakes are not independent. The same model often stumbles over the same place, so the gain is smaller. And you pay three times.'],
      v: bars([['one answer', Number(short(100 * x, 1))], ['majority of 3', Number(short(100 * v3(x), 1))], ['majority of 5', Number(short(100 * v5(x), 1))]], '%'),
      k: check(`Right in ${short(100 * y, 1)}% of the cases, majority of three independent answers. About how many of ${big(n)} cases are right?`, big(Math.round(n * v3(y))), [big(Math.round(n * y)), big(Math.round(n * y ** 3)), big(Math.round(n * (1 - (1 - y) ** 3)))], `p³ + 3p²(1 - p) with p = ${short(y, 3)}.`),
      c: `p = ${short(x, 3)}\nprint(f"{p**3 + 3 * p**2 * (1 - p):.1%}")`, o: pc(v3(x)),
    };
  }),
  P('own-or-rent', 'hard', (r) => {
    const make = () => { const g = r.int(10, 60) * 100, t = r.int(5, 60) * 100, p = r.pick([0.5, 1, 1.5, 2, 3, 4]), each = t * p / 1e6, be = g / each; need(Number.isInteger(be / 1000) || be > 1e5); return { g, t, p, each, be }; }, A = make(), B = make(), m = Math.max(1, Math.round(A.be * r.int(3, 20) / 10 / 1e5)) * 1e5, rent = m * A.each;
    need(rent !== A.g);
    return {
      q: `Your own server for an open model costs $${big(A.g)} a month. A service costs $${A.p} per million tokens, and a request needs ${big(A.t)}. From how many requests a month is the own server cheaper?`,
      a: `From about ${big(Math.ceil(A.be))}. With ${big(m)} requests, the service costs ${usd(rent)}, so ${rent > A.g ? 'the own server is cheaper' : 'the service is cheaper'}.`,
      e: ['Divide the fixed cost by the price of one request.', 'Then add what is missing: people who look after it, a second server for failures, and nights in which it stands idle but costs money. The real number is often two to three times higher.'],
      v: plot('requests, from 0 to twice the turning point', '$ a month', [['service', [0, A.g / 2, A.g, A.g * 1.5, A.g * 2]], ['own server', [A.g, A.g, A.g, A.g, A.g]]]),
      k: check(`Own server $${big(B.g)} a month. Service: $${B.p} per million tokens, ${big(B.t)} tokens per request. From about how many requests is the own server cheaper?`, big(Math.ceil(B.be)), [big(Math.ceil(B.be / 10)), big(Math.ceil(B.g / B.p) * 100), big(Math.ceil(B.be * 10)), big(Math.ceil(B.be / 2))], `One request costs $${short(B.each, 5)}. $${big(B.g)} divided by this.`),
      c: `import math\nprint(math.ceil(${A.g} * 1_000_000 / (${A.t} * ${A.p})))`, o: String(Math.ceil(A.g * 1e6 / (A.t * A.p))),
    };
  }),
];
