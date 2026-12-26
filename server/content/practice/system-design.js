import { P, table, flow, bars, steps, vs, layers, check, need, short, big, sum } from './kit.js';

const pct = (x, d = 2) => `${short(100 * x, d)}%`;

export default [
  P('requests-per-second', 'medium', (r) => {
    const make = () => ({ u: r.int(1, 50) * 100000, a: r.int(2, 40), p: r.int(2, 5) }), f = (m) => m.u * m.a / 100000, A = make(), B = make();
    return {
      q: `${big(A.u)} people each make ${A.a} requests a day. How many requests per second is that?`,
      a: `About ${big(f(A))}. A day has 86,400 seconds. Round it to 100,000 to work it out in your head.`,
      e: [`Traffic is not even. If the busiest time is ${A.p} times the average, plan for about ${big(f(A) * A.p)} per second.`, 'In an interview, say your assumptions out loud. The method matters more than the exact number.'],
      v: flow([[big(A.u * A.a), 'requests a day'], ['÷ 100,000', 'seconds, rounded'], [`${big(f(A))}`, 'per second']]),
      k: check(`${big(B.u)} users make ${B.a} requests a day. The peak is ${B.p} times the average. About how many per second at the peak? (Use 100,000 seconds in a day.)`, big(f(B) * B.p), [big(f(B)), big(f(B) * B.p * 10), big(f(B) + B.p)], `${big(f(B))} on average, times ${B.p}.`),
    };
  }),
  P('storage-growth', 'medium', (r) => {
    const make = () => ({ n: r.int(1, 40) * 50000, kb: r.pick([1, 2, 4, 5, 10, 20, 50, 100, 200]), c: r.int(2, 3), d: r.pick([30, 100, 365]) }), gb = (m) => m.n * m.kb / 1e6, say = (g) => (g >= 1000 ? `${short(g / 1000)} TB` : `${short(g)} GB`), A = make(), B = make();
    return {
      q: `A service saves ${big(A.n)} items a day of ${A.kb} KB each. How much new storage is that?`,
      a: `${say(gb(A))} a day, or about ${say(gb(A) * 365)} a year. Multiply the items by the size. A million KB is 1 GB.`,
      e: [`Data is usually kept in ${A.c} copies, so the real need is ${A.c} times that.`, 'Old data is rarely read. Move it to cheaper storage or delete it after a set time.'],
      v: flow([['One day', say(gb(A))], ['One year', say(gb(A) * 365)], [`${A.c} copies`, say(gb(A) * 365 * A.c)]]),
      k: check(`${big(B.n)} items a day, ${B.kb} KB each, kept in ${B.c} copies. How much storage after ${B.d} days? (1 GB = 1,000,000 KB)`, say(gb(B) * B.d * B.c), [say(gb(B) * B.d), say(gb(B) * B.d * B.c * 10), say(gb(B) * B.d * B.c / 10)], `${say(gb(B))} a day × ${B.d} days × ${B.c} copies.`),
    };
  }),
  P('cache-latency', 'medium', (r) => {
    const make = () => ({ h: r.int(10, 19) * 5, c: r.int(1, 10), d: r.int(4, 40) * 5 }), f = (m) => (m.h * m.c + (100 - m.h) * m.d) / 100, A = make(), B = make();
    return {
      q: `${A.h}% of reads come from a cache in ${A.c} ms. The rest take ${A.d} ms. What is the average?`,
      a: `${short(f(A))} ms, down from ${A.d} ms with no cache. Multiply each time by its share and add them.`,
      e: [`The database also gets only ${100 - A.h}% of the reads, which often matters more than the speed.`, 'The slow reads are still slow. Look at the 95th or 99th percentile too, not only the average.'],
      v: bars([['no cache', A.d], ['with cache', Number(short(f(A)))]], ' ms'),
      k: check(`The hit rate is ${B.h}%. A hit takes ${B.c} ms in total and a miss ${B.d} ms. What is the average time?`, `${short(f(B))} ms`, [`${short((B.c + B.d) / 2)} ms`, `${short((B.h * B.d + (100 - B.h) * B.c) / 100)} ms`, `${short(f(B) + B.c)} ms`], `${B.h / 100} × ${B.c} + ${(100 - B.h) / 100} × ${B.d}.`),
    };
  }),
  P('server-count', 'medium', (r) => {
    const make = () => ({ q: r.int(10, 200) * 100, s: r.int(3, 20) * 100, x: r.int(1, 3) }), n = (m) => Math.ceil(m.q / m.s), A = make(), B = make(), S = (k) => `${k} ${k === 1 ? 'server' : 'servers'}`;
    return {
      q: `The peak is ${big(A.q)} requests per second and one server handles ${big(A.s)}. How many servers do you need?`,
      a: `At least ${n(A)}, and ${n(A) + 1} to be safe. Divide and round up, then add a spare so that one can fail.`,
      e: ['Do not plan to run servers at 100%. Waiting times shoot up when they are nearly full.', 'Put them in different zones, so one power cut does not take down all of them.'],
      v: layers([['Load balancer', 'spreads the requests'], [S(n(A)), 'needed for the peak'], ['1 spare', 'covers a failure or an update']]),
      k: check(`Peak ${big(B.q)} per second, one server handles ${big(B.s)}. How many do you need to survive ${B.x === 1 ? 'one failure' : `${B.x} failures`}?`, n(B) + B.x, [n(B), n(B) + B.x + 1, Math.floor(B.q / B.s) + B.x - 1], `${n(B)} for the peak, plus ${B.x}.`),
    };
  }),
  P('downtime-budget', 'medium', (r) => {
    const G = [['99%', 432], ['99.5%', 216], ['99.9%', 43.2]], [g, t] = r.pick(G), a = r.int(1, 400) / 10, [h, u] = r.pick(G), [b, c] = r.ints(2, 1, h === '99.9%' ? 20 : 95), left = short(u - b - c, 1);
    return {
      q: `You promise ${g} availability over 30 days and were down ${a} minutes. How much is left?`,
      a: `${short(t - a, 1)} minutes. 30 days have 43,200 minutes, and you may lose ${short(100 - parseFloat(g), 1)}% of them, which is ${t}.`,
      e: ['The downtime you may still use is called the error budget.', 'When the budget is used up, teams stop risky releases and work on stability.'],
      v: bars(G, ' min', 'Allowed downtime in 30 days.'),
      k: check(`The promise is ${h} over 30 days (43,200 minutes). You had outages of ${b} and ${c} minutes. How much downtime is left?`, `${left} minutes`, [`${u} minutes`, `${short(u - Math.max(b, c), 1)} minutes`, `${short(u + b + c, 1)} minutes`], `${u} allowed, minus ${b + c} used.`),
    };
  }),
  P('chain-availability', 'hard', (r) => {
    const V = [90, 95, 98, 99, 99.5, 99.9], make = (n) => Array.from({ length: n }, () => r.pick(V)), f = (l) => l.reduce((x, y) => x * y / 100, 1), A = make(3), B = make(r.int(3, 4));
    return {
      q: `A request needs three services with availability ${A.map((x) => `${x}%`).join(', ')}. How available is the whole?`,
      a: `${pct(f(A))}. All three must work, so multiply them. The result is worse than the weakest one.`,
      e: ['Every extra service that must answer makes the whole less reliable.', 'Break the chain where you can: use a queue, a cached answer or a simpler page when a service is down.'],
      v: flow([['Service 1', `${A[0]}%`], ['Service 2', `${A[1]}%`], ['Service 3', `${A[2]}%`]], 'Every one of them must work.'),
      k: check(`A request must pass services with availability ${B.map((x) => `${x}%`).join(', ')}. What is the total?`, pct(f(B)), [`${Math.min(...B)}%`, `${short(sum(B) / B.length)}%`, pct(f(B.slice(1)))], 'Multiply them all, because each one must work.'),
    };
  }),
  P('copy-availability', 'hard', (r) => {
    const a = r.int(50, 99), n = r.int(2, 4), [b, c] = [r.int(50, 99), r.int(50, 99)], f = (l) => 1 - l.reduce((x, y) => x * (100 - y) / 100, 1);
    return {
      q: `One server works ${a}% of the time. What do you get with ${n} of them, if one is enough?`,
      a: `${pct(f(Array(n).fill(a)), 4)}. The service is down only when all of them are down at once.`,
      e: ['This assumes they fail for different reasons. The same bad release or the same power cut takes out all of them.', 'You also need something that notices a failure and moves traffic away quickly.'],
      v: vs(['One server', `Down ${100 - a}% of the time`], [`${n} servers`, 'All must fail together', `Down ${pct(1 - f(Array(n).fill(a)), 4)} of the time`]),
      k: check(`Two independent copies work ${b}% and ${c}% of the time. One is enough. How often does the service work?`, pct(f([b, c])), [pct(b * c / 1e4), `${Math.max(b, c)}%`, `${(b + c) / 2}%`], `1 - ${short(1 - b / 100)} × ${short(1 - c / 100)} = ${short(f([b, c]), 4)}.`),
    };
  }),
  P('key-to-server', 'hard', (r) => {
    const n = r.int(3, 6), keys = r.ints(4, 10, 99), k = r.int(100, 9999), m = r.int(3, 12);
    return {
      q: `Keys go to server key % ${n}. What happens to keys ${keys.join(', ')} when you add one server?`,
      a: `${keys.filter((x) => x % n !== x % (n + 1)).length} of the 4 move, because the rule changes to key % ${n + 1}. In general, most keys land on a different server.`,
      e: ['For a cache, this means that most look-ups miss at the same moment, and the database gets all the traffic.', `Consistent hashing moves far fewer: with ${n + 1} servers, only about 1 key in ${n + 1}.`],
      v: table(['Key', `% ${n}`, `% ${n + 1}`], keys.map((x) => [x, x % n, x % (n + 1)]), keys.map((x, i) => (x % n !== x % (n + 1) ? i : -1)).filter((i) => i >= 0), 'Marked keys move.'),
      k: check(`There are ${m} servers, numbered from 0, and one more is added. The rule is key % servers. Where does key ${k} go now?`, `Server ${k % (m + 1)}`, [`Server ${k % m}`, `Server ${(k % (m + 1) + 1) % (m + 1)}`, `Server ${(k % (m + 1) + 2) % (m + 1)}`], `${k} % ${m + 1} = ${k % (m + 1)}.`),
    };
  }),
  P('token-bucket', 'hard', (r) => {
    const make = () => { const c = r.int(5, 40), f = r.int(1, 10), b = c + r.int(1, 30), t = r.int(1, 6); return { c, f, b, t, now: Math.min(c, f * t) }; }, A = make(), B = make(), n = r.int(1, 50);
    return {
      q: `A token bucket holds ${A.c} and refills ${A.f} per second. ${A.b} requests arrive at once. What happens?`,
      a: `${A.c} pass and ${A.b - A.c} are refused with status 429. The bucket is then empty and fills again at ${A.f} per second.`,
      e: ['The size of the bucket allows short bursts. The refill speed sets the long-term limit.', 'Keep the count in a shared store such as Redis, so that all servers see the same number.'],
      v: steps([['Bucket is full', 'Nobody has called yet', `${A.c} tokens`], [`${A.b} requests arrive`, `${A.c} pass, ${A.b - A.c} are refused`, '0 tokens'], [`${A.t} s later`, `It refills, but never above ${A.c}`, `${A.now} tokens`]]),
      k: check(`A bucket holds ${B.c}, refills ${B.f} per second and is empty now. After ${B.t} s, ${n} requests arrive at once. How many pass?`, Math.min(B.now, n), [Math.min(B.c, n), n, B.f * B.t, B.now + 1], `It has ${B.now} tokens by then, and ${n} requests want one.`),
    };
  }),
  P('queue-drain', 'hard', (r) => {
    const make = () => { const i = r.int(2, 30) * 10, x = r.int(1, 10) * 10, t = r.int(2, 30); return { i, x, t, o: i + x, b: x * t }; }, A = make(), B = make(), w = r.int(2, 4);
    return {
      q: `${big(A.b)} jobs are waiting. ${A.i} arrive each minute and the workers finish ${A.o}. When is the queue empty?`,
      a: `In ${A.t} minutes. Only the difference empties the queue: ${A.o} - ${A.i} = ${A.x} a minute.`,
      e: ['If jobs arrive faster than they are finished, the queue grows for ever. No queue size fixes that. Add workers.', 'Watch the age of the oldest job. It says more than the number waiting.'],
      v: flow([['Arrive', `${A.i} a minute`], ['Queue', `${big(A.b)} waiting`], ['Finish', `${A.o} a minute`]]),
      k: check(`${big(B.b)} jobs wait. ${B.i} arrive and ${B.o} are finished each minute. ${B.i < 60 * w && B.t % 2 ? 'How many are left after one minute?' : 'How long until the queue is empty?'}`, B.i < 60 * w && B.t % 2 ? big(B.b - B.x) : `${B.t} minutes`, B.i < 60 * w && B.t % 2 ? [big(Math.abs(B.b - B.o)), big(B.b + B.i), big(B.b)] : [`${short(B.b / B.o, 1)} minutes`, `${B.t * 2} minutes`, `${short(B.b / B.i, 1)} minutes`], `The queue shrinks by ${B.o} - ${B.i} = ${B.x} each minute.`),
    };
  }),
];
