import { P, cells, flow, bars, layers, plot, check, need, fix, short, big, sum, list } from './kit.js';

const dense = (sizes) => sum(sizes.slice(1).map((n, i) => sizes[i] * n + n));

export default [
  P('neuron-output', 'medium', (r) => {
    const make = () => ({ x: [r.int(1, 6), r.int(1, 6)], w: [r.int(1, 6), -r.int(1, 6)], b: r.int(-6, 6) }), z = (m) => m.x[0] * m.w[0] + m.x[1] * m.w[1] + m.b, relu = (n) => Math.max(0, n), A = make(), B = make();
    return {
      q: `Inputs ${A.x.join(' and ')}, weights ${A.w.join(' and ')}, bias ${A.b}. What does a ReLU neuron give?`,
      a: `${relu(z(A))}. Multiply each input by its weight, add the bias to get ${z(A)}, then ReLU turns any negative number into 0.`,
      e: ['ReLU is simple: it keeps positive numbers and replaces the rest with 0.', 'Without a step like this, many layers would do no more than one layer can.'],
      v: flow([['Multiply', `${A.x[0] * A.w[0]} and ${A.x[1] * A.w[1]}`], ['Add the bias', `${z(A)}`], ['ReLU', `${relu(z(A))}`]]),
      k: check(`Inputs ${B.x.join(' and ')}, weights ${B.w.join(' and ')}, bias ${B.b}, then ReLU. What comes out?`, relu(z(B)), [z(B), Math.abs(z(B)), z(B) - B.b, z(B) + 1], `${B.x[0]} × ${B.w[0]} + ${B.x[1]} × ${B.w[1]} + ${B.b} = ${z(B)}${z(B) < 0 ? ', and ReLU makes it 0' : ''}.`),
      c: `x, w, bias = ${list(A.x)}, ${list(A.w)}, ${A.b}\nz = sum(a * b for a, b in zip(x, w)) + bias\nprint(z, max(0, z))`, o: `${z(A)} ${relu(z(A))}`,
    };
  }),
  P('count-weights', 'medium', (r) => {
    const A = [r.int(4, 20), r.int(3, 12), r.int(1, 4)], B = [r.int(5, 100), r.int(4, 64), r.int(1, 10)], bare = B[0] * B[1] + B[1] * B[2];
    return {
      q: `A network has layers of ${A.join(', ')} neurons. How many numbers does it learn?`,
      a: `${big(dense(A))}. Between two layers there is one weight for each pair of neurons, plus one bias for each neuron in the next layer.`,
      e: [`First step: ${A[0]} × ${A[1]} + ${A[1]} = ${A[0] * A[1] + A[1]}. Second step: ${A[1]} × ${A[2]} + ${A[2]} = ${A[1] * A[2] + A[2]}.`, 'The input layer learns nothing. It only holds the data.'],
      v: layers([[`Input: ${A[0]}`, 'nothing to learn'], [`Hidden: ${A[1]}`, `${A[0] * A[1] + A[1]} numbers`], [`Output: ${A[2]}`, `${A[1] * A[2] + A[2]} numbers`]]),
      k: check(`Layers of ${B.join(', ')}, all with biases. How many numbers are learned?`, big(dense(B)), [big(bare), big(dense(B) + B[0]), big(sum(B))], `${B[0]} × ${B[1]} + ${B[1]} + ${B[1]} × ${B[2]} + ${B[2]} = ${big(dense(B))}.`),
      c: `sizes = ${list(A)}\nprint(sum(a * b + b for a, b in zip(sizes, sizes[1:])))`, o: String(dense(A)),
    };
  }),
  P('steps-per-epoch', 'medium', (r) => {
    const n = r.int(10, 60) * 100 + 50, b = r.pick([32, 64, 128]), m = r.int(10, 90) * 100 + r.int(1, 99), c = r.pick([16, 32, 64, 128]), e = r.int(2, 12), s = (x, y) => Math.ceil(x / y);
    return {
      q: `You have ${big(n)} images and a batch size of ${b}. How many weight updates are in one epoch?`,
      a: `${s(n, b)}. Divide the data by the batch size and round up, because the last batch can be smaller.`,
      e: ['One epoch is one pass over all the data. The weights change once for each batch.', 'Larger batches use the GPU better, but need more memory and make fewer updates.'],
      v: flow([[`${big(n)} images`, ''], [`batches of ${b}`, `${s(n, b)} batches`], ['1 epoch', `${s(n, b)} updates`]]),
      k: check(`${big(m)} examples, batch size ${c}, ${e} epochs. How many updates in total?`, big(s(m, c) * e), [big(s(m, c)), big(Math.floor(m / c) * e), big(m * e)], `${s(m, c)} batches in each epoch × ${e} epochs.`),
      c: `import math\nprint(math.ceil(${n} / ${b}))`, o: String(s(n, b)),
    };
  }),
  P('conv-size', 'medium', (r) => {
    const make = () => { const n = r.int(12, 128), k = r.pick([3, 5, 7]), p = r.int(0, 2), s = r.pick([1, 2]); need((n + 2 * p - k) % s === 0); return { n, k, p, s, out: (n + 2 * p - k) / s + 1 }; }, A = make(), B = make();
    return {
      q: `A ${A.n} × ${A.n} image goes through a ${A.k} × ${A.k} filter with padding ${A.p} and stride ${A.s}. How big is the result?`,
      a: `${A.out} × ${A.out}. Use (size + 2 × padding - filter) / stride + 1.`,
      e: ['Padding adds a border of zeros, so the edges are not lost. Stride is how far the filter moves each time.', 'A 3 × 3 filter with padding 1 and stride 1 keeps the size the same.'],
      v: flow([[`${A.n}`, 'image'], [`${A.n + 2 * A.p}`, 'with padding'], [`${A.out}`, 'places for the filter']]),
      k: check(`Size ${B.n}, filter ${B.k}, padding ${B.p}, stride ${B.s}. What is the output size?`, B.out, [B.out - 1, B.n - B.k + 1, B.out + 1, B.n], `(${B.n} + ${2 * B.p} - ${B.k}) / ${B.s} + 1 = ${B.out}.`),
      c: `size, k, pad, stride = ${A.n}, ${A.k}, ${A.p}, ${A.s}\nprint((size + 2 * pad - k) // stride + 1)`, o: String(A.out),
    };
  }),
  P('max-pool', 'medium', (r) => {
    const make = () => [0, 1].map(() => Array.from({ length: 4 }, () => r.int(0, 20))), A = make(), B = make(), pool = (g, f) => [0, 2].map((i) => f([g[0][i], g[0][i + 1], g[1][i], g[1][i + 1]])), max = (l) => Math.max(...l), avg = (l) => short(sum(l) / 4), kind = r.int(0, 2);
    return {
      q: `What does 2 × 2 max pooling do to the rows ${list(A[0])} and ${list(A[1])}?`,
      a: `It keeps the largest number in each 2 × 2 square: ${list(pool(A, max))}.`,
      e: ['The image gets smaller, so later layers do less work.', 'It also makes the network less sensitive to small shifts: the strongest signal is kept wherever it sits in the square.'],
      v: cells([['row 1', A[0], [0, 1].filter((i) => A[0][i] === pool(A, max)[0])], ['row 2', A[1]], ['pooled', pool(A, max)]]),
      k: check(`Rows ${list(B[0])} and ${list(B[1])}. What does 2 × 2 ${kind ? 'max' : 'average'} pooling give?`, list(pool(B, kind ? max : avg)), [list(pool(B, kind ? avg : max)), list(pool(B, (l) => Math.min(...l))), list(pool(B, sum))], kind ? 'Take the largest of each four numbers.' : 'Take the average of each four numbers.'),
      c: `a, b = ${list(A[0])}, ${list(A[1])}\nprint([max(a[i], a[i + 1], b[i], b[i + 1]) for i in (0, 2)])`, o: list(pool(A, max)),
    };
  }),
  P('conv-weights', 'hard', (r) => {
    const f = (k, i, o) => (k * k * i + 1) * o, A = [r.pick([3, 5, 7]), r.pick([1, 3, 8, 16, 32]), r.int(1, 16) * 8], B = [r.pick([1, 3, 5, 7]), r.pick([3, 8, 16, 32, 64]), r.pick([8, 16, 24, 32, 48, 64, 96, 128])], n = r.pick([32, 64, 128, 224, 256]);
    return {
      q: `A layer has ${A[2]} filters of ${A[0]} × ${A[0]} on an input with ${A[1] === 1 ? '1 channel' : `${A[1]} channels`}. How many numbers does it learn?`,
      a: `${big(f(...A))}. Each filter has ${A[0]} × ${A[0]} × ${A[1]} weights and 1 bias. Multiply that by ${A[2]} filters.`,
      e: ['The size of the image does not matter, because the same filter slides over every place.', 'That sharing is why a CNN needs far fewer weights than a fully connected network.'],
      v: flow([['One filter', `${A[0] * A[0] * A[1]} weights + 1`], [`× ${A[2]} filters`, ''], [big(f(...A)), 'numbers to learn']]),
      k: check(`A ${n} × ${n} input with ${B[1]} channels meets ${B[2]} filters of ${B[0]} × ${B[0]}, with biases. How many numbers are learned?`, big(f(...B)), [big(B[0] * B[0] * B[1] * B[2]), big((B[0] * B[0] + 1) * B[2]), big(n * n * B[1])], `(${B[0]} × ${B[0]} × ${B[1]} + 1) × ${B[2]}. The size ${n} plays no part.`),
      c: `k, channels, filters = ${A.join(', ')}\nprint((k * k * channels + 1) * filters)`, o: String(f(...A)),
    };
  }),
  P('cross-entropy', 'hard', (r) => {
    const p = r.int(5, 60) / 100, [a, b] = [r.int(3, 97) / 100, r.int(3, 97) / 100], L = (x) => -Math.log(x);
    return {
      q: `A model gives the right class a chance of ${p}. What is the cross-entropy loss?`,
      a: `${fix(L(p))}: minus the natural log of the chance given to the right class. A sure and right answer has a loss near 0.`,
      e: ['The loss grows quickly as the chance gets close to 0, so confident mistakes are punished hard.', 'Only the chance of the right class counts for this example.'],
      v: bars([[`${p}`, Number(fix(L(p)))], ['0.9', 0.11], ['0.5', 0.69], ['0.01', 4.61]], '', 'Loss for different chances given to the right class.'),
      k: check(`Two examples give their right class ${a} and ${b}. What is the average loss? (-ln ${a} = ${fix(L(a))}, -ln ${b} = ${fix(L(b))})`, fix((Number(fix(L(a))) + Number(fix(L(b)))) / 2, 2), [fix(L(a) + L(b)), fix(L(Math.min(a, b))), fix(1 - (a + b) / 2)], 'Add the two losses and divide by 2.'),
      c: `import math\nprint(f"{-math.log(${p}):.2f}")`, o: fix(L(p)),
    };
  }),
  P('chain-rule', 'hard', (r) => {
    const make = () => ({ x: r.int(1, 6), w: r.int(1, 6), t: r.int(1, 40) }), g = (m) => 2 * (m.w * m.x - m.t) * m.x, A = make(), B = make();
    need(g(A) !== 0 && g(B) !== 0 && B.x > 1);
    return {
      q: `y = w × x and the loss is (y - target)². With w = ${A.w}, x = ${A.x} and target ${A.t}, what is the gradient for w?`,
      a: `${g(A)}. Multiply the two local slopes: the loss changes by 2 × (y - target) for y, and y changes by x for w.`,
      e: [`y is ${A.w * A.x}, so the slopes are 2 × ${A.w * A.x - A.t} = ${2 * (A.w * A.x - A.t)} and ${A.x}.`, 'Backpropagation does exactly this, layer by layer, from the loss back to the first weight.'],
      v: flow([['Forward', `y = ${A.w * A.x}`], ['Slope of the loss', `${2 * (A.w * A.x - A.t)}`], ['Slope of y', `${A.x}`], ['Gradient', `${g(A)}`]]),
      k: check(`Same formulas with w = ${B.w}, x = ${B.x}, target ${B.t}. What is the gradient for w?`, g(B), [g(B) / B.x, -g(B), g(B) / 2], `2 × (${B.w * B.x} - ${B.t}) × ${B.x} = ${g(B)}.`),
      c: `w, x, target = ${A.w}, ${A.x}, ${A.t}\ny = w * x\nprint(2 * (y - target) * x)`, o: String(g(A)),
    };
  }),
  P('receptive-field', 'hard', (r) => {
    const f = (ks) => 1 + sum(ks.map((k) => k - 1)), make = (n) => Array.from({ length: n }, () => r.pick([3, 5, 7, 9])), A = make(r.int(3, 4)), B = make(r.int(3, 5));
    return {
      q: `Conv layers use filters of size ${A.join(', ')}, all with stride 1. How much of the image does one output see?`,
      a: `A ${f(A)} × ${f(A)} area. Start with 1 and add filter size minus 1 for each layer.`,
      e: ['This area is called the receptive field. Deeper layers see more, so they can recognise larger shapes.', 'Two 3 × 3 layers see as much as one 5 × 5 layer, with fewer weights and one more activation in between.'],
      v: flow([['1 output', 'sees 1'], ...A.map((k, i) => [`filter ${k}`, `sees ${f(A.slice(0, i + 1))}`])]),
      k: check(`Layers use filters of size ${B.join(', ')}, all with stride 1. What is the receptive field?`, `${f(B)} × ${f(B)}`, [`${sum(B)} × ${sum(B)}`, `${f(B) + 1} × ${f(B) + 1}`, `${Math.max(...B)} × ${Math.max(...B)}`], `1 + ${B.map((k) => k - 1).join(' + ')} = ${f(B)}.`),
      c: `sizes = ${list(A)}\nprint(1 + sum(k - 1 for k in sizes))`, o: String(f(A)),
    };
  }),
  P('momentum', 'hard', (r) => {
    const g = r.int(1, 300), [a, b] = [r.int(1, 20), r.int(1, 20)], m = r.pick([0.5, 0.8, 0.9]), v2 = (x, y, k) => k * x + y;
    return {
      q: `Momentum is 0.9 and the gradient is ${g} at every step. How does the step size change?`,
      a: `It grows: ${g}, then ${short(1.9 * g)}, then ${short(2.71 * g)}. Each step keeps 90% of the last one and adds the new gradient.`,
      e: [`If the gradient never changes, it settles near ${g} / (1 - 0.9) = ${g * 10}.`, 'When gradients keep changing sign, they cancel out. So momentum speeds up steady directions and calms zigzags.'],
      v: plot('step', 'velocity', [['velocity', [1, 2, 3, 4, 5].map((n) => Number((g * (1 - 0.9 ** n) / 0.1).toFixed(2)))]], 'Points at steps 1 to 5.'),
      k: check(`Velocity starts at 0 and momentum is ${m}. The gradients are ${a}, then ${b}. What is the velocity after both? (velocity = momentum × velocity + gradient)`, short(v2(a, b, m)), [a + b, short(v2(b, a, m)), short(m * (a + b)), b], `${m} × ${a} + ${b} = ${short(v2(a, b, m))}.`),
      c: `v = 0\nfor step in range(3):\n    v = 0.9 * v + ${g}\n    print(f"{v:.2f}")`, o: `${fix(g)}\n${fix(1.9 * g)}\n${fix(2.71 * g)}`,
    };
  }),
];
