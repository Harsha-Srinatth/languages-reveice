import { P, table, cells, bars, flow, steps, layers, check, need, short, sum, and, WORDS } from './kit.js';

const spec = (s) => [(s.match(/#[\w-]+/g) ?? []).length, (s.match(/\.[\w-]+|(?<!:):[\w-]+/g) ?? []).length, (s.replace(/[#.:]+[\w-]+/g, '').match(/[a-z]+/g) ?? []).length];
const say = (t) => t.join('-');

export default [
  P('specificity', 'medium', (r) => {
    const make = () => { const w = r.some(WORDS, 4), t = () => r.pick(['a', 'li', 'p', 'nav', 'ul', 'h2']); const s = r.pick([() => `#${w[0]} .${w[1]} ${t()}`, () => `${t()}.${w[0]}.${w[1]}`, () => `.${w[0]} ${t()}:hover`, () => `#${w[0]} ${t()} ${t()}`, () => `${t()} ${t()}.${w[0]}`, () => `.${w[0]} .${w[1]} .${w[2]}`, () => `#${w[0]} .${w[1]}:hover`, () => `${t()}#${w[0]}.${w[1]}`])(); return { s, t: spec(s) }; };
    const A = make(), B = make(), C = make(), D = make(); need(say(A.t) !== say(B.t) && say(C.t) !== say(D.t));
    const cmp = (x, y) => x.t[0] - y.t[0] || x.t[1] - y.t[1] || x.t[2] - y.t[2], win = cmp(A, B) > 0 ? A : B, win2 = cmp(C, D) > 0 ? C : D, lose2 = win2 === C ? D : C;
    return {
      q: `The rules ${A.s} and ${B.s} match the same element. Which one wins?`,
      a: `\`${win.s}\`. Count ids, classes and tags: ${say(A.t)} against ${say(B.t)}. The first number that differs decides.`,
      e: ['Pseudo-classes such as `:hover` count as classes. `*` counts nothing.', 'Eleven classes never beat one id, because the numbers are compared one by one and not added.', 'If all three are equal, the rule that comes later wins.'],
      v: table(['Selector', 'ids', 'classes', 'tags'], [A, B].map((x) => [x.s, ...x.t]), [win === A ? 0 : 1]),
      k: check(`Both match: ${C.s} says red, and later ${D.s} says blue. Which colour is it?`, `${win2 === C ? 'red' : 'blue'}, ${say(win2.t)} beats ${say(lose2.t)}`, [`${win2 === C ? 'blue, because it comes later' : 'red, because it comes first'}`, 'neither, they cancel each other out'], `Compare ${say(C.t)} with ${say(D.t)} from left to right.`),
      c: `${A.s} { color: red; }\n${B.s} { color: blue; }`,
    };
  }),
  P('box-size', 'medium', (r) => {
    const make = () => ({ w: r.step(100, 600, 10), p: r.int(4, 40), b: r.int(1, 8) }), A = make(), B = make(), f = (m) => m.w + 2 * m.p + 2 * m.b, kind = r.int(0, 1);
    return {
      q: `A box has width: ${A.w}px, padding: ${A.p}px and border: ${A.b}px. How wide is it on the page?`,
      a: `${f(A)}px with the default setting: ${A.w} + 2 × ${A.p} + 2 × ${A.b}. With \`box-sizing: border-box\`, it is ${A.w}px.`,
      e: [`With border-box, the content gets what is left: ${A.w} − ${2 * A.p + 2 * A.b} = ${A.w - 2 * A.p - 2 * A.b}px.`, 'Margin never counts as part of the box. It is the space outside.'],
      v: bars([['content-box', f(A)], ['border-box', A.w]], ' px'),
      k: kind
        ? check(`width: ${B.w}px, padding: ${B.p}px, border: ${B.b}px, box-sizing: border-box. How wide is the content?`, `${B.w - 2 * B.p - 2 * B.b}px`, [`${B.w - B.p - B.b}px`, `${B.w}px`, `${f(B)}px`], `${B.w} − 2 × ${B.p} − 2 × ${B.b}.`)
        : check(`width: ${B.w}px, padding: ${B.p}px, border: ${B.b}px, box-sizing: content-box. How wide is the whole box?`, `${f(B)}px`, [`${B.w + B.p + B.b}px`, `${B.w}px`, `${B.w + 2 * B.p}px`], `${B.w} + 2 × ${B.p} + 2 × ${B.b}.`),
      c: `.box {\n  width: ${A.w}px;\n  padding: ${A.p}px;\n  border: ${A.b}px solid;\n}`,
    };
  }),
  P('flex-grow', 'medium', (r) => {
    const make = () => { const g = Array.from({ length: 3 }, () => r.int(1, 4)), b = Array.from({ length: 3 }, () => r.step(40, 160, 20)), s = r.int(4, 40) * 5, free = s * sum(g); need(new Set(g).size > 1); return { g, b, free, W: sum(b) + free, out: b.map((x, i) => x + s * g[i]), s }; };
    const A = make(), B = make(), i = r.int(0, 2);
    return {
      q: `Three items start at ${A.b.join(', ')}px in a row of ${A.W}px, with flex-grow ${A.g.join(', ')}. How wide do they get?`,
      a: `${A.out.join(', ')}px. ${A.free}px are free, which makes ${A.s}px for each of the ${sum(A.g)} shares.`,
      e: ['Only the free space is shared, not the whole width. That is why grow 2 does not mean "twice as wide".', 'With `flex: 1`, the start size is 0. Then all the width is shared, and the items do get equal widths.'],
      v: table(['Item', 'Start', 'Grow', 'Gets', 'Width'], A.b.map((x, j) => [String.fromCharCode(65 + j), x, A.g[j], A.s * A.g[j], A.out[j]])),
      k: check(`Row: ${B.W}px. Start sizes ${B.b.join(', ')}px, flex-grow ${B.g.join(', ')}. How wide is item ${i + 1}?`, `${B.out[i]}px`, [`${short(B.W * B.g[i] / sum(B.g), 0)}px`, `${B.s * B.g[i]}px`, `${B.out[i] + B.s}px`], `${B.b[i]} + ${B.g[i]} × ${B.s}, because ${B.free} ÷ ${sum(B.g)} = ${B.s}.`),
      c: `.row { display: flex; width: ${A.W}px; }\n${A.b.map((x, j) => `.item-${j + 1} { flex: ${A.g[j]} 0 ${x}px; }`).join('\n')}`,
    };
  }),
  P('rem-em', 'medium', (r) => {
    const make = () => ({ h: r.pick([10, 16, 18, 20]), a: r.pick([1.2, 1.25, 1.5, 2, 0.8, 0.9, 1.1]), b: r.pick([1.2, 1.25, 1.5, 2, 0.8, 0.5]), p: r.pick([0.5, 1, 1.5, 2]) }), A = make(), B = make(), f = (m) => m.h * m.a * m.b;
    const ask = r.int(0, 1);
    return {
      q: `The page font is ${A.h}px. A box has ${A.a}em and a text inside it ${A.b}em. How large is the text?`,
      a: `${short(f(A))}px: ${A.h} × ${A.a} × ${A.b}. Each em is based on the element around it, so they multiply.`,
      e: [`With \`rem\` it would be ${short(A.h * A.b)}px, however deep it is nested.`, 'Rule of thumb: rem for text sizes, and em for spacing that should grow with its own text, such as the padding of a button.'],
      v: flow([['Page', `${A.h}px`], [`Box: ${A.a}em`, `${short(A.h * A.a)}px`], [`Text: ${A.b}em`, `${short(f(A))}px`]]),
      k: ask
        ? check(`html ${B.h}px, .box ${B.a}em, .text inside ${B.b}em. How large is .text?`, `${short(f(B))}px`, [`${short(B.h * B.b)}px`, `${short(B.h * (B.a + B.b))}px`, `${short(B.h * B.a)}px`], `${B.h} × ${B.a} × ${B.b}.`)
        : check(`html ${B.h}px, .box ${B.a}em, .text inside ${B.b}em with padding: ${B.p}em. How large is the padding?`, `${short(f(B) * B.p)}px`, [`${short(B.h * B.p)}px`, `${short(f(B))}px`, `${short(B.h * B.a * B.p)}px`, `${short(f(B) * B.p * 2)}px`], `The text is ${short(f(B))}px, and the padding uses that size.`),
      c: `html { font-size: ${A.h}px; }\n.box { font-size: ${A.a}em; }\n.box .text { font-size: ${A.b}em; }`,
    };
  }),
  P('grid-fr', 'medium', (r) => {
    const make = () => { const f = Array.from({ length: r.int(2, 3) }, () => r.int(1, 4)), px = r.step(100, 300, 20), g = r.pick([8, 10, 16, 20, 24]), u = r.int(4, 30) * 10; return { f, px, g, u, W: px + u * sum(f) + g * f.length }; };
    const A = make(), B = make(), i = r.int(0, B.f.length - 1), cols = (m) => [`${m.px}px`, ...m.f.map((x) => `${x}fr`)].join(' ');
    return {
      q: `A grid is ${A.W}px wide: columns ${cols(A)}, gap ${A.g}px. How wide is 1fr?`,
      a: `${A.u}px. First take away the fixed column and the gaps: ${A.W} − ${A.px} − ${A.f.length} × ${A.g} = ${A.u * sum(A.f)}. Then divide by ${sum(A.f)} shares.`,
      e: ['Percent does not know about gaps: three columns of 33.3% plus gaps are too wide. `fr` always fits.', 'A column does not get narrower than its content. `minmax(0, 1fr)` allows that.'],
      v: table(['Column', 'Width'], [[`${A.px}px`, `${A.px}px`], ...A.f.map((x) => [`${x}fr`, `${x * A.u}px`])]),
      k: check(`Grid ${B.W}px wide, columns ${cols(B)}, gap ${B.g}px. How wide is the ${B.f[i]}fr column (number ${i + 2})?`, `${B.f[i] * B.u}px`, [`${short((B.W - B.px) * B.f[i] / sum(B.f), 0)}px`, `${short(B.W * B.f[i] / sum(B.f), 0)}px`, `${B.f[i] * B.u + B.g}px`], `1fr = (${B.W} − ${B.px} − ${B.f.length * B.g}) ÷ ${sum(B.f)} = ${B.u}px.`),
      c: `.page {\n  display: grid;\n  width: ${A.W}px;\n  grid-template-columns: ${cols(A)};\n  gap: ${A.g}px;\n}`,
    };
  }),
  P('margin-collapse', 'hard', (r) => {
    const make = () => { const h = Array.from({ length: 3 }, () => r.step(40, 120, 10)), t = Array.from({ length: 3 }, () => r.step(5, 45, 5)), b = Array.from({ length: 3 }, () => r.step(5, 45, 5)); const g = [Math.max(b[0], t[1]), Math.max(b[1], t[2])]; return { h, t, b, g, all: sum(h) + sum(g), flex: sum(h) + b[0] + t[1] + b[1] + t[2] }; };
    const A = make(), B = make(), txt = (m) => `heights ${m.h.join(', ')}; margin-top ${m.t.join(', ')}; margin-bottom ${m.b.join(', ')}`;
    return {
      q: `Three blocks stand below each other (${txt(A)}, in px). How far is it from the top of the first to the bottom of the last?`,
      a: `${A.all}px. Margins that touch are joined, and the larger one counts: the gaps are ${A.g[0]}px and ${A.g[1]}px.`,
      e: [`As flex items with \`flex-direction: column\`, the margins do not join, and it would be ${A.flex}px.`, 'A padding or border on the parent, or `display: flow-root`, also stops margins from passing through it.', 'Negative margins are different: the largest positive and the most negative one are added.'],
      v: table(['Between', 'Bottom', 'Top', 'Gap'], [['1 and 2', A.b[0], A.t[1], A.g[0]], ['2 and 3', A.b[1], A.t[2], A.g[1]]]),
      k: check(`Normal blocks, in px: ${txt(B)}. From the top of the first to the bottom of the last?`, `${B.all}px`, [`${B.flex}px`, `${sum(B.h) + Math.min(B.b[0], B.t[1]) + Math.min(B.b[1], B.t[2])}px`, `${sum(B.h)}px`], `${sum(B.h)} for the blocks, plus gaps of ${B.g[0]} and ${B.g[1]}.`),
      c: A.h.map((x, i) => `.block-${i + 1} { height: ${x}px; margin: ${A.t[i]}px 0 ${A.b[i]}px; }`).join('\n'),
    };
  }),
  P('nth-child', 'hard', (r) => {
    const make = () => { const a = r.int(2, 6), b = r.int(-3, 6), n = r.int(9, 20), hit = Array.from({ length: n }, (_, i) => i + 1).filter((x) => (x - b) % a === 0 && x >= b); need(b !== 0 && hit.length >= 2 && hit.length <= 6); return { a, b, n, hit, f: `${a}n${b > 0 ? ' + ' : ' - '}${Math.abs(b)}` }; };
    const A = make(), B = make(), seq = (l) => l.join(', ');
    return {
      q: `Which of ${A.n} items does :nth-child(${A.f}) match?`,
      a: `Numbers ${seq(A.hit)}. Put 0, 1, 2 … in place of n, and keep the results from 1 to ${A.n}.`,
      e: ['`:nth-child` counts all children, also those of another type. `:nth-of-type` counts only the same tag.', '`-n + 3` matches the first three, and `n + 4` everything from the fourth on. Together they select a range.'],
      v: cells([['item', Array.from({ length: Math.min(A.n, 12) }, (_, i) => i + 1), A.hit.filter((x) => x <= 12).map((x) => x - 1)]], A.n > 12 ? 'The first 12 items.' : undefined),
      k: check(`A list has ${B.n} items. Which ones does li:nth-child(${B.f}) match?`, seq(B.hit), [seq(Array.from({ length: Math.floor(B.n / B.a) }, (_, i) => (i + 1) * B.a)), seq(B.hit.map((x) => x + 1).filter((x) => x <= B.n)), seq(B.hit.slice(1))], `n = 0, 1, 2 … in ${B.f}, only results from 1 to ${B.n}.`),
      c: `li:nth-child(${A.f}) { background: #ffe59a; }`,
    };
  }),
  P('clamp-size', 'hard', (r) => {
    const make = () => { const lo = r.int(14, 28), hi = lo + r.int(8, 40), rem = r.pick([0.5, 1, 1.5]), vw = r.int(1, 5), W = r.step(320, 1920, 40), mid = 16 * rem + W * vw / 100; return { lo, hi, rem, vw, W, mid, out: Math.min(hi, Math.max(lo, mid)) }; };
    const A = make(), B = make(), f = (m) => `clamp(${m.lo}px, ${m.rem}rem + ${m.vw}vw, ${m.hi}px)`;
    return {
      q: `What is ${f(A)} on a screen ${A.W}px wide? (1rem = 16px)`,
      a: `${short(A.out)}px. The middle value is ${16 * A.rem} + ${short(A.W * A.vw / 100)} = ${short(A.mid)}px${A.mid < A.lo ? ', which is below the minimum' : A.mid > A.hi ? ', which is above the maximum' : ', and it is between the limits'}.`,
      e: [`It grows between about ${Math.max(0, Math.round((A.lo - 16 * A.rem) * 100 / A.vw))}px and ${Math.round((A.hi - 16 * A.rem) * 100 / A.vw)}px of screen width, and stays the same outside.`, 'Always keep a rem part in the middle. With only `vw`, zooming does not make the text larger, and that is an accessibility problem.'],
      v: flow([['Minimum', `${A.lo}px`], ['Middle', `${short(A.mid)}px`], ['Maximum', `${A.hi}px`], ['Result', `${short(A.out)}px`]]),
      k: check(`font-size: ${f(B)}, screen ${B.W}px, 1rem = 16px. How large is the text?`, `${short(B.out)}px`, [`${short(B.mid)}px`, `${B.hi}px`, `${B.lo}px`, `${short(B.W * B.vw / 100)}px`], `The middle is ${short(B.mid)}px, kept between ${B.lo} and ${B.hi}.`),
      c: `h1 { font-size: ${f(A)}; }`,
    };
  }),
  P('flex-shrink', 'hard', (r) => {
    const make = () => { const b = [r.step(200, 600, 100), r.step(200, 600, 100)], s = [r.int(1, 3), r.int(1, 3)], w = b.map((x, i) => x * s[i]), u = r.int(2, 9) / 20, miss = u * sum(w); need(b[0] !== b[1] && u * Math.max(...s) < 0.9 && Number.isInteger(miss)); const out = b.map((x, i) => Math.round(x - u * w[i])); need(b.every((x, i) => Math.abs(out[i] - (x - u * w[i])) < 1e-6)); return { b, s, w, miss, W: sum(b) - miss, out }; };
    const A = make(), B = make(), i = r.int(0, 1);
    return {
      q: `Two flex items want ${A.b.join('px and ')}px, but the row has only ${A.W}px. With flex-shrink ${A.s.join(' and ')}, how wide do they get?`,
      a: `${A.out.join('px and ')}px. ${A.miss}px are missing. Each item gives up a part according to shrink × start size.`,
      e: [`The weights are ${A.s[0]} × ${A.b[0]} = ${A.w[0]} and ${A.s[1]} × ${A.b[1]} = ${A.w[1]}. So a large item shrinks more than a small one with the same number.`, 'This is different from `flex-grow`, which ignores the start size.', 'An item stops at the width of its longest word, unless you set `min-width: 0`.'],
      v: table(['Item', 'Start', 'Weight', 'Gives up', 'Width'], A.b.map((x, j) => [j + 1, x, A.w[j], x - A.out[j], A.out[j]])),
      k: check(`Row ${B.W}px. Items: ${B.b[0]}px with shrink ${B.s[0]}, and ${B.b[1]}px with shrink ${B.s[1]}. How wide is item ${i + 1}?`, `${B.out[i]}px`, [`${short(B.b[i] - B.miss * B.s[i] / sum(B.s), 0)}px`, `${short(B.b[i] - B.miss / 2, 0)}px`, `${B.b[i]}px`], `It gives up ${B.miss} × ${B.w[i]} ÷ ${sum(B.w)} = ${B.b[i] - B.out[i]}px.`),
      c: `.row { display: flex; width: ${A.W}px; }\n.one { flex: 0 ${A.s[0]} ${A.b[0]}px; }\n.two { flex: 0 ${A.s[1]} ${A.b[1]}px; }`,
    };
  }),
  P('auto-fit', 'hard', (r) => {
    const make = () => { const m = r.step(120, 320, 20), g = r.pick([8, 10, 12, 16, 20, 24]), W = r.step(360, 1600, 20), n = Math.floor((W + g) / (m + g)); need(n >= 2 && n <= 8); return { m, g, W, n, w: (W - g * (n - 1)) / n }; };
    const A = make(), B = make();
    return {
      q: `repeat(auto-fit, minmax(${A.m}px, 1fr)) with a gap of ${A.g}px, in a box of ${A.W}px. How many columns?`,
      a: `${A.n}, each ${short(A.w, 1)}px wide. ${A.n} columns need ${A.n} × ${A.m} + ${A.n - 1} × ${A.g} = ${A.n * A.m + (A.n - 1) * A.g}px, and one more would not fit.`,
      e: [`Shortcut: (${A.W} + ${A.g}) ÷ (${A.m} + ${A.g}), rounded down. There is one gap less than columns, so add one gap to the width.`, 'With few cards, `auto-fit` stretches them over the whole row, and `auto-fill` leaves empty columns.'],
      v: bars([[`${A.n} columns need`, A.n * A.m + (A.n - 1) * A.g], ['there is', A.W], [`${A.n + 1} columns need`, (A.n + 1) * A.m + A.n * A.g]], ' px'),
      k: check(`Box ${B.W}px, gap ${B.g}px, repeat(auto-fit, minmax(${B.m}px, 1fr)), many cards. How many columns?`, B.n, [Math.floor(B.W / B.m), B.n + 1, B.n - 1], `(${B.W} + ${B.g}) ÷ (${B.m} + ${B.g}), rounded down.`),
      c: `.cards {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(${A.m}px, 1fr));\n  gap: ${A.g}px;\n}`,
    };
  }),
];
