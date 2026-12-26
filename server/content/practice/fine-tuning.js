import { P, table, flow, bars, steps, plot, cells, check, need, fix, short, big, sum, list, and, WORDS } from './kit.js';

const pc = (x, d = 1) => `${fix(100 * x, d)}%`;

export default [
  P('lora-share', 'medium', (r) => {
    const make = () => { const a = r.pick([512, 768, 1024, 1536, 2048, 3072, 4096]), b = r.pick([512, 768, 1024, 2048, 3072, 4096, 8192]), k = r.pick([4, 8, 16, 32, 64]), full = a * b, l = (a + b) * k; need(l < full / 4); return { a, b, k, full, l }; }, A = make(), B = make();
    return {
      q: `A table has ${big(A.a)} × ${big(A.b)} numbers. LoRA with rank ${A.k} trains two small tables instead. How many numbers is that?`,
      a: `${big(A.l)}, which is ${pc(A.l / A.full, 2)} of the ${big(A.full)} in the large table.`,
      e: [`One small table has ${big(A.a)} × ${A.k} numbers, the other ${A.k} × ${big(A.b)}. The large one stays frozen.`, 'If you double the rank, you double the trained numbers.'],
      v: bars([['large table', A.full], ['LoRA', A.l]]),
      k: check(`Table of ${big(B.a)} × ${big(B.b)}, rank ${B.k}. How many numbers does LoRA train?`, big(B.l), [big(B.a * B.k), big(B.full), big(B.l * 2), big(B.full / B.k), big(B.a + B.b + B.k)], `${big(B.a)} × ${B.k} + ${B.k} × ${big(B.b)}.`),
      c: `rows, columns, r = ${A.a}, ${A.b}, ${A.k}\ntrained = rows * r + r * columns\nprint(trained, f"{trained / (rows * columns):.2%}")`, o: `${A.l} ${pc(A.l / A.full, 2)}`,
    };
  }),
  P('weights-memory', 'medium', (r) => {
    const make = () => { const n = r.pick([r.int(5, 99) / 10, r.int(10, 80)]), bits = r.pick([4, 8, 16]), g = n * bits / 8, card = r.pick([6, 8, 12, 16, 24, 32, 48, 80]); return { n, bits, g, card, ok: g * 1.2 <= card }; }, A = make(), B = make(); need(Math.abs(B.g * 1.2 - B.card) > 0.2 && Math.abs(A.g * 1.2 - A.card) > 0.2);
    return {
      q: `A model has ${A.n} billion numbers with ${A.bits} bits each. How much memory do they take, and does the model fit on a card with ${A.card} GB if you add 20% for the rest?`,
      a: `${short(A.g)} GB, with 20% more ${short(A.g * 1.2)} GB. ${A.ok ? 'It fits.' : 'It does not fit.'}`,
      e: ['8 bits are one byte. So 16 bits take 2 GB for each billion numbers, and 4 bits take half a GB.', 'This is only for using the model. Long texts and training need more.'],
      v: bars([16, 8, 4].map((b) => [`${b} bits`, Number(short(A.n * b / 8))]), ' GB'),
      k: check(`${B.n} billion numbers with ${B.bits} bits each. How much memory do the weights take?`, `${short(B.g)} GB`, [`${short(B.n * B.bits)} GB`, `${short(B.g * 2)} GB`, `${short(B.g / 2)} GB`], `${B.n} × ${B.bits} ÷ 8.`),
      c: `billions, bits, card = ${A.n}, ${A.bits}, ${A.card}\ngb = billions * bits / 8\nprint(round(gb * 1.2, 2) <= card)`, o: A.ok ? 'True' : 'False',
    };
  }),
  P('update-steps', 'medium', (r) => {
    const make = () => { const n = r.int(4, 90) * 50 + r.int(0, 30), b = r.pick([1, 2, 4, 8]), g = r.pick([2, 4, 8, 16]), ep = r.int(1, 4), s = Math.ceil(n / (b * g)); return { n, b, g, ep, s }; }, A = make(), B = make();
    return {
      q: `${big(A.n)} examples, batch size ${A.b}, gradient accumulation ${A.g}, ${A.ep} ${A.ep === 1 ? 'epoch' : 'epochs'}. How many times are the weights updated?`,
      a: `${big(A.s * A.ep)} times. One update uses ${A.b * A.g} examples, so an epoch has ${big(A.s)} updates.`,
      e: ['Accumulation adds up several small batches before the weights change. It saves memory, not time.', 'Round up, because the last group is smaller but still counts.'],
      v: flow([[`${big(A.n)} examples`, ''], [`${A.b} × ${A.g} = ${A.b * A.g}`, 'per update'], [`${big(A.s)} updates`, 'per epoch'], [`× ${A.ep}`, `${big(A.s * A.ep)} in total`]]),
      k: check(`${big(B.n)} examples, batch size ${B.b}, accumulation ${B.g}, ${B.ep} ${B.ep === 1 ? 'epoch' : 'epochs'}. How many updates?`, big(B.s * B.ep), [big(Math.ceil(B.n / B.b) * B.ep), big(B.s * B.ep + B.ep * 5), big(B.n * B.ep), big(Math.ceil(B.n / B.g) * B.ep)], `${big(B.n)} ÷ ${B.b * B.g}, rounded up, times ${B.ep}.`),
      c: `import math\nexamples, batch, accumulation, epochs = ${A.n}, ${A.b}, ${A.g}, ${A.ep}\nprint(math.ceil(examples / (batch * accumulation)) * epochs)`, o: String(A.s * A.ep),
    };
  }),
  P('clean-rows', 'medium', (r) => {
    const make = () => {
      const w = r.some(WORDS, 4), ask = (x) => `${x} price?`, rows = w.map((x) => [ask(x), `${r.int(2, 90)} rupees`]);
      const out = []; const dup = r.int(1, 2), empty = r.int(1, 2);
      for (const x of r.some(rows, dup)) out.push([r.pick([x[0].toUpperCase(), ` ${x[0]}`]), x[1]]);
      for (const x of r.some(WORDS.filter((y) => !w.includes(y)), empty)) out.push([ask(x), '']);
      return { all: [...rows, ...r.some(out, out.length)], keep: rows.length, dup, empty };
    }, A = make(), B = make(), show = (m) => m.all.map(([q, a]) => `"${q}" → "${a}"`).join('; ');
    return {
      q: `Clean this training data: ${show(A)}. Ignore capital letters and spaces at the ends. How many rows stay?`,
      a: `${A.keep} of ${A.all.length}. ${A.dup} ${A.dup === 1 ? 'is a double' : 'are doubles'}, and ${A.empty} ${A.empty === 1 ? 'has' : 'have'} no answer.`,
      e: ['The model learns doubles by heart, and an empty answer teaches it to say nothing.', 'Bring the text into one form before you compare: no spaces at the ends, all small letters.'],
      v: table(['Question', 'Answer', 'Keep?'], A.all.map(([q, a], i) => [q.trim(), a || '(empty)', i < A.keep ? 'yes' : a ? 'no, double' : 'no, empty']), A.all.flatMap((_, i) => (i < A.keep ? [] : [i]))),
      k: check(`Rows: ${show(B)}. Doubles (ignore capitals and spaces) and empty answers go out. How many stay?`, B.keep, [B.all.length, B.all.length - B.empty, B.all.length - B.dup, B.keep - 1], `${B.dup} double, ${B.empty} empty, of ${B.all.length} rows.`),
      c: `rows = [${A.all.map(([q, a]) => `('${q}', '${a}')`).join(', ')}]\nclean = {}\nfor q, a in rows:\n    if a:\n        clean.setdefault(q.strip().lower(), a)\nprint(len(clean))`, o: String(A.keep),
    };
  }),
  P('stop-early', 'medium', (r) => {
    const make = () => { const n = r.int(6, 8), low = r.int(2, 4), v = []; let x = r.int(150, 220); for (let i = 0; i < n; i++) { x += i === 0 ? 0 : i <= low ? -r.int(8, 40) : r.int(3, 25); v.push(x / 100); } const pat = r.int(1, 2); need(low + pat < n); return { v, low, pat, stop: low + pat }; }, A = make(), B = make(), d = (m) => m.v.map((x) => x.toFixed(2)).join(', ');
    return {
      q: `Validation loss per epoch: ${d(A)}. Training stops after ${A.pat} ${A.pat === 1 ? 'epoch' : 'epochs'} without a new best value. When does it stop, and which state do you keep?`,
      a: `It stops after epoch ${A.stop + 1}. You keep epoch ${A.low + 1} with a loss of ${A.v[A.low].toFixed(2)}.`,
      e: ['From there on, the model learns the training examples by heart, and new ones get worse.', 'So save the state after each epoch. The last one is often not the best.'],
      v: plot('epoch', 'validation loss', [['loss', A.v]]),
      k: check(`Validation loss: ${d(B)}. Which epoch do you keep?`, `Epoch ${B.low + 1}`, [`Epoch ${B.v.length}`, `Epoch ${B.low + 2}`, `Epoch ${B.low}`], `The loss is lowest there: ${B.v[B.low].toFixed(2)}.`),
      c: `loss, patience = ${list(A.v)}, ${A.pat}\nbest = 0\nfor epoch, value in enumerate(loss):\n    if value < loss[best]:\n        best = epoch\n    if epoch - best >= patience:\n        break\nprint(epoch + 1, best + 1)`, o: `${A.stop + 1} ${A.low + 1}`,
    };
  }),
  P('adapter-size', 'hard', (r) => {
    const make = () => { const L = r.int(12, 48), d = r.pick([1024, 1536, 2048, 3072, 4096]), m = r.int(2, 4), k = r.pick([8, 16, 32]), n = L * m * 2 * d * k; return { L, d, m, k, n, mb: n * 2 / 1e6 }; }, A = make(), B = make();
    return {
      q: `A model has ${A.L} layers. In each one, LoRA with rank ${A.k} goes to ${A.m} tables of ${big(A.d)} × ${big(A.d)}. How large is the adapter with 2 bytes per number?`,
      a: `About ${fix(A.mb, 1)} MB, for ${big(A.n)} trained numbers.`,
      e: [`Each table brings 2 × ${big(A.d)} × ${A.k} = ${big(2 * A.d * A.k)} numbers. Multiply by ${A.m} tables and ${A.L} layers.`, `The ${A.L * A.m} large tables alone have ${big(A.L * A.m * A.d * A.d)} numbers. You train ${pc(2 * A.k / A.d, 2)} of them.`],
      v: flow([['One table', big(2 * A.d * A.k)], [`× ${A.m} tables`, big(2 * A.d * A.k * A.m)], [`× ${A.L} layers`, big(A.n)], ['× 2 bytes', `${fix(A.mb, 1)} MB`]]),
      k: check(`${B.L} layers, ${B.m} tables of ${big(B.d)} × ${big(B.d)} each, rank ${B.k}, 2 bytes per number. How large is the adapter?`, `${fix(B.mb, 1)} MB`, [`${fix(B.mb / 2, 1)} MB`, `${fix(B.mb * 4, 1)} MB`, `${fix(B.mb / B.m, 1)} MB`], `${B.L} × ${B.m} × 2 × ${big(B.d)} × ${B.k} numbers, times 2 bytes.`),
      c: `layers, tables, d, r = ${A.L}, ${A.m}, ${A.d}, ${A.k}\nn = layers * tables * 2 * d * r\nprint(n, f"{n * 2 / 1e6:.1f} MB")`, o: `${A.n} ${fix(A.mb, 1)} MB`,
    };
  }),
  P('masked-loss', 'hard', (r) => {
    const make = () => { const q = r.int(2, 3), a = r.int(2, 4), p = Array.from({ length: q + a }, () => r.int(1, 19) * 5 / 100), l = (xs) => sum(xs.map((x) => -Math.log(x))) / xs.length; return { q, a, p, right: l(p.slice(q)), all: l(p), quest: l(p.slice(0, q)) }; }, A = make(), B = make(); need(Math.abs(A.right - A.all) > 0.02);
    return {
      q: `The model gave the right tokens these chances: question ${A.p.slice(0, A.q).join(', ')}, answer ${A.p.slice(A.q).join(', ')}. How large is the loss if only the answer counts?`,
      a: `${fix(A.right, 3)}: the average of -log(p) over the ${A.a} answer tokens.`,
      e: [`With the question it would be ${fix(A.all, 3)}. The model would then also learn to write questions.`, 'In the data, the question tokens get the label -100. This value is skipped.'],
      v: cells([['chance', A.p.map(String)], ['-log', A.p.map((x) => fix(-Math.log(x))), A.p.flatMap((_, i) => (i >= A.q ? [i] : []))]], 'Only the marked ones count.'),
      k: check(`Chances of the right tokens: question ${B.p.slice(0, B.q).join(', ')}, answer ${B.p.slice(B.q).join(', ')}. What is the loss of the answer? (-log values: ${B.p.map((x) => fix(-Math.log(x))).join(', ')})`, fix(B.right), [fix(B.all), fix(B.right * B.a), fix(B.quest), fix(B.right / 2)], `Average of the last ${B.a} values.`),
      c: `import math\nchances, question = ${list(A.p)}, ${A.q}\nanswer = chances[question:]\nprint(f"{sum(-math.log(p) for p in answer) / len(answer):.3f}")`, o: fix(A.right, 3),
    };
  }),
  P('rate-at-step', 'hard', (r) => {
    const make = () => { const top = r.int(1, 9), warm = r.int(2, 10) * 10, total = warm + r.int(5, 40) * 20, up = r.int(0, 2) === 0, s = up ? r.int(1, warm / 5 - 1) * 5 : warm + r.int(1, (total - warm) / 10 - 1) * 10; return { top, warm, total, s, up, x: up ? top * s / warm : top * (total - s) / (total - warm) }; }, A = make(), B = make();
    return {
      q: `The learning rate rises to ${A.top}e-4 in ${A.warm} steps and then falls in a straight line to 0 at step ${A.total}. How large is it at step ${A.s}?`,
      a: `${short(A.x, 3)}e-4. Step ${A.s} is in the ${A.up ? 'rising' : 'falling'} part.`,
      e: [A.up ? `${A.s} of ${A.warm} steps are done, so it is ${pc(A.s / A.warm, 0)} of the top value.` : `${A.total - A.s} of ${A.total - A.warm} steps are left, so it is ${pc((A.total - A.s) / (A.total - A.warm), 0)} of the top value.`, 'Small steps at the start protect the finished model. Small steps at the end find the best place.'],
      v: plot('part of the training', 'rate (× 0.0001)', [['rate', [0, A.top, A.top * 0.75, A.top / 2, A.top / 4, 0]]], `Start, step ${A.warm}, then four equal parts down to step ${A.total}.`),
      k: check(`Top value ${B.top}e-4 after ${B.warm} steps, then a straight line to 0 at step ${B.total}. What is the rate at step ${B.s}?`, `${short(B.x, 3)}e-4`, [`${B.top}e-4`, `${short(B.top * B.s / B.total, 3)}e-4`, `${short(B.top * (B.total - B.s) / B.total, 3)}e-4`, `${short(B.x / 2, 3)}e-4`], B.up ? `${B.top} × ${B.s} ÷ ${B.warm}.` : `${B.top} × (${B.total} - ${B.s}) ÷ (${B.total} - ${B.warm}).`),
      c: `top, warm, total, step = ${A.top}, ${A.warm}, ${A.total}, ${A.s}\nrate = top * step / warm if step < warm else top * (total - step) / (total - warm)\nprint(f"{rate:.3f}e-4")`, o: `${fix(A.x, 3)}e-4`,
    };
  }),
  P('preference-loss', 'hard', (r) => {
    const make = () => { const cc = -r.int(10, 40), rc = -r.int(10, 40), cn = cc + r.int(-6, 10), rn = rc + r.int(-12, 6), beta = r.pick([0.1, 0.2, 0.5]), g = (cn - cc) - (rn - rc), f = (x) => Math.log(1 + Math.exp(-x)); need(g !== 0); return { cc, rc, cn, rn, beta, g, l: f(beta * g), w: f(-beta * g), f }; }, A = make(), B = make();
    return {
      q: `DPO: chosen answer ${A.cc} → ${A.cn}, rejected answer ${A.rc} → ${A.rn} (log-probability in the copy → in the new model), beta ${A.beta}. How large is the loss?`,
      a: `${fix(A.l, 3)}. The gap is (${A.cn - A.cc}) - (${A.rn - A.rc}) = ${A.g}, times ${A.beta} is ${short(A.beta * A.g)}. Then -log of the sigmoid.`,
      e: [`At the start, the loss is 0.693. ${A.g > 0 ? 'Now it is lower, so the training goes in the right direction.' : 'Now it is higher, so the model has moved in the wrong direction.'}`, A.cn < A.cc ? 'Careful: the chosen answer has become less likely too. Look at real texts.' : 'The chosen answer has not become less likely. That is a good sign.'],
      v: table(['Answer', 'Copy', 'New', 'Change'], [['chosen', String(A.cc), String(A.cn), String(A.cn - A.cc)], ['rejected', String(A.rc), String(A.rn), String(A.rn - A.rc)]]),
      k: check(`Chosen ${B.cc} → ${B.cn}, rejected ${B.rc} → ${B.rn}, beta ${B.beta}. What goes into the sigmoid?`, short(B.beta * B.g), [short(-B.beta * B.g), String(B.g), short(B.beta * (B.cn - B.rn)), short(B.beta * ((B.cn - B.cc) + (B.rn - B.rc)))], `${B.beta} × ((${B.cn - B.cc}) - (${B.rn - B.rc})).`),
      c: `import math\ngap = (${A.cn} - ${A.cc < 0 ? `(${A.cc})` : A.cc}) - (${A.rn} - (${A.rc}))\nprint(gap, f"{-math.log(1 / (1 + math.exp(-${A.beta} * gap))):.3f}")`, o: `${A.g} ${fix(A.l, 3)}`,
    };
  }),
  P('group-points', 'hard', (r) => {
    const make = () => { const n = r.int(4, 6), p = Array.from({ length: n }, () => r.int(0, 4)), m = sum(p) / n, sd = Math.sqrt(sum(p.map((x) => (x - m) ** 2)) / n); need(sd > 0); return { n, p, m, sd, a: p.map((x) => (x - m) / sd) }; }, A = make(), B = make(), i = r.int(0, B.n - 1);
    return {
      q: `A model wrote ${A.n} answers to one question and got ${A.p.join(', ')} points. Which answers become more likely with GRPO?`,
      a: `Those above the average of ${short(A.m)}: ${and(A.p.flatMap((x, j) => (x > A.m ? [`answer ${j + 1}`] : [])))}. The others become less likely${A.p.includes(A.m) ? ' or stay as they are' : ''}.`,
      e: [`Each value is points minus average, divided by the spread (${fix(A.sd)}).`, 'So only the comparison within the group counts. If all answers get the same points, the model learns nothing from this question.'],
      v: table(['Answer', 'Points', 'Value'], A.p.map((x, j) => [String(j + 1), String(x), fix(A.a[j])]), A.p.flatMap((x, j) => (x > A.m ? [j] : []))),
      k: check(`Points: ${B.p.join(', ')}. Average ${short(B.m)}, spread ${fix(B.sd)}. Which value does answer ${i + 1} get?`, fix(B.a[i]), [fix(-B.a[i]), fix(B.p[i] - B.m), fix(B.p[i] / B.sd), fix(B.p[i])], `(${B.p[i]} - ${short(B.m)}) ÷ ${fix(B.sd)}.`),
      c: `from statistics import mean, pstdev\npoints = ${list(A.p)}\nm, s = mean(points), pstdev(points)\nprint([i for i, p in enumerate(points, 1) if p > m], f"{s:.2f}")`, o: `${list(A.p.flatMap((x, j) => (x > A.m ? [j + 1] : [])))} ${fix(A.sd)}`,
    };
  }),
];
