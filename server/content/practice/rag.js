import { P, table, flow, bars, cells, steps, vs, check, need, fix, short, big, sum, list, quoted, and, WORDS } from './kit.js';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const dot = (a, b) => sum(a.map((x, i) => x * b[i]));

export default [
  P('index-size', 'medium', (r) => {
    const make = () => ({ n: r.int(1, 60), d: r.pick([256, 384, 512, 768, 1024, 1536, 3072]) }), gb = (m) => m.n * 1e6 * m.d * 4 / 1e9, A = make(), B = make();
    return {
      q: `How much memory do ${A.n} million embeddings with ${big(A.d)} numbers each need?`,
      a: `About ${fix(gb(A), 1)} GB. Each number takes 4 bytes, so multiply ${A.n} million by ${big(A.d)} by 4.`,
      e: ['This is only the vectors. A graph index such as HNSW, the texts and the extra facts come on top.', 'Shorter embeddings or one byte per number make it much smaller, often with little loss.'],
      v: flow([['Vectors', `${A.n} million`], ['Numbers in each', big(A.d)], ['Bytes for each number', '4'], ['Total', `${fix(gb(A), 1)} GB`]]),
      k: check(`How much memory do ${B.n} million vectors with ${big(B.d)} numbers of 4 bytes need?`, `${fix(gb(B), 1)} GB`, [`${fix(gb(B) / 4, 1)} GB`, `${fix(gb(B) * 2, 1)} GB`, `${fix(gb(B) / 2, 1)} GB`], `${B.n} million × ${big(B.d)} × 4 bytes.`),
      c: `vectors, numbers = ${A.n}_000_000, ${A.d}\nprint(f"{vectors * numbers * 4 / 1e9:.1f} GB")`, o: `${fix(gb(A), 1)} GB`,
    };
  }),
  P('recall-k', 'medium', (r) => {
    const make = (n) => Array.from({ length: n }, () => r.int(1, 12)), A = make(5), B = make(r.pick([4, 5, 8, 10])), k = r.int(2, 5), m = r.int(2, 8), hit = (l, x) => l.filter((p) => p <= x).length;
    need(hit(A, k) > 0 && hit(B, m) < B.length);
    return {
      q: `The right chunk came at the places ${and(A)} for five questions. What is recall@${k}?`,
      a: `${short(hit(A, k) / 5)}. For ${hit(A, k)} of 5 questions, the right chunk is among the first ${k}.`,
      e: ['Only "inside the first k" counts. Place 1 and place k are worth the same here.', 'What the search does not find, the model cannot use. So check this number before you change the prompt.'],
      v: cells([['place', A.map(String), A.flatMap((p, i) => (p <= k ? [i] : []))]], `Marked: found in the first ${k}.`),
      k: check(`Places of the right chunk: ${B.join(', ')}. What is recall@${m}?`, short(hit(B, m) / B.length), [short(hit(B, m - 1) / B.length), short(hit(B, m + 1) / B.length), short(1 - hit(B, m) / B.length), short(hit(B, m) / m)], `${hit(B, m)} of ${B.length} places are ${m} or better.`),
      c: `places = ${list(A)}\nprint(round(sum(p <= ${k} for p in places) / len(places), 2))`, o: hit(A, k) === 5 ? '1.0' : short(hit(A, k) / 5),
    };
  }),
  P('prompt-room', 'medium', (r) => {
    const make = () => { const w = r.pick([8000, 16000, 32000]), s = r.int(3, 15) * 100, h = r.int(0, 20) * 100, o = r.int(5, 20) * 100, c = r.int(5, 20) * 50; return { w, s, h, o, c, n: Math.floor((w - s - h - o) / c) }; }, A = make(), B = make();
    return {
      q: `A prompt may have ${big(A.w)} tokens. Instructions take ${big(A.s)}, the chat ${big(A.h)}, the answer ${big(A.o)}. How many chunks of ${big(A.c)} tokens fit?`,
      a: `${A.n}. ${big(A.w - A.s - A.h - A.o)} tokens are left, and you round down.`,
      e: ['The answer also needs room. If you forget it, the text is cut off in the middle.', 'That they fit does not mean you should send them all. A few good chunks often give better answers than many weak ones.'],
      v: bars([['instructions', A.s], ['chat', A.h], ['answer', A.o], ['left for chunks', A.w - A.s - A.h - A.o]], ' tokens'),
      k: check(`Limit ${big(B.w)}, instructions ${big(B.s)}, chat ${big(B.h)}, answer ${big(B.o)}. How many chunks of ${B.c} tokens fit?`, B.n, [Math.floor(B.w / B.c), B.n + 1, Math.floor((B.w - B.s) / B.c)], `${big(B.w - B.s - B.h - B.o)} / ${B.c}, rounded down.`),
      c: `limit, used, chunk = ${A.w}, ${A.s} + ${A.h} + ${A.o}, ${A.c}\nprint((limit - used) // chunk)`, o: String(A.n),
    };
  }),
  P('nearest-doc', 'medium', (r) => {
    const make = (n) => { const q = r.ints(3, 0, 5), d = Array.from({ length: n }, () => [r.int(0, 5), r.int(0, 5), r.int(0, 5)]), s = d.map((v) => dot(q, v)), order = s.map((_, i) => i).sort((a, b) => s[b] - s[a]); need(new Set(s).size === n); return { q, d, s, order }; }, A = make(3), B = make(4);
    return {
      q: `The question is ${list(A.q)}. Which text is nearest by dot product: ${A.d.map((v, i) => `${LETTERS[i]} ${list(v)}`).join(', ')}?`,
      a: `${LETTERS[A.order[0]]}, with ${A.s[A.order[0]]}. Multiply number by number and add up. The highest sum wins.`,
      e: ['When all vectors have the same length, the dot product and cosine similarity give the same order. Many embedding models already return them like that.', 'If the lengths differ, long vectors win too often. Then use cosine similarity.'],
      v: table(['Text', 'Numbers', 'Dot product'], A.d.map((v, i) => [LETTERS[i], v.join(', '), String(A.s[i])]), [A.order[0]]),
      k: check(`The question is ${list(B.q)}. Which text comes first: ${B.d.map((v, i) => `${LETTERS[i]} ${list(v)}`).join(', ')}?`, LETTERS[B.order[0]], B.order.slice(1).map((i) => LETTERS[i]), `Dot products: ${B.s.map((s, i) => `${LETTERS[i]} ${s}`).join(', ')}.`),
      c: `question = ${list(A.q)}\ntexts = {${A.d.map((v, i) => `'${LETTERS[i]}': ${list(v)}`).join(', ')}}\nscore = {t: sum(a * b for a, b in zip(question, v)) for t, v in texts.items()}\nprint(max(score, key=score.get), score)`, o: `${LETTERS[A.order[0]]} {${A.s.map((s, i) => `'${LETTERS[i]}': ${s}`).join(', ')}}`,
    };
  }),
  P('which-chunk', 'medium', (r) => {
    const make = () => { const s = r.int(4, 20) * 50, o = r.int(1, 4) * s / 20, w = r.int(1, 60) * 97; const step = s - o; const hits = []; for (let i = 0; i * step < w; i++) if (w > i * step && w <= i * step + s) hits.push(i + 1); return { s, o, w, step, hits }; }, A = make(), B = make();
    need(Number.isInteger(A.o) && Number.isInteger(B.o));
    const say = (h) => (h.length > 1 ? `chunks ${and(h)}` : `only chunk ${h[0]}`);
    return {
      q: `Chunks have ${A.s} tokens and an overlap of ${A.o}. Which chunk holds token number ${big(A.w)}?`,
      a: `${say(A.hits)[0].toUpperCase()}${say(A.hits).slice(1)}. Each new chunk starts ${A.step} tokens after the last one.`,
      e: [`Size minus overlap is the step: ${A.s} - ${A.o} = ${A.step}.`, 'A token in the overlap is in two chunks, so the search may return the same sentence twice. Remove such doubles before you build the prompt.'],
      v: table(['Chunk', 'From token', 'To token'], [...new Set([Math.max(1, A.hits[0] - 1), ...A.hits, A.hits.at(-1) + 1])].map((n) => [String(n), big((n - 1) * A.step + 1), big((n - 1) * A.step + A.s)]), [...new Set([Math.max(1, A.hits[0] - 1), ...A.hits, A.hits.at(-1) + 1])].flatMap((n, i) => (A.hits.includes(n) ? [i] : []))),
      k: check(`Size ${B.s}, overlap ${B.o}. Which chunk holds token number ${big(B.w)}?`, say(B.hits), [say([B.hits[0] + 1]), B.hits[0] > 1 ? say([B.hits[0] - 1, B.hits[0]]) : say([1, 2]), say([B.hits[0]]), say([B.hits[0], B.hits[0] + 1])], `The step is ${B.step}, so chunk ${B.hits[0]} goes from ${big((B.hits[0] - 1) * B.step + 1)} to ${big((B.hits[0] - 1) * B.step + B.s)}.`),
      c: `size, overlap, token = ${A.s}, ${A.o}, ${A.w}\nstep = size - overlap\nprint([i + 1 for i in range(1000) if i * step < token <= i * step + size])`, o: list(A.hits),
    };
  }),
  P('mrr', 'hard', (r) => {
    const make = (n) => Array.from({ length: n }, () => r.pick([1, 1, 2, 3, 4, 5, 0])), f = (l) => sum(l.map((p) => (p ? 1 / p : 0))) / l.length, A = make(4), B = make(r.int(3, 5)), say = (l) => l.map((p) => p || 'not found').join(', ');
    need(f(A) > 0 && f(B) > 0 && f(B) < 1);
    return {
      q: `The right chunk came at these places: ${say(A)}. What is the MRR?`,
      a: `${short(f(A))}. Take 1 / place for each question, 0 if it was not found, and then the average.`,
      e: ['MRR means mean reciprocal rank. The step from place 2 to 1 is worth more than the step from 5 to 4.', 'Use it when the first result matters most. If you send ten chunks to a model, recall@10 tells you more.'],
      v: table(['Question', 'Place', '1 / place'], A.map((p, i) => [`q${i + 1}`, p ? String(p) : 'not found', p ? short(1 / p) : '0'])),
      k: check(`Places: ${say(B)}. What is the MRR?`, short(f(B)), [short(sum(B.map((p) => (p ? 1 / p : 0))) / Math.max(1, B.filter(Boolean).length)), short(B.filter(Boolean).length / B.length), short(B.length / Math.max(1, sum(B))), short(f(B) / 2)], `Add ${B.map((p) => (p ? `1/${p}` : '0')).join(' + ')} and divide by ${B.length}.`),
      c: `places = [${A.map((p) => p || 'None').join(', ')}]\nprint(f"{sum(1 / p if p else 0 for p in places) / len(places):.2f}")`, o: fix(f(A)),
    };
  }),
  P('merge-lists', 'hard', (r) => {
    const make = (n) => {
      const pool = LETTERS.slice(0, n), kw = r.some(pool, n - 1), vec = r.some(pool, n - 1), s = {};
      for (const l of [kw, vec]) l.forEach((d, i) => { s[d] = (s[d] ?? 0) + 1 / (61 + i); });
      const order = Object.keys(s).sort((a, b) => s[b] - s[a]);
      need(order.every((d, i) => !i || s[order[i - 1]].toFixed(5) !== s[d].toFixed(5)) && kw[0] !== vec[0]);
      return { kw, vec, s, order };
    }, A = make(4), B = make(5);
    return {
      q: `Keyword search gives ${A.kw.join(', ')} and vector search ${A.vec.join(', ')}. Who is first after reciprocal rank fusion?`,
      a: `${A.order[0]}. Each list gives 1 / (60 + place), and the points are added. The full order is ${A.order.join(', ')}.`,
      e: ['The two searches have different scales, so you cannot add their scores. Places can always be compared.', 'A document that both lists know usually beats one that is first in a single list.'],
      v: table(['Document', 'Keyword', 'Vector', 'Points'], A.order.map((d) => [d, A.kw.includes(d) ? String(A.kw.indexOf(d) + 1) : '–', A.vec.includes(d) ? String(A.vec.indexOf(d) + 1) : '–', A.s[d].toFixed(5)]), [0]),
      k: check(`Keyword: ${B.kw.join(', ')}. Vector: ${B.vec.join(', ')}. What are the first two after reciprocal rank fusion with 60?`, `${B.order[0]}, then ${B.order[1]}`, [`${B.order[1]}, then ${B.order[0]}`, `${B.kw[0]}, then ${B.vec[0]}`, `${B.vec[0]}, then ${B.kw[0]}`, `${B.order[0]}, then ${B.order[2]}`], `${B.order[0]} gets ${B.s[B.order[0]].toFixed(5)} and ${B.order[1]} gets ${B.s[B.order[1]].toFixed(5)}.`),
      c: `keyword, vector = ${quoted(A.kw)}, ${quoted(A.vec)}\npoints = {}\nfor ranking in (keyword, vector):\n    for place, doc in enumerate(ranking, 1):\n        points[doc] = points.get(doc, 0) + 1 / (60 + place)\nprint(sorted(points, key=points.get, reverse=True))`, o: quoted(A.order),
    };
  }),
  P('smaller-vectors', 'hard', (r) => {
    const WAYS = [['one byte per number', 1], ['one bit per number', 1 / 8]];
    const make = () => { const n = r.int(5, 120), d = r.pick([384, 512, 768, 1024, 1536]), [name, b] = r.pick(WAYS), k = r.pick([5, 10, 20]), x = r.pick([4, 5, 10]); return { n, d, name, b, k, x, full: n * 1e6 * d * 4 / 1e9, small: n * 1e6 * d * b / 1e9 }; }, A = make(), B = make(), f = (x) => fix(x, 1);
    return {
      q: `${A.n} million vectors with ${A.d} numbers take ${f(A.full)} GB. How much is it with ${A.name}, and what do you lose?`,
      a: `${f(A.small)} GB, which is ${A.b === 1 ? 'a quarter' : '1/32'} of it. The order of the results becomes less exact.`,
      e: [`So fetch more than you need. For the best ${A.k}, take ${A.k * A.x} with the small vectors, compare those with the full ones, and keep ${A.k}.`, 'The full vectors can stay on disk, because you read only a few of them for each question.'],
      v: steps([['Search', `small vectors in memory, ${f(A.small)} GB`, `${A.k * A.x} candidates`], ['Compare', 'full vectors from disk', `${A.k * A.x} exact scores`], ['Keep', 'the best ones', `${A.k} results`]]),
      k: check(`${B.n} million vectors, ${B.d} numbers of 4 bytes each. How large are they with ${B.name}?`, `${f(B.small)} GB`, [`${f(B.full)} GB`, `${f(B.b === 1 ? B.full / 2 : B.full / 4)} GB`, `${f(B.b === 1 ? B.full / 32 : B.full / 8)} GB`], `${f(B.full)} GB divided by ${B.b === 1 ? 4 : 32}.`),
      c: `full = ${A.n}_000_000 * ${A.d} * 4 / 1e9\nprint(f"{full:.1f} GB -> {full / ${A.b === 1 ? 4 : 32}:.1f} GB")`, o: `${f(A.full)} GB -> ${f(A.small)} GB`,
    };
  }),
  P('question-cost', 'hard', (r) => {
    const make = () => ({ k: r.int(3, 20), c: r.int(4, 16) * 50, s: r.int(2, 10) * 100, o: r.int(2, 8) * 100, pi: r.int(1, 5), po: r.int(8, 25), n: r.pick([1000, 10000, 50000]) }), one = (m) => ((m.k * m.c + m.s) * m.pi + m.o * m.po) / 1e6, A = make(), B = make();
    return {
      q: `${A.k} chunks of ${A.c} tokens, ${big(A.s)} tokens of other text, an answer of ${A.o}. Input costs $${A.pi} and output $${A.po} per million. What do ${big(A.n)} questions cost?`,
      a: `About $${fix(one(A) * A.n)}. One question reads ${big(A.k * A.c + A.s)} tokens and writes ${A.o}.`,
      e: ['The search itself costs almost nothing. You pay for the text that you send to the model.', `With half as many chunks it would be about $${fix((((A.k * A.c) / 2 + A.s) * A.pi + A.o * A.po) / 1e6 * A.n)}. A reranker that lets you send fewer chunks often pays for itself.`],
      v: table(['', 'Tokens', 'Cost for one question'], [['Chunks', big(A.k * A.c), `$${fix(A.k * A.c * A.pi / 1e6, 5)}`], ['Other text', big(A.s), `$${fix(A.s * A.pi / 1e6, 5)}`], ['Answer', big(A.o), `$${fix(A.o * A.po / 1e6, 5)}`]]),
      k: check(`${B.k} chunks of ${B.c} tokens, ${B.s} other tokens, answer ${B.o}. Input $${B.pi}, output $${B.po} per million. What do ${big(B.n)} questions cost?`, `$${fix(one(B) * B.n)}`, [`$${fix((B.k * B.c + B.s + B.o) * B.pi / 1e6 * B.n)}`, `$${fix((B.c + B.s) * B.pi / 1e6 * B.n + B.o * B.po / 1e6 * B.n)}`, `$${fix(one(B) * B.n / 10)}`], `(${big(B.k * B.c + B.s)} × ${B.pi} + ${B.o} × ${B.po}) / 1,000,000 × ${big(B.n)}.`),
      c: `read, write = ${A.k} * ${A.c} + ${A.s}, ${A.o}\nprint(f"{(read * ${A.pi} + write * ${A.po}) / 1e6 * ${A.n}:.2f}")`, o: fix(one(A) * A.n),
    };
  }),
  P('faithful-share', 'hard', (r) => {
    const make = (n) => { const texts = r.some(WORDS, 6), kept = r.int(1, n - 1), said = r.some([...r.some(texts, kept), ...r.some(WORDS.filter((w) => !texts.includes(w)), n - kept)], n); return { texts, said, ok: said.filter((w) => texts.includes(w)), n }; }, A = make(4), B = make(r.int(3, 6));
    return {
      q: `The found texts name ${and(A.texts)}. The answer names ${and(A.said)}. How faithful is it?`,
      a: `${short(A.ok.length / A.n)}. The texts support ${A.ok.length} of ${A.n} statements.`,
      e: [`Without support: ${and(A.said.filter((w) => !A.ok.includes(w)))}. The model added this itself, so it may be wrong.`, 'Faithfulness does not ask whether something is missing from the answer. For that you need a second number, such as how complete it is.'],
      v: table(['In the answer', 'In the texts?'], A.said.map((w) => [w, A.ok.includes(w) ? 'yes' : 'no']), A.said.flatMap((w, i) => (A.ok.includes(w) ? [] : [i]))),
      k: check(`The texts name ${and(B.texts)}. The answer names ${and(B.said)}. What is the faithfulness?`, short(B.ok.length / B.n), [short(B.ok.length / B.texts.length), short(1 - B.ok.length / B.n), short(Math.min(1, (B.ok.length + 1) / B.n)), '0'], `${B.ok.length} of the ${B.n} named things are in the texts.`),
      c: `texts = {${A.texts.map((w) => `'${w}'`).join(', ')}}\nanswer = ${quoted(A.said)}\nprint(sum(a in texts for a in answer) / len(answer))`, o: short(A.ok.length / A.n),
    };
  }),
];
