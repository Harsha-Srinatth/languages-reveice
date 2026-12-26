import { P, table, cells, bars, steps, check, need, short, big, sum, and, NAMES } from './kit.js';

const UNITS = [['year', 31536000], ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
const long = (s) => { const [u, n] = UNITS.find(([, x]) => s >= x) ?? UNITS[4], x = s / n, t = x < 10 ? short(x, 1) : big(Math.round(x)); return `${t} ${u}${t === '1' ? '' : 's'}`; };
const pct = (x) => `${short(x * 100, 1)}%`;
const KINDS = [['digits', 10], ['small letters', 26], ['small letters and digits', 36], ['large and small letters', 52], ['letters and digits', 62]];
const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export default [
  P('guess-time', 'medium', (r) => {
    const make = () => { const [kind, n] = r.pick(KINDS), len = r.int(4, 12), speed = r.pick([100, 500, 1000, 2000, 10000, 50000, 1000000, 20000000, 1000000000, 5000000000]), s = n ** len / speed; need(s > 2 && s < 3e12 && n ** len < 9e15 * speed); return { kind, n, len, speed, s }; }, A = make(), B = make();
    return {
      q: `A password has ${A.len} random characters: ${A.kind}. An attacker with a stolen hash tries ${big(A.speed)} each second. How long do all possibilities take?`,
      a: `About ${long(A.s)}. There are ${A.n} to the power of ${A.len} possibilities. On average, half of the time is enough.`,
      e: [`One character more makes it ${A.n} times longer: ${long(A.s * A.n)}. So length helps most.`, `The website decides about the speed. A slow hash such as Argon2 allows few tries per second, and a quick one such as SHA-256 allows billions. And all of this is only true for random characters. Names and dates are tried first.`],
      v: table(['Characters', 'All possibilities take'], [A.len - 1, A.len, A.len + 1].map((l) => [String(l), long(A.n ** l / A.speed)]), [1]),
      k: check(`${B.len} random characters, ${B.kind} (${B.n} kinds), ${big(B.speed)} tries per second. How long do all possibilities take?`, long(B.s), [long(B.s * B.n), long(B.s / B.n), long(B.s * B.n * B.n)], `${B.n} to the power of ${B.len}, divided by ${big(B.speed)}.`),
      c: `kinds, length, per_second = ${A.n}, ${A.len}, ${A.speed}\nprint(kinds ** length // per_second, "seconds")`, o: `${BigInt(A.n) ** BigInt(A.len) / BigInt(A.speed)} seconds`,
    };
  }),
  P('who-may', 'medium', (r) => {
    const ACTIONS = ['read orders', 'change orders', 'delete orders', 'see salaries', 'add users', 'export data', 'change prices', 'read logs'], ROLES = ['support', 'sales', 'finance', 'admin', 'auditor'];
    const make = () => { const roles = r.some(ROLES, 3).map((n) => [n, r.some(ACTIONS, r.int(2, 3))]), mine = r.some(roles, 2), may = new Set(mine.flatMap((x) => x[1])), not = ACTIONS.filter((a) => !may.has(a)); return { roles, mine, may: [...may], not, who: r.pick(NAMES) }; }, A = make(), B = make(), k = r.int(0, 1); need(A.may.length > 2 && B.may.length > 2 && B.not.length > 2);
    const text = (m) => m.roles.map(([n, a]) => `${n} (${a.join(', ')})`).join('; '), ask = r.pick(A.not), third = B.roles.find((x) => !B.mine.includes(x));
    return {
      q: `Roles and what they allow: ${text(A)}. ${A.who} has the roles ${and(A.mine.map((x) => x[0]))}. May ${A.who} "${ask}"?`,
      a: `No. Both roles together allow: ${A.may.join(', ')}. What is not on the list is forbidden.`,
      e: ['Several roles are added together. This is how rights pile up when people change jobs and keep the old role.', 'The code should ask "may this user do this?" and not "is this user an admin?". Then you can change a role later without touching the program.'],
      v: table(['Role', 'Allows', `${A.who} has it`], A.roles.map((x) => [x[0], x[1].join(', '), A.mine.includes(x) ? 'yes' : 'no'])),
      k: k ? check(`Roles: ${text(B)}. ${B.who} has ${and(B.mine.map((x) => x[0]))}. What may ${B.who} do?`, r.pick(B.may), r.some([...third[1].filter((a) => !B.may.includes(a)), ...r.some(B.not, B.not.length)].filter((a, i, l) => l.indexOf(a) === i).slice(0, 3), 3), `Only ${B.may.join(', ')}.`)
        : check(`Roles: ${text(B)}. ${B.who} has ${and(B.mine.map((x) => x[0]))}. What may ${B.who} NOT do?`, third[1].find((a) => B.not.includes(a)) ?? r.pick(B.not), r.some(B.may, 3), `Allowed are only ${B.may.join(', ')}.`),
      c: `roles = {${A.roles.map(([n, a]) => `"${n}": {${a.map((x) => `"${x}"`).join(', ')}}`).join(',\n         ')}}\nmay = ${A.mine.map((x) => `roles["${x[0]}"]`).join(' | ')}\nprint("${ask}" in may, len(may))`, o: `False ${A.may.length}`,
    };
  }),
  P('biggest-risk', 'medium', (r) => {
    const THINGS = ['stolen laptop', 'fake invoice by mail', 'server without updates', 'fire in the server room', 'lost backup disk', 'angry former employee', 'public cloud storage', 'shared admin password', 'outage of the provider', 'old test account'];
    const make = () => { const xs = r.some(THINGS, 4).map((n) => [n, r.int(1, 5), r.int(1, 5)]).map((x) => [...x, x[1] * x[2]]), by = [...xs].sort((a, b) => b[3] - a[3]); need(by[0][3] > by[1][3] && by.at(-1)[3] < by.at(-2)[3]); return { xs, by }; }, A = make(), B = make(), k = r.int(0, 2);
    const list = (m) => m.xs.map(([n, a, b]) => `${n} ${a} and ${b}`).join(', '), top = B.by[k === 2 ? 3 : 0], rest = B.by.filter((x) => x !== top);
    return {
      q: `Each risk has two numbers from 1 to 5, how likely and how bad: ${list(A)}. Which one do you treat first?`,
      a: `${A.by[0][0][0].toUpperCase()}${A.by[0][0].slice(1)}: ${A.by[0][1]} × ${A.by[0][2]} = ${A.by[0][3]}.`,
      e: ['The numbers are estimates. They help a group to talk about the same thing, and they are not a measurement.', 'Look separately at everything with a 5 for "how bad". A company may not survive it, even if it is unlikely. For each risk, write down what you do, who does it, and until when.'],
      v: table(['Risk', 'Likely', 'Bad', 'Product'], A.by.map((x) => x.map(String)), [0]),
      k: check(`How likely and how bad, from 1 to 5: ${list(B)}. Which risk has the ${k === 2 ? 'smallest' : 'largest'} product?`, top[0], rest.map((x) => x[0]), `${top[1]} × ${top[2]} = ${top[3]}.`),
      c: `risks = {${A.xs.map(([n, a, b]) => `"${n}": (${a}, ${b})`).join(',\n         ')}}\ntop = max(risks, key=lambda n: risks[n][0] * risks[n][1])\nprint(top, risks[top][0] * risks[top][1])`, o: `${A.by[0][0]} ${A.by[0][3]}`,
    };
  }),
  P('real-owner', 'medium', (r) => {
    const BRANDS = ['mybank', 'postbox', 'bigshop', 'taxoffice', 'cityclub', 'paylater'], OTHER = ['verify', 'secure-login', 'account-help', 'support-team', 'update-now', 'gift-center'], TLD = ['com', 'net', 'org'];
    const make = () => {
      const b = r.pick(BRANDS), o = r.pick(OTHER), t = r.pick(TLD), n = r.int(10, 99), kind = r.int(0, 3), own = kind === 3 ? `${b}.com` : `${o}${n}.${t}`;
      const host = [`${b}.com.${own}`, `${b}-${r.pick(['help', 'login', 'id'])}.${own}`, `${own}`, `${r.pick(['www', 'login', 'my'])}.${own}`][kind];
      return { b, own, host, url: `https://${host}/${kind === 2 ? `${b}.com/login` : r.pick(['login', 'pay', 'account', 'start'])}`, real: kind === 3 };
    }, A = make(), B = make(), parts = A.host.split('.');
    return {
      q: `A mail from "${A.b}" leads to ${A.url}. The real address is ${A.b}.com. Who gets your password there?`,
      a: `${A.own}. ${A.real ? 'This is the real one.' : `This is not ${A.b}.com. Do not type anything, and report the mail.`}`,
      e: ['Take the part between // and the next slash. The end of it is the owner, here the last two parts. Everything in front of it can be chosen freely by the owner. Everything after the slash too.', 'For endings such as .co.in, the last three parts count. It is safest not to follow links in mails at all, but to open the site yourself. A password manager helps: it stays silent on the wrong address.'],
      v: cells([['Host', parts, [parts.length - 2, parts.length - 1]]], 'Marked: the owner.'),
      k: check(`Who owns the page ${B.url}?`, B.own, B.real ? [`${B.host}`, `${B.url.split('/').pop()}.com`, `${B.b}.net`] : [r.pick([`${B.b}.com`, `www.${B.b}.com`]), 'Both of them together'], 'The end of the host name counts, before the first slash.'),
      c: `from urllib.parse import urlsplit\n\nhost = urlsplit("${A.url}").hostname\nprint(".".join(host.split(".")[-2:]))`, o: A.own,
    };
  }),
  P('lost-hours', 'medium', (r) => {
    const make = () => { const every = r.pick([4, 6, 8, 12, 24]) * 60, first = r.int(0, 3) * 60, at = r.int(8 * 12, 23 * 12 + 11) * 5, last = first + Math.floor((at - first) / every) * every, gb = r.int(2, 40) * 100, speed = r.pick([100, 200, 300, 400, 500]); return { every, first, at, last, lost: at - last, gb, speed, back: gb / speed }; }, A = make(), B = make(), k = r.int(0, 1), hm = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`), say = (m) => (m.every === 1440 ? `once a day at ${clock(m.first)}` : `every ${m.every / 60} hours, beginning at ${clock(m.first)}`); need(A.lost > 0 && B.lost > 0 && A.lost !== 60 && Number.isInteger(A.back * 10) && Number.isInteger(B.back * 10));
    return {
      q: `Backups run ${say(A)}. At ${clock(A.at)}, ransomware locks everything. How much work is lost, and how long does it take to bring back ${big(A.gb)} GB at ${A.speed} GB per hour?`,
      a: `${hm(A.lost)} of work, because the last backup is from ${clock(A.last)}. Bringing it back takes ${short(A.back, 1)} hour${A.back === 1 ? '' : 's'}.`,
      e: ['These are two different numbers. RPO: how much data may be lost at most? It decides how often you make a backup. RTO: how long may it take until all is running again? It decides how you bring it back.', 'First make sure that the attacker is out and the backup is clean. Otherwise you bring the problem back too. This often takes longer than the copying.'],
      v: steps([[clock(A.last), 'last backup', ''], [clock(A.at), 'everything is locked', `${hm(A.lost)} lost`], ['+ cleaning', 'close the hole first', ''], [`+ ${short(A.back, 1)} h`, 'data is back', '']]),
      k: k ? check(`Backups run ${say(B)}. At ${clock(B.at)}, all data is destroyed. How much work is lost?`, hm(B.lost), [hm(B.every), hm(B.every - B.lost), hm(B.lost + B.every), hm(B.lost + 60)], `The last backup is from ${clock(B.last)}.`)
        : check(`${big(B.gb)} GB must come back from the backup, at ${B.speed} GB per hour. How long does it take?`, `${short(B.back, 1)} h`, [`${short(B.back * 2, 1)} h`, `${short(B.back / 2, 1)} h`, `${short(B.back + 1, 1)} h`], `${big(B.gb)} divided by ${B.speed}.`),
      c: `every, first, attack = ${A.every}, ${A.first}, ${A.at}        # minutes since midnight\nlast = first + (attack - first) // every * every\nprint(attack - last, "minutes lost")`, o: `${A.lost} minutes lost`,
    };
  }),
  P('false-alarms', 'hard', (r) => {
    const make = () => { const all = r.pick([10000, 20000, 50000, 100000, 200000]), bad = r.pick([5, 10, 20, 40, 50, 100]), hit = r.pick([80, 90, 95, 100]), wrong = r.pick([0.5, 1, 2, 3, 5]), t = bad * hit / 100, f = (all - bad) * wrong / 100; return { all, bad, hit, wrong, t, f, p: t / (t + f) }; }, A = make(), B = make(), ok = (m) => m.p > 0.001 && m.p < 0.5 && m.t % 1 !== 0.5 && Math.abs(m.f % 1 - 0.5) > 0.01; need(ok(A) && ok(B));
    return {
      q: `${big(A.all)} logins a day, ${A.bad} of them are attacks. The alarm finds ${A.hit}% of the attacks, but also rings for ${A.wrong}% of the normal logins. How many of the alarms are real?`,
      a: `${pct(A.p)}. About ${big(Math.round(A.t))} real alarms and ${big(Math.round(A.f))} false ones.`,
      e: ['Attacks are rare, so even a small mistake with the many normal logins gives far more messages than the attacks do.', 'What helps: combine rare signs, group messages that belong together, and remove alarms that nobody acts on. Lowering the false rate brings much more than finding the last percent of the attacks.'],
      v: bars([['real', Math.round(A.t)], ['false', Math.round(A.f)]], ' alarms'),
      k: check(`${big(B.all)} logins, ${B.bad} attacks. The alarm finds ${B.hit}% of the attacks and rings for ${B.wrong}% of the normal ones. Which share of the alarms is real?`, pct(B.p), [pct(1 - B.p), `${B.hit}%`, `${100 - B.wrong}%`], `${short(B.t, 1)} real ones and about ${big(Math.round(B.f))} false ones.`),
      c: `logins, attacks = ${A.all}, ${A.bad}\nreal = attacks * ${A.hit} / 100\nfalse = (logins - attacks) * ${A.wrong} / 100\nprint(round(real), round(false))`, o: `${Math.round(A.t)} ${Math.round(A.f)}`,
    };
  }),
  P('repair-order', 'hard', (r) => {
    const PLACES = ['login server', 'shop', 'test computer', 'printer', 'mail server', 'database', 'wiki', 'camera'];
    const make = () => { const xs = r.some(PLACES, 4).map((n) => ({ n, s: r.int(41, 99) / 10, a: r.int(0, 3) === 0, i: r.int(0, 1) === 1 })), by = [...xs].sort((x, y) => (y.a - x.a) || (y.i - x.i) || (y.s - x.s)), top = [...xs].sort((x, y) => y.s - x.s); need(new Set(xs.map((x) => x.s)).size === 4 && top[0] !== by[0]); return { xs, by, top }; }, A = make(), B = make(), k = r.int(1, 2);
    const say = (m) => m.xs.map((x) => `${x.n} (${x.s.toFixed(1)}${x.a ? ', under attack' : ''}${x.i ? ', on the internet' : ''})`).join(', ');
    return {
      q: `Weak points with their CVSS number: ${say(A)}. The rule: first what is under attack, then what is on the internet, then the higher number. In which order do you repair?`,
      a: `First the ${A.by.map((x) => x.n).join(', then the ')}. The highest number, ${A.top[0].s.toFixed(1)} on the ${A.top[0].n}, is not first.`,
      e: ['The number says how bad a hole can be in general. It does not know your network, and it does not know if somebody uses the hole today.', 'If you cannot repair at once: switch the function off, block the way to it, or watch it more closely. Write it down with a date.'],
      v: table(['Order', 'Where', 'CVSS', 'Under attack', 'Internet'], A.by.map((x, i) => [String(i + 1), x.n, x.s.toFixed(1), x.a ? 'yes' : 'no', x.i ? 'yes' : 'no']), [0]),
      k: check(`${say(B)}. First what is under attack, then what is on the internet, then the higher number. Which one is number ${k}?`, B.by[k - 1].n, [B.top.find((x) => x !== B.by[k - 1]).n, ...B.by.filter((x, i) => i !== k - 1).map((x) => x.n)], `The order is ${B.by.map((x) => x.n).join(', ')}.`),
      c: `holes = [${A.xs.map((x) => `("${x.n}", ${x.s.toFixed(1)}, ${x.a ? 'True' : 'False'}, ${x.i ? 'True' : 'False'})`).join(',\n         ')}]\nholes.sort(key=lambda h: (h[2], h[3], h[1]), reverse=True)\nprint([h[0] for h in holes])`, o: `[${A.by.map((x) => `'${x.n}'`).join(', ')}]`,
    };
  }),
  P('token-check', 'hard', (r) => {
    const APPS = ['shop', 'admin', 'reports', 'mail'], WHY = { sign: 'Refused: the signature is wrong', aud: 'Refused: made for another app', exp: 'Refused: it is too old', gone: 'Refused: the user logged out', ok: 'Accepted' };
    const make = () => { const [app, other] = r.some(APPS, 2), made = r.int(8 * 12, 20 * 12) * 5, life = r.pick([5, 10, 15, 30, 60]), now = made + r.int(1, Math.ceil(life * 1.6)), aud = r.int(0, 3) ? app : other, sign = r.int(0, 4) > 0, gone = r.int(0, 3) === 0; const why = !sign ? 'sign' : aud !== app ? 'aud' : now >= made + life ? 'exp' : gone ? 'gone' : 'ok'; return { app, made, life, now, aud, sign, gone, why }; }, A = make(), B = make();
    const say = (m) => `signature ${m.sign ? 'right' : 'wrong'}, for "${m.aud}", made at ${clock(m.made)}, valid for ${m.life} minutes, ${m.gone ? 'on' : 'not on'} the list of logged-out tokens`, late = (m) => m.now >= m.made + m.life;
    return {
      q: `The app "${A.app}" gets a token at ${clock(A.now)}: ${say(A)}. It checks in this order: signature, app, time, logged out. What happens?`,
      a: `${WHY[A.why]}. ${{ sign: 'Nothing else in it can be believed, so the check stops here.', aud: `It is for "${A.aud}". Without this check, a token for a harmless app would open an important one.`, exp: `It ended at ${clock(A.made + A.life)}.`, gone: 'It would still be valid until ' + clock(A.made + A.life) + ', so only the list stops it.', ok: `It is valid until ${clock(A.made + A.life)}.` }[A.why]}`,
      e: ['The signature always comes first. Before that, everything in the token is only something that a stranger has written.', 'A signed token cannot be taken back by itself. So give it a short life, and keep a small list of those that ended early.'],
      v: table(['Check', 'Value', 'Good?'], [['Signature', A.sign ? 'right' : 'wrong', A.sign], ['App', A.aud, A.aud === A.app], ['Time', `until ${clock(A.made + A.life)}`, !late(A)], ['Logged out', A.gone ? 'yes' : 'no', !A.gone]].map(([a, b, c]) => [a, b, c ? 'yes' : 'no'])),
      k: check(`App "${B.app}", time ${clock(B.now)}. Token: ${say(B)}. Checked in the order signature, app, time, logged out. What happens?`, WHY[B.why], r.some(Object.values(WHY).filter((x) => x !== WHY[B.why]), 3), B.why === 'ok' ? `All four are fine. It ends at ${clock(B.made + B.life)}.` : `The first check that fails decides.${B.why === 'exp' ? ` It ended at ${clock(B.made + B.life)}.` : ''}`),
      c: `t = {"signature_ok": ${A.sign ? 'True' : 'False'}, "app": "${A.aud}", "made": ${A.made}, "minutes": ${A.life}, "logged_out": ${A.gone ? 'True' : 'False'}}\n\ndef check(t, app, now):\n    if not t["signature_ok"]: return "wrong signature"\n    if t["app"] != app: return "wrong app"\n    if now >= t["made"] + t["minutes"]: return "too old"\n    return "logged out" if t["logged_out"] else "accepted"\n\nprint(check(t, "${A.app}", ${A.now}))`, o: { sign: 'wrong signature', aud: 'wrong app', exp: 'too old', gone: 'logged out', ok: 'accepted' }[A.why],
    };
  }),
  P('through-layers', 'hard', (r) => {
    const L = [['mail filter', 80, 98], ['people who notice it', 40, 90], ['second factor', 80, 99], ['program on the computer', 50, 90]];
    const make = () => { const n = r.pick([1000, 2000, 5000, 10000, 20000, 50000]), ls = r.some(L, r.int(2, 3)).map(([name, lo, hi]) => [name, r.int(lo, hi)]); let left = n; const log = ls.map(([name, p]) => [name, p, left = left * (100 - p) / 100]); need(left >= 1 && Math.abs(left % 1 - 0.5) > 0.01); return { n, ls, log, left }; }, A = make(), B = make(), f = (x) => (x < 100 ? short(x, 1) : big(Math.round(x))), say = (m) => m.ls.map(([n, p]) => `${n} ${p}%`).join(', ');
    return {
      q: `${big(A.n)} fake mails arrive. These layers stop them one after the other: ${say(A)}. How many get through everything?`,
      a: `About ${f(A.left)}. ${A.log.map(([name, p, x]) => `After "${name}", ${100 - p}% remain: ${f(x)}`).join('. ')}.`,
      e: ['You multiply what each layer lets through. So several average layers together are stronger than a single very good one.', 'This only works if the layers fail for different reasons. If the same stolen account opens all of them, they are really only one.'],
      v: bars([['arrive', A.n], ...A.log.map(([name, , x]) => [`after ${name}`, Number(x.toFixed(1))])], ''),
      k: check(`${big(B.n)} fake mails. Layers: ${say(B)}. How many get through everything?`, f(B.left), [f(B.log[0][2]), f(B.n - B.left), f(B.left * 10), f(B.log.at(-2)[2])], `${big(B.n)}${B.ls.map(([, p]) => ` × ${short((100 - p) / 100, 2)}`).join('')}.`),
      c: `left = ${A.n}\nfor stops in (${A.ls.map((x) => x[1]).join(', ')}):\n    left = left * (100 - stops) / 100\nprint(round(left), "get through")`, o: `${Math.round(A.left)} get through`,
    };
  }),
  P('which-attack', 'hard', (r) => {
    const make = () => {
      const ip = () => `203.0.113.${r.int(2, 250)}`, one = [ip(), r.int(1, 2), r.int(300, 5000), 'Brute force'], many = r.int(150, 900), two = [ip(), many, many + r.int(0, 60), 'Spraying'], ok = r.int(5, 60), three = [ip(), ok, ok + r.int(1, 12), 'Normal'], w = r.int(1, 2), four = [ip(), w, w + r.int(3, 9), 'Forgotten password'];
      const xs = r.some([one, two, three, four], 4); need(new Set(xs.map((x) => x[0])).size === 4); return { xs };
    }, A = make(), B = make(), get = (m, t) => m.xs.find((x) => x[3] === t), k = r.pick(['Brute force', 'Spraying']), say = (m) => m.xs.map(([ip, a, n]) => `${ip}: ${n} on ${a} account${a > 1 ? 's' : ''}`).join('; ');
    const s = get(A, 'Spraying'), b = get(A, 'Brute force');
    return {
      q: `Failed logins in ten minutes, for each source: ${say(A)}. The large office of a customer uses one address, ${get(A, 'Normal')[0]}. Which sources attack, and in which way?`,
      a: `${b[0]} tries many passwords on ${b[1] === 1 ? 'one account' : 'two accounts'} (brute force). ${s[0]} tries one or two passwords on ${s[1]} accounts (spraying).`,
      e: ['Divide the attempts by the accounts. A very high number is brute force. About 1, with very many accounts, is spraying. A lock after five attempts per account only stops the first one.', 'An address alone is not proof: a whole office or a mobile network can stand behind it. So slow it down or ask for a second factor, before you block everybody there. Then check if one of the attempts was successful.'],
      v: table(['Source', 'Attempts', 'Accounts', 'Per account', 'Probably'], A.xs.map(([ip, a, n, t]) => [ip, big(n), String(a), short(n / a, 1), t]), [A.xs.indexOf(b), A.xs.indexOf(s)]),
      k: check(`Failed logins in ten minutes: ${say(B)}. Which source looks like ${k === 'Spraying' ? 'password spraying' : 'brute force'}?`, get(B, k)[0], [get(B, k === 'Spraying' ? 'Brute force' : 'Spraying')[0], ...r.some([get(B, 'Normal')[0], get(B, 'Forgotten password')[0]], 2)], k === 'Spraying' ? 'Very many accounts, with about one attempt each.' : 'Very many attempts on one or two accounts.'),
      c: `sources = {${A.xs.map(([ip, a, n]) => `"${ip}": (${n}, ${a})`).join(',\n           ')}}\nfor ip, (attempts, accounts) in sources.items():\n    if attempts / accounts > 50:\n        print(ip, "brute force")\n    elif accounts > 100:\n        print(ip, "spraying")`, o: A.xs.filter((x) => x === b || x === s).map((x) => `${x[0]} ${x === b ? 'brute force' : 'spraying'}`).join('\n'),
    };
  }),
];
