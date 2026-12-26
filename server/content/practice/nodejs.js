import { posix } from 'node:path';
import { P, table, cells, vs, flow, steps, bars, check, need, sum, and, short, NAMES, WORDS, CITIES } from './kit.js';

export default [
  P('loop-order', 'medium', (r) => {
    const KIND = { sync: (l) => `console.log('${l}');`, micro: (l) => `Promise.resolve().then(() => console.log('${l}'));`, timer: (l) => `setTimeout(() => console.log('${l}'), 0);` };
    const make = () => { const n = r.int(4, 5), L = r.some([...'ABCDEFGH'], n), k = L.map(() => r.pick(Object.keys(KIND))); need(new Set(k).size === 3); const pick = (t) => L.filter((_, i) => k[i] === t); return { L, k, out: [...pick('sync'), ...pick('micro'), ...pick('timer')], code: L.map((l, i) => KIND[k[i]](l)) }; };
    const A = make(), B = make(), of = (m, ...t) => t.flatMap((x) => m.L.filter((_, i) => m.k[i] === x)).join(' ');
    return {
      q: `In which order are ${A.L.join(', ')} printed: ${A.L.map((l, i) => `${l} ${{ sync: 'directly', micro: 'in a promise', timer: 'in setTimeout 0' }[A.k[i]]}`).join(', ')}?`,
      a: `${A.out.join(' ')}. First the normal code, then the promises, then the timers. Inside each group, the order stays.`,
      e: ['`setTimeout(…, 0)` does not mean "now". It means "as soon as nothing else is waiting".', 'The code after an `await` behaves like the inside of `.then`.', 'A long loop holds up both groups. No timer can interrupt running JavaScript.'],
      v: table(['Letter', 'Where', 'Group'], A.L.map((l, i) => [l, { sync: 'directly', micro: 'promise', timer: 'setTimeout' }[A.k[i]], { sync: '1st', micro: '2nd', timer: '3rd' }[A.k[i]]])),
      k: check(`What is printed?\n${B.code.join(' ')}`, B.out.join(' '), [B.L.join(' '), of(B, 'sync', 'timer', 'micro'), of(B, 'micro', 'sync', 'timer')], 'Normal code, then promises, then timers.'),
      c: A.code.join('\n'), o: A.out.join('\n'),
    };
  }),
  P('path-join', 'medium', (r) => {
    const make = () => { const w = r.some(WORDS, 4), a = r.pick([[`/${w[0]}/${w[1]}`, '..', w[2], `${w[3]}.txt`], [w[0], `./${w[1]}`, '../..', w[2]], [`/${w[0]}/`, `/${w[1]}`, `${w[2]}.js`], [`/${w[0]}/${w[1]}/${w[2]}`, '../..', w[3]], [w[0], w[1], '..', `../${w[2]}/${w[3]}`]]); return { a, w, out: posix.join(...a) }; };
    const A = make(), B = make(), js = (a) => a.map((x) => `'${x}'`).join(', ');
    return {
      q: `What is path.join(${js(A.a)})?`,
      a: `\`${A.out}\`. It joins the parts with one slash, and each \`..\` removes the folder before it.`,
      e: ['`path.resolve` is different: it works like `cd`. A part that starts with `/` begins again at the top, and the result is always a full path.', 'Never join a path from user input without a check. `../../etc/passwd` leaves your folder. After joining, test that the result still starts with it.', 'On Windows the result has `\\`. `path.posix` always uses `/`.'],
      v: flow([...A.a.map((x) => [x, '']), [A.out, 'result']]),
      k: check(`What is path.posix.join(${js(B.a)})?`, B.out, [B.a.join('/').replace(/\/+/g, '/'), posix.join(...B.a.filter((x) => !/^\.\.(\/\.\.)?$/.test(x))), `/${B.a.at(-1).replace(/^(\.\.\/)+/, '')}`, B.a.at(-1), `./${B.out}`], 'Join with slashes, and let each .. remove one folder.'),
      c: `import { posix } from 'node:path';\nconsole.log(posix.join(${js(A.a)}));`, o: A.out,
    };
  }),
  P('url-parts', 'medium', (r) => {
    const make = () => { const p = r.int(2, 9) * 1000 + r.int(1, 99), w = r.some(WORDS, 3), n = r.int(2, 99), h = r.pick(['shop.com', 'api.site.org', 'my.app.io']); return { p, w, n, h, u: `https://${h}:${p}/${w[0]}/${w[1]}?page=${n}&sort=${w[2]}#top` }; };
    const A = make(), B = make(), parts = (m) => ({ pathname: `/${m.w[0]}/${m.w[1]}`, host: `${m.h}:${m.p}`, hostname: m.h, search: `?page=${m.n}&sort=${m.w[2]}`, "searchParams.get('sort')": m.w[2], origin: `https://${m.h}:${m.p}` }), key = r.pick(Object.keys(parts(B))), all = parts(B);
    return {
      q: `Which parts does new URL('${A.u}') have?`,
      a: `The host is \`${A.h}:${A.p}\`, the pathname \`/${A.w[0]}/${A.w[1]}\`, and the search \`?page=${A.n}&sort=${A.w[2]}\`.`,
      e: ['The part after `#` is never sent to the server. The browser keeps it.', '`searchParams.get()` always gives text or null. Turn numbers into numbers yourself and check them.', 'Use `URL` instead of cutting the text yourself. It also handles special signs.'],
      v: table(['Property', 'Value'], Object.entries(parts(A))),
      k: check(`u = new URL('${B.u}'). What is u.${key}?`, all[key], [key === 'host' ? all.hostname : all.host, all.pathname, `${all.pathname}${all.search}`, all.origin], { host: 'host includes the port, hostname does not.', hostname: 'hostname is the name without the port.', pathname: 'The path, without the part after the question mark.', search: 'Everything from the question mark up to the #.', origin: 'Protocol, name and port.' }[key] ?? 'The value that belongs to sort.'),
      c: `const u = new URL('${A.u}');\nconsole.log(u.host);\nconsole.log(u.pathname);\nconsole.log(Number(u.searchParams.get('page')) + 1);`, o: `${A.h}:${A.p}\n/${A.w[0]}/${A.w[1]}\n${A.n + 1}`,
    };
  }),
  P('utf8-bytes', 'medium', (r) => {
    const S = ['é', 'ñ', 'ü', '₹', '€', 'अ', '😀', '🎉'], make = () => { const t = `${r.pick(WORDS)}${r.pick(S)}${r.pick(['', r.pick(S)])}${r.int(1, 99)}`; return { t, b: Buffer.byteLength(t), l: t.length, n: [...t].length }; };
    const A = make(), B = make();
    return {
      q: `How many bytes does '${A.t}' need in UTF-8?`,
      a: `${A.b} bytes, although you see ${A.n} signs. Simple letters and digits need 1 byte, é needs 2, ₹ needs 3, and an emoji needs 4.`,
      e: [`\`.length\` gives ${A.l}. JavaScript counts in units of 16 bits, and an emoji takes two of them.`, '`Content-Length` must be in bytes. With `text.length`, the end of the answer is cut off as soon as someone uses an accent.', 'Do not cut a Buffer in the middle of a sign. For streams use `TextDecoder` or `setEncoding("utf8")`.'],
      v: table(['Sign', 'Bytes'], [...new Set(A.t)].map((c) => [c, Buffer.byteLength(c)])),
      k: check(`What is Buffer.byteLength('${B.t}')?`, B.b, [B.n, B.l, B.b + 1, B.b - 1], [...B.t].map((c) => Buffer.byteLength(c)).join(' + ') + '.'),
      c: `const text = '${A.t}';\nconsole.log(Buffer.byteLength(text), text.length, [...text].length);`, o: `${A.b} ${A.l} ${A.n}`,
    };
  }),
  P('stringify', 'medium', (r) => {
    const V = [['undefined', undefined], ['null', null], ['NaN', NaN], ['true', true], ["''", ''], ['() => 1', () => 1], ['[undefined]', [undefined]], ['new Date(0)', new Date(0)]];
    const make = () => { const k = r.some(WORDS, 3), v = [...r.some(V, 2), [String(r.int(1, 99))]].map((x) => (x.length > 1 ? x : [x[0], Number(x[0])])); return { k, v, src: `{ ${k.map((x, i) => `${x}: ${v[i][0]}`).join(', ')} }`, out: JSON.stringify(Object.fromEntries(k.map((x, i) => [x, v[i][1]]))) }; };
    const A = make(), B = make(), naive = (m, f) => `{${m.k.map((x, i) => `"${x}":${f(m.v[i])}`).join(',')}}`;
    return {
      q: `What does JSON.stringify(${A.src}) give?`,
      a: `\`${A.out}\`. Properties with undefined or a function are left out. NaN becomes null, and a date becomes text.`,
      e: ['In an array, undefined becomes null, because leaving it out would move the other items.', 'So a copy made with `JSON.parse(JSON.stringify(x))` loses things. Use `structuredClone(x)` for copies.', 'An object that contains itself throws an error, and so does a BigInt.'],
      v: table(['Property', 'Value', 'In JSON'], A.k.map((x, i) => [x, A.v[i][0], JSON.stringify({ x: A.v[i][1] }) === '{}' ? 'left out' : JSON.stringify(A.v[i][1])])),
      k: check(`What is JSON.stringify(${B.src})?`, B.out, [naive(B, (v) => (JSON.stringify(v[1]) ?? 'null')), naive(B, (v) => v[0]), naive(B, (v) => `"${v[0].replaceAll("'", '')}"`)], 'Undefined and functions are left out, and NaN becomes null.'),
      c: `console.log(JSON.stringify(${A.src}));`, o: A.out,
    };
  }),
  P('stream-chunks', 'hard', (r) => {
    const make = () => { const c = r.pick([16, 32, 64, 128, 256]), s = r.int(300, 9000); need(s % c); return { c, s, n: Math.ceil(s / c), last: s % c }; };
    const A = make(), B = make(), kind = r.int(0, 1), mb = r.int(2, 40) * 5, u = r.int(5, 90);
    return {
      q: `A file of ${A.s} KB is read as a stream with pieces of ${A.c} KB. How many pieces come, and how large is the last one?`,
      a: `${A.n} pieces, and the last has ${A.last} KB. ${A.s} ÷ ${A.c}, rounded up.`,
      e: [`Only about one piece is in memory at a time: ${A.c} KB instead of ${A.s} KB. With 100 users at once, that is the difference between working and crashing.`, 'The size is set with `highWaterMark`. For files, 64 KB is the default.', 'A piece can end in the middle of a line or a word. To read line by line, use `readline` or keep the rest for the next piece.'],
      v: bars([['readFile', A.s], ['stream', A.c]], ' KB', 'Memory for one user.'),
      k: kind
        ? check(`${B.s} KB in pieces of ${B.c} KB. How large is the last piece?`, `${B.last} KB`, [`${B.c} KB`, `${B.c - B.last} KB`, `${B.n} KB`], `${B.n - 1} full pieces are ${(B.n - 1) * B.c} KB.`)
        : check(`${u} users each download a file of ${mb} MB at the same time. The server uses readFile for each request. About how much memory do the files need?`, `${u * mb} MB`, [`${mb} MB`, `${u} MB`, `${u + mb} MB`], `${u} × ${mb}. With streams, it would be only some MB.`),
      c: `import { Readable } from 'node:stream';\nconst file = Buffer.alloc(${A.s});\nlet pieces = 0, last = 0;\nfunction* cut() { for (let i = 0; i < file.length; i += ${A.c}) yield file.subarray(i, i + ${A.c}); }\nfor await (const piece of Readable.from(cut())) { pieces++; last = piece.length; }\nconsole.log(pieces, last);`, o: `${A.n} ${A.last}`,
    };
  }),
  P('pool-time', 'hard', (r) => {
    const make = () => { const t = Array.from({ length: r.int(4, 6) }, () => r.int(1, 9)), w = r.int(2, 3), free = Array(w).fill(0), start = t.map((x) => { const i = free.indexOf(Math.min(...free)), at = free[i]; free[i] += x; return [i, at]; }); return { t, w, start, all: Math.max(...free), seq: sum(t), par: Math.max(...t) }; };
    const A = make(), B = make(), s = (m) => m.t.join(', ');
    return {
      q: `Jobs take ${s(A)} seconds, and at most ${A.w} may run at once. How long does it all take?`,
      a: `${A.all} seconds. A new job starts as soon as a place is free. One after another it would be ${A.seq}, and all at once ${A.par}.`,
      e: ['Starting thousands of requests with `Promise.all` overloads the other server, or you get "too many requests". A limit keeps it stable.', '`Promise.all` on groups is slower than this: each group waits for its slowest job.', 'Take a small library such as `p-limit`, or start a few workers that share one list, as below.'],
      v: table(['Job', 'Place', 'From', 'To'], A.t.map((x, i) => [`${x} s`, A.start[i][0] + 1, A.start[i][1], A.start[i][1] + x])),
      k: check(`Jobs of ${s(B)} seconds start in this order, at most ${B.w} at once. When is everything finished?`, `after ${B.all} seconds`, [B.seq, B.par, Math.ceil(B.seq / B.w), B.all + 1, B.all + 2].map((x) => `after ${x} seconds`), `The places are busy until the last job ends at ${B.all}.`),
      c: `const jobs = [${s(A)}], ends = Array(${A.w}).fill(0); // when each place is free\nfor (const t of jobs) {\n  const place = ends.indexOf(Math.min(...ends));\n  ends[place] += t;\n}\nconsole.log(Math.max(...ends));`, o: String(A.all),
    };
  }),
  P('semver-range', 'hard', (r) => {
    const v = (a) => a.join('.'), make = () => { const a = [r.int(1, 9), r.int(1, 12), r.int(1, 12)], k = r.pick(['^', '~']); const yes = k === '^' ? [a[0], a[1] + r.int(1, 5), r.int(0, 9)] : [a[0], a[1], a[2] + r.int(1, 9)]; const no = [[a[0] + 1, 0, 0], k === '~' ? [a[0], a[1] + r.int(1, 3), a[2]] : [a[0], a[1] - 1, a[2] + 5], [a[0], a[1], a[2] - 1]]; return { a, k, yes, no }; };
    const A = make(), B = make(), top = (m) => (m.k === '^' ? [m.a[0] + 1, 0, 0] : [m.a[0], m.a[1] + 1, 0]);
    return {
      q: `Which versions does "${A.k}${v(A.a)}" in package.json allow?`,
      a: `From ${v(A.a)} up to, but not including, ${v(top(A))}. ${A.k === '^' ? '`^` keeps the first number.' : '`~` keeps the first two numbers.'}`,
      e: ['Below 1.0.0 the rule is stricter: `^0.3.1` allows only 0.3.x, because everything may still change.', 'The lock file decides what is really installed. The range counts only when you update.', 'The numbers are a promise by the author, not a guarantee. Tests tell you whether an update is safe.'],
      v: table(['Version', 'Allowed?'], [[v(A.yes), 'yes'], ...A.no.map((x) => [v(x), 'no'])], [0]),
      k: check(`Which version fits "${B.k}${v(B.a)}"?`, v(B.yes), r.some(B.no, 3).map(v), `Allowed: from ${v(B.a)} to below ${v(top(B))}.`),
      c: `const num = (v) => v.split('.').reduce((n, x) => n * 1000 + Number(x), 0);\nconst fits = (v) => num(v) >= num('${v(A.a)}') && num(v) < num('${v(top(A))}');\nconsole.log(fits('${v(A.yes)}'), fits('${v(A.no[0])}'));`, o: 'true false',
    };
  }),
  P('nested-loop', 'hard', (r) => {
    const make = () => { const L = r.some([...'ABCDEFGHJK'], 6), v = r.int(0, 2); const [a, b, c, d, e, f] = L;
      return v === 0 ? { L, code: [`setTimeout(() => { console.log('${a}'); Promise.resolve().then(() => console.log('${b}')); }, 0);`, `setTimeout(() => console.log('${c}'), 0);`, `Promise.resolve().then(() => { console.log('${d}'); setTimeout(() => console.log('${e}'), 0); });`, `console.log('${f}');`], out: [f, d, a, b, c, e], w: [[f, d, a, c, b, e], [f, d, e, a, b, c]] }
        : v === 1 ? { L, code: [`async function run() { console.log('${a}'); await null; console.log('${b}'); }`, `setTimeout(() => console.log('${c}'), 0);`, 'run();', `Promise.resolve().then(() => console.log('${d}')).then(() => console.log('${e}'));`, `console.log('${f}');`], out: [a, f, b, d, e, c], w: [[a, b, f, d, e, c], [f, a, b, d, e, c]] }
          : { L, code: [`console.log('${a}');`, `queueMicrotask(() => { console.log('${b}'); queueMicrotask(() => console.log('${c}')); });`, `setTimeout(() => console.log('${d}'), 0);`, `Promise.resolve().then(() => console.log('${e}'));`, `console.log('${f}');`], out: [a, f, b, e, c, d], w: [[a, f, b, c, e, d], [a, f, b, e, d, c]] }; };
    const A = make(), B = make();
    return {
      q: `What does this program print, with the letters ${[...A.L].sort().join(', ')}, when promises and timers are nested?`,
      a: `${A.out.join(' ')}. All waiting promises run before the next timer, also those that were added in the meantime.`,
      e: ['After every single timer, Node empties the promise queue completely. That is why a promise made inside a timer runs before the next timer.', 'An `async` function runs normally up to its first `await`. Only the rest waits.', 'Danger: a promise that always adds another one starves the timers and the network.'],
      v: steps(A.out.map((x, i) => [`print ${x}`, '', A.out.slice(0, i + 1).join(' ')])),
      k: check(`What is the order?\n${B.code.join(' ')}`, B.out.join(' '), B.w.map((x) => x.join(' ')), 'Normal code first. Then all promises, also new ones, before each timer.'),
      c: A.code.join('\n'), o: A.out.join('\n'),
    };
  }),
  P('token-bucket', 'hard', (r) => {
    const make = () => { const cap = r.int(3, 8), rate = r.int(1, 3), t = [0], n = [r.int(2, 9)]; for (let i = 0; i < 2; i++) { t.push(t.at(-1) + r.int(1, 4)); n.push(r.int(1, 9)); } let left = cap, at = 0; const rows = t.map((x, i) => { left = Math.min(cap, left + (x - at) * rate); at = x; const has = left, ok = Math.min(left, n[i]); left -= ok; return [x, has, n[i], ok, n[i] - ok]; }); return { cap, rate, rows, ok: sum(rows.map((x) => x[3])), no: sum(rows.map((x) => x[4])) }; };
    const A = make(), B = make(), say = (m) => m.rows.map((x) => `${x[2]} at second ${x[0]}`).join(', '); need(A.no > 0 && B.no > 0 && B.ok !== B.no);
    return {
      q: `A limiter holds ${A.cap} tokens and gets ${A.rate} new per second. Requests: ${say(A)}. How many are refused?`,
      a: `${A.no}, and ${A.ok} pass. Each request takes one token. When none is left, the answer is 429, "too many requests".`,
      e: ['This is the token bucket. It allows short bursts, but on average not more than the refill rate.', 'With several servers, the tokens must be in one shared place such as Redis. Otherwise everyone gets the limit once per server.', 'Send a `Retry-After` header, so that good clients know when to come back.'],
      v: table(['Second', 'Tokens', 'Requests', 'Pass', 'Refused'], A.rows),
      k: check(`Bucket of ${B.cap} tokens, full at the start, +${B.rate} per second. Requests: ${say(B)}. How many are refused?`, B.no, [B.ok, Math.max(0, sum(B.rows.map((x) => x[2])) - B.cap), B.no + 1, B.no + 2], `Tokens before each burst: ${B.rows.map((x) => x[1]).join(', ')}. ${B.ok} pass.`),
      c: `let tokens = ${A.cap}, last = 0, refused = 0;\nfor (const [second, requests] of [${A.rows.map((x) => `[${x[0]}, ${x[2]}]`).join(', ')}]) {\n  tokens = Math.min(${A.cap}, tokens + (second - last) * ${A.rate});\n  last = second;\n  const ok = Math.min(tokens, requests);\n  tokens -= ok;\n  refused += requests - ok;\n}\nconsole.log(refused);`, o: String(A.no),
    };
  }),
];
