import { P, table, cells, vs, flow, steps, tree, check, need, and, sum, NAMES, CITIES, WORDS } from './kit.js';

const nth = (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 10 > 3 || Math.floor(n / 10) === 1 ? 0 : n % 10]}`;
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export default [
  P('heading-order', 'medium', (r) => {
    const make = () => {
      const out = [1, 2]; const bad = r.int(3, 6), n = r.int(bad, 7);
      while (out.length < n) {
        const last = out.at(-1);
        if (out.length + 1 === bad) { need(last <= 4); out.push(r.int(last + 2, 6)); } else out.push(r.int(2, Math.min(last + 1, 5)));
      }
      return { l: out, bad };
    };
    const A = make(), B = make(), say = (l) => l.map((x) => `h${x}`).join(', ');
    return {
      q: `A page has the headings ${say(A.l)}. What is wrong?`,
      a: `The ${nth(A.bad)} heading skips a level. After h${A.l[A.bad - 2]} comes h${A.l[A.bad - 1]}, but the next level down is h${A.l[A.bad - 2] + 1}.`,
      e: ['Going down, move one level at a time. Going back up, you may jump: an h2 after an h4 is fine.', 'Screen readers offer a list of headings. A missing level looks like a missing part of the page.', 'If a heading looks too large, change its size in CSS and keep the level.'],
      v: cells([['level', A.l.map((x) => `h${x}`), [A.bad - 1]]]),
      k: check(`The headings are ${say(B.l)}. Which one skips a level?`, `the ${nth(B.bad)}, h${B.l[B.bad - 1]}`, r.some(B.l.map((x, i) => i), B.l.length).filter((i) => i !== B.bad - 1).map((i) => `the ${nth(i + 1)}, h${B.l[i]}`), `h${B.l[B.bad - 2]} may be followed by h${B.l[B.bad - 2] + 1} at most.`),
      c: A.l.map((x, i) => `<h${x}>Part ${i + 1}</h${x}>`).join('\n'),
    };
  }),
  P('colspan', 'medium', (r) => {
    const make = () => { const s = Array.from({ length: r.int(2, 4) }, () => r.int(1, 4)), free = r.int(1, 5); need(s.some((x) => x > 1)); return { s, free, n: sum(s) + free }; };
    const A = make(), B = make(), say = (s) => and(s.map((x) => (x === 1 ? 'a normal cell' : `a cell with colspan ${x}`)));
    return {
      q: `A table has ${A.n} columns. A row has ${say(A.s)}. Is the row full?`,
      a: `No, ${A.free} ${A.free === 1 ? 'column is' : 'columns are'} still empty. The cells take ${A.s.join(' + ')} = ${sum(A.s)} of ${A.n} columns.`,
      e: ['A cell without `colspan` counts as 1. The numbers in one row should add up to the number of columns.', '`rowspan` does the same downwards. A cell from the row above then also takes a place in this row.'],
      v: cells([['row', [...A.s.flatMap((x, i) => Array(x).fill(String.fromCharCode(65 + i))), ...Array(A.free).fill('')]]], 'Each letter is one cell.'),
      k: check(`A table has ${B.n} columns. A row has ${say(B.s)}. How many columns are still empty?`, B.free, [B.n - B.s.length, B.free + 1, B.free + 2], `${B.n} − (${B.s.join(' + ')}) = ${B.free}.`),
      c: `<tr>\n${A.s.map((x, i) => `  <td${x > 1 ? ` colspan="${x}"` : ''}>${String.fromCharCode(65 + i)}</td>`).join('\n')}\n</tr>`,
    };
  }),
  P('srcset', 'medium', (r) => {
    const SETS = [[400, 800, 1200, 1600], [300, 600, 900, 1500], [480, 960, 1440, 1920], [320, 640, 1280, 2560]];
    const make = () => { const w = r.step(300, 1400, 20), d = r.pick([1, 1, 2, 3]), part = r.pick([100, 50, 25]), f = r.pick(SETS), css = w * part / 100, px = css * d; need(px <= f.at(-1) && Number.isInteger(css)); return { w, d, part, f, css, px, pick: f.find((x) => x >= px) }; };
    const A = make(), B = make();
    return {
      q: `The screen is ${A.w}px wide with a pixel ratio of ${A.d}, and sizes says ${A.part}vw. Which file from ${A.f.join(', ')} fits?`,
      a: `The one with ${A.pick} pixels. The image is ${A.css}px wide on the page, and ${A.css} × ${A.d} = ${A.px} real pixels.`,
      e: ['The browser needs at least as many pixels as the screen really shows. The smallest file that is large enough saves the most data.', 'This is the normal choice. A browser may choose a smaller one on a slow connection, or a larger one that it already has.'],
      v: flow([[`${A.w}px screen`, ''], [`${A.part}vw`, `${A.css}px on the page`], [`× ${A.d}`, `${A.px} pixels`], [`${A.pick}w`, 'the file']]),
      k: check(`A screen is ${B.w}px wide, with a pixel ratio of ${B.d} and sizes="${B.part}vw". The files are ${B.f.join(', ')} pixels wide. What is the smallest one that is sharp?`, B.pick, [B.f.find((x) => x >= B.css), ...B.f.filter((x) => x > B.pick), ...B.f.filter((x) => x < B.pick).reverse()], `${B.css} × ${B.d} = ${B.px} pixels are needed.`),
      c: `<img src="photo-${A.f[1]}.jpg"\n  srcset="${A.f.map((x) => `photo-${x}.jpg ${x}w`).join(', ')}"\n  sizes="${A.part}vw" alt="Our shop">`,
    };
  }),
  P('relative-url', 'medium', (r) => {
    const make = () => { const p = r.some(WORDS, 5), up = r.int(0, 2), kind = r.int(0, 3), base = `/${p[0]}/${p[1]}/${p[2]}.html`; const rel = kind === 0 ? `/${p[3]}.html` : kind === 1 ? `${p[3]}/${p[4]}.html` : `${'../'.repeat(Math.max(1, up))}${p[3]}.html`; return { p, base, rel, to: new URL(rel, `https://site.com${base}`).pathname }; };
    const A = make(), B = make();
    return {
      q: `On the page ${A.base}, where does a link to "${A.rel}" go?`,
      a: `To \`${A.to}\`. ${A.rel.startsWith('/') ? 'A slash at the start means: begin at the top of the site.' : A.rel.startsWith('..') ? 'Each `..` goes one folder up from the folder of this page.' : 'Without a slash at the start, it begins in the folder of this page.'}`,
      e: ['The last part of the address is the file, not a folder. The link starts from the folder that contains it.', 'Relative links break when a page moves to another folder. Links that start with `/` do not.'],
      v: flow([[A.base, 'this page'], [A.rel, 'the link'], [A.to, 'the result']]),
      k: check(`You are on ${B.base} and click <a href="${B.rel}">. Which page opens?`, B.to, [`/${B.p[0]}/${B.p[1]}/${B.rel.replace(/^(\.\.\/|\/)+/, '')}`, `/${B.rel.replace(/^(\.\.\/|\/)+/, '')}`, `/${B.p[0]}/${B.rel.replace(/^(\.\.\/|\/)+/, '')}`, `/${B.p[0]}/${B.p[1]}/${B.p[2]}/${B.rel.replace(/^(\.\.\/|\/)+/, '')}`], B.rel.startsWith('/') ? 'It starts at the top of the site.' : B.rel.startsWith('..') ? 'Each .. removes one folder.' : `It starts in the folder /${B.p[0]}/${B.p[1]}/.`),
      c: `<!-- on ${A.base} -->\n<a href="${A.rel}">Open</a>`,
    };
  }),
  P('form-address', 'medium', (r) => {
    const make = () => { const f = [['name', `${r.pick(NAMES)} ${r.pick(['Rao', 'Khan', 'Das', 'Roy'])}`], ['city', r.pick(CITIES)], ['age', String(r.int(18, 60))]], k = r.some(f, 2), a = r.pick(['/search', '/find', '/people']); return { a, k, url: `${a}?${new URLSearchParams(k)}` }; };
    const A = make(), B = make(), say = (k) => and(k.map(([n, v]) => `${n} = ${v}`));
    return {
      q: `A form with method="get" and action="${A.a}" is sent with ${say(A.k)}. Which address opens?`,
      a: `\`${A.url}\`. The fields come after a \`?\`, joined with \`&\`, and spaces become \`+\`.`,
      e: ['GET is right for searches: people can save and share the address.', 'Never use GET for passwords. Addresses are kept in the browser history and in server logs.', 'With POST, the same text is sent in the body of the request, and the address stays short.'],
      v: table(['Field', 'Value', 'In the address'], A.k.map(([n, v]) => [n, v, String(new URLSearchParams([[n, v]]))])),
      k: check(`A GET form with action="${B.a}" is sent with ${say(B.k)}. Which address opens?`, B.url, [`${B.a}/${B.k.map((x) => encodeURIComponent(x[1])).join('/')}`, B.url.replace('?', '&').replace('&', '?').replace('?', '#'), B.url.replaceAll('&', ',')], 'First a ?, then name=value pairs joined with &.'),
      c: `<form action="${A.a}" method="get">\n${A.k.map(([n]) => `  <input name="${n}">`).join('\n')}\n  <button>Search</button>\n</form>`,
    };
  }),
  P('number-step', 'hard', (r) => {
    const make = () => { const lo = r.int(0, 12), s = r.int(3, 9), n = r.int(3, 8), hi = lo + s * n + r.int(0, s - 1); return { lo, s, hi, top: lo + s * n, ok: lo + s * r.int(1, n) }; };
    const A = make(), B = make();
    const bad = [B.ok + 1, B.ok - 1, B.s * Math.ceil((B.lo + 1) / B.s), B.hi + B.s].filter((x) => x < B.lo || x > B.hi || (x - B.lo) % B.s);
    return {
      q: `Which numbers does <input type="number" min="${A.lo}" max="${A.hi}" step="${A.s}"> accept?`,
      a: `${A.lo}, ${A.lo + A.s}, ${A.lo + 2 * A.s} and so on, up to ${A.top}. The steps are counted from \`min\`, not from 0.`,
      e: [A.top < A.hi ? `${A.hi} itself is not accepted, because it is not a whole number of steps from ${A.lo}.` : `${A.hi} is accepted, because it is exactly ${(A.hi - A.lo) / A.s} steps from ${A.lo}.`, 'Without `step`, only whole numbers are accepted. For prices, write `step="0.01"` or `step="any"`.', 'The browser stops the form and shows the two nearest valid numbers. The server must check again.'],
      v: cells([['accepted', [A.lo, A.lo + A.s, A.lo + 2 * A.s, '…', A.top], [4]]]),
      k: check(`<input type="number" min="${B.lo}" max="${B.hi}" step="${B.s}">. Which value is accepted?`, B.ok, bad, `${B.ok} − ${B.lo} = ${B.ok - B.lo}, which is ${(B.ok - B.lo) / B.s} steps of ${B.s}.`),
      c: `<input type="number" min="${A.lo}" max="${A.hi}" step="${A.s}">`,
    };
  }),
  P('tab-order', 'hard', (r) => {
    const make = () => { const n = r.some(NAMES, 5), t = n.map(() => r.pick([0, 0, 0, 1, 2, 3, -1])); need(t.some((x) => x > 0) && t.filter((x) => x >= 0).length >= 3 && new Set(t.filter((x) => x > 0)).size === t.filter((x) => x > 0).length); const at = n.map((x, i) => [x, t[i]]); return { at, order: [...at.filter((x) => x[1] > 0).sort((x, y) => x[1] - y[1]), ...at.filter((x) => x[1] === 0)].map((x) => x[0]) }; };
    const A = make(), B = make(), at = r.int(1, 3), say = (l) => l.map(([n, t]) => `${n} (${t})`).join(', ');
    return {
      q: `Five buttons have these tabindex values: ${say(A.at)}. In which order does the Tab key reach them?`,
      a: `${A.order.join(', ')}. First positive numbers from small to large, then all with 0 in the order of the page. A button with -1 is skipped.`,
      e: ['-1 is still useful: a script can move the focus there with `focus()`, for example to an error message.', 'In real projects, avoid positive numbers. They jump ahead of everything else on the page, also the menu. Put the elements in the right order in the HTML instead.'],
      v: steps(A.order.map((n, i) => [`Tab ${i + 1}`, `tabindex ${A.at.find((x) => x[0] === n)[1]}`, n])),
      k: check(`Buttons in page order, with tabindex in brackets: ${say(B.at)}. Which one is reached at press ${at} of Tab?`, B.order[at - 1], [...B.at.map((x) => x[0]).filter((_, i) => i === at - 1), ...r.some(B.order, B.order.length)], `The order is ${B.order.join(', ')}.`),
      c: A.at.map(([n, t]) => `<button tabindex="${t}">${n}</button>`).join('\n'),
    };
  }),
  P('image-space', 'hard', (r) => {
    const make = () => { const [a, b] = r.pick([[4, 3], [3, 2], [16, 9], [1, 1], [2, 1], [3, 4], [5, 4]]), m = r.int(20, 120) * 5, k = r.int(10, 80) * 4, w = a * m; need(k * a < w); return { w, h: b * m, box: k * a, to: k * b, old: m }; };
    const A = make(), B = make();
    return {
      q: `An image has width="${A.w}" height="${A.h}", and the CSS shows it ${A.box}px wide with height: auto. How much height does the browser keep free?`,
      a: `${A.to}px. It uses the numbers only for the shape: ${A.box} × ${A.h} ÷ ${A.w} = ${A.to}.`,
      e: ['The space is there before the image arrives, so the text below does not jump. This keeps the layout shift (CLS) at zero.', '`height: auto` is needed. Without it, the image would be squeezed: narrow, but still at the full height.', 'For videos and iframes, `aspect-ratio` in CSS does the same.'],
      v: vs(['With width and height', `${A.to}px are kept free`, 'Nothing jumps'], ['Without', '0px at first', `The text jumps down by ${A.to}px`]),
      k: check(`<img width="${B.w}" height="${B.h}"> is shown ${B.box}px wide with height: auto. How high is it?`, `${B.to}px`, [`${B.h}px`, `${B.box}px`, `${Math.round(B.box * B.w / B.h)}px`, `${B.h - (B.w - B.box)}px`].filter((x) => !x.startsWith('-')), `${B.box} × ${B.h} ÷ ${B.w}.`),
      c: `<img src="shop.jpg" width="${A.w}" height="${A.h}" alt="Our shop">\n<style>img { width: ${A.box}px; height: auto; }</style>`,
    };
  }),
  P('escape-text', 'hard', (r) => {
    const make = () => { const [a, b] = r.some(WORDS, 2), n = r.int(2, 99); return r.pick([`if ${a} < ${n} & ${b} > ${n}`, `<b>${a}</b> & ${b} ${n}`, `${a} & ${b} <${n}>`, `<i>${a} ${n}</i> & <b>${b}</b>`]); };
    const A = make(), B = make();
    return {
      q: `Someone writes the comment "${A}". How do you show it safely on the page?`,
      a: 'Replace `&` with `&amp;`, `<` with `&lt;` and `>` with `&gt;`. The browser then shows the signs and does not read them as tags.',
      e: ['Do `&` first. If you do it last, it destroys the codes you have just made, and people see `&lt;` as text.', 'Inside an attribute, also replace quotes with `&quot;`. Otherwise the text can close the attribute and add its own.', 'Templates and React do this for you. The danger is in places that switch it off, such as `innerHTML`.'],
      v: steps([['The comment', '', A], ['& first', '', A.replaceAll('&', '&amp;')], ['then < and >', '', esc(A)]]),
      k: check(`Which HTML shows exactly this text: ${B}`, esc(B), [B.replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('&', '&amp;'), B.replaceAll('&', '&amp;'), B], 'Each sign becomes one code: &amp;amp; for &, &amp;lt; for < and &amp;gt; for >.'.replaceAll('&amp;amp;', '&amp;').replaceAll('&amp;lt;', '&lt;').replaceAll('&amp;gt;', '&gt;')),
      c: `<p>${esc(A)}</p>`,
    };
  }),
  P('form-data', 'hard', (r) => {
    const make = () => {
      const w = r.some(WORDS, 5);
      const f = w.map((n) => { const k = r.int(0, 5); return k === 0 ? [n, `<input name="${n}" value="1" disabled>`, 0, 'disabled'] : k === 1 ? [n, `<input type="checkbox" name="${n}">`, 0, 'not checked'] : k === 2 ? [n, `<input type="checkbox" name="${n}" checked>`, 1, 'checked'] : k === 3 ? [n, `<input id="${n}" value="1">`, 0, 'no name'] : k === 4 ? [n, `<input name="${n}" value="">`, 1, 'empty, but sent'] : [n, `<input name="${n}" value="1" readonly>`, 1, 'read-only, but sent']; });
      need(f.filter((x) => x[2]).length >= 2 && f.filter((x) => !x[2]).length >= 2); return f;
    };
    const A = make(), B = make(), ok = (f) => f.filter((x) => x[2]).map((x) => x[0]), no = (f) => f.filter((x) => !x[2]).map((x) => x[0]);
    return {
      q: `A form has the fields ${A.map((x) => x[0]).join(', ')}. Which ones reach the server?`,
      a: `${and(ok(A))}. Fields that are disabled, have no name, or are checkboxes without a tick are not sent.`,
      e: ['An empty text field is sent with an empty value. A `readonly` field is sent, but a `disabled` one is not.', 'So "the checkbox is missing" means "no" on the server. Do not treat it as an error.'],
      v: table(['Field', 'State', 'Sent?'], A.map((x) => [x[0], x[3], x[2] ? 'yes' : 'no'])),
      k: check(`Which fields are sent?\n${B.map((x) => x[1]).join(' ')}`, and(ok(B)), [and([...ok(B), no(B)[0]]), and(ok(B).slice(1)), and(B.map((x) => x[0]))], `Not sent: ${and(B.filter((x) => !x[2]).map((x) => `${x[0]} (${x[3]})`))}.`),
      c: `<form action="/save" method="post">\n${A.map((x) => `  ${x[1]}`).join('\n')}\n</form>`,
    };
  }),
];
