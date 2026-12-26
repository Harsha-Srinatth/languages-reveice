import { P, table, flow, bars, steps, vs, tree, check, need, fix, short, big, sum, list, quoted, and, NAMES } from './kit.js';

const TOOLS = ['find_order', 'cancel_order', 'send_mail', 'search_docs', 'create_invoice', 'refund', 'list_customers', 'get_price', 'book_room', 'read_file'];
const SCOPES = { find_order: 'orders:read', cancel_order: 'orders:write', refund: 'orders:write', send_mail: 'mail:send', read_mail: 'mail:read', search_docs: 'docs:read', edit_doc: 'docs:write', create_invoice: 'billing:write', find_invoice: 'billing:read', list_customers: 'crm:read', add_customer: 'crm:write', book_room: 'calendar:write' };
const py = (v) => (typeof v === 'string' ? `'${v}'` : String(v));

export default [
  P('connections', 'medium', (r) => {
    const make = () => ({ a: r.int(3, 25), s: r.int(3, 40) }), A = make(), B = make(), saved = r.int(0, 1);
    return {
      q: `${A.a} AI apps should use ${A.s} services. How many connections do you build with MCP, and how many without?`,
      a: `${A.a + A.s} with MCP and ${A.a * A.s} without. With a standard you add, without one you multiply.`,
      e: ['Each app learns MCP once, and each service gets one server.', `One more app costs 1 connection with MCP, but ${A.s} without.`],
      v: bars([['without MCP', A.a * A.s], ['with MCP', A.a + A.s]], ' connections'),
      k: check(saved ? `${B.a} apps and ${B.s} services: how many connections does MCP save?` : `${B.a} apps and ${B.s} services: how many connections do you build with MCP?`, saved ? B.a * B.s - B.a - B.s : B.a + B.s, [B.a * B.s, saved ? B.a + B.s : B.a * B.s - B.a - B.s, B.a * B.s - B.s], saved ? `${B.a} × ${B.s} - (${B.a} + ${B.s}).` : `${B.a} + ${B.s}.`),
      c: `apps, services = ${A.a}, ${A.s}\nprint(apps + services, apps * services)`, o: `${A.a + A.s} ${A.a * A.s}`,
    };
  }),
  P('match-ids', 'medium', (r) => {
    const make = () => { const ids = r.ints(4, 1, 60).sort((a, b) => a - b), t = r.some(TOOLS, 4), back = r.some([0, 1, 2, 3], r.int(2, 3)), open = [0, 1, 2, 3].filter((i) => !back.includes(i)), look = r.pick(back); return { ids, t, back, open, look }; }, A = make(), B = make();
    return {
      q: `You sent ${A.ids.map((n, i) => `${n} ${A.t[i]}`).join(', ')}. The answers ${and(A.back.map((i) => A.ids[i]))} came back, in this order. What is still open?`,
      a: `${and(A.open.map((i) => `${A.ids[i]} (${A.t[i]})`))}. Answers are matched by their id, not by their order.`,
      e: ['The server may finish a quick request before a slow one, even if the slow one came first.', 'Never use an id again while its answer is still missing. Otherwise nobody knows what the answer belongs to.'],
      v: table(['id', 'Tool', 'Answer'], A.ids.map((n, i) => [String(n), A.t[i], A.back.includes(i) ? `came as number ${A.back.indexOf(i) + 1}` : 'open']), A.open),
      k: check(`Sent: ${B.ids.map((n, i) => `${n} ${B.t[i]}`).join(', ')}. An answer with id ${B.ids[B.look]} arrives as number ${B.back.indexOf(B.look) + 1}. Which tool does it belong to?`, B.t[B.look], [B.t[B.back.indexOf(B.look)], ...B.t.filter((_, i) => i !== B.look)], `Request ${B.ids[B.look]} was ${B.t[B.look]}. The order does not matter.`),
      c: `sent = {${A.ids.map((n, i) => `${n}: '${A.t[i]}'`).join(', ')}}\nfor answer_id in ${list(A.back.map((i) => A.ids[i]))}:\n    sent.pop(answer_id)\nprint(sent)`, o: `{${A.open.map((i) => `${A.ids[i]}: '${A.t[i]}'`).join(', ')}}`,
    };
  }),
  P('valid-values', 'medium', (r) => {
    const make = () => {
      const kinds = r.some(['open', 'paid', 'sent', 'closed', 'late', 'new'], 3), lo = r.int(1, 5) * 10, hi = lo + r.int(2, 9) * 10;
      const good = () => ({ state: r.pick(kinds), limit: r.int(lo, hi) });
      const bad = r.some([
        { v: { state: r.pick(['done', 'waiting', 'gone']), limit: r.int(lo, hi) }, why: 'the state is not in the list' },
        { v: { state: r.pick(kinds), limit: hi + r.int(1, 40) }, why: 'the limit is too high' },
        { v: { state: r.pick(kinds), limit: lo - r.int(1, 9) }, why: 'the limit is too low' },
        { v: { limit: r.int(lo, hi) }, why: 'the state is missing' },
      ], 2);
      const all = r.some([{ v: good() }, ...bad], 3); return { kinds, lo, hi, all, ok: all.findIndex((x) => !x.why) };
    }, A = make(), B = make(), show = (v) => `{${Object.entries(v).map(([k, x]) => `${k}: ${x}`).join(', ')}}`, L = ['A', 'B', 'C'];
    return {
      q: `The schema needs a state (${A.kinds.join(', ')}) and a limit from ${A.lo} to ${A.hi}. Which call is valid: ${A.all.map((x, i) => `${L[i]} ${show(x.v)}`).join(', ')}?`,
      a: `${L[A.ok]}. ${A.all.map((x, i) => (x.why ? `In ${L[i]}, ${x.why}.` : '')).filter(Boolean).join(' ')}`,
      e: ['Check the values before the tool runs, even if the model has seen the schema. It can still make mistakes.', 'Send the reason back as text. "state must be one of these" is enough for the model to repair the call.'],
      v: table(['Call', 'Values', 'Result'], A.all.map((x, i) => [L[i], show(x.v), x.why ?? 'valid']), [A.ok]),
      k: check(`State must be ${B.kinds.join(', ')} and limit ${B.lo} to ${B.hi}, both required. Which call is valid?`, show(B.all[B.ok].v), B.all.filter((x) => x.why).map((x) => show(x.v)), `In the others, ${B.all.filter((x) => x.why).map((x) => x.why).join(', and ')}.`),
      c: `def valid(call):\n    return call.get('state') in ${quoted(A.kinds)} and ${A.lo} <= call.get('limit', -1) <= ${A.hi}\n\ncalls = [${A.all.map((x) => `{${Object.entries(x.v).map(([k, v]) => `'${k}': ${py(v)}`).join(', ')}}`).join(', ')}]\nprint([valid(c) for c in calls])`, o: `[${A.all.map((x) => (x.why ? 'False' : 'True')).join(', ')}]`,
    };
  }),
  P('list-pages', 'medium', (r) => {
    const make = () => { const n = r.int(12, 400), p = r.pick([10, 20, 25, 30, 40, 50]); need(n > p); return { n, p, pages: Math.ceil(n / p), last: n % p || p }; }, A = make(), B = make(), ask = r.int(0, 1);
    return {
      q: `A server has ${A.n} tools and returns ${A.p} at a time. How many requests does the client need?`,
      a: `${A.pages}. The last page has ${A.last}, and without a nextCursor the client knows that it is finished.`,
      e: ['The client sends the cursor from the last answer with the next request. It does not count pages itself.', `${A.n} tools are far too many for one prompt. Let the model search in them, or offer fewer.`],
      v: steps([['Request 1', 'without a cursor', `${A.p} tools, nextCursor`], ...(A.pages > 2 ? [['And so on', 'with the last cursor', `${A.p} tools each`]] : []), [`Request ${A.pages}`, 'with the last cursor', `${A.last} tools, no nextCursor`]]),
      k: check(ask ? `${B.n} tools, ${B.p} on each page. How many are on the last page?` : `${B.n} tools, ${B.p} on each page. How many requests are needed?`, ask ? B.last : B.pages, ask ? [B.p, B.pages, B.last + 1, B.p - B.last] : [B.pages - 1, B.pages + 1, Math.floor(B.n / B.p)], ask ? `${B.pages - 1} full pages hold ${(B.pages - 1) * B.p}. The rest is on the last one.` : `${B.n} / ${B.p}, rounded up.`),
      c: `tools, page = list(range(${A.n})), ${A.p}\ncursor, requests = 0, 0\nwhile cursor is not None:\n    got = tools[cursor:cursor + page]\n    requests += 1\n    cursor = cursor + page if cursor + page < len(tools) else None\nprint(requests, len(got))`, o: `${A.pages} ${A.last}`,
    };
  }),
  P('allowed-tools', 'medium', (r) => {
    const make = () => { const t = r.some(Object.keys(SCOPES), 4), s = t.map((x) => SCOPES[x]), has = r.some([...new Set(s)], 2), ok = t.filter((_, i) => has.includes(s[i])); need(ok.length === 2); return { t, s, has, ok }; }, A = make(), B = make(), no = B.t.filter((x) => !B.ok.includes(x)), who = r.pick(NAMES);
    return {
      q: `${who}’s token allows ${and(A.has)}. The tools need: ${A.t.map((t, i) => `${t} ${A.s[i]}`).join(', ')}. Which tools may ${who} use?`,
      a: `${and(A.ok)}. For the others, the token does not have the right scope.`,
      e: ['A scope is one permission inside a token. Ask only for those that the task needs.', 'The server can leave out the other tools when it lists them. It must still check each call, because someone can send a call by hand.'],
      v: table(['Tool', 'Needs', 'Allowed?'], A.t.map((t, i) => [t, A.s[i], A.has.includes(A.s[i]) ? 'yes' : 'no']), A.t.flatMap((t, i) => (A.ok.includes(t) ? [i] : []))),
      k: check(`The token allows ${and(B.has)}. Needed: ${B.t.map((t, i) => `${t} ${B.s[i]}`).join(', ')}. Which tools may be used?`, and(B.ok), [and(no), and([B.ok[0], no[0]]), and([no[1], B.ok[1]])], 'Compare the needed scope of each tool with the two in the token.'),
      c: `token = {${A.has.map((s) => `'${s}'`).join(', ')}}\nneeds = {${A.t.map((t, i) => `'${t}': '${A.s[i]}'`).join(', ')}}\nprint([tool for tool, scope in needs.items() if scope in token])`, o: quoted(A.ok),
    };
  }),
  P('tool-prompt-cost', 'hard', (r) => {
    const make = () => ({ s: r.int(2, 12), t: r.int(5, 30), d: r.int(8, 40) * 10, n: r.int(4, 25), f: r.int(3, 8) }), all = (m) => m.s * m.t * m.d * m.n, few = (m) => (500 + m.f * m.d) * m.n, A = make(), B = make(), which = r.int(0, 1);
    return {
      q: `${A.s} servers have ${A.t} tools each, ${A.d} tokens per description. A task needs ${A.n} model calls. How many tokens go into descriptions?`,
      a: `${big(all(A))}. All descriptions are sent with each of the ${A.n} calls.`,
      e: [`With a search tool of 500 tokens and only ${A.f} loaded tools it would be ${big(few(A))}.`, 'Prompt caching makes the repeated part cheaper. But the model still has to choose from all of them, and that gets harder with each tool.'],
      v: bars([['all tools', all(A)], [`search + ${A.f} tools`, few(A)]], ' tokens'),
      k: check(which ? `A search tool has 500 tokens and ${B.f} tools of ${B.d} tokens are loaded. How many tokens is that in ${B.n} calls?` : `${B.s} servers, ${B.t} tools each, ${B.d} tokens per tool, ${B.n} calls. How many tokens for descriptions?`, big(which ? few(B) : all(B)), which ? [big((500 + B.f * B.d) * (B.n + 1)), big(B.f * B.d * B.n), big(500 + B.f * B.d * B.n)] : [big(B.s * B.t * B.d * (B.n + 1)), big(B.t * B.d * B.n), big(B.s * B.d * B.n)], which ? `(500 + ${B.f} × ${B.d}) × ${B.n}.` : `${B.s} × ${B.t} × ${B.d} × ${B.n}.`),
      c: `servers, tools, tokens, calls = ${A.s}, ${A.t}, ${A.d}, ${A.n}\nprint(f"{servers * tools * tokens * calls:,} or {(500 + ${A.f} * tokens) * calls:,}")`, o: `${big(all(A))} or ${big(few(A))}`,
    };
  }),
  P('fresh-list', 'hard', (r) => {
    const make = () => { const ttl = r.int(2, 20), n = r.int(5, 8), gaps = Array.from({ length: n - 1 }, () => r.int(1, 9)); const t = [0]; for (const g of gaps) t.push(t.at(-1) + g); let got = -Infinity; const asked = t.filter((x) => { if (x < got + ttl) return false; got = x; return true; }); return { ttl, t, asked }; }, A = make(), B = make();
    need(A.asked.length > 1 && A.asked.length < A.t.length && B.asked.length < B.t.length);
    const naive = Math.floor(B.t.at(-1) / B.ttl) + 1;
    return {
      q: `A tool list may be kept for ${A.ttl} minutes. The app needs it at minute ${A.t.join(', ')}. How often does it ask the server?`,
      a: `${A.asked.length} times, at minute ${and(A.asked)}. In between, it uses the stored list.`,
      e: ['The app asks only when it needs the list and the stored one is too old. It does not ask on a timer.', 'The time is a hint. If a call fails because a tool is gone, the app may ask earlier.'],
      v: table(['Minute', 'What the app does'], A.t.map((x) => [String(x), A.asked.includes(x) ? `asks, good until minute ${x + A.ttl}` : 'uses the stored list']), A.t.flatMap((x, i) => (A.asked.includes(x) ? [i] : []))),
      k: check(`The list is fresh for ${B.ttl} minutes. It is needed at minute ${B.t.join(', ')}. How many requests go to the server?`, B.asked.length, [B.t.length, B.asked.length + 1, B.asked.length - 1, naive].filter((x) => x > 0), `It asks at minute ${and(B.asked)}.`),
      c: `ttl, needed = ${A.ttl}, ${list(A.t)}\nasked = []\nfor minute in needed:\n    if not asked or minute >= asked[-1] + ttl:\n        asked.append(minute)\nprint(asked)`, o: list(A.asked),
    };
  }),
  P('wait-longer', 'hard', (r) => {
    const make = () => { const s = r.int(1, 12), n = r.int(3, 6), cap = r.int(2, 12) * 10; const w = Array.from({ length: n }, (_, i) => Math.min(cap, s * 2 ** i)); return { s, n, cap, w }; }, A = make(), B = make();
    return {
      q: `A client tries again after ${A.s} s and doubles the wait each time, up to ${A.cap} s. How long does it wait before ${A.n} new tries?`,
      a: `${sum(A.w)} seconds: ${A.w.join(' + ')}.`,
      e: ['Waiting longer each time gives a busy server the chance to recover.', 'Add a small random part. Otherwise a thousand clients come back in the same second. And repeat only calls that do no harm if they run twice.'],
      v: bars(A.w.map((w, i) => [`try ${i + 1}`, w]), ' s'),
      k: check(`First wait ${B.s} s, doubled each time, at most ${B.cap} s, ${B.n} tries. How long is the whole wait?`, `${sum(B.w)} s`, [`${B.s * (2 ** B.n - 1)} s`, `${B.s * B.n} s`, `${B.w.at(-1)} s`, `${sum(B.w) - B.w.at(-1)} s`], `${B.w.join(' + ')}.`),
      c: `waits = [min(${A.cap}, ${A.s} * 2 ** i) for i in range(${A.n})]\nprint(waits, sum(waits))`, o: `${list(A.w)} ${sum(A.w)}`,
    };
  }),
  P('choice-score', 'hard', (r) => {
    const make = () => { const t = r.some(TOOLS, 3), n = r.int(5, 8), e = Array.from({ length: n }, () => r.pick(t)), g = e.map((x) => (r.int(1, 10) <= 6 ? x : r.pick(t.filter((y) => y !== x)))); const mix = {}; e.forEach((x, i) => { if (x !== g[i]) { const k = [x, g[i]].sort().join(' and '); mix[k] = (mix[k] ?? 0) + 1; } }); const m = Object.entries(mix).sort((a, b) => b[1] - a[1]); need(m.length > 0 && (m.length === 1 || m[0][1] > m[1][1])); return { t, e, g, right: e.filter((x, i) => x === g[i]).length, top: m[0], n }; }, A = make(), B = make(), pairs = (t) => [[t[0], t[1]], [t[0], t[2]], [t[1], t[2]]].map((p) => p.sort().join(' and '));
    return {
      q: `Expected tools: ${A.e.join(', ')}. The model chose: ${A.g.join(', ')}. How good is it, and what is mixed up most?`,
      a: `${A.right} of ${A.n} are right. It mixes up ${A.top[0]} most, ${A.top[1] === 1 ? 'once' : `${A.top[1]} times`}.`,
      e: ['Start with this pair. Write into both descriptions when to use the one and when the other, or join them into one tool.', 'Measure again with the same questions. An improvement for one pair can make another one worse.'],
      v: table(['Expected', 'Chosen'], A.e.map((x, i) => [x, A.g[i]]), A.e.flatMap((x, i) => (x === A.g[i] ? [] : [i]))),
      k: check(`Expected: ${B.e.join(', ')}. Chosen: ${B.g.join(', ')}. Which two tools are mixed up most?`, B.top[0], pairs(B.t).filter((p) => p !== B.top[0]), `This happens ${B.top[1] === 1 ? 'once' : `${B.top[1]} times`}. ${B.right} of ${B.n} choices are right.`),
      c: `from collections import Counter\nexpected = ${quoted(A.e)}\nchosen = ${quoted(A.g)}\nprint(sum(e == c for e, c in zip(expected, chosen)))\nprint(Counter(' and '.join(sorted(p)) for p in zip(expected, chosen) if p[0] != p[1]).most_common(1))`, o: `${A.right}\n[('${A.top[0]}', ${A.top[1]})]`,
    };
  }),
  P('answer-kind', 'hard', (r) => {
    const CASES = [
      ['the method does not exist', 'error, code -32601', 'The message is wrong, so the answer has an error with a code.'],
      ['the text is not valid JSON', 'error, code -32700', 'The server could not read the message, so it does not know the id either.'],
      ['the weather service behind the tool is down', 'result with isError: true', 'The message was fine. The tool failed, and the model should know it.'],
      ['the order number does not exist', 'result with isError: true', 'The tool ran and found nothing useful. The model can ask for another number.'],
      ['the tool needs the number of guests from the user', 'result with resultType input_required', 'The app asks the user and sends the call again with the answer.'],
      ['the tool finished and found 3 orders', 'result with resultType complete', 'Everything worked.'],
      ['the client uses a version that the server does not know', 'error, code -32022', 'The client can then try an older version.'],
      ['the message has no id, because it is a notification', 'no answer at all', 'Notifications must not be answered.'],
    ];
    const id = r.int(1, 999), tool = r.pick(TOOLS), a = r.pick(CASES), b = r.pick(CASES.filter((c) => c[1] !== a[1])), id2 = r.int(1, 999), t2 = r.pick(TOOLS);
    const noId = (c) => c[1].startsWith('no answer') || c[1].endsWith('-32700'), withId = (c, n) => (noId(c) ? '' : ` with id ${n}`);
    const others = [...new Set(CASES.map((c) => c[1]))].filter((x) => x !== b[1]);
    return {
      q: `An MCP server gets a message about ${tool}${withId(a, id)}, and ${a[0]}. What does it answer?`,
      a: `${a[1].startsWith('no answer') ? 'Nothing.' : `An answer${withId(a, id)}: ${a[1]}.`} ${a[2]}`,
      e: ['Ask yourself first: is the message wrong, or did the work fail? Only the first is a protocol error.', 'The model sees results, but often not protocol errors. So everything the model can repair belongs in a result.'],
      v: table(['What happened', 'Answer'], [a, ...r.some(CASES.filter((c) => c !== a), 3)].map((c) => [c[0], c[1]]), [0]),
      k: check(`A message about ${t2}${withId(b, id2)}: ${b[0]}. What does the server answer?`, b[1], r.some(others, 3), b[2]),
      c: `def answer(message_ok, tool_ok):\n    if not message_ok:\n        return 'error with a code'\n    return f"result, isError: {not tool_ok}"\nprint(answer(False, True), '|', answer(True, False), '|', answer(True, True))`, o: 'error with a code | result, isError: True | result, isError: False',
    };
  }),
];
