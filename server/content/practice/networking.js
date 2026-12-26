import { P, table, cells, bars, steps, check, need, short, big } from './kit.js';

const num = (a) => a.split('.').reduce((n, x) => n * 256 + Number(x), 0);
const ip = (n) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join('.');
const size = (p) => 2 ** (32 - p), base = (n, p) => Math.floor(n / size(p)) * size(p);
const mask = (p) => ip(2 ** 32 - size(p));
const kb = (x) => `${Number(short(x, 1).toString().replaceAll(',', '')).toLocaleString('en-US')} KB`;
const bits = (n) => n.toString(2).padStart(8, '0');
const home = (r) => r.pick([() => `10.${r.int(0, 250)}.${r.int(0, 250)}`, () => `172.${r.int(16, 31)}.${r.int(0, 250)}`, () => `192.168.${r.int(0, 250)}`])();

export default [
  P('binary', 'medium', (r) => {
    const A = r.int(20, 254), B = r.int(17, 254), k = r.int(0, 1), parts = [128, 64, 32, 16, 8, 4, 2, 1].filter((x) => A & x), flip = [...bits(B)].reverse().join('');
    need(flip !== bits(B) && parts.length > 1);
    return {
      q: `An IP address contains the number ${A}. What are its eight bits?`,
      a: `\`${bits(A)}\`, because ${A} = ${parts.join(' + ')}.`,
      e: ['The places are worth 128, 64, 32, 16, 8, 4, 2 and 1. Go from left to right: if the place still fits, write 1 and subtract it. Otherwise write 0.', 'You need this for subnets, because the border between network and device can lie in the middle of a number.'],
      v: cells([['Worth', ['128', '64', '32', '16', '8', '4', '2', '1']], ['Bits', [...bits(A)], [...bits(A)].map((x, i) => (x === '1' ? i : -1)).filter((i) => i >= 0)]]),
      k: k ? check(`Which number is ${bits(B)}?`, B, [parseInt(flip, 2), 255 - B, B ^ 16, B ^ 4], `${[128, 64, 32, 16, 8, 4, 2, 1].filter((x) => B & x).join(' + ')}.`)
        : check(`What is ${B} in eight bits?`, bits(B), [flip, bits(255 - B), bits(B ^ 16), bits(B ^ 4)], `${[128, 64, 32, 16, 8, 4, 2, 1].filter((x) => B & x).join(' + ')} = ${B}.`),
      c: `print(f"{${A}:08b}", int("${bits(A)}", 2))`, o: `${bits(A)} ${A}`,
    };
  }),
  P('room', 'medium', (r) => {
    const make = () => { const need = r.int(5, 4000); let p = 30; while (size(p) - 2 < need) p--; return { need, p, who: r.pick(['devices', 'phones', 'computers', 'sensors', 'cameras']) }; }, A = make(), B = make();
    return {
      q: `A network must have room for ${big(A.need)} ${A.who}. Which prefix is just large enough?`,
      a: `/${A.p}. It has ${big(size(A.p))} addresses, so room for ${big(size(A.p) - 2)}. A /${A.p + 1} would only have ${big(size(A.p + 1) - 2)}.`,
      e: [`The ${32 - A.p} bits that remain give 2 to the power of ${32 - A.p} addresses. The first one is the network, and the last one is for messages to all.`, `The mask is ${mask(A.p)}. In real life, leave room to grow. In the cloud, the provider keeps a few more addresses for itself.`],
      v: bars([[`/${A.p + 1}`, size(A.p + 1) - 2], [`needed`, A.need], [`/${A.p}`, size(A.p) - 2]], ` ${A.who}`),
      k: check(`You need room for ${big(B.need)} ${B.who}. Which is the smallest network that is enough?`, `/${B.p}`, [`/${B.p + 1}`, `/${B.p - 1}`, `/${B.p + 2}`], `/${B.p} has room for ${big(size(B.p) - 2)}, and /${B.p + 1} only for ${big(size(B.p + 1) - 2)}.`),
      c: `need = ${A.need}\nprefix = 30\nwhile 2 ** (32 - prefix) - 2 < need:\n    prefix -= 1\nprint(f"/{prefix}")`, o: `/${A.p}`,
    };
  }),
  P('same-network', 'medium', (r) => {
    const make = () => { const p = r.int(25, 28), net = home(r), a = r.int(1, 254), b = r.int(0, 1) ? r.int(1, 254) : base(a, p) + r.int(1, size(p) - 2); need(a !== b); return { p, net, a, b, na: base(a, p), nb: base(b, p) }; }, A = make(), B = make(), z = size(B.p), inside = [], outside = [];
    for (let x = 1; x < 255; x++) if (x % z && x % z !== z - 1 && x !== B.a) (base(x, B.p) === B.na ? inside : outside).push(x);
    const near = outside.filter((x) => Math.abs(x - B.a) < z * 1.5); need(inside.length && near.length > 4 && B.a % z && B.a % z !== z - 1 && A.a % size(A.p) && A.b % size(A.p) && (A.a + 1) % size(A.p) && (A.b + 1) % size(A.p));
    const yes = A.na === A.nb;
    return {
      q: `Two computers have ${A.net}.${A.a}/${A.p} and ${A.net}.${A.b}/${A.p}. Can they talk directly?`,
      a: yes ? `Yes. Both are in ${A.net}.${A.na}/${A.p}.` : `No. The first is in ${A.net}.${A.na}, and the second in ${A.net}.${A.nb}. They need a router.`,
      e: [`A /${A.p} has ${size(A.p)} addresses. So the networks begin at 0, ${size(A.p)}, ${size(A.p) * 2}${size(A.p) < 128 ? ' and so on' : ''}.`.replace(', 128, 256', ' and 128').replace('0, 128 and', '0 and'), `Take the largest of these numbers that is not above the last number: for ${A.a} it is ${A.na}, and for ${A.b} it is ${A.nb}.`],
      v: table(['Address', 'Network', 'Last address in it'], [[`.${A.a}`, `.${A.na}`, `.${A.na + size(A.p) - 1}`], [`.${A.b}`, `.${A.nb}`, `.${A.nb + size(A.p) - 1}`]]),
      k: check(`Which computer is in the same network as ${B.net}.${B.a}/${B.p}?`, `${B.net}.${r.pick(inside)}`, r.some(near, 3).map((x) => `${B.net}.${x}`), `The network goes from .${B.na} to .${B.na + z - 1}.`),
      c: `import ipaddress as ip\n\na = ip.ip_interface("${A.net}.${A.a}/${A.p}")\nb = ip.ip_interface("${A.net}.${A.b}/${A.p}")\nprint(a.network == b.network, a.network, b.network)`, o: `${yes ? 'True' : 'False'} ${A.net}.${A.na}/${A.p} ${A.net}.${A.nb}/${A.p}`,
    };
  }),
  P('download', 'medium', (r) => {
    const make = () => { const mbit = r.pick([8, 16, 24, 32, 40, 48, 50, 64, 80, 96, 100, 120, 160, 200, 250, 300, 400, 500]), s = r.int(4, 90); return { mbit, s, mb: mbit * s / 8 }; }, A = make(), B = make(); need(Number.isInteger(A.mb) && Number.isInteger(B.mb) && A.mb > 10 && B.mb > 10);
    return {
      q: `A file has ${big(A.mb)} MB. The line has ${A.mbit} Mbit/s. How long does the download take, at best?`,
      a: `${A.s} seconds. ${A.mbit} Mbit/s are ${short(A.mbit / 8, 1)} megabytes per second, because a byte has 8 bits.`,
      e: ['Files are measured in bytes (big B), and lines in bits (small b). People who forget the 8 promise far too much.', 'In real life it is slower: headers take a few percent, others use the line too, and over long distances the waiting for confirmations counts.'],
      v: steps([['File', `${big(A.mb)} MB × 8`, `${big(A.mb * 8)} Mbit`], ['Line', `${A.mbit} Mbit per second`, ''], ['Time', `${big(A.mb * 8)} / ${A.mbit}`, `${A.s} s`]]),
      k: check(`How long do ${big(B.mb)} MB take at ${B.mbit} Mbit/s, at best?`, `${B.s} s`, [`${short(B.s / 8, 1)} s`, `${B.s * 8} s`, `${short(B.s / 2, 1)} s`], `${big(B.mb)} × 8 = ${big(B.mb * 8)} Mbit, divided by ${B.mbit}.`),
      c: `megabytes, mbit_per_s = ${A.mb}, ${A.mbit}\nprint(megabytes * 8 / mbit_per_s, "s")`, o: `${A.s}.0 s`,
    };
  }),
  P('dns-memory', 'medium', (r) => {
    const make = () => { const ttl = r.pick([60, 120, 300, 600, 900, 1800, 3600]), ask = r.int(0, 50) * 10, change = ask + r.int(1, Math.floor(ttl / 10) - 1) * 10, t = r.pick([change + r.int(1, 20) * 10, ask + ttl + r.int(-5, 5) * 10]); return { ttl, ask, change, t, end: ask + ttl, old: t < ask + ttl }; }, A = make(), B = make(); need(A.t > A.change && B.t > B.change && A.t !== A.end && B.t !== B.end);
    return {
      q: `A record has a TTL of ${A.ttl} s. A resolver asks at second ${A.ask}. At second ${A.change}, you change the address. Which one does the resolver give out at second ${A.t}?`,
      a: `The ${A.old ? 'old' : 'new'} one. Its memory is valid until second ${A.end}. ${A.old ? 'Until then it does not ask again.' : 'After that, it asked again and got the new address.'}`,
      e: ['The change itself tells nobody. Each resolver finds out when its own time is over, and so different users see it at different times.', 'Before a move, lower the TTL. But do it early: the long old TTL must run out first.'],
      v: steps([[`${A.ask} s`, 'the resolver asks', `valid until ${A.end}`], [`${A.change} s`, 'you change the address', 'the resolver knows nothing'], [`${A.end} s`, 'the time is over', 'the next question gets the new one']]),
      k: check(`TTL ${B.ttl} s. The resolver asked at second ${B.ask}, and the address changed at second ${B.change}. From which second on does it give out the new address, at the latest?`, B.end, [B.change, B.change + B.ttl, B.ttl, B.ask + 2 * B.ttl], `The old answer is valid from ${B.ask} for ${B.ttl} seconds.`),
      c: `asked, ttl, now = ${A.ask}, ${A.ttl}, ${A.t}\nprint("old" if now < asked + ttl else "new")`, o: A.old ? 'old' : 'new',
    };
  }),
  P('subnet-range', 'hard', (r) => {
    const make = () => { const p = r.pick([20, 21, 22, 23, 25, 26, 27, 28, 29]), a = `${home(r)}.${r.int(1, 254)}`, n = base(num(a), p); return { p, a, n, last: n + size(p) - 1 }; }, A = make(), B = make(), k = r.int(0, 1); need(num(A.a) !== A.n && num(B.a) !== B.n && num(A.a) !== A.last && num(B.a) !== B.last);
    const at = (m) => (m.p > 24 ? 3 : 2), step = (m) => (m.p > 24 ? size(m.p) : size(m.p) / 256), word = ['first', 'second', 'third', 'fourth'];
    return {
      q: `A computer has the address ${A.a}/${A.p}. What are its network and its broadcast address?`,
      a: `Network ${ip(A.n)}, broadcast ${ip(A.last)}. Devices go from ${ip(A.n + 1)} to ${ip(A.last - 1)}.`,
      e: [`The mask is ${mask(A.p)}. In the ${word[at(A)]} number, the networks go in steps of 256 − ${mask(A.p).split('.')[at(A)]} = ${step(A)}.`, `${A.a.split('.')[at(A)]} lies between ${ip(A.n).split('.')[at(A)]} and ${ip(A.last).split('.')[at(A)]}. ${at(A) === 2 ? 'The fourth number starts at 0 and ends at 255.' : 'The broadcast is one before the next network.'}`],
      v: table(['What', 'Address'], [['Network', ip(A.n)], ['First device', ip(A.n + 1)], ['Last device', ip(A.last - 1)], ['Broadcast', ip(A.last)]]),
      k: k ? check(`What is the broadcast address of ${B.a}/${B.p}?`, ip(B.last), [ip(B.n), ip(B.last - 1), ip(B.last + size(B.p)), ip(B.last - size(B.p) / 2)], `The network is ${ip(B.n)}, and the next one starts at ${ip(B.last + 1)}.`)
        : check(`In which network is ${B.a}/${B.p}?`, ip(B.n), [ip(B.n + size(B.p)), ip(B.n - size(B.p)), ip(B.n + size(B.p) / 2)], `Steps of ${step(B)} in the ${word[at(B)]} number.`),
      c: `import ipaddress as ip\n\nn = ip.ip_interface("${A.a}/${A.p}").network\nprint(n.network_address, n.broadcast_address, n.netmask)`, o: `${ip(A.n)} ${ip(A.last)} ${mask(A.p)}`,
    };
  }),
  P('which-route', 'hard', (r) => {
    const NAMES = ['Delhi', 'Pune', 'Chennai', 'Kochi', 'Jaipur', 'Surat'];
    const make = () => {
      const [a, b, c] = [r.int(1, 220), r.int(1, 220), r.int(1, 220)], to = r.some(NAMES, 4);
      const routes = r.some([[`10.${a}.0.0/16`, to[0]], [`10.${a}.${b}.0/24`, to[1]], ['10.0.0.0/8', to[2]], [`10.${a}.${base(b, 28)}.0/20`, to[3]], ['0.0.0.0/0', 'internet']], 5);
      const target = r.pick([`10.${a}.${b}.${c}`, `10.${a}.${base(b, 28) + ((b % 16) + 5) % 16}.${c}`, `10.${a}.${(b + 40) % 250}.${c}`, `10.${(a + 9) % 230}.${b}.${c}`, `${r.pick([8, 52, 142, 203])}.${a}.${b}.${c}`]);
      const fits = routes.filter(([n]) => { const [x, p] = n.split('/'); return base(num(target), Number(p)) === num(x); }).sort((x, y) => y[0].split('/')[1] - x[0].split('/')[1]);
      return { routes, target, fits, best: fits[0] };
    }, A = make(), B = make();
    return {
      q: `A router knows these routes: ${A.routes.map(([n, t]) => `${n} → ${t}`).join(', ')}. Where does it send a packet for ${A.target}?`,
      a: `To ${A.best[1]}. ${A.fits.length > 1 ? `${A.fits.length} routes fit, and ${A.best[0]} is the most exact one.` : 'Only the default route fits.'}`,
      e: ['The number after the slash says how many bits must be equal. The route with the most equal bits wins, wherever it stands in the table.', '0.0.0.0/0 fits every address. So it is used only if nothing else does.'],
      v: table(['Route', 'To', 'Fits?'], A.routes.map((x) => [...x, x === A.best ? 'yes, the longest' : A.fits.includes(x) ? 'yes' : 'no']), [A.routes.indexOf(A.best)]),
      k: check(`Routes: ${B.routes.map(([n, t]) => `${n} → ${t}`).join(', ')}. Where does ${B.target} go?`, B.best[1], r.some([...B.fits.slice(1), ...B.routes.filter((x) => !B.fits.includes(x))].map((x) => x[1]).slice(0, 3), 3), `${B.best[0]} is the longest prefix that fits.`),
      c: `import ipaddress as ip\n\nroutes = {${A.routes.map(([n, t]) => `"${n}": "${t}"`).join(',\n          ')}}\naddress = ip.ip_address("${A.target}")\nfits = [n for n in map(ip.ip_network, routes) if address in n]\nprint(routes[str(max(fits, key=lambda n: n.prefixlen))])`, o: A.best[1],
    };
  }),
  P('firewall-order', 'hard', (r) => {
    const WHO = ['office', 'home', 'partner', 'internet'], PORTS = [22, 80, 443, 3306, 5432];
    const make = () => {
      const [w, w2] = r.some(WHO.slice(0, 3), 2), [p, p2] = r.some(PORTS, 2);
      const rules = [...r.some([['deny', w, p], ['allow', 'any', p], ['allow', w, 'any'], ['deny', 'any', p2], ['allow', w2, p2]], r.int(3, 4)), ['deny', 'any', 'any']];
      const from = r.pick([w, w, w2, 'internet']), port = r.pick([p, p, p2]), hit = rules.findIndex(([, s, x]) => (s === 'any' || s === from) && (x === 'any' || x === port));
      return { rules, from, port, hit, ans: rules[hit][0] };
    }, A = make(), B = make(), line = ([a, s, p]) => `${a} ${s} ${p === 'any' ? 'all ports' : `port ${p}`}`, say = (m) => `${m.ans === 'allow' ? 'Allowed' : 'Blocked'} by rule ${m.hit + 1}`;
    need(A.hit < A.rules.length - 1 || r.int(0, 3) === 0);
    const other = B.rules.findIndex((x, i) => i !== B.hit && (x[1] === 'any' || x[1] === B.from) && (x[2] === 'any' || x[2] === B.port));
    return {
      q: `A firewall reads its rules from the top, and the first that fits counts: ${A.rules.map((x, i) => `${i + 1}. ${line(x)}`).join('; ')}. Somebody from "${A.from}" calls port ${A.port}. What happens?`,
      a: `${say(A)}: ${line(A.rules[A.hit])}. The rules below are not read any more.`,
      e: ['So exact rules must stand above general ones. A general rule at the top makes the ones below useless.', 'The last line, "deny any all ports", is the most important one. What nobody thought of stays closed.'],
      v: table(['Rule', 'Action', 'From', 'Port'], A.rules.map(([a, s, p], i) => [String(i + 1), a, s, String(p)]), [A.hit]),
      k: check(`Rules, the first that fits counts: ${B.rules.map((x, i) => `${i + 1}. ${line(x)}`).join('; ')}. "${B.from}" calls port ${B.port}. What happens?`, say(B), [`${B.ans === 'allow' ? 'Blocked' : 'Allowed'} by rule ${B.hit + 1}`, `${B.rules[other < 0 ? 0 : other][0] === 'allow' ? 'Allowed' : 'Blocked'} by rule ${(other < 0 ? 0 : other) + 1}`, `${B.ans === 'allow' ? 'Blocked' : 'Allowed'} by rule ${(B.hit + 1) % B.rules.length + 1}`, `Blocked by rule ${B.rules.length}`, `Allowed by rule ${B.hit ? B.hit : 2}`], `Rule ${B.hit + 1}, "${line(B.rules[B.hit])}", is the first that fits.`),
      c: `rules = [${A.rules.map(([a, s, p]) => `("${a}", "${s}", ${p === 'any' ? '"any"' : p})`).join(',\n         ')}]\nfor number, (action, source, port) in enumerate(rules, 1):\n    if source in ("any", "${A.from}") and port in ("any", ${A.port}):\n        print(action, "by rule", number)\n        break`, o: `${A.ans} by rule ${A.hit + 1}`,
    };
  }),
  P('window', 'hard', (r) => {
    const make = () => { const kb = r.pick([64, 125, 250, 500, 1000, 2000]), rtt = r.pick([10, 20, 40, 50, 80, 100, 125, 160, 200, 250]), line = r.pick([50, 100, 200, 500, 1000]), top = kb * 8 / rtt; return { kb, rtt, line, top, real: Math.min(top, line) }; }, A = make(), B = make(), k = r.int(0, 1), f = (x) => `${short(x, 1)} Mbit/s`; need(A.top !== A.line && B.top !== B.line);
    const full = B.line * B.rtt / 8;
    return {
      q: `A line has ${A.line} Mbit/s, and a message needs ${A.rtt} ms there and back. The sender may have ${big(A.kb)} KB on the way without a confirmation. How fast can one download be?`,
      a: `${f(A.real)}. The window allows ${big(A.kb)} KB each ${A.rtt} ms, which is ${f(A.top)}. ${A.top < A.line ? 'This is less than the line can do, so the window is the brake.' : 'This is more than the line can do, so the line is the brake.'}`,
      e: ['Top speed is window divided by the time there and back, or the speed of the line, whichever is smaller.', `To fill this line, ${big(Math.round(A.line * A.rtt / 8))} KB must be on the way at once. This is called the bandwidth-delay product.`],
      v: bars([['the window allows', Number(short(A.top, 1).replaceAll(',', ''))], ['the line allows', A.line]], ' Mbit/s'),
      k: k ? check(`Window ${big(B.kb)} KB, ${B.rtt} ms there and back, line ${B.line} Mbit/s. How fast is one download at most?`, f(B.real), [f(B.top < B.line ? B.line : B.top), f(B.real / 8), f(B.real / 2), f(B.real * 2)], `The window allows ${f(B.top)}, and the line ${B.line}.`)
        : check(`How much data must be on the way at once to fill ${B.line} Mbit/s at ${B.rtt} ms there and back?`, kb(full), [kb(full * 8), kb(full / 8), kb(full / 2)], `${B.line} Mbit/s × ${B.rtt} ms / 8.`),
      c: `window_kb, rtt_ms, line = ${A.kb}, ${A.rtt}, ${A.line}\ntop = window_kb * 8 / rtt_ms           # Mbit/s\nprint(f"{min(top, line):.1f} Mbit/s")`, o: `${A.real.toFixed(1)} Mbit/s`,
    };
  }),
  P('round-trips', 'hard', (r) => {
    const PARTS = [['DNS', 1], ['TCP', 1], ['TLS 1.3', 1], ['TLS 1.2', 2]];
    const make = () => { const rtt = r.int(2, 30) * 10, server = r.int(1, 20) * 10, tls = r.int(2, 3), red = r.int(0, 2), one = 2 + PARTS[tls][1]; return { rtt, server, tls, red, trips: one + 1 + red, all: (one + 1 + red) * rtt + server }; }, A = make(), B = make(), red = (m) => (m.red ? `, with ${m.red} redirect${m.red > 1 ? 's' : ''} on the same server` : '');
    return {
      q: `${A.rtt} ms there and back, and the server needs ${A.server} ms. A first visit uses DNS, TCP and ${PARTS[A.tls][0]}${red(A)}. When does the first byte of the page arrive?`,
      a: `After ${big(A.all)} ms: ${A.trips} round trips of ${A.rtt} ms, plus ${A.server} ms for the server.`,
      e: [`DNS 1, TCP 1, ${PARTS[A.tls][0]} needs ${PARTS[A.tls][1]}, the request itself 1${A.red ? `, and ${A.red} for the redirects, which use the open connection` : ''}. Here the answer to a redirect is counted without work for the server, and the DNS server is as far away as the web server.`, `${A.rtt * A.trips > A.server ? 'Most of the time is waiting for the way. A CDN nearby helps more than a quicker server.' : 'Here the server needs more time than the way. So begin there.'} On an open connection, only ${A.rtt + A.server} ms remain.`],
      v: bars([['DNS', A.rtt], ['TCP', A.rtt], [PARTS[A.tls][0], A.rtt * PARTS[A.tls][1]], ...(A.red ? [['redirects', A.rtt * A.red]] : []), ['request', A.rtt], ['server', A.server]], ' ms'),
      k: check(`${B.rtt} ms there and back, server ${B.server} ms, first visit with DNS, TCP and ${PARTS[B.tls][0]}${red(B)}. When does the first byte arrive?`, `${big(B.all)} ms`, [`${big(B.rtt + B.server)} ms`, `${big(B.all - B.rtt)} ms`, `${big(B.trips * (B.rtt + B.server))} ms`, `${big(B.all + B.rtt)} ms`], `${B.trips} round trips of ${B.rtt} ms, and ${B.server} ms.`),
      c: `rtt, server = ${A.rtt}, ${A.server}\ntrips = {"DNS": 1, "TCP": 1, "TLS": ${PARTS[A.tls][1]}, "redirects": ${A.red}, "request": 1}\nprint(sum(trips.values()) * rtt + server, "ms")`, o: `${A.all} ms`,
    };
  }),
];
