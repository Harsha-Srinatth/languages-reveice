import { Q, flow, steps, table, vs, bars } from '../kit.js';

export default [
  Q('promise-pool', 'Interview task: load 1,000 addresses, but never more than 5 at the same time.',
    'Start 5 workers. Each takes the next address from a shared list, waits for it, and takes the next one until the list is empty.',
    ['`Promise.all` over all 1,000 starts everything at once. The server blocks you, or the browser runs out of connections.',
      'Splitting into groups of 5 also works, but it is slower. Each group waits for its slowest member, while four places are empty.',
      'The shared counter is safe without a lock. JavaScript changes to other code only at an `await`, and `i++` has none. Also think about errors: should one failure stop everything, or should you collect the failures as `allSettled` does?'],
    flow([['List', '1,000 addresses'], ['5 workers', 'each takes the next one'], ['Results', 'in the original order']]),
    ['Why are workers faster than groups of 5?', 'A free place is filled at once', 'They start more than 5 at a time', 'They need less memory', 'In a group, four finished places wait for the slowest one.'],
    `async function pool(items, limit, fn) {
  const out = [];
  let i = 0;
  const worker = async () => { while (i < items.length) { const at = i++; out[at] = await fn(items[at]); } };
  await Promise.all(Array.from({ length: limit }, worker));
  return out;
}

let now = 0, most = 0;
const load = async (n) => { most = Math.max(most, ++now); await new Promise((r) => setTimeout(r, 5)); now--; return n * 10; };
console.log(await pool([1, 2, 3, 4, 5, 6], 2, load), 'most at once:', most);`, "[ 10, 20, 30, 40, 50, 60 ] most at once: 2"),
  Q('deep-clone', 'Interview task: copy an object completely, even if it contains itself.',
    'Go through it step by step, and remember every object that is already copied in a `Map`. If you meet it again, use the copy.',
    ['First name the ready-made way: `structuredClone(value)`. It handles circles, dates, maps and sets. It fails on functions and loses the class of an object.',
      '`JSON.parse(JSON.stringify(x))` is the wrong answer today. Dates become text, `undefined` disappears, and a circle throws an error.',
      'Without the map, an object that contains itself leads to endless calls and "Maximum call stack size exceeded". Save the copy in the map before you go into its children, not after.'],
    flow([['Simple value?', 'return it'], ['Already copied?', 'return the copy'], ['New empty copy', 'save it in the map'], ['Copy the children', 'same steps again']]),
    ['When must the new copy be saved in the map?', 'Before its children are copied', 'After its children are copied', 'Only when a circle is found', 'A child may point back to it, and must find it there.'],
    `function clone(x, seen = new Map()) {
  if (typeof x !== 'object' || x === null) return x;
  if (seen.has(x)) return seen.get(x);
  if (x instanceof Date) return new Date(x);
  const copy = Array.isArray(x) ? [] : {};
  seen.set(x, copy);
  for (const key of Object.keys(x)) copy[key] = clone(x[key], seen);
  return copy;
}

const a = { name: 'Asha', tags: ['js'] };
a.self = a;
const b = clone(a);
b.tags.push('css');
console.log(a.tags.length, b.self === b, b.self === a);`, '1 true false'),
  Q('own-emitter', 'Interview task: write an event emitter with on, off, once and emit.',
    'Keep a `Map` from the event name to a `Set` of functions. `emit` calls each of them. `on` returns a function that removes it again.',
    ['Copy the list before you call the functions. A function may remove itself or add a new one while you go through the list.',
      '`once` wraps the function: remove first, then call. The other way round, a function that emits the same event again would run twice.',
      'Forgotten listeners are the most common memory leak in web apps. That is why `on` returns the function that stops it. In React, you return exactly this from `useEffect`.'],
    table(['Call', 'What it does'], [['on(name, fn)', 'adds, and returns a stop function'], ['once(name, fn)', 'removes itself, then runs'], ['emit(name, data)', 'runs a copy of the list']]),
    ['Why does once() remove the function before calling it?', 'So it cannot run again if it emits the same event', 'So that errors are caught', 'Because a Set does not allow it later', 'Removing it afterwards would be too late.'],
    `class Emitter {
  #all = new Map();
  on(name, fn) {
    if (!this.#all.has(name)) this.#all.set(name, new Set());
    this.#all.get(name).add(fn);
    return () => this.#all.get(name).delete(fn);
  }
  once(name, fn) {
    const stop = this.on(name, (...args) => { stop(); fn(...args); });
    return stop;
  }
  emit(name, ...args) { for (const fn of [...(this.#all.get(name) ?? [])]) fn(...args); }
}

const shop = new Emitter();
const stop = shop.on('sale', (n) => console.log('sold', n));
shop.once('sale', () => console.log('first sale'));
shop.emit('sale', 1);
shop.emit('sale', 2);
stop();
shop.emit('sale', 3);`, 'sold 1\nfirst sale\nsold 2'),
  Q('async-generator', 'An API gives 100 results per page, and there are 80 pages. How do you write clean code for that?',
    'Use an async generator. It loads a page, gives out its items one by one, and loads the next page only when it is needed.',
    ['The caller just writes `for await (const user of allUsers())` and knows nothing about pages.',
      'If the caller stops with `break` after 10 items, the other 79 pages are never loaded. With a function that collects everything first, you always pay for all of them.',
      'A `finally` in the generator runs also after `break`. Use it to close a connection. If the order does not matter and speed does, load several pages at the same time instead.'],
    flow([['Load page 1', ''], ['yield items', 'one at a time'], ['More needed?', 'load page 2'], ['break', 'nothing more is loaded']]),
    ['The caller stops after 5 items. How many pages of 100 were loaded?', '1', '5', '80', 'The generator waits at yield, in the middle of the first page.'],
    `let loads = 0;
const fetchPage = async (n) => { loads++; return { items: [n * 10 + 1, n * 10 + 2], next: n < 5 ? n + 1 : null }; };

async function* allItems() {
  for (let page = 0; page !== null;) {
    const { items, next } = await fetchPage(page);
    yield* items;
    page = next;
  }
}

for await (const item of allItems()) {
  if (item > 12) break;
  console.log(item);
}
console.log('pages loaded:', loads);`, '1\n2\n11\n12\npages loaded: 3'),
  Q('abort-request', 'A user leaves the page while a request is running. How do you stop it properly?',
    'Create an `AbortController`, pass its `signal` to `fetch`, and call `abort()`. The promise then fails with an `AbortError`, which you ignore on purpose.',
    ['Without this, old answers still arrive, use the network, and can overwrite newer data.',
      'One signal can stop many things: several requests, and also event listeners with `addEventListener(name, fn, { signal })`.',
      '`AbortSignal.timeout(5000)` gives a time limit, and `AbortSignal.any([a, b])` joins several. Note that the server may still finish the work. So abort is not "undo", and it does not take back an order.'],
    flow([['new AbortController()', ''], ['fetch(url, { signal })', 'running'], ['controller.abort()', 'user leaves'], ['AbortError', 'ignore it']]),
    ['You abort a POST request. What is certain?', 'Only that your code no longer waits for it', 'That the server has not saved anything', 'That the server takes the change back', 'The request may already have arrived and been worked on.'],
    `const load = (ms, signal) => new Promise((resolve, reject) => {
  const timer = setTimeout(resolve, ms, 'data');
  signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason); }, { once: true });
});

const controller = new AbortController();
setTimeout(() => controller.abort(), 10);
try {
  console.log(await load(1000, controller.signal));
} catch (err) {
  console.log(err.name);
}`, 'AbortError'),
];
