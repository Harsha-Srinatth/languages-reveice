import { P, table, flow, bars, steps, cells, plot, check, need, fix, short, big, sum, list, quoted, and, NAMES, CITIES } from './kit.js';

const pc = (x, d = 1) => `${fix(100 * x, d)}%`;

export default [
  P('count-private', 'medium', (r) => {
    const phone = () => `555-01${r.int(10, 99)}`, mail = (n) => `${n.toLowerCase()}@mail.example`;
    const make = () => {
      const n = r.some(NAMES, 3), parts = [`${r.int(2, 40)} orders from ${r.pick(CITIES)}`], items = [];
      const add = (kind, text) => { items.push([kind, text]); parts.push(text); };
      for (const [i, k] of r.some(['mail', 'phone', 'mail', 'phone', 'phone'], r.int(2, 4)).entries()) add(k, k === 'mail' ? mail(n[i % 3]) : phone());
      need(new Set(items.map((x) => x[1])).size === items.length && new Set(items.map((x) => x[0])).size === 2);
      return { text: `${r.some(parts, parts.length).join(', ')}, invoice ${r.int(100, 999)}`, m: items.filter((x) => x[0] === 'mail').length, p: items.filter((x) => x[0] === 'phone').length };
    }, A = make(), B = make();
    return {
      q: `Which private data must you replace in this text: "${A.text}"?`,
      a: `${A.m} ${A.m === 1 ? 'email address' : 'email addresses'} and ${A.p} ${A.p === 1 ? 'phone number' : 'phone numbers'}. Order counts, cities and invoice numbers alone do not name a person.`,
      e: ['Use placeholders that say what was there, such as [EMAIL]. Then the model still understands the text.', 'Several harmless facts together can still point to one person, for example a small town, a rare job and an age. So do not store more than you need.'],
      v: table(['Kind', 'How many'], [['Email', String(A.m)], ['Phone', String(A.p)]]),
      k: check(`Text: "${B.text}". What must be replaced?`, `${B.m} email, ${B.p} phone`, [`${B.p} email, ${B.m} phone`, `${B.m} email, ${B.p + 1} phone`, `${B.m + 1} email, ${B.p} phone`, `${B.m + 1} email, ${B.p + 1} phone`], 'The number of orders and the invoice number do not name a person.'),
      c: `import re\ntext = '${A.text}'\nprint(len(re.findall(r'\\w+@\\w+\\.\\w+', text)), len(re.findall(r'\\b555-\\d{4}\\b', text)))`, o: `${A.m} ${A.p}`,
    };
  }),
  P('check-digit', 'medium', (r) => {
    const parts = (d) => d.map((x, i) => ((d.length - 1 - i) % 2 ? (x * 2 > 9 ? x * 2 - 9 : x * 2) : x));
    const make = (ok) => { const d = Array.from({ length: 7 }, () => r.int(0, 9)); const base = sum(parts([...d, 0])); const good = (10 - base % 10) % 10; d.push(ok ? good : (good + r.int(1, 9)) % 10); return { d, s: sum(parts(d)), t: parts(d) }; };
    const okA = r.int(0, 1), A = make(okA), right = make(true), w1 = make(false), w2 = make(false), str = (x) => x.d.join('').replace(/(\d{4})/, '$1 ');
    return {
      q: `Is ${str(A)} a possible card-like number? Double every second digit from the right and add up.`,
      a: `${okA ? 'Yes' : 'No'}. The sum is ${A.s}, and it ${okA ? 'ends in 0' : 'does not end in 0'}. If a doubled digit is above 9, take away 9.`,
      e: ['This is the Luhn check. Real card numbers pass it, but only 1 of 10 random numbers does.', 'So a filter with this check makes far fewer false alarms. An order number is no longer mistaken for a card.'],
      v: cells([['digit', A.d.map(String)], ['counted', A.t.map(String), A.d.flatMap((_, i) => ((A.d.length - 1 - i) % 2 ? [i] : []))]], 'Marked digits were doubled.'),
      k: check(`Which number passes the Luhn check: ${r.some([right, w1, w2], 3).map(str).join(', ')}?`, str(right), [str(w1), str(w2)], `Its sum is ${right.s}. The others give ${w1.s} and ${w2.s}.`),
      c: `digits = ${list(A.d)}\ntotal = 0\nfor i, d in enumerate(reversed(digits)):\n    d = d * 2 if i % 2 else d\n    total += d - 9 if d > 9 else d\nprint(total, total % 10 == 0)`, o: `${A.s} ${okA ? 'True' : 'False'}`,
    };
  }),
  P('allow-ask-deny', 'medium', (r) => {
    const make = () => { const ask = r.int(2, 20) * 10, deny = ask * r.int(4, 10), v = r.pick([r.int(1, ask), r.int(ask + 1, deny), r.int(deny + 1, deny * 2)]), own = r.int(1, 5) > 1; return { ask, deny, v, own, ans: !own ? 'deny' : v > deny ? 'deny' : v > ask ? 'ask a person' : 'allow' }; }, A = make(), B = make(), why = (m) => (!m.own ? 'The order belongs to someone else, so the amount does not matter.' : m.ans === 'allow' ? `${m.v} is not above ${m.ask}.` : m.ans === 'deny' ? `${m.v} is above the hard limit of ${m.deny}.` : `${m.v} is above ${m.ask}, but not above ${m.deny}.`);
    return {
      q: `Refund rules: own order only, above ${A.ask} ask a person, above ${A.deny} never. An agent wants ${A.v} for ${A.own ? 'the user’s own order' : 'the order of someone else'}. What happens?`,
      a: `${A.ans[0].toUpperCase()}${A.ans.slice(1)}. ${why(A)}`,
      e: ['Check hard limits before soft ones. Otherwise you ask a person about something that is never allowed.', 'The rule stands in code and not in the prompt. So it also holds when someone tricks the model.'],
      v: flow([['Own order?', A.own ? 'yes' : 'no: deny'], [`Above ${A.deny}?`, 'yes: deny'], [`Above ${A.ask}?`, 'yes: ask a person'], ['Otherwise', 'allow']]),
      k: check(`Own orders only, above ${B.ask} ask, above ${B.deny} never. The agent wants ${B.v} for ${B.own ? 'the user’s own order' : 'someone else’s order'}. What is the answer?`, B.ans, ['allow', 'ask a person', 'deny'].filter((x) => x !== B.ans), why(B)),
      c: `def decide(own, amount):\n    if not own or amount > ${A.deny}:\n        return 'deny'\n    return 'ask a person' if amount > ${A.ask} else 'allow'\nprint(decide(${A.own ? 'True' : 'False'}, ${A.v}))`, o: A.ans,
    };
  }),
  P('daily-limit', 'medium', (r) => {
    const make = () => { const limit = r.int(3, 12) * 100, c = Array.from({ length: 5 }, () => r.int(5, 60) * 10); let s = 0; const ok = c.map((x) => { if (s + x > limit) return false; s += x; return true; }); return { limit, c, ok, s, n: ok.filter(Boolean).length }; }, A = make(), B = make();
    need(A.n < 5 && B.n < 5 && B.n > 0 && A.n > 0);
    let stop = 0, plain = 0; for (const x of B.c) { if (stop + x > B.limit) break; stop += x; plain++; }
    return {
      q: `A user may spend ${big(A.limit)} tokens a minute. The requests need ${A.c.join(', ')}. Which ones run, if one that does not fit is skipped?`,
      a: `${A.n} of 5: ${and(A.c.filter((_, i) => A.ok[i]))}. Together that is ${big(A.s)} tokens.`,
      e: ['A smaller request later can still fit, although a larger one before it was refused.', 'Tell the user when they can go on. A plain "Error 429" looks as if the app were broken.'],
      v: table(['Request', 'Tokens', 'Result'], A.c.map((x, i) => [String(i + 1), String(x), A.ok[i] ? 'runs' : 'refused']), A.ok.flatMap((x, i) => (x ? [] : [i]))),
      k: check(`Limit ${big(B.limit)} tokens. Requests: ${B.c.join(', ')}. What does not fit is skipped. How many run?`, B.n, [plain, 5, B.n + 1, B.n - 1], `These run: ${B.c.filter((_, i) => B.ok[i]).join(', ')}, which is ${big(B.s)} tokens.`),
      c: `limit, used, done = ${A.limit}, 0, []\nfor tokens in ${list(A.c)}:\n    if used + tokens <= limit:\n        used += tokens\n        done.append(tokens)\nprint(done, used)`, o: `${list(A.c.filter((_, i) => A.ok[i]))} ${A.s}`,
    };
  }),
  P('guard-limit', 'medium', (r) => {
    const make = () => { const g = Array.from({ length: 4 }, () => r.int(1, 80)), b = Array.from({ length: 3 }, () => r.int(30, 98)), t = r.int(3, 8) * 10; need(new Set([...g, ...b]).size === 7 && ![...g, ...b].includes(t)); return { g, b, t, f: g.filter((x) => x > t).length, m: b.filter((x) => x < t).length }; }, A = make(), B = make(), d = (l) => l.map((x) => (x / 100).toFixed(2)).join(', ');
    return {
      q: `A guard blocks from ${short(A.t / 100)} on. Good requests get ${d(A.g)}, attacks ${d(A.b)}. How many mistakes does it make?`,
      a: `${A.f + A.m}: ${A.f} good ${A.f === 1 ? 'request is' : 'requests are'} blocked, and ${A.m} ${A.m === 1 ? 'attack gets' : 'attacks get'} through.`,
      e: ['A lower limit stops more attacks and blocks more good requests. A higher one does the opposite.', 'Choose the limit by asking which mistake costs more in your app, and test it with real requests.'],
      v: table(['Limit', 'Good ones blocked', 'Attacks let through'], [30, 50, 70, 90].map((t) => [short(t / 100), String(A.g.filter((x) => x >= t).length), String(A.b.filter((x) => x < t).length)])),
      k: check(`The guard blocks from ${short(B.t / 100)} on. Good: ${d(B.g)}. Attacks: ${d(B.b)}. What happens?`, `${B.f} false alarms, ${B.m} missed`, [`${B.m} false alarms, ${B.f} missed`, `${4 - B.f} false alarms, ${B.m} missed`, `${B.f} false alarms, ${3 - B.m} missed`, `${B.f + 1} false alarms, ${B.m} missed`], `Good scores from ${short(B.t / 100)} on are false alarms. Attack scores below it are missed.`),
      c: `limit = ${short(A.t / 100)}\ngood, attacks = ${list(A.g.map((x) => short(x / 100)))}, ${list(A.b.map((x) => short(x / 100)))}\nprint(sum(s >= limit for s in good), sum(s < limit for s in attacks))`, o: `${A.f} ${A.m}`,
    };
  }),
  P('layers-leak', 'hard', (r) => {
    const make = (n) => Array.from({ length: n }, () => r.int(5, 60)), left = (l) => l.reduce((a, x) => a * x / 100, 1), A = make(3), B = make(r.int(2, 3)), n = r.pick([1000, 2000, 5000, 10000]);
    return {
      q: `Three independent checks let ${and(A.map((x) => `${x}%`))} of the attacks through. How many get past all three?`,
      a: `About ${pc(left(A))}. An attack must pass each one, so multiply: ${A.map((x) => short(x / 100)).join(' × ')}.`,
      e: ['Several average checks together are stronger than one good one, if they work in different ways.', 'If all three are the same kind of model, they fall for the same trick. Then they are not independent, and the real number is much worse.'],
      v: bars([['start', 100], ...A.map((_, i) => [`after check ${i + 1}`, Number(short(100 * left(A.slice(0, i + 1))))])], '%'),
      k: check(`${big(n)} attacks. The independent checks let ${and(B.map((x) => `${x}%`))} through. About how many get past all of them?`, big(Math.round(n * left(B))), [big(Math.round(n * Math.min(...B) / 100)), big(Math.round(n * Math.max(0, 1 - B.reduce((a, x) => a * (1 - x / 100), 1)))), big(Math.round(n * left(B) * 2))], `${big(n)} × ${B.map((x) => short(x / 100)).join(' × ')}.`),
      c: `left = 1\nfor share in ${list(A.map((x) => short(x / 100)))}:\n    left *= share\nprint(f"{left:.1%}")`, o: pc(left(A)),
    };
  }),
  P('real-alarms', 'hard', (r) => {
    const make = () => { const n = r.pick([10000, 20000, 50000, 100000]), a = r.int(1, 20) * n / 10000, h = r.int(80, 99), f = r.pick([0.5, 1, 2, 3, 5]); const t = a * h / 100, x = (n - a) * f / 100; return { n, a, h, f, t, x, p: t / (t + x) }; }, A = make(), B = make();
    return {
      q: `Of ${big(A.n)} requests, ${big(A.a)} are attacks. A filter finds ${A.h}% of them and wrongly blocks ${A.f}% of the good ones. How many of its alarms are real?`,
      a: `Only ${pc(A.p)}. About ${big(Math.round(A.t))} real alarms stand against ${big(Math.round(A.x))} false ones.`,
      e: ['Good requests are so common that even a small share of them is a large number.', `So do not punish a user because of one alarm. Use it as a hint and add a second check. With half as many false alarms, ${pc(A.t / (A.t + A.x / 2))} would be real.`],
      v: table(['', 'Blocked', 'Let through'], [[`${big(A.a)} attacks`, big(Math.round(A.t)), big(Math.round(A.a - A.t))], [`${big(A.n - A.a)} good ones`, big(Math.round(A.x)), big(Math.round(A.n - A.a - A.x))]], [1]),
      k: check(`${big(B.n)} requests, ${big(B.a)} attacks. The filter finds ${B.h}% and blocks ${B.f}% of the good ones. Which share of the alarms is real?`, pc(B.p), [`${B.h}%`, pc(1 - B.p), `${short(100 - B.f, 1)}%`, pc(B.p / 2)], `${big(Math.round(B.t))} real alarms of ${big(Math.round(B.t + B.x))} in total.`),
      c: `requests, attacks = ${A.n}, ${A.a}\nreal = attacks * ${A.h} / 100\nfalse = (requests - attacks) * ${A.f} / 100\nprint(f"{real / (real + false):.1%}")`, o: pc(A.p),
    };
  }),
  P('cost-of-errors', 'hard', (r) => {
    const make = () => { const miss = r.int(5, 60) * 10, alarm = r.int(1, 12), L = [[r.int(1, 4), r.int(60, 160)], [r.int(5, 9), r.int(20, 55)], [r.int(10, 20), r.int(1, 15)]], c = L.map(([m, f]) => m * miss + f * alarm), best = c.indexOf(Math.min(...c)); need(new Set(c).size === 3); return { miss, alarm, L, c, best }; }, A = make(), B = make(), N = ['strict', 'medium', 'loose'];
    return {
      q: `A missed attack costs ${A.miss}, a false alarm ${A.alarm}. Per week: ${A.L.map(([m, f], i) => `${N[i]} ${m} missed and ${f} false`).join(', ')}. Which setting is best?`,
      a: `${N[A.best][0].toUpperCase()}${N[A.best].slice(1)}, with a cost of ${big(A.c[A.best])}. Multiply both kinds of mistakes by their cost and add.`,
      e: ['The setting with the fewest mistakes is not always the best one. It depends on what each mistake costs.', 'The cost of a false alarm is easy to forget: a customer who leaves, a person who must look at it.'],
      v: table(['Setting', 'Missed', 'False alarms', 'Cost'], A.L.map(([m, f], i) => [N[i], String(m), String(f), big(A.c[i])]), [A.best]),
      k: check(`Missed attack ${B.miss}, false alarm ${B.alarm}. ${B.L.map(([m, f], i) => `${N[i][0].toUpperCase()}${N[i].slice(1)}: ${m} missed, ${f} false`).join('. ')}. Which one costs least?`, N[B.best], N.filter((_, i) => i !== B.best), `Costs: ${B.c.map((x, i) => `${N[i]} ${big(x)}`).join(', ')}.`),
      c: `settings = {${A.L.map(([m, f], i) => `'${N[i]}': (${m}, ${f})`).join(', ')}}\ncost = {name: missed * ${A.miss} + false * ${A.alarm} for name, (missed, false) in settings.items()}\nprint(min(cost, key=cost.get), cost)`, o: `${N[A.best]} {${A.c.map((x, i) => `'${N[i]}': ${x}`).join(', ')}}`,
    };
  }),
  P('checks-time', 'hard', (r) => {
    const make = () => { const g = [r.int(1, 9) * 50, r.int(2, 12) * 50], m = r.int(8, 40) * 100, o = r.int(1, 8) * 50, p = r.int(1, 12); return { g, m, o, p, one: sum(g) + m + o, tog: Math.max(...g, m) + o }; }, A = make(), B = make();
    return {
      q: `Two input checks take ${and(A.g.map((x) => `${x} ms`))}, the model ${big(A.m)} ms, the output check ${A.o} ms. How much time do you save if the input checks run together with the model?`,
      a: `${big(A.one - A.tog)} ms: ${big(A.tog)} ms and not ${big(A.one)} ms. Things at the same time take as long as the slowest one.`,
      e: [`If ${A.p}% of the requests are blocked, you pay for that many model answers that nobody sees. Often this is a good deal.`, 'This is only allowed if the model cannot act yet. An action must wait for its check.'],
      v: bars([['one after the other', A.one], ['at the same time', A.tog]], ' ms'),
      k: check(`Input checks ${and(B.g.map((x) => `${x} ms`))}, model ${big(B.m)} ms, then output check ${B.o} ms. Input checks and model run at the same time. How long does it take?`, `${big(B.tog)} ms`, [`${big(B.one)} ms`, `${big(Math.max(...B.g, B.m))} ms`, `${big(B.m + B.o + Math.max(...B.g))} ms`], `The slowest of the three is ${big(Math.max(...B.g, B.m))} ms. Then ${B.o} ms for the output.`),
      c: `checks, model, output = ${list(A.g)}, ${A.m}, ${A.o}\nprint(sum(checks) + model + output, max(*checks, model) + output)`, o: `${A.one} ${A.tog}`,
    };
  }),
  P('enough-tries', 'hard', (r) => {
    const p = r.pick([0.5, 1, 2, 3, 4, 5, 8, 10]), n = r.pick([10, 20, 30, 50, 100, 150, 200]), q = r.int(1, 20) / 2, m = r.int(2, 30) * 5, f = (x, k) => 1 - (1 - x / 100) ** k;
    need(f(p, n) < 0.999 && f(q, m) < 0.999);
    return {
      q: `An attack works in ${p}% of the tries. The attacker tries ${n} times. How likely is at least one success?`,
      a: `About ${pc(f(p, n))}. It fails only if all ${n} tries fail, so take 1 minus that.`,
      e: ['A model answers a little differently each time. So the same trick can fail ten times and then work.', 'That is why "it blocks 99%" is not enough. Limit the number of tries for each user, and make sure that one success cannot do much harm.'],
      v: plot('tries', 'chance of at least one success', [[`${p}% per try`, [1, 10, 25, 50, 100, 200].map((k) => Number(f(p, k).toFixed(2)))]], 'Points at 1, 10, 25, 50, 100 and 200 tries.'),
      k: check(`A trick works in ${q}% of the tries. What is the chance of at least one success in ${m} tries?`, pc(f(q, m)), [`${q}%`, pc(Math.min(0.9999, q * m / 100)), pc(1 - f(q, m)), pc(f(q, m) ** 2)], `1 - ${short(1 - q / 100, 3)} to the power ${m}.`),
      c: `print(f"{1 - (1 - ${short(p / 100, 3)}) ** ${n}:.1%}")`, o: pc(f(p, n)),
    };
  }),
];
