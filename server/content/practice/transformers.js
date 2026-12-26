import { P, table, flow, bars, vs, layers, check, need, fix, short, big, sum, list, WORDS } from './kit.js';

const gb = (mb) => (mb >= 1024 ? `${short(mb / 1024, 2)} GB` : `${short(mb, 1)} MB`);

export default [
  P('score-count', 'medium', (r) => {
    const n = r.int(2, 20) * 100, k = r.int(2, 5), m = r.int(3, 90) * 10, h = r.pick([4, 8, 12, 16]);
    return {
      q: `A text of ${big(n)} tokens grows ${k} times longer. How much more attention work is there?`,
      a: `${k * k} times more. Every token looks at every token, so ${big(n)} tokens need ${big(n * n)} scores, and the work grows with the square.`,
      e: ['This is why long texts are slow and expensive.', 'Some models let each token look only at nearby ones. Flash Attention keeps all the scores but computes them with far less memory.'],
      v: table(['Tokens', 'Scores'], [[big(n), big(n * n)], [big(n * k), big(n * n * k * k)]], [1]),
      k: check(`A layer has ${h} heads and reads ${m} tokens, with no mask. How many attention scores does it compute?`, big(m * m * h), [big(m * h), big(m * m), big(m * m * 2)], `${m} × ${m} for each head, times ${h} heads.`),
      c: `n, times = ${n}, ${k}\nprint((n * times) ** 2 // n ** 2)`, o: String(k * k),
    };
  }),
  P('head-size', 'medium', (r) => {
    const make = () => { const h = r.pick([4, 6, 8, 12, 16, 20, 32]), s = r.pick([32, 48, 64, 80, 96, 128]); return { h, s, d: h * s, l: r.int(4, 60) }; }, A = make(), B = make();
    return {
      q: `A model has vectors of ${big(A.d)} numbers and ${A.h} attention heads. How big is each head?`,
      a: `${A.s} numbers. The vector is split evenly between the heads: ${big(A.d)} / ${A.h}. The results are joined back together at the end.`,
      e: ['More heads do not mean more weights, because each one gets a smaller part.', 'Each head can learn a different link, such as "it" to its noun, or a verb to its subject.'],
      v: flow([[big(A.d), 'one token'], [`${A.h} heads`, `${A.s} each`], ['Joined', big(A.d)]]),
      k: check(`A model has ${B.l} layers, vectors of ${big(B.d)} and ${B.h} heads in each layer. How many numbers does one head work with?`, B.s, [big(B.d), B.s * 2, short(B.d / B.l, 0), B.h], `${big(B.d)} / ${B.h} = ${B.s}. The number of layers plays no part.`),
      c: `size, heads = ${A.d}, ${A.h}\nprint(size // heads)`, o: String(A.s),
    };
  }),
  P('model-memory', 'medium', (r) => {
    const S = [['32-bit', 4], ['16-bit', 2], ['8-bit', 1], ['4-bit', 0.5]], p = r.int(2, 70), q = r.int(1, 140), [[n1, b1], [n2, b2]] = r.some(S, 2);
    return {
      q: `How much memory do the weights of a ${p}B model need?`,
      a: `About ${p * 2} GB at 16-bit. One billion numbers of 2 bytes each take 2 GB, so multiply the billions by the bytes per number.`,
      e: [`At 4-bit it is about ${p / 2} GB, with a small loss in quality.`, 'You also need room for the KV cache and the work in progress, so plan for more than the weights alone.'],
      v: bars(S.map(([n, b]) => [n, p * b]), ' GB'),
      k: check(`A ${q}B model is changed from ${n1} to ${n2}. How much memory do the weights need now?`, `${q * b2} GB`, [`${q * b1} GB`, `${q * b2 * 2} GB`, `${q * b2 / 2} GB`], `${n2} is ${b2} ${b2 === 1 ? 'byte' : 'bytes'} for each number: ${q} × ${b2}.`),
      c: `billions, bytes_each = ${p}, 2\nprint(billions * bytes_each, "GB")`, o: `${p * 2} GB`,
    };
  }),
  P('window-budget', 'medium', (r) => {
    const make = () => { const w = r.pick([8000, 16000, 32000, 64000, 128000]), s = r.int(2, 15) * 100, a = r.int(5, 20) * 100, c = r.int(2, 9) * 100; return { w, s, a, c, n: Math.floor((w - s - a) / c) }; }, A = make(), B = make();
    return {
      q: `The context window is ${big(A.w)} tokens. Instructions take ${big(A.s)} and you keep ${big(A.a)} for the answer. How many ${A.c}-token chunks fit?`,
      a: `${A.n}. Take away the instructions and the answer first, then divide what is left by the chunk size and round down.`,
      e: ['The answer uses the same window as the question, so always keep room for it.', 'Filling the window is rarely best. A few good chunks usually beat many average ones.'],
      v: layers([['Instructions', `${big(A.s)} tokens`], ['Chunks', `up to ${big(A.w - A.s - A.a)} tokens`], ['Answer', `${big(A.a)} tokens`]]),
      k: check(`Window ${big(B.w)}, instructions ${big(B.s)}, answer ${big(B.a)}, chunks of ${B.c}. How many chunks fit?`, B.n, [Math.floor(B.w / B.c), B.n + 1, Math.floor((B.w - B.s) / B.c)], `(${big(B.w)} - ${big(B.s)} - ${big(B.a)}) / ${B.c}, rounded down.`),
      c: `window, rules, answer, chunk = ${A.w}, ${A.s}, ${A.a}, ${A.c}\nprint((window - rules - answer) // chunk)`, o: String(A.n),
    };
  }),
  P('top-p-keep', 'medium', (r) => {
    const make = () => { const c = r.ints(5, 3, 45); need(sum(c) < 100); const l = [...c, 100 - sum(c)].sort((a, b) => b - a); need(new Set(l).size === 6); return l; }, keep = (l, p) => { let t = 0, n = 0; while (t < p) t += l[n++]; return n; }, A = make(), B = make(), p = r.step(50, 90, 10), q = r.step(40, 95, 5), w = r.some(WORDS, 6);
    return {
      q: `The next-word chances are ${A.join(', ')} percent. Which words stay with top-p = ${p / 100}?`,
      a: `The first ${keep(A, p)}. Add the chances from the top until you reach ${p}%, and drop the rest.`,
      e: ['When the model is sure, few words stay. When it is unsure, many do. Top-k always keeps the same number.', 'The chances that are left are scaled up so they add to 100% again.'],
      v: table(['Word', 'Chance', 'Kept'], A.map((n, i) => [w[i], `${n}%`, i < keep(A, p) ? 'yes' : 'no']), A.map((_, i) => i).filter((i) => i < keep(A, p))),
      k: check(`Chances are ${B.join(', ')} percent. How many words stay with top-p = ${q / 100}?`, keep(B, q), [keep(B, q) + 1, keep(B, q) - 1 || 3, 6], `Adding from the top reaches ${sum(B.slice(0, keep(B, q)))}% after ${keep(B, q)} ${keep(B, q) === 1 ? 'word' : 'words'}.`),
      c: `chances, limit = ${list(A)}, ${p}\ntotal = kept = 0\nfor c in chances:\n    if total >= limit:\n        break\n    total += c\n    kept += 1\nprint(kept)`, o: String(keep(A, p)),
    };
  }),
  P('weighted-sum', 'hard', (r) => {
    const make = () => { const a = r.int(1, 8), b = r.int(1, 9 - a); need(a + b < 10); const w = r.some([a, b, 10 - a - b], 3), v = r.ints(3, 1, 20).map((x) => x * 10); return { w, v, out: sum(w.map((x, i) => x * v[i])) / 10 }; }, A = make(), B = make(), dec = (w) => w.map((x) => x / 10).join(', ');
    return {
      q: `Attention weights are ${dec(A.w)} and the values are ${A.v.join(', ')}. What comes out?`,
      a: `${A.out}. Multiply each value by its weight and add them up. A token becomes a mix of the tokens it pays attention to.`,
      e: ['The weights come from softmax, so they always add up to 1.', 'Real values are long vectors. The same mix is made for every number in the vector.'],
      v: table(['Weight', 'Value', 'Part'], A.w.map((x, i) => [x / 10, A.v[i], short(x * A.v[i] / 10)])),
      k: check(`Weights ${dec(B.w)}, values ${B.v.join(', ')}. What is the output?`, B.out, [short(sum(B.v) / 3, 1), B.v[B.w.indexOf(Math.max(...B.w))], B.out + 10], `${B.w.map((x, i) => `${x / 10} × ${B.v[i]}`).join(' + ')} = ${B.out}.`),
      c: `weights, values = ${list(A.w)}, ${list(A.v)}  # weights in tenths\nprint(sum(w * v for w, v in zip(weights, values)) // 10)`, o: String(Math.floor(A.out)),
    };
  }),
  P('kv-cache-size', 'hard', (r) => {
    const make = () => { const l = r.pick([16, 24, 32, 40, 48, 64, 80]), h = r.pick([4, 8, 16, 32]), d = r.pick([64, 128]), t = r.pick([1, 2, 4, 8, 16, 32]); return { l, h, d, t, mb: 2 * l * h * d * 2 * t / 1024 }; }, A = make(), B = make();
    return {
      q: `A model has ${A.l} layers, ${A.h} key-value heads of size ${A.d}. How big is the KV cache for ${A.t * 1024} tokens?`,
      a: `${gb(A.mb)} at 16-bit. Multiply 2 (key and value) × layers × heads × head size × tokens × 2 bytes.`,
      e: ['The cache saves the keys and values of earlier tokens, so they are not computed again for every new word.', 'It grows with the length of the text and with the number of users. Sharing key-value heads (grouped-query attention) makes it smaller.'],
      v: flow([['One token', `${2 * A.l * A.h * A.d * 2 / 1024} KB`], [`× ${A.t * 1024} tokens`, ''], [gb(A.mb), 'for one user']]),
      k: check(`${B.l} layers, ${B.h} key-value heads of size ${B.d}, 16-bit, ${B.t * 1024} tokens. How big is the KV cache?`, gb(B.mb), [gb(B.mb / 2), gb(B.mb * 2), gb(B.mb / 4)], `2 × ${B.l} × ${B.h} × ${B.d} × 2 bytes = ${2 * B.l * B.h * B.d * 2 / 1024} KB per token, times ${B.t * 1024} tokens.`),
      c: `layers, heads, size, tokens = ${A.l}, ${A.h}, ${A.d}, ${A.t * 1024}\nprint(2 * layers * heads * size * tokens * 2 // 1024 ** 2, "MB")`, o: `${Math.floor(A.mb)} MB`,
    };
  }),
  P('lora-size', 'hard', (r) => {
    const D = [512, 768, 1024, 1280, 1536, 2048, 3072, 4096], a = r.pick(D), k = r.int(1, 32) * 2, b = r.pick(D), c = r.pick(D), j = r.pick([2, 4, 8, 16, 32, 64]);
    return {
      q: `A weight matrix is ${big(a)} × ${big(a)}. How many numbers does LoRA with rank ${k} train?`,
      a: `${big(2 * a * k)} instead of ${big(a * a)}. LoRA freezes the matrix and learns two thin ones: ${big(a)} × ${k} and ${k} × ${big(a)}.`,
      e: [`That is ${fix(200 * k / a)}% of the full size, so training needs much less memory.`, 'The small file can be swapped. One base model can serve many tasks, each with its own LoRA.'],
      v: vs(['Full training', `${big(a)} × ${big(a)}`, `${big(a * a)} numbers`], ['LoRA', `${big(a)} × ${k} and ${k} × ${big(a)}`, `${big(2 * a * k)} numbers`]),
      k: check(`A ${big(b)} × ${big(c)} matrix gets LoRA with rank ${j}. How many numbers are trained?`, big((b + c) * j), [big(b * c), big(b * c / j), big(b * j), big((b + c) * j * 2)], `${big(b)} × ${j} + ${j} × ${big(c)} = ${big((b + c) * j)}.`),
      c: `size, rank = ${a}, ${k}\nprint(size * rank + rank * size)\nprint(size * size)`, o: `${2 * a * k}\n${a * a}`,
    };
  }),
  P('scaled-score', 'hard', (r) => {
    const make = () => { const q = Array.from({ length: 4 }, () => r.int(0, 5)), k = Array.from({ length: 4 }, () => r.int(0, 5)); return { q, k, dot: sum(q.map((x, i) => x * k[i])) }; }, A = make(), B = make();
    need(A.dot > 4 && B.dot > 4);
    return {
      q: `Query ${list(A.q)} meets key ${list(A.k)}. What is the scaled attention score?`,
      a: `${A.dot / 2}. Multiply matching numbers and add them to get ${A.dot}, then divide by the square root of the vector size: √4 = 2.`,
      e: ['A high score means the key has what the query is looking for.', 'Without the division, long vectors give very large scores. Softmax would then put almost everything on one token, and learning would stall.'],
      v: flow([['Multiply and add', `${A.dot}`], ['Divide by √4', `${A.dot / 2}`], ['Softmax', 'over all the keys']]),
      k: check(`Query ${list(B.q)}, key ${list(B.k)}. What is the scaled score?`, B.dot / 2, [B.dot, B.dot / 4, B.dot / 2 + 1], `${B.q.map((x, i) => `${x}×${B.k[i]}`).join(' + ')} = ${B.dot}, divided by 2.`),
      c: `import math\nq, k = ${list(A.q)}, ${list(A.k)}\nprint(sum(a * b for a, b in zip(q, k)) / math.sqrt(len(k)))`, o: (A.dot / 2).toFixed(1),
    };
  }),
  P('moe-active', 'hard', (r) => {
    const make = () => ({ e: r.pick([8, 16, 32, 64]), k: r.pick([1, 2, 4]), s: r.int(1, 12), b: r.int(2, 40) }), all = (m) => m.b + m.e * m.s, on = (m) => m.b + m.k * m.s, A = make(), B = make(), kind = r.int(0, 2);
    return {
      q: `A mixture-of-experts model has ${A.e} experts of ${A.s}B each and ${A.b}B shared. Each token uses ${A.k}. How much of it works per token?`,
      a: `${on(A)}B out of ${all(A)}B. The shared part always runs, but only ${A.k === 1 ? 'one expert is' : `${A.k} experts are`} chosen for each token.`,
      e: ['So it knows as much as a large model but writes at the speed of a smaller one.', 'All the experts still have to be in memory, because the next token may need any of them.'],
      v: bars([['in memory', all(A)], ['used per token', on(A)]], 'B'),
      k: check(`${B.e} experts of ${B.s}B, ${B.b}B shared, ${B.k} used for each token. How many parameters ${kind ? 'are active for one token' : 'must be in memory'}?`, `${kind ? on(B) : all(B)}B`, [`${kind ? all(B) : on(B)}B`, `${kind ? B.k * B.s : B.e * B.s}B`], kind ? `${B.b} + ${B.k} × ${B.s} = ${on(B)}.` : `${B.b} + ${B.e} × ${B.s} = ${all(B)}. Every expert must be ready.`),
      c: `experts, used, size, shared = ${A.e}, ${A.k}, ${A.s}, ${A.b}\nprint(shared + used * size, shared + experts * size)`, o: `${on(A)} ${all(A)}`,
    };
  }),
];
