import { P, table, cells, flow, bars, check, need, fix, short, list, quoted, sum, WORDS } from './kit.js';

const VERBS = ['likes', 'sees', 'wants', 'finds', 'needs'], WHO = ['asha', 'ravi', 'meena', 'john', 'zoya'];
const NEAR = ['cat', 'cart', 'card', 'care', 'core', 'cord', 'corn', 'horn', 'horse', 'house', 'mouse', 'most', 'mist', 'list', 'last', 'late', 'plate', 'plane', 'plan', 'play', 'clay', 'claim', 'train', 'rain', 'brain', 'bran', 'grain', 'grand', 'brand', 'bread', 'break', 'speak', 'peak', 'pear'];
const text = (r, n) => Array.from({ length: n }, () => r.pick(WORDS.slice(0, 6)));
const edits = (a, b) => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; }
  return row[b.length];
};

export default [
  P('word-counts', 'medium', (r) => {
    const vocab = r.some(WORDS, 4), make = () => Array.from({ length: 6 }, () => r.pick(vocab)), A = make(), B = make(), vec = (l) => vocab.map((w) => l.filter((x) => x === w).length);
    return {
      q: `The vocabulary is ${vocab.join(', ')}. How do you turn "${A.join(' ')}" into numbers?`,
      a: `Count each vocabulary word: ${list(vec(A))}. This is a bag of words.`,
      e: ['Each position always stands for the same word, so all texts get lists of the same length.', 'Word order is lost: "dog bites man" and "man bites dog" look the same.'],
      v: table(['Word', 'Count'], vocab.map((w, i) => [w, vec(A)[i]])),
      k: check(`The vocabulary order is ${vocab.join(', ')}. What is the bag of words for "${B.join(' ')}"?`, list(vec(B)), [list(vec(B).map((n) => Math.min(n, 1))), list([...vec(B)].reverse()), list(vec(B).map((n, i) => (i === 1 ? n + 1 : n)))], 'Count each word, in the order of the vocabulary.'),
      c: `vocab = ${quoted(vocab)}\nwords = "${A.join(' ')}".split()\nprint([words.count(w) for w in vocab])`, o: list(vec(A)),
    };
  }),
  P('bigrams', 'medium', (r) => {
    const A = [r.pick(WHO), r.pick(VERBS), ...r.some(WORDS, 2)], n = r.int(5, 60), k = r.int(2, 5), grams = A.slice(1).map((w, i) => `${A[i]} ${w}`);
    return {
      q: `Which bigrams are in "${A.join(' ')}"?`,
      a: `${grams.length}: ${grams.join(', ')}. A bigram is two words next to each other.`,
      e: ['N-grams keep a little word order, so "not good" is different from "good".', 'Larger n means more different n-grams, and most of them appear only once. That needs a lot of data.'],
      v: cells([['words', A], ['bigram 1', A.slice(0, 2)], ['bigram 2', ['', ...A.slice(1, 3)]], ['bigram 3', ['', '', ...A.slice(2)]]]),
      k: check(`A sentence has ${n} words. How many ${k}-word n-grams does it have, counting repeats?`, n - k + 1, [n - k, n, n + k - 1], `The last one starts at word ${n - k + 1}: ${n} - ${k} + 1.`),
      c: `words = "${A.join(' ')}".split()\nprint(list(zip(words, words[1:]))[0])\nprint(len(words) - 1)`, o: `('${A[0]}', '${A[1]}')\n3`,
    };
  }),
  P('padding-cost', 'medium', (r) => {
    const make = (n) => Array.from({ length: n }, () => r.int(3, 30)), pad = (l) => l.length * Math.max(...l) - sum(l), A = make(3), B = make(4);
    need(pad(A) > 3 && pad(B) > 5);
    return {
      q: `Three texts of ${A.join(', ')} tokens go into one batch. How much padding is added?`,
      a: `${pad(A)} tokens. Every text is filled up to the longest one, ${Math.max(...A)}, so the batch becomes a rectangle.`,
      e: ['An attention mask tells the model to ignore the padding.', 'Putting texts of similar length together wastes less work.'],
      v: bars(A.map((n, i) => [`text ${i + 1}`, n]), ' tokens', `All are filled up to ${Math.max(...A)}.`),
      k: check(`A batch has texts of ${B.join(', ')} tokens. How many padding tokens are needed?`, pad(B), [B.length * Math.max(...B), Math.max(...B) - Math.min(...B), sum(B)], `4 × ${Math.max(...B)} = ${4 * Math.max(...B)} places, minus ${sum(B)} real tokens.`),
      c: `lengths = ${list(A)}\nprint(len(lengths) * max(lengths) - sum(lengths))`, o: String(pad(A)),
    };
  }),
  P('chunk-count', 'medium', (r) => {
    const make = () => { const size = r.int(4, 16) * 50, over = r.pick([20, 25, 50, 100]), n = r.int(4, 14); need(over < size / 2); return { size, over, n, total: size + (n - 1) * (size - over) }; }, A = make(), B = make();
    return {
      q: `A document has ${A.total} tokens. How many chunks of ${A.size} with an overlap of ${A.over} do you get?`,
      a: `${A.n}. The first chunk covers ${A.size} tokens, and each next one adds only ${A.size - A.over} new ones.`,
      e: ['The overlap repeats a little text, so a sentence cut at the border is complete in one of the chunks.', 'More overlap means more chunks to store and search.'],
      v: flow([['Chunk 1', `0 to ${A.size}`], ['Chunk 2', `${A.size - A.over} to ${2 * A.size - A.over}`], ['Chunk 3', `starts at ${2 * (A.size - A.over)}`]]),
      k: check(`Chunks are ${B.size} tokens with an overlap of ${B.over}. Where does chunk ${B.n} start? (Chunk 1 starts at 0.)`, (B.n - 1) * (B.size - B.over), [(B.n - 1) * B.size, B.n * (B.size - B.over), (B.n - 1) * (B.size + B.over)], `Each chunk starts ${B.size - B.over} after the one before: ${B.n - 1} × ${B.size - B.over}.`),
      c: `import math\ntotal, size, overlap = ${A.total}, ${A.size}, ${A.over}\nprint(math.ceil((total - overlap) / (size - overlap)))`, o: String(A.n),
    };
  }),
  P('word-overlap', 'medium', (r) => {
    const make = () => { const all = r.some(WORDS, 7), s = r.int(1, 3), a = r.int(1, 2); return [all.slice(0, s + a), [...all.slice(0, s), ...all.slice(s + a, r.int(s + a + 1, 7))]]; }, both = (a, b) => a.filter((w) => b.includes(w)).length, any = (a, b) => new Set([...a, ...b]).size, [A, B] = make(), [C, D] = make();
    return {
      q: `How similar are the word sets {${A.join(', ')}} and {${B.join(', ')}}?`,
      a: `Their Jaccard similarity is ${both(A, B)} / ${any(A, B)} = ${fix(both(A, B) / any(A, B))}: shared words divided by all different words.`,
      e: ['1 means the same words, and 0 means nothing in common.', 'It is useful for finding near-copies. It cannot see that "car" and "vehicle" are related. Embeddings can.'],
      v: table(['', 'Words'], [['Shared', A.filter((w) => B.includes(w)).join(', ')], ['All different', [...new Set([...A, ...B])].join(', ')]]),
      k: check(`What is the Jaccard similarity of {${C.join(', ')}} and {${D.join(', ')}}?`, `${both(C, D)}/${any(C, D)}`, [`${both(C, D)}/${C.length + D.length}`, `${both(C, D)}/${Math.max(C.length, D.length)}`, `${both(C, D) + 1}/${any(C, D)}`], `${both(C, D)} shared, ${any(C, D)} different words in total.`),
      c: `a, b = set(${quoted(A)}), set(${quoted(B)})\nprint(f"{len(a & b) / len(a | b):.2f}")`, o: fix(both(A, B) / any(A, B)),
    };
  }),
  P('tf-idf-score', 'hard', (r) => {
    const make = () => ({ tf: r.int(1, 9), n: r.pick([100, 1000, 10000]), df: r.pick([1, 10, 100]) }), idf = (m) => Math.log10(m.n / m.df), A = make(), t1 = r.int(1, 30), t2 = r.int(1, 30), B = { ...make(), tf: t1 }, C = { ...make(), tf: t2 };
    need(A.df < A.n && B.df <= B.n && C.df <= C.n && B.tf * idf(B) !== C.tf * idf(C));
    const s = (m) => Math.round(m.tf * idf(m)), more = s(B) > s(C);
    return {
      q: `A word appears ${A.tf === 1 ? 'once' : `${A.tf} times`} in a document, and in ${A.df} of ${A.n} documents. What is its TF-IDF?`,
      a: `${s(A)}. Multiply the count by the log of how rare the word is: ${A.tf} × log10(${A.n} / ${A.df}) = ${A.tf} × ${Math.round(idf(A))}.`,
      e: ['A word that is in every document gets log(1) = 0, so words like "the" disappear.', 'Libraries use slightly different formulas, such as the natural log and added ones. The order of the words is usually the same.'],
      v: flow([['Count (TF)', `${A.tf}`], ['Rarity (IDF)', `log10(${A.n / A.df}) = ${Math.round(idf(A))}`], ['TF-IDF', `${s(A)}`]]),
      k: check(`Word A: count ${B.tf}, in ${B.df} of ${B.n} documents. Word B: count ${C.tf}, in ${C.df} of ${C.n}. Which has the higher TF-IDF (log10)?`, more ? `A, with ${s(B)}` : `B, with ${s(C)}`, [more ? `B, with ${s(C)}` : `A, with ${s(B)}`, 'They are equal'], `A: ${B.tf} × ${Math.round(idf(B))} = ${s(B)}. B: ${C.tf} × ${Math.round(idf(C))} = ${s(C)}.`),
      c: `import math\ncount, docs, with_word = ${A.tf}, ${A.n}, ${A.df}\nprint(round(count * math.log10(docs / with_word)))`, o: String(s(A)),
    };
  }),
  P('cosine', 'hard', (r) => {
    const T = [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17], [1, 0, 1], [0, 2, 2], [9, 12, 15], [12, 9, 15], [7, 24, 25], [24, 7, 25], [20, 21, 29], [21, 20, 29], [0, 5, 5], [6, 0, 6]], cos = (a, b) => (a[0] * b[0] + a[1] * b[1]) / (a[2] * b[2]), [A, B] = r.some(T, 2), [C, D] = r.some(T, 2), k = r.int(2, 4), E = D.map((x) => x * k);
    return {
      q: `How similar are the vectors (${A[0]}, ${A[1]}) and (${B[0]}, ${B[1]})?`,
      a: `Their cosine similarity is ${fix(cos(A, B))}. Multiply matching numbers, add them up, then divide by both lengths.`,
      e: [`${A[0]}×${B[0]} + ${A[1]}×${B[1]} = ${A[0] * B[0] + A[1] * B[1]}. The lengths are ${A[2]} and ${B[2]}.`, 'It measures direction, not length. Two texts on the same topic score high even when one is much longer.'],
      v: flow([['Dot product', `${A[0] * B[0] + A[1] * B[1]}`], ['Lengths', `${A[2]} × ${B[2]}`], ['Cosine', fix(cos(A, B))]]),
      k: check(`(${C[0]}, ${C[1]}) has length ${C[2]} and (${E[0]}, ${E[1]}) has length ${E[2]}. What is their cosine similarity?`, fix(cos(C, E)), [fix(1 - cos(C, E)), fix(cos(C, E) / k), fix(Math.min(1, cos(C, E) + 0.11))], `${C[0] * E[0] + C[1] * E[1]} / (${C[2]} × ${E[2]}) = ${fix(cos(C, E))}.`),
      c: `import math\na, b = (${A[0]}, ${A[1]}), (${B[0]}, ${B[1]})\ndot = sum(x * y for x, y in zip(a, b))\nprint(f"{dot / (math.hypot(*a) * math.hypot(*b)):.2f}")`, o: fix(cos(A, B)),
    };
  }),
  P('edit-distance', 'hard', (r) => {
    const [a, b, c, d] = r.some(NEAR, 4), n = edits(a, b), m = edits(c, d);
    need(n < 4 && m < 5);
    return {
      q: `How many single-letter changes turn "${a}" into "${b}"?`,
      a: `${n}. The edit distance counts the fewest letters you must insert, delete or replace.`,
      e: ['Spell checkers use it to find the closest real word.', 'It is worked out with a table of smaller answers (dynamic programming), so the time grows with length × length.'],
      v: cells([['from', [...a]], ['to', [...b]]]),
      k: check(`What is the edit distance between "${c}" and "${d}"?`, m, [m + 1, Math.max(1, m - 1), m + 2], `The fewest inserts, deletes and replacements is ${m}.`),
      c: `from functools import lru_cache\n\n@lru_cache(None)\ndef edits(a, b):\n    if not a or not b:\n        return len(a) + len(b)\n    return min(edits(a[1:], b) + 1, edits(a, b[1:]) + 1,\n               edits(a[1:], b[1:]) + (a[0] != b[0]))\n\nprint(edits("${a}", "${b}"))`, o: String(n),
    };
  }),
  P('bpe-merge', 'hard', (r) => {
    const pairs = (l) => { const m = new Map(); for (const [w, n] of l) for (let i = 1; i < w.length; i++) m.set(w.slice(i - 1, i + 1), (m.get(w.slice(i - 1, i + 1)) ?? 0) + n); return [...m].sort((x, y) => y[1] - x[1]); };
    const make = () => { const l = r.some(NEAR, 3).map((w) => [w, r.int(1, 9)]), p = pairs(l); need(p[0][1] > p[1][1]); return [l, p]; }, [A, pa] = make(), [B, pb] = make(), say = (l) => l.map(([w, n]) => `${w} ×${n}`).join(', ');
    return {
      q: `The words are ${say(A)}. Which pair does BPE merge first?`,
      a: `"${pa[0][0]}", which appears ${pa[0][1]} times. BPE always joins the most frequent pair of neighbours into one new token.`,
      e: ['Then it counts again and repeats, until the vocabulary is as large as you want.', 'Common words end up as one token, and rare words are built from pieces.'],
      v: bars(pa.slice(0, 4), '', 'How often each pair appears.'),
      k: check(`Now the words are ${say(B)}. Which pair is merged first?`, pb[0][0], pb.slice(1).map(([p]) => p), `"${pb[0][0]}" appears ${pb[0][1]} times, more than any other pair.`),
      c: `from collections import Counter\nwords = {${A.map(([w, n]) => `"${w}": ${n}`).join(', ')}}\npairs = Counter()\nfor word, n in words.items():\n    for a, b in zip(word, word[1:]):\n        pairs[a + b] += n\nprint(pairs.most_common(1)[0])`, o: `('${pa[0][0]}', ${pa[0][1]})`,
    };
  }),
  P('perplexity-value', 'hard', (r) => {
    const [a, b] = [r.int(1, 18) * 5 / 100, r.int(1, 18) * 5 / 100], pp = (l) => l.reduce((x, y) => x * y, 1) ** (-1 / l.length), n = r.int(2, 25), m = r.int(2, 25);
    need(n !== m);
    return {
      q: `A model gives the two real next words chances of ${a} and ${b}. What is its perplexity?`,
      a: `${fix(pp([a, b]))}. It is as unsure as if it picked from ${fix(pp([a, b]))} equally likely words each time. Lower is better.`,
      e: ['Multiply the chances, take the root for the number of words, then turn it upside down.', 'Compare perplexity only between models that use the same tokens and the same test text.'],
      v: flow([['Multiply', `${short(a * b, 4)}`], ['Average chance', `√ = ${fix(Math.sqrt(a * b))}`], ['Turn over', fix(pp([a, b]))]]),
      k: check(`The real words get chances of 1/${n * n} and 1/${m * m}. What is the perplexity?`, n * m, [n * n + m * m, n * n * m * m, short((n * n + m * m) / 2, 1)], `The product is 1/${n * n * m * m}. Its square root is 1/${n * m}, so the perplexity is ${n * m}.`),
      c: `chances = [${a}, ${b}]\nproduct = chances[0] * chances[1]\nprint(f"{product ** (-1 / 2):.2f}")`, o: fix(pp([a, b])),
    };
  }),
];
