import { P, table, cells, vs, flow, steps, bars, layers, check, need, sum, and, short, big, WORDS } from './kit.js';

const usd = (n) => { const x = Math.round(n * 100) / 100; return `$${x.toLocaleString('en-US', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 })}`; };
const clean = (x) => need(Math.abs(x * 100 - Math.round(x * 100)) < 1e-6);
const S = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export default [
  P('cidr-size', 'medium', (r) => {
    const A = r.int(18, 28), p = r.int(16, 22), s = r.int(p + 2, 28), n = 2 ** (32 - A), kind = r.int(0, 2), h = r.int(12, 4000), need1 = 32 - Math.ceil(Math.log2(h + 5)), x = r.int(1, 254), y = r.int(20, 28), net = `10.${x}.0.0`;
    const [ask, right, wrongs, why] = [
      [`How many /${s} subnets fit into ${net}/${p}?`, 2 ** (s - p), [s - p, 2 ** (s - p + 1), 2 ** (s - p - 1), 2 ** (32 - s)], `${s} − ${p} = ${s - p} bits, and 2^${s - p} = ${2 ** (s - p)}.`],
      [`You need room for ${h} servers in one AWS subnet, and AWS keeps 5 addresses. What is the smallest range that fits?`, `/${need1}`, [`/${need1 + 1}`, `/${need1 - 1}`, `/${need1 + 2}`], `/${need1} has ${big(2 ** (32 - need1))} addresses, and /${need1 + 1} only ${big(2 ** (31 - need1))}.`],
      [`How many servers fit into the AWS subnet ${net}/${y}? (AWS keeps 5 addresses.)`, big(2 ** (32 - y) - 5), [big(2 ** (32 - y)), big(2 ** (32 - y) - 2), big(2 ** (31 - y) - 5)], `2^${32 - y} = ${big(2 ** (32 - y))}, minus 5.`],
    ][kind];
    return {
      q: `How many addresses are in ${net}/${A}?`,
      a: `${big(n)}. The first ${A} of 32 bits are fixed, and the other ${32 - A} are free: 2^${32 - A}.`,
      e: [`In an AWS subnet, 5 of them are reserved, so ${big(n - 5)} are left for you.`, 'One number more halves the range. /24 with 256 addresses is easy to remember, and you can count from there.', 'Choose large ranges at the start, and never the same one twice. Networks with overlapping ranges cannot be connected later.'],
      v: table(['Range', 'Free bits', 'Addresses'], [A - 1, A, A + 1].map((q) => [`/${q}`, 32 - q, big(2 ** (32 - q))]), [1]),
      k: check(ask, right, wrongs, why),
      c: `echo $(( 2 ** (32 - ${A}) ))`, o: String(n),
    };
  }),
  P('monthly-cost', 'medium', (r) => {
    const make = () => { const n = r.int(2, 12), p = r.int(1, 40) / 100, h = r.int(6, 14), d = r.int(20, 23); clean(n * p * 730); return { n, p, h, d, all: n * p * 730, on: n * p * h * d }; };
    const A = make(), B = make(), k = r.int(0, 1);
    return {
      q: `${A.n} test servers cost ${usd(A.p)} per hour each. What do you save if they run only ${A.h} hours on ${A.d} working days?`,
      a: `${usd(A.all - A.on)} a month: ${usd(A.on)} instead of ${usd(A.all)}. A month has about 730 hours.`,
      e: [`They run ${A.h * A.d} of 730 hours, which is ${short(100 * A.h * A.d / 730, 0)}%. The disks still cost money while the servers are off.`, 'Turn them off by a schedule, not by hand. Better still: create a test environment for each pull request and delete it after merging.', 'First look at the largest items on the bill. Saving 50% on something small brings nothing.'],
      v: bars([['all the time', Number(A.all.toFixed(2))], ['working hours', Number(A.on.toFixed(2))]], ' $'),
      k: k
        ? check(`${B.n} servers at ${usd(B.p)} per hour run all the time. What do they cost in a month of 730 hours?`, usd(B.all), [usd(B.p * 730), usd(B.n * B.p * 24), usd(B.n * B.p * 720 * 2)], `${B.n} × ${B.p} × 730.`)
        : check(`${B.n} servers at ${usd(B.p)} per hour run ${B.h} hours on ${B.d} days. What do they cost in this month?`, usd(B.on), [usd(B.all), usd(B.p * B.h * B.d), usd(B.n * B.p * 24 * B.d)], `${B.n} × ${B.p} × ${B.h} × ${B.d}.`),
      c: `awk 'BEGIN { printf "%.2f\\n", ${A.n} * ${A.p} * ${A.h} * ${A.d} }'`, o: A.on.toFixed(2),
    };
  }),
  P('availability-mix', 'medium', (r) => {
    const V = [90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 99.5], make = () => ({ a: r.pick(V), b: r.pick(V), c: r.pick([99, 99.5, 99.9, 98]) }), par = (a, b) => 100 - (100 - a) * (100 - b) / 100, A = make(), B = make(), f = (m) => par(m.a, m.b) * m.c / 100, pc = (x) => `${short(x, 3)}%`, k = r.pick([0, 0, 0, 1, 2]), n = r.int(2, 4), p = r.pick([80, 85, 90, 92, 94, 95, 96, 97, 98, 99]), n2 = r.int(2, 3);
    const [ask, right, wrongs, why] = [
      [`Two servers (${B.a}% and ${B.b}%) do the same job, and one is enough. Both need one database with ${B.c}%. How available is the whole?`, pc(f(B)), [pc(par(B.a, B.b)), pc(B.a * B.b * B.c / 1e4), pc((B.a + B.b + B.c) / 3)], `Servers together: ${pc(par(B.a, B.b))}, times ${B.c}%.`],
      [`${n} services with ${p}% each must all work. How available is the whole?`, pc(100 * (p / 100) ** n), [pc(p), pc(100 - (100 - p) ** n / 100 ** (n - 1)), pc(100 * (p / 100) ** (n + 1))], `${p / 100} multiplied ${n} times.`],
      [`${n2} independent servers with ${p}% each do the same job, and one is enough. How available is that?`, pc(100 - 100 * ((100 - p) / 100) ** n2), [pc(p), pc(100 * (p / 100) ** n2), pc(100 - (100 - p) / n2)], `All must fail at once: ${short((100 - p) / 100, 2)}${` × ${short((100 - p) / 100, 2)}`.repeat(n2 - 1)}.`],
    ][k];
    return {
      q: `Two servers (${A.a}% and ${A.b}%) back each other up, and both need one database (${A.c}%). How available is the app?`,
      a: `${pc(f(A))}. The two servers together reach ${pc(par(A.a, A.b))}, but everything still depends on the one database.`,
      e: ['Side by side: multiply the chances of failure. One after another: multiply the availabilities.', 'The part that exists only once sets the limit. More servers do not help here. A standby database does.', 'This assumes that failures are independent. A bad release or an expired certificate hits all copies at the same time.'],
      v: flow([['Server 1 or 2', pc(par(A.a, A.b))], ['and database', `${A.c}%`], ['App', pc(f(A))]]),
      k: check(ask, right, wrongs, why),
      c: `awk 'BEGIN { servers = 1 - ${short((100 - A.a) / 100, 3)} * ${short((100 - A.b) / 100, 3)}; printf "%.3f\\n", servers * ${short(A.c / 100, 3)} }'`, o: (f(A) / 100).toFixed(3),
    };
  }),
  P('function-cost', 'medium', (r) => {
    const make = () => { const m = r.pick([128, 256, 512, 1024, 2048]), ms = r.int(1, 40) * 50, n = r.int(1, 60) * 100000; return { m, ms, n, g: n * (ms / 1000) * (m / 1024) }; };
    const A = make(), B = make(), k = r.int(0, 1), rate = 0.0000166667; need(Number.isInteger(A.g) && Number.isInteger(B.g)); const c = A.g * rate + A.n / 1e6 * 0.2;
    return {
      q: `A function runs ${big(A.n)} times a month, ${A.ms} ms each, with ${A.m} MB. How many GB-seconds is that?`,
      a: `${big(A.g)}: calls × seconds × GB = ${big(A.n)} × ${A.ms / 1000} × ${A.m / 1024}. You pay for these, plus a little per call.`,
      e: [`At $0.0000166667 per GB-second and $0.20 per million calls, this is about ${usd(Math.round(c * 100) / 100)} a month, before the free part.`, 'More memory also means more processor. Twice the memory often halves the time: the same price, but faster. Try several sizes.', 'With constant high load, a small server is usually cheaper. Compare before you decide.'],
      v: flow([[big(A.n), 'calls'], [`× ${A.ms / 1000} s`, `${big(A.n * A.ms / 1000)} seconds`], [`× ${A.m / 1024} GB`, `${big(A.g)} GB-seconds`]]),
      k: k
        ? check(`${big(B.n)} calls of ${B.ms} ms with ${B.m} MB. How many GB-seconds?`, big(B.g), [big(B.n * B.ms / 1000), big(B.g * 2), big(B.g / 2), big(B.g * 10)], `${big(B.n * B.ms / 1000)} seconds × ${B.m / 1024} GB.`)
        : check(`A function with ${B.m} MB runs ${B.ms} ms. With ${B.m * 2} MB it needs ${B.ms / 2} ms. What happens to the GB-seconds of ${big(B.n)} calls?`, `they stay at ${big(B.g)}`, [`they double to ${big(B.g * 2)}`, `they halve to ${big(B.g / 2)}`], 'Twice the memory for half the time.'),
      c: `awk 'BEGIN { print ${A.n} * ${A.ms / 1000} * ${A.m} / 1024 }'`, o: String(A.g),
    };
  }),
  P('storage-tiers', 'medium', (r) => {
    const make = () => { const g = r.int(1, 40) * 100, old = r.pick([50, 60, 70, 75, 80, 90]), hot = r.pick([0.02, 0.025, 0.03]), cold = r.pick([0.004, 0.005, 0.01]); const a = g * hot, b = g * (100 - old) / 100 * hot + g * old / 100 * cold; clean(a); clean(b); return { g, old, hot, cold, a, b }; };
    const A = make(), B = make(), k = r.int(0, 1), p = (x) => `$${x}`;
    return {
      q: `You store ${big(A.g)} GB at ${p(A.hot)} per GB. ${A.old}% is never read. What do you save by moving it to storage for ${p(A.cold)}?`,
      a: `${usd(A.a - A.b)} a month: ${usd(A.b)} instead of ${usd(A.a)}.`,
      e: ['A lifecycle rule does this by itself, for example "after 30 days to cheaper storage, after 365 days delete".', 'Cheap storage has a price for reading, and a minimum time, often 30 to 180 days. For files that people still open, it can cost more.', 'Old versions of files and uploads that stopped halfway also cost money. Clean them up with a rule too.'],
      v: bars([['all in normal storage', Number(A.a.toFixed(2))], ['old files moved', Number(A.b.toFixed(2))]], ' $ per month'),
      k: k
        ? check(`${big(B.g)} GB: ${B.old}% moves to storage for ${p(B.cold)} per GB, and the rest stays at ${p(B.hot)}. What does it cost per month?`, usd(B.b), [usd(B.a), usd(B.g * B.cold), usd(B.g * B.old / 100 * B.hot + B.g * (100 - B.old) / 100 * B.cold)], `${big(B.g * (100 - B.old) / 100)} GB normal and ${big(B.g * B.old / 100)} GB cheap.`)
        : check(`${big(B.g)} GB cost ${p(B.hot)} per GB. ${B.old}% can move to ${p(B.cold)} per GB. How much do you save each month?`, usd(B.a - B.b), [usd(B.b), usd(B.a), usd(B.a * B.old / 100)], `${big(B.g * B.old / 100)} GB × ${short(B.hot - B.cold, 3)}.`),
      c: `awk 'BEGIN { printf "%.2f\\n", ${A.g} * ${A.old / 100} * (${A.hot} - ${A.cold}) }'`, o: (A.a - A.b).toFixed(2),
    };
  }),
  P('scale-policy', 'hard', (r) => {
    const make = () => { const z = r.int(2, 4), q = r.int(5, 60) * 100, s = r.int(2, 12) * 50, t = r.pick([50, 60, 70, 80]), one = s * t / 100, n = Math.ceil(q / one), per = Math.ceil(n / (z - 1)); return { z, q, s, t, one, n, per, all: per * z }; };
    const A = make(), B = make(), k = r.int(0, 1); need(A.n > 2 && B.n > 2 && A.n < 80 && B.n < 80);
    return {
      q: `${big(A.q)} requests per second, ${A.s} per server at 100%, target ${A.t}%. How many servers do you need so that one of ${A.z} zones may fail?`,
      a: `${A.all}: ${A.per} in each zone. At ${A.t}% a server handles ${A.one}, so ${A.n} are needed, and ${A.z - 1} ${A.z === 2 ? 'zone' : 'zones'} must be able to carry them.`,
      e: [`Normally the servers then run at about ${short(100 * A.q / (A.all * A.s), 0)}%. This looks like waste, but it is the price for surviving a failure.`, 'You cannot count on autoscaling at that moment. If a zone fails, everyone in it asks for new servers at once.', 'More zones are cheaper: with 2 zones you need twice the servers, with 3 only one and a half times.'],
      v: table(['Step', 'Number'], [['Per server at the target', A.one], ['Needed for the load', A.n], ['Per zone', A.per], [`In ${A.z} zones`, A.all]], [3]),
      k: k
        ? check(`${big(B.q)} requests per second. One server handles ${B.s} at 100%, and you plan for ${B.t}%. How many servers does the load need (without a reserve for failures)?`, B.n, [Math.ceil(B.q / B.s), B.n + 1, B.n - 1], `${B.q} ÷ ${B.one}, rounded up.`)
        : check(`The load needs ${B.n} servers. They are spread evenly over ${B.z} zones, and one zone may fail. How many servers do you run in total?`, B.all, [Math.ceil(B.n / B.z) * B.z, B.n + 1, B.n * 2, B.all + B.z], `${B.z - 1} ${B.z === 2 ? 'zone must' : 'zones must'} carry ${B.n}, so ${B.per} per zone.`),
      c: `awk 'BEGIN { print ${A.q} / (${A.s} * ${A.t / 100}) }'   # then round up`,
    };
  }),
  P('iam-decision', 'hard', (r) => {
    const ACT = ['GetObject', 'PutObject', 'DeleteObject', 'ListBucket'], make = () => { const b = r.some(WORDS, 2), st = Array.from({ length: 3 }, (_, i) => ({ e: i === 1 ? 'Deny' : r.pick(['Allow', 'Allow', 'Deny']), a: r.pick([...ACT, '*']), b: r.pick([...b, '*']) })), q = { a: r.pick(ACT), b: r.pick(b) }, hit = st.filter((s) => (s.a === '*' || s.a === q.a) && (s.b === '*' || s.b === q.b)), res = hit.some((s) => s.e === 'Deny') ? 'explicit deny' : hit.length ? 'allowed' : 'no rule fits'; need(st.some((s) => s.e === 'Allow') && new Set(st.map((s) => JSON.stringify(s))).size === 3); return { st, q, hit, res }; };
    const A = make(), B = make(), T = { allowed: 'yes, an Allow fits and no Deny', 'explicit deny': 'no, a Deny fits', 'no rule fits': 'no, nothing allows it' }, say = (m) => m.st.map((s) => `${s.e} ${s.a} on ${s.b}`).join('; ');
    return {
      q: `Rules: ${say(A)}. May the user do ${A.q.a} on ${A.q.b}?`,
      a: `${T[A.res][0].toUpperCase()}${T[A.res].slice(1)}. The order of the rules does not matter: a Deny always wins, and without an Allow the answer is no.`,
      e: ['Check in this order: is there a Deny that fits? Then no. Is there an Allow that fits? Then yes. Otherwise no.', '`s3:ListBucket` belongs to the bucket itself, and `s3:GetObject` to the objects in it (`bucket/*`). Mixing them up is the most common reason for "Access Denied".', 'Avoid `*` for actions and resources. Tools such as IAM Access Analyzer show which rights are really used.'],
      v: table(['Rule', 'Fits?'], A.st.map((s) => [`${s.e} ${s.a} on ${s.b}`, A.hit.includes(s) ? 'yes' : 'no']), A.st.map((s, i) => (A.hit.includes(s) ? i : -1)).filter((i) => i >= 0)),
      k: check(`Rules: ${say(B)}. May the user do ${B.q.a} on ${B.q.b}?`, T[B.res], Object.values(T).filter((x) => x !== T[B.res]), B.hit.length ? `These fit: ${B.hit.map((s) => `${s.e} ${s.a} on ${s.b}`).join('; ')}.` : 'None of the rules fits this action and this name.'),
      c: `aws iam simulate-principal-policy --policy-source-arn arn:aws:iam::123456789012:role/shop \\\n  --action-names s3:${A.q.a} --resource-arns "arn:aws:s3:::${A.q.b}${A.q.a === 'ListBucket' ? '' : '/*'}"`,
    };
  }),
  P('in-range', 'hard', (r) => {
    const make = () => { const p = r.int(20, 28), a = r.int(1, 250), size = 2 ** (32 - p), at = r.int(0, Math.floor(65536 / size) - 2) * size, ip = (n) => `10.${a}.${n >> 8}.${n & 255}`; return { p, a, size, at, ip, net: `${ip(at)}/${p}`, last: ip(at + size - 1) }; };
    const A = make(), B = make(), k = r.int(0, 1), inn = B.ip(B.at + r.int(1, B.size - 2)), out = [B.ip(B.at + B.size + r.int(0, 9)), B.ip(B.at + B.size + r.int(10, 200) % B.size + (B.size > 10 ? 10 : 0)), `10.${B.a + 1}.${B.at >> 8}.${B.at & 255}`];
    return {
      q: `Which addresses belong to ${A.net}?`,
      a: `From ${A.ip(A.at)} to ${A.last}. The range has 2^${32 - A.p} = ${big(A.size)} addresses.`,
      e: [`The next range of the same size starts at ${A.ip(A.at + A.size)}. Two subnets may not overlap.`, 'The start must fit the size: a /26 can begin at .0, .64, .128 or .192, but not at .10.', 'In firewall rules, a small number after the slash opens a lot. 0.0.0.0/0 is the whole internet, and /32 is exactly one address.'],
      v: table(['', 'Address'], [['First', A.ip(A.at)], ['Last', A.last], ['Next range', A.ip(A.at + A.size)]]),
      k: k ? check(`Which address is in ${B.net}?`, inn, out, `The range goes from ${B.ip(B.at)} to ${B.last}.`) : check(`What is the last address of ${B.net}?`, B.last, [B.ip(B.at + B.size), B.ip(B.at + B.size / 2 - 1), B.ip(B.at + 2 * B.size - 1)], `${big(B.size)} addresses, starting at ${B.ip(B.at)}.`),
      c: `python3 -c "import ipaddress; n = ipaddress.ip_network('${A.net}'); print(n[0], n[-1], n.num_addresses)"`,
    };
  }),
  P('break-even', 'hard', (r) => {
    const make = () => { const od = r.int(4, 60) / 100, off = r.pick([20, 25, 30, 35, 40, 50, 60]), res = od * (100 - off) / 100, h = r.int(8, 24), use = h / 24 * 100; need(Math.abs(use - (100 - off)) > 3); return { od, off, res, h, use, a: od * h * 30, b: res * 24 * 30 }; };
    const A = make(), B = make(), k = r.int(0, 1), m = (x) => usd(Math.round(x * 100) / 100), better = (x) => (x.a < x.b ? 'on-demand' : 'reserved'); [A, B].forEach((x) => { clean(x.a); clean(x.b); });
    return {
      q: `On-demand costs ${usd(A.od)} per hour. Reserved is ${A.off}% cheaper but is paid all the time. What is better for ${A.h} hours a day?`,
      a: `${better(A)[0].toUpperCase()}${better(A).slice(1)}. In 30 days, on-demand costs ${m(A.a)} and reserved ${m(A.b)}.`,
      e: [`Simple rule: with ${A.off}% off, reserved pays from ${100 - A.off}% use. Here the server runs ${short(A.use, 0)}% of the time.`, 'Reserve only what surely runs for the whole time, such as the lowest load at night. Cover the rest with on-demand or spot.', 'Before you reserve, choose the right size. A discount on a server that is too large is still a waste.'],
      v: bars([['on-demand', Number(A.a.toFixed(2))], ['reserved', Number(A.b.toFixed(2))]], ' $ in 30 days'),
      k: k
        ? check(`On-demand ${usd(B.od)} per hour, reserved ${B.off}% cheaper but paid for 24 hours. The server runs ${B.h} hours a day. What is cheaper in 30 days?`, `${better(B)}, ${m(Math.min(B.a, B.b))}`, [`${better(B) === 'reserved' ? 'on-demand' : 'reserved'}, ${m(Math.max(B.a, B.b))}`, `both the same, ${m(B.a)}`], `On-demand ${m(B.a)}, reserved ${m(B.b)}.`)
        : check(`Reserved is ${B.off}% cheaper than ${usd(B.od)} per hour on-demand, but is paid all the time. What does one reserved server cost in 30 days?`, m(B.b), [m(B.od * 720), m(B.b * B.h / 24), m(B.od * 720 * B.off / 100)].filter((x) => x !== m(B.b)), `720 hours × ${short(B.res, 4)}.`),
      c: `awk 'BEGIN { printf "%.2f %.2f\\n", ${A.od} * ${A.h} * 30, ${A.od} * ${(100 - A.off) / 100} * 720 }'`, o: `${A.a.toFixed(2)} ${A.b.toFixed(2)}`,
    };
  }),
  P('concurrency', 'hard', (r) => {
    const make = () => { const q = r.int(2, 80) * 10, ms = r.int(2, 40) * 50, l = q * ms / 1000; return { q, ms, l, cap: r.pick([100, 200, 500, 1000]) }; };
    const A = make(), B = make(), k = r.int(0, 2), pool = r.int(2, 20), db = r.int(5, 40), inst = r.int(3, 30);
    need(Number.isInteger(A.l) && Number.isInteger(B.l) && A.l > 1 && B.l > 1);
    const [ask, right, wrongs, why] = [
      [`${B.q} requests arrive per second, and each takes ${B.ms} ms. How many run at the same time on average?`, B.l, [B.q, B.l * 2, B.q * 1000 / B.ms, B.l + B.q].map((x) => Math.round(x)), `${B.q} × ${B.ms / 1000}.`],
      [`At most ${B.cap} calls may run at once, and each takes ${B.ms} ms. How many requests per second can you handle?`, big(Math.floor(B.cap * 1000 / B.ms)), [big(B.cap), big(Math.round(B.cap * B.ms / 1000)), big(Math.floor(B.cap * 2000 / B.ms))], `${B.cap} ÷ ${B.ms / 1000}.`],
      [`${inst} copies of a service each keep ${pool} database connections. The database allows ${inst * pool + db}. How many more copies can start?`, Math.floor(db / pool), [db, Math.floor(db / pool) + 1, Math.floor(db / pool) + 2], `${inst * pool} are in use, and ${db} are left.`],
    ][k];
    return {
      q: `${A.q} requests per second arrive, and each takes ${A.ms} ms. How many run at the same time?`,
      a: `About ${A.l}: ${A.q} × ${A.ms / 1000} seconds. This is Little’s law: at the same time = arrivals per second × time each one takes.`,
      e: [`With functions, that means about ${A.l} copies. If each opens a database connection, the database must allow ${A.l}. Use a connection pooler between them.`, `If a slow database makes each request take twice as long, ${A.l * 2} run at once, although the traffic is the same. So one slow part fills up everything.`, 'Limits protect you: a maximum number of copies, short timeouts, and a queue for work that can wait.'],
      v: bars([['requests per second', A.q], ['at the same time', A.l]], ''),
      k: check(ask, right, wrongs, why),
      c: `awk 'BEGIN { print ${A.q} * ${A.ms} / 1000 }'`, o: String(A.l),
    };
  }),
];
