import { P, table, flow, bars, steps, vs, plot, check, need, fix, short, big, sum, list } from './kit.js';

const pc = (x, d = 0) => `${fix(100 * x, d)}%`;

export default [
  P('token-bill', 'medium', (r) => {
    const make = () => ({ i: r.int(2, 40) * 1000, o: r.int(1, 9) * 500, pi: r.int(1, 5), po: r.int(6, 20) }), cost = (m) => (m.i * m.pi + m.o * m.po) / 1e6, A = make(), B = make(), runs = r.pick([100, 200, 500, 1000]);
    return {
      q: `Suppose input costs $${A.pi} and output $${A.po} per million tokens. What does a task with ${big(A.i)} tokens in and ${big(A.o)} out cost?`,
      a: `About $${fix(cost(A), 4)}. Multiply each kind of token by its own price and divide by a million.`,
      e: ['Output tokens usually cost several times more than input tokens.', 'Agents still spend most on input, because they send the whole conversation again at every step.'],
      v: table(['', 'Tokens', 'Cost'], [['Input', big(A.i), `$${fix(A.i * A.pi / 1e6, 4)}`], ['Output', big(A.o), `$${fix(A.o * A.po / 1e6, 4)}`]]),
      k: check(`Input is $${B.pi} and output $${B.po} per million tokens. A task uses ${big(B.i)} in and ${big(B.o)} out. What do ${big(runs)} tasks cost?`, `$${fix(cost(B) * runs)}`, [`$${fix((B.i + B.o) * B.pi / 1e6 * runs)}`, `$${fix((B.i * B.po + B.o * B.pi) / 1e6 * runs)}`, `$${fix(cost(B) * runs / 10)}`], `One task costs $${fix(cost(B), 4)}. Multiply by ${big(runs)}.`),
      c: `tokens_in, tokens_out = ${A.i}, ${A.o}\nprint(f"{(tokens_in * ${A.pi} + tokens_out * ${A.po}) / 1_000_000:.4f}")`, o: fix(cost(A), 4),
    };
  }),
  P('call-count', 'medium', (r) => {
    const make = (n) => Array.from({ length: n }, () => r.int(1, 5)), A = make(3), B = make(r.int(3, 6)), tools = r.int(0, 1);
    return {
      q: `An agent asks for ${A.join(', then ')} tools, then answers. How many times was the model called?`,
      a: `${A.length + 1} times: once for each round of tools, and once more to write the answer.`,
      e: [`It ran ${sum(A)} tools, but several tools asked for together need only one model call.`, 'Your code runs the tools. The model only says which ones it wants, then reads the results in the next call.'],
      v: steps([...A.map((n, i) => [`Call ${i + 1}`, `The model asks for ${n} ${n === 1 ? 'tool' : 'tools'}. Your code runs ${n === 1 ? 'it' : 'them'}.`, `${sum(A.slice(0, i + 1))} tools run so far`]), [`Call ${A.length + 1}`, 'The model reads the results and answers', 'done']]),
      k: check(`An agent makes rounds of ${B.join(', ')} tool requests, then answers. How many ${tools ? 'tool runs' : 'model calls'} is that?`, tools ? sum(B) : B.length + 1, [tools ? B.length + 1 : sum(B), tools ? sum(B) + 1 : B.length, sum(B) + B.length + 1], tools ? `Add the rounds: ${B.join(' + ')}.` : `${B.length} rounds, plus the call that writes the answer.`),
      c: `rounds = ${list(A)}\nprint(len(rounds) + 1, "model calls")\nprint(sum(rounds), "tool runs")`, o: `${A.length + 1} model calls\n${sum(A)} tool runs`,
    };
  }),
  P('tools-together', 'medium', (r) => {
    const make = (n) => Array.from({ length: n }, () => r.int(2, 40) / 10), t = (l) => short(sum(l), 1), A = make(3), B = make(r.int(3, 4)), m = r.int(1, 4);
    const max = Math.max(...B);
    return {
      q: `Three tools take ${A.join(', ')} seconds. How much time do you save by running them together?`,
      a: `${short(sum(A) - Math.max(...A), 1)} seconds. One by one takes ${t(A)}. Together you wait only for the slowest, ${Math.max(...A)}.`,
      e: ['This works only when no tool needs the result of another.', 'Be careful with tools that change things. Two edits to the same file at once can clash.'],
      v: bars([['one by one', Number(t(A))], ['together', Math.max(...A)]], ' s'),
      k: check(`The model thinks for ${m} s, then asks for tools that take ${B.join(', ')} s. They run together. How long is this step?`, `${short(m + max, 1)} s`, [`${short(m + sum(B), 1)} s`, `${short(max, 1)} s`, `${short(m + Math.min(...B), 1)} s`], `${m} + the slowest tool, ${max}.`),
      c: `times = ${list(A)}\nprint(f"{sum(times) - max(times):.1f}")`, o: fix(sum(A) - Math.max(...A), 1),
    };
  }),
  P('eval-compare', 'medium', (r) => {
    const make = () => { const n = r.pick([20, 40, 50, 80, 100, 200]), a = r.int(Math.ceil(n * 0.4), Math.floor(n * 0.8)), b = a + r.int(1, Math.floor(n * 0.15)); return { n, a, b }; }, A = make(), B = make(), f = (x) => `${short(x, 1)}`;
    return {
      q: `An agent passed ${A.a} of ${A.n} tests. After a prompt change it passes ${A.b}. How do you report that?`,
      a: `The pass rate went from ${f(100 * A.a / A.n)}% to ${f(100 * A.b / A.n)}%, up ${f(100 * (A.b - A.a) / A.n)} points, on ${A.n} tests.`,
      e: ['Always give the number of tests. On a small set, one or two passes more can be luck.', 'Also check which tests changed. A better total can hide a few new failures.'],
      v: bars([['before', 100 * A.a / A.n], ['after', 100 * A.b / A.n]], '%'),
      k: check(`Passes go from ${B.a} to ${B.b} out of ${B.n} tests. How much did the pass rate rise?`, `${f(100 * (B.b - B.a) / B.n)} points`, [`${f(100 * (B.b - B.a) / B.a)} points`, `${B.b - B.a} points`, `${f(100 * B.b / B.n)} points`], `${B.b - B.a} more passes out of ${B.n}.`),
      c: `before, after, tests = ${A.a}, ${A.b}, ${A.n}\nprint(f"{(after - before) / tests:.1%}")`, o: pc((A.b - A.a) / A.n, 1),
    };
  }),
  P('step-limit', 'medium', (r) => {
    const make = () => { const s = r.int(2, 12) * 1000, t = r.int(4, 40) * 500, w = r.pick([32000, 64000, 100000, 128000, 200000]), k = r.int(2, 8) * 1000; return { s, t, w, k, n: Math.floor((w - s - k) / t) }; }, A = make(), B = make();
    need(A.n > 1 && B.n > 1);
    return {
      q: `A window holds ${big(A.w)} tokens. The start uses ${big(A.s)}, the answer needs ${big(A.k)}, and each step adds ${big(A.t)}. How many steps fit?`,
      a: `${A.n}. Take the fixed parts away first, then divide the rest by the size of a step and round down.`,
      e: ['Tool results usually fill the window, not the thinking. Return only what the model needs.', 'Before it is full, sum up the old steps or save notes to a file.'],
      v: flow([['Window', big(A.w)], ['Fixed parts', big(A.s + A.k)], ['Left for steps', big(A.w - A.s - A.k)], ['Steps', `${A.n}`]]),
      k: check(`Window ${big(B.w)}, start ${big(B.s)}, answer ${big(B.k)}, each step ${big(B.t)}. How many steps fit?`, B.n, [Math.floor(B.w / B.t), B.n + 1, B.n - 1], `(${big(B.w)} - ${big(B.s)} - ${big(B.k)}) / ${big(B.t)}, rounded down.`),
      c: `window, start, answer, step = ${A.w}, ${A.s}, ${A.k}, ${A.t}\nprint((window - start - answer) // step)`, o: String(A.n),
    };
  }),
  P('chain-success', 'hard', (r) => {
    const p = r.int(85, 99), n = r.int(4, 15), q = r.int(80, 99), m = r.int(3, 20);
    need(p !== q);
    return {
      q: `Each step of an agent works ${p}% of the time. How often does a task of ${n} steps succeed?`,
      a: `About ${pc((p / 100) ** n)}. All the steps must work, so multiply ${p / 100} by itself ${n} times.`,
      e: ['Small mistakes add up quickly in long tasks. Fewer steps often help more than a better model.', 'This assumes nothing is repaired. An agent that checks its work and tries again does better.'],
      v: plot('steps', 'chance that all work', [[`${p}% per step`, [1, 5, 10, 15, 20].map((k) => Number(((p / 100) ** k).toFixed(2)))]], 'Points at 1, 5, 10, 15 and 20 steps.'),
      k: check(`Each step works ${q}% of the time, and a task has ${m} steps. How often does the whole task work, with no retries?`, pc((q / 100) ** m), [`${q}%`, pc(Math.max(0, 1 - m * (1 - q / 100))), pc((q / 100) ** (m / 2))], `${q / 100} to the power ${m}.`),
      c: `print(f"{${p / 100} ** ${n}:.0%}")`, o: pc((p / 100) ** n),
    };
  }),
  P('retry-success', 'hard', (r) => {
    const p = r.int(20, 95), n = r.int(2, 4), q = r.int(20, 95), m = r.int(2, 5), f = (x, k) => 1 - (1 - x / 100) ** k;
    return {
      q: `A tool works ${p}% of the time. How likely is success in ${n} tries?`,
      a: `${pc(f(p, n), 1)}. It fails only if every try fails, so take 1 minus the chance of ${n} failures in a row.`,
      e: ['This is true only if the tries are independent. Retrying the same wrong request fails every time.', 'Wait a little longer before each retry, set a limit, and make sure a repeated action cannot do harm, such as charging twice.'],
      v: bars([1, 2, 3, 4].map((k) => [k === 1 ? '1 try' : `${k} tries`, Number((100 * f(p, k)).toFixed(1))]), '%'),
      k: check(`A call works ${q}% of the time. What is the chance that at least one of ${m} independent tries works?`, pc(f(q, m), 1), [pc((q / 100) ** m, 1), pc(Math.min(0.999, m * q / 100), 1), pc(f(q, m - 1), 1)], `1 - ${short(1 - q / 100)} to the power ${m}.`),
      c: `print(f"{1 - (1 - ${p / 100}) ** ${n}:.1%}")`, o: pc(f(p, n), 1),
    };
  }),
  P('growing-context', 'hard', (r) => {
    const make = () => ({ b: r.int(1, 9) * 1000, s: r.int(1, 8) * 500, n: r.int(3, 9) }), f = (m) => m.n * m.b + m.s * m.n * (m.n - 1) / 2, A = make(), B = make();
    return {
      q: `An agent starts with ${big(A.b)} tokens and each step adds ${big(A.s)}. How many input tokens do ${A.n} calls read in total?`,
      a: `${big(f(A))}. The model has no memory between calls, so each call sends everything again, and each one is longer.`,
      e: [`Paying only for new text would be ${big(A.b + A.s * (A.n - 1))} tokens. Re-reading makes the rest.`, 'Prompt caching makes the repeated part much cheaper, if the start of the prompt stays exactly the same.'],
      v: bars(Array.from({ length: Math.min(A.n, 6) }, (_, i) => [`call ${i + 1}`, A.b + A.s * i]), ' tokens'),
      k: check(`The first call has ${big(B.b)} tokens, and each later one is ${big(B.s)} longer. How many input tokens do ${B.n} calls use?`, big(f(B)), [big(B.b + B.s * (B.n - 1)), big(B.n * B.b), big(B.n * (B.b + B.s * B.n))], `Add ${big(B.b)}, ${big(B.b + B.s)}, ${big(B.b + 2 * B.s)} and so on, ${B.n} numbers in total.`),
      c: `start, step, calls = ${A.b}, ${A.s}, ${A.n}\nprint(sum(start + step * i for i in range(calls)))`, o: String(f(A)),
    };
  }),
  P('model-routing', 'hard', (r) => {
    const make = () => ({ s: r.int(2, 6), l: r.int(10, 40), e: r.int(4, 9) * 10 }), f = (m) => (m.e * m.s + (100 - m.e) * m.l) / 100, A = make(), B = make();
    return {
      q: `A small model costs ${A.s} cents per task and a large one ${A.l}. ${A.e}% of tasks are easy. What does routing cost on average?`,
      a: `${short(f(A))} cents, instead of ${A.l}. Easy tasks go to the small model and the rest to the large one.`,
      e: ['The router can be a few rules or a small, cheap model.', 'Test the easy group separately. A saving is no use if the small model gets those tasks wrong.'],
      v: vs(['Always large', `${A.l} cents per task`], ['Routed', `${A.e}% at ${A.s} cents`, `${100 - A.e}% at ${A.l} cents`, `${short(f(A))} cents on average`]),
      k: check(`Small model ${B.s} cents, large model ${B.l} cents, and ${B.e}% of tasks go to the small one. What is the average cost?`, `${short(f(B))} cents`, [`${short((B.s + B.l) / 2)} cents`, `${short((B.e * B.l + (100 - B.e) * B.s) / 100)} cents`, `${short(f(B) + B.s)} cents`], `${B.e / 100} × ${B.s} + ${(100 - B.e) / 100} × ${B.l} = ${short(f(B))}.`),
      c: `easy, small, large = ${A.e / 100}, ${A.s}, ${A.l}\nprint(f"{easy * small + (1 - easy) * large:.2f}")`, o: fix(f(A)),
    };
  }),
  P('cache-saving', 'hard', (r) => {
    const make = () => { const c = r.int(4, 40) * 1000, n = r.int(1, 8) * 1000; return { c, n, pay: c / 10 + n }; }, A = make(), B = make();
    return {
      q: `Suppose cached tokens cost a tenth of the price. A call has ${big(A.c)} cached tokens and ${big(A.n)} new ones. What do you pay for?`,
      a: `As much as ${big(A.pay)} normal tokens instead of ${big(A.c + A.n)}, which saves ${pc(1 - A.pay / (A.c + A.n))}.`,
      e: ['The cache works from the start of the prompt. Put fixed text first, such as instructions and tools, and changing text last.', 'One changed letter near the start, such as a clock time, makes everything after it full price again.'],
      v: flow([['Fixed text', `${big(A.c)} cached`], ['New text', `${big(A.n)} at full price`], ['You pay for', big(A.pay)]]),
      k: check(`Cached tokens cost a tenth. A call has ${big(B.c)} cached and ${big(B.n)} new tokens. How many full-price tokens is that worth?`, big(B.pay), [big(B.c + B.n), big(B.n), big((B.c + B.n) / 10)], `${big(B.c)} / 10 + ${big(B.n)} = ${big(B.pay)}.`),
      c: `cached, new = ${A.c}, ${A.n}\nprint(cached // 10 + new)`, o: String(A.pay),
    };
  }),
];
