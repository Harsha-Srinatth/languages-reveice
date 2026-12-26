// Small helpers that keep the question files readable.
// Q(id, question, short answer, [explanation...], visual, [check, right, wrong, wrong, why], code?, output?)
export const Q = (id, q, a, e, v, k, c, o) => ({ id, q, a, e, v, k, c, o });

export const flow = (s, cap) => ({ t: 'flow', s, cap });          // s: ['step' | ['step', 'note']]
export const loop = (s, cap) => ({ t: 'loop', s, cap });          // same, but returns to the start
export const vs = (a, b, cap) => ({ t: 'vs', a, b, cap });        // ['Title', 'point', ...]
export const table = (h, r, hi, cap) => ({ t: 'table', h, r, hi, cap }); // hi: highlighted row numbers
export const bars = (d, u, cap) => ({ t: 'bars', d, u, cap });    // [['label', number]]
export const cells = (r, cap) => ({ t: 'cells', r, cap });        // [['row label', [cells], [highlighted]]]
export const heat = (x, y, v, cap) => ({ t: 'heat', x, y, v, cap }); // v: rows of 0..1
export const layers = (s, cap) => ({ t: 'layers', s, cap });      // top to bottom: [['name', 'note']]
export const tree = (r, cap) => ({ t: 'tree', r, cap });          // 'name' | ['name', 'note'] | ['name', [parts]] | ['name', 'note', [parts]]
export const plot = (x, y, s, cap) => ({ t: 'plot', x, y, s, cap }); // s: [['name', [y values]]]
export const steps = (s, cap) => ({ t: 'steps', s, cap });        // [['line or stage', 'what happens', 'state']]
