// Helpers for the question makers. Each maker gets `r`, a source of random picks, and returns the same shape as Q in ../kit.js.
// The lesson shows one worked example. The check asks about different numbers, and the maker calculates the right answer.
export * from '../kit.js';

/** Thrown when a random pick makes an unclear question. The next pick is tried instead. */
export class Retry extends Error {}

export const P = (id, level, make) => ({ id, level, make });

/** The same seed always gives the same picks. */
export function random(seed) {
  let s = 2166136261;
  for (const ch of seed) s = Math.imul(s ^ ch.charCodeAt(0), 16777619);
  const next = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  const some = (list, n) => {
    const left = [...list];
    return Array.from({ length: n }, () => left.splice(int(0, left.length - 1), 1)[0]);
  };
  return {
    int, some,
    pick: (list) => list[int(0, list.length - 1)],
    step: (lo, hi, by) => lo + by * int(0, Math.floor((hi - lo) / by)),
    ints: (n, lo, hi) => some(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), n),
  };
}

/** The check. Give more wrong answers than needed: the first two that differ from the right one are used. */
export function check(ask, right, wrongs, why) {
  const wrong = [...new Set(wrongs.map(String))].filter((w) => w !== String(right));
  if (wrong.length < 2) throw new Retry('not enough different options');
  return [ask, String(right), wrong[0], wrong[1], why];
}

export const need = (ok) => { if (!ok) throw new Retry('unclear question'); };

/** Fixed decimals. Exact halves are skipped, because languages round them differently. */
export function fix(x, d = 2) {
  const s = Math.abs(x) * 10 ** d;
  need(Math.abs(s - Math.floor(s) - 0.5) > 1e-6);
  const out = x.toFixed(d);
  return Number(out) === 0 ? (0).toFixed(d) : out;
}
export const short = (x, d = 2) => String(Number(fix(x, d))); // no zeros at the end
export const big = (n) => n.toLocaleString('en-US');
export const sum = (xs) => xs.reduce((a, b) => a + b, 0);
export const list = (xs) => `[${xs.join(', ')}]`;
export const quoted = (xs) => `[${xs.map((x) => `'${x}'`).join(', ')}]`;
export const and = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

export const NAMES = ['Asha', 'Ravi', 'Meena', 'John', 'Zoya', 'Kabir', 'Lata', 'Sam', 'Divya', 'Imran', 'Nina', 'Omar', 'Priya', 'Tara'];
export const CITIES = ['Pune', 'Delhi', 'Goa', 'Surat', 'Kochi', 'Jaipur'];
export const WORDS = ['tea', 'milk', 'rice', 'salt', 'lamp', 'book', 'pen', 'cup', 'door', 'tree', 'bird', 'moon', 'rain', 'sand', 'gold', 'ship'];
