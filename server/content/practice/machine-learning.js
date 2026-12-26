import { P, table, flow, bars, tree, vs, plot, check, need, fix, short, sum, list } from './kit.js';

const mean = (xs) => sum(xs) / xs.length;

export default [
  P('precision-count', 'medium', (r) => {
    const make = () => ({ tp: r.int(4, 40) * 2, fp: r.int(2, 30), fn: r.int(2, 30) }), A = make(), B = make(), kind = r.pick(['precision', 'recall']);
    const pct = (x) => `${fix(100 * x, 0)}%`, prec = (m) => m.tp / (m.tp + m.fp), rec = (m) => m.tp / (m.tp + m.fn);
    return {
      q: `A model flags ${A.tp + A.fp} emails as spam and ${A.tp} really are. It misses ${A.fn}. What are precision and recall?`,
      a: `Precision is ${pct(prec(A))}: how many flagged emails were really spam. Recall is ${pct(rec(A))}: how much of all the spam was found.`,
      e: [`Precision = ${A.tp} / ${A.tp + A.fp}. Recall = ${A.tp} / (${A.tp} + ${A.fn}).`, 'Care about precision when a false alarm hurts, and about recall when missing a case hurts.'],
      v: table(['', 'Flagged as spam', 'Not flagged'], [['Really spam', A.tp, A.fn], ['Not spam', A.fp, 'the rest']], [0]),
      k: check(`Another model is right on ${B.tp} of its ${B.tp + B.fp} flags and misses ${B.fn} real cases. What is its ${kind}?`, pct((kind === 'recall' ? rec : prec)(B)), [pct((kind === 'recall' ? prec : rec)(B)), pct(B.tp / (B.tp + B.fp + B.fn)), pct(1 - rec(B))], kind === 'recall' ? `Found ${B.tp} out of ${B.tp + B.fn} real cases.` : `${B.tp} of ${B.tp + B.fp} flags were right.`),
      c: `right, wrong, missed = ${A.tp}, ${A.fp}, ${A.fn}\nprint(f"{right / (right + wrong):.0%}")\nprint(f"{right / (right + missed):.0%}")`, o: `${pct(prec(A))}\n${pct(rec(A))}`,
    };
  }),
  P('lazy-baseline', 'medium', (r) => {
    const n = r.pick([200, 500, 1000, 2000]), bad = n / 200 * r.int(1, 60), m = r.pick([200, 400, 500, 1000]), rare = m / 100 * r.int(2, 20), found = r.int(1, rare - 1), wrong = r.int(1, 15);
    const acc = (m - (rare - found) - wrong) / m;
    return {
      q: `${bad} of ${n} payments are fraud. How accurate is a model that always says "not fraud"?`,
      a: `${short(100 * (n - bad) / n, 1)}%, and it finds no fraud at all. High accuracy means little when one class is rare.`,
      e: ['Always compare with this lazy baseline first. A real model has to beat it.', 'For rare cases, look at recall, precision or the area under the precision-recall curve.'],
      v: bars([['normal payments', n - bad], ['fraud', bad]], ''),
      k: check(`Of ${m} payments, ${rare} are fraud. A model finds ${found} of them and wrongly flags ${wrong} normal ones. What is its accuracy?`, `${short(100 * acc, 1)}%`, [`${short(100 * (m - rare) / m, 1)}%`, `${short(100 * found / rare, 1)}%`, `${short(100 * (acc - 0.02), 1)}%`], `It makes ${rare - found} + ${wrong} = ${rare - found + wrong} mistakes in ${m}.`),
      c: `fraud, total = ${bad}, ${n}\nprint(f"{(total - fraud) / total:.1%}")`, o: `${fix(100 * (n - bad) / n, 1)}%`,
    };
  }),
  P('min-max', 'medium', (r) => {
    const make = () => { const lo = r.int(0, 20) * 5, span = r.pick([20, 40, 50, 80, 100, 200]); return [lo, lo + span, lo + span / 10 * r.int(1, 9)]; }, [lo, hi, x] = make(), [l2, h2, y] = make(), s = (a, b, c) => short((c - a) / (b - a), 2);
    return {
      q: `A feature in your data goes from ${lo} to ${hi}. How do you scale the value ${x} to between 0 and 1?`,
      a: `Subtract the smallest value and divide by the range: (${x} - ${lo}) / (${hi} - ${lo}) = ${s(lo, hi, x)}.`,
      e: ['Scaling stops a feature with large numbers, such as income, from drowning out a small one, such as age.', 'Take the smallest and largest from the training data only. Using the test data too would leak information.'],
      v: flow([[`${x}`, 'raw value'], [`- ${lo}`, `${x - lo}`], [`÷ ${hi - lo}`, s(lo, hi, x)]]),
      k: check(`The training data goes from ${l2} to ${h2}. What does ${y} become with min-max scaling?`, s(l2, h2, y), [short(y / h2, 2), short(1 - (y - l2) / (h2 - l2), 2), short((y - l2) / h2, 2)], `(${y} - ${l2}) / ${h2 - l2} = ${s(l2, h2, y)}.`),
      c: `low, high, x = ${lo}, ${hi}, ${x}\nprint(f"{(x - low) / (high - low):.2f}")`, o: fix((x - lo) / (hi - lo)),
    };
  }),
  P('distance', 'medium', (r) => {
    const T = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [4, 3, 5], [8, 6, 10], [12, 5, 13]], [dx, dy, d] = r.pick(T), [ex, ey, e] = r.pick(T), [a, b, c, f] = [1, 2, 3, 4].map(() => r.int(0, 12)), man = r.int(0, 1);
    return {
      q: `How far is the point (${a}, ${b}) from (${a + dx}, ${b + dy})?`,
      a: `${d} in a straight line (Euclidean distance): the square root of ${dx}² + ${dy}². Walking along the grid (Manhattan distance), it is ${dx} + ${dy} = ${dx + dy}.`,
      e: ['KNN and K-means use a distance like this to decide which points are similar.', 'Scale the features first, or the one with the largest numbers decides everything.'],
      v: table(['Distance', 'How', 'Result'], [['Euclidean', `√(${dx * dx} + ${dy * dy})`, d], ['Manhattan', `${dx} + ${dy}`, dx + dy]]),
      k: check(`What is the ${man ? 'Manhattan' : 'Euclidean'} distance from (${c}, ${f}) to (${c + ex}, ${f + ey})?`, man ? ex + ey : e, [man ? e : ex + ey, e * e, Math.max(ex, ey)], man ? `Add the two differences: ${ex} + ${ey}.` : `√(${ex}² + ${ey}²) = √${e * e} = ${e}.`),
      c: `import math\nprint(math.dist((${a}, ${b}), (${a + dx}, ${b + dy})))`, o: `${d}.0`,
    };
  }),
  P('line-predict', 'medium', (r) => {
    const w = r.int(2, 9), b = r.int(1, 30), x = r.int(3, 12), w2 = r.int(2, 12), b2 = r.int(1, 40), x2 = r.int(3, 20), off = r.pick([-1, 1]) * r.int(1, 9), y = w * x + b;
    return {
      q: `A linear model has weight ${w} and bias ${b}. What does it predict for x = ${x}?`,
      a: `${y}. Multiply the input by the weight and add the bias: ${w} × ${x} + ${b}.`,
      e: ['The weight says how much the prediction grows when x grows by 1. The bias is the prediction when x is 0.', 'Training means finding the weight and bias that make the errors smallest.'],
      v: plot('x', 'prediction', [['prediction', [0, 1, 2, 3, 4].map((i) => w * i + b)]], `The line starts at ${b} and goes up by ${w} each step.`),
      k: check(`A model has weight ${w2} and bias ${b2}. For x = ${x2} the true value is ${w2 * x2 + b2 + off}. What is the error, true minus predicted?`, off, [-off, off + b2, off * off], `The prediction is ${w2} × ${x2} + ${b2} = ${w2 * x2 + b2}.`),
      c: `weight, bias, x = ${w}, ${b}, ${x}\nprint(weight * x + bias)`, o: String(y),
    };
  }),
  P('f1', 'hard', (r) => {
    const f = (p, q) => (2 * p * q) / (p + q), [p, q] = [r.int(4, 19) * 5, r.int(1, 19) * 5], [s, t] = [r.int(2, 99), r.int(2, 99)];
    need(Math.abs(p - q) > 10 && Math.abs(s - t) > 15);
    return {
      q: `Precision is ${p}% and recall is ${q}%. What is the F1 score?`,
      a: `About ${fix(f(p, q), 0)}%. F1 is 2 × precision × recall / (precision + recall). It stays close to the lower of the two.`,
      e: [`The plain average would be ${(p + q) / 2}%, which hides the weak side.`, 'F1 treats both as equally important. If one matters more, use F-beta or look at them separately.'],
      v: bars([['precision', p], ['recall', q], ['plain average', (p + q) / 2], ['F1', Number(fix(f(p, q), 0))]], '%'),
      k: check(`Precision is ${s}% and recall is ${t}%. What is F1, to the nearest percent?`, `${fix(f(s, t), 0)}%`, [`${Math.ceil((s + t) / 2)}%`, `${Math.min(s, t)}%`, `${fix(s * t / 100, 0)}%`], `2 × ${s} × ${t} / (${s} + ${t}) = ${fix(f(s, t), 1)}.`),
      c: `p, r = ${p}, ${q}\nprint(f"{2 * p * r / (p + r):.0f}")`, o: fix(f(p, q), 0),
    };
  }),
  P('gini', 'hard', (r) => {
    const g = (a, b) => 1 - (a / (a + b)) ** 2 - (b / (a + b)) ** 2, [a, b] = r.ints(2, 1, 12), [c, d] = r.ints(2, 1, 30);
    return {
      q: `A tree node has ${a} "yes" and ${b} "no" examples. How mixed is it?`,
      a: `Its Gini impurity is ${fix(g(a, b))}: 1 minus the squared share of each class. 0 means pure, and 0.5 is a perfect mix of two classes.`,
      e: ['A decision tree tries many splits and keeps the one that lowers the impurity most.', 'Each side of a split counts by its size, so a tiny pure group does not win on its own.'],
      v: tree([`${a} yes, ${b} no: ${fix(g(a, b))}`, [`${a} yes: 0`, `${b} no: 0`]], 'A perfect split would give two pure groups.'),
      k: check(`What is the Gini impurity of a node with ${c} yes and ${d} no?`, fix(g(c, d)), [fix(1 - g(c, d)), fix(Math.min(c, d) / (c + d)), fix(g(c, d) / 2)], `1 - (${c}/${c + d})² - (${d}/${c + d})² = ${fix(g(c, d))}.`),
      c: `yes, no = ${a}, ${b}\nn = yes + no\nprint(f"{1 - (yes / n) ** 2 - (no / n) ** 2:.2f}")`, o: fix(g(a, b)),
    };
  }),
  P('gradient-step', 'hard', (r) => {
    const w = r.int(2, 10), g = r.pick([-1, 1]) * r.int(2, 9), lr = r.pick([0.1, 0.2, 0.5]), w2 = r.int(1, 20), g2 = r.pick([-1, 1]) * r.int(2, 15), l2 = r.pick([0.01, 0.1, 0.2, 0.5]);
    const next = (a, b, c) => short(a - b * c, 2);
    return {
      q: `A weight is ${w}, its gradient is ${g} and the learning rate is ${lr}. What is the weight after one step?`,
      a: `${next(w, lr, g)}. Gradient descent moves against the gradient: ${w} - ${lr} × ${g}.`,
      e: ['The gradient points to where the error grows, so we step the other way.', 'A learning rate that is too large jumps over the best point. One that is too small takes very long.'],
      v: flow([[`w = ${w}`, 'before'], [`${lr} × ${g}`, `step of ${short(lr * g)}`], [`w = ${next(w, lr, g)}`, 'after']]),
      k: check(`Weight ${w2}, gradient ${g2}, learning rate ${l2}. What is the new weight?`, next(w2, l2, g2), [next(w2, -l2, g2), short(w2 - g2), short(l2 * g2)], `${w2} - ${l2} × ${g2} = ${next(w2, l2, g2)}.`),
      c: `w, gradient, rate = ${w}, ${g}, ${lr}\nprint(f"{w - rate * gradient:.2f}")`, o: fix(w - lr * g),
    };
  }),
  P('squared-error', 'hard', (r) => {
    const A = r.some([1, 1, 2, 2, r.int(6, 12)], 5), B = Array.from({ length: 4 }, () => r.int(0, 9)), mae = mean, mse = (l) => mean(l.map((x) => x * x)), sq = r.int(0, 1);
    return {
      q: `Five predictions are off by ${A.join(', ')}. Why is the squared error so much larger than the plain one?`,
      a: `The mean absolute error is ${short(mae(A), 1)}, but the mean squared error is ${short(mse(A), 1)}. Squaring makes the one big mistake count far more.`,
      e: ['Use squared error when big mistakes are especially bad. Use absolute error when a few odd values should not control the model.', 'The square root (RMSE) brings the number back to the original unit.'],
      v: table(['Off by', 'Squared'], A.map((x) => [x, x * x]), [A.indexOf(Math.max(...A))]),
      k: check(`Predictions are off by ${B.join(', ')}. What is the mean ${sq ? 'squared' : 'absolute'} error?`, short((sq ? mse : mae)(B)), [short((sq ? mae : mse)(B)), short(sum(B)), short(mean(B) ** 2)], sq ? `(${B.map((x) => x * x).join(' + ')}) / 4.` : `(${B.join(' + ')}) / 4.`),
      c: `errors = ${list(A)}\nn = len(errors)\nprint(f"{sum(errors) / n:.1f}")\nprint(f"{sum(e * e for e in errors) / n:.1f}")`, o: `${fix(mae(A), 1)}\n${fix(mse(A), 1)}`,
    };
  }),
  P('kmeans-step', 'hard', (r) => {
    const make = () => { const pts = r.ints(5, 1, 40).sort((a, b) => a - b), [c, d] = r.ints(2, 5, 35).sort((a, b) => a - b); need(pts.every((p) => Math.abs(p - c) !== Math.abs(p - d))); const near = pts.filter((p) => Math.abs(p - c) < Math.abs(p - d)), far = pts.filter((p) => !near.includes(p)); need(near.length > 1 && far.length > 1); return { pts, c, d, near, far }; }, A = make(), B = make();
    return {
      q: `K-means has centres at ${A.c} and ${A.d}, and points ${A.pts.join(', ')}. What happens in one round?`,
      a: `Each point joins its nearest centre. Then each centre moves to the average of its points: ${short(mean(A.near), 1)} and ${short(mean(A.far), 1)}.`,
      e: ['These two steps repeat until the centres stop moving.', 'The result depends on where the centres start, so people run it several times and keep the best one.'],
      v: vs([`Centre ${A.c}`, `Points ${A.near.join(', ')}`, `Moves to ${short(mean(A.near), 1)}`], [`Centre ${A.d}`, `Points ${A.far.join(', ')}`, `Moves to ${short(mean(A.far), 1)}`]),
      k: check(`Points are ${B.pts.join(', ')}, centres are ${B.c} and ${B.d}. Where does the centre at ${B.c} move after one round?`, short(mean(B.near), 1), [short(mean(B.pts), 1), short((B.near[0] + B.far[0]) / 2, 1), short(mean(B.far), 1)], `Its points are ${B.near.join(', ')}, and their average is ${short(mean(B.near), 1)}.`),
      c: `points, a, b = ${list(A.pts)}, ${A.c}, ${A.d}\nnear_a = [p for p in points if abs(p - a) < abs(p - b)]\nprint(f"{sum(near_a) / len(near_a):.1f}")`, o: fix(mean(A.near), 1),
    };
  }),
];
