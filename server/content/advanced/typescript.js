import { Q, flow, steps, table, vs, layers } from '../kit.js';

export default [
  Q('branded-types', 'A function takes a user id and an order id, both strings. Someone swaps them, and nothing warns you. How do you fix it?',
    'Give each one its own "brand": `string & { __brand: "UserId" }`. TypeScript then sees two different types, and at runtime it is still just a string.',
    ['TypeScript compares shapes, not names. So `type UserId = string` is only a nickname and protects nothing.',
      'Create the branded value in one place only, with a function that checks it. After that, the type itself proves that the check was done. The same works for `Email`, `Cents` or `SafeHtml`.',
      'It costs nothing at runtime, because the brand does not exist there. Do not brand everything. It helps where a mix-up is easy and expensive, such as ids and money.'],
    vs(['type UserId = string', 'Only a nickname', 'Any string fits', 'Swapped ids compile'], ['Branded', 'Different types', 'Made in one place', 'Swapped ids are an error']),
    ['What is left of the brand when the program runs?', 'Nothing, the value is a normal string', 'An object with a __brand property', 'A check on every call', 'Types are removed. The brand exists only while compiling.'],
    `type UserId = string & { readonly __brand: 'UserId' };
type OrderId = string & { readonly __brand: 'OrderId' };

const userId = (raw: string): UserId => {
  if (!raw.startsWith('u_')) throw new Error('not a user id');
  return raw as UserId;
};
const greet = (id: UserId) => \`user \${id}\`;

console.log(greet(userId('u_7')));
// greet('u_7')               error: a plain string is not a UserId
// greet('o_1' as OrderId)    error: an OrderId is not a UserId`, 'user u_7'),
  Q('typed-emitter', 'Interview task: make an event emitter where each event has the right data type.',
    'Describe all events in one type, from name to data. Then use `K extends keyof Events` for the name and `Events[K]` for the data.',
    ['Now `emit("login", { id: 1 })` is checked, and a typing mistake in the name is an error. The editor also suggests the names.',
      'The important part is that both arguments share the same `K`. TypeScript finds `K` from the name, and then knows which data belongs to it. With `keyof Events` for the name and a union for the data, any data would fit any name.',
      'The same pattern types settings, translations, API routes and `localStorage`. Whenever a name decides about a type, write a map and one generic key.'],
    table(['Name (K)', 'Data (Events[K])'], [['login', '{ id: number }'], ['logout', 'undefined'], ['error', 'Error']]),
    ['Why is one shared K used for the name and the data?', 'So the name decides which data type is allowed', 'So the function runs faster', 'So any data fits any event', 'K is found from the first argument and then used for the second.'],
    `type Events = { login: { id: number }; message: string };

class Emitter<E> {
  private all: { [K in keyof E]?: ((data: E[K]) => void)[] } = {};
  on<K extends keyof E>(name: K, fn: (data: E[K]) => void) { (this.all[name] ??= []).push(fn); }
  emit<K extends keyof E>(name: K, data: E[K]) { this.all[name]?.forEach((fn) => fn(data)); }
}

const bus = new Emitter<Events>();
bus.on('login', (user) => console.log(user.id + 1));   // user is { id: number }
bus.emit('login', { id: 41 });
// bus.emit('login', 'Asha')   error
// bus.emit('logn', { id: 1 }) error`, '42'),
  Q('route-params', 'How can TypeScript read the parameters from a path like /users/:id/orders/:orderId?',
    'With template literal types. A conditional type with `infer` cuts the text at each ":", collects the names, and calls itself for the rest.',
    ['So `params.orderID` with a wrong letter is an error, without writing the names a second time. Modern routers work this way.',
      'Read such a type like a function: if the text looks like `something:name/rest`, take the name and go on with the rest. If it looks like `something:name`, take the last one. Otherwise there is nothing.',
      'Do not overdo it. Such types are hard to read and can make the editor slow. They are worth it in a library that many people use, and rarely in a normal app. Say that in an interview.'],
    steps([['/users/:id/orders/:orderId', 'Finds :id, a rest is left.', "'id'"], ['orders/:orderId', 'Finds :orderId, nothing is left.', "'id' | 'orderId'"], ['Record<…, string>', 'Makes an object type.', '{ id: string; orderId: string }']]),
    ["What is Params<'/about'>, a path without a colon?", 'never', "'about'", 'string', 'No pattern fits, so the last branch is used: there are no names.'],
    `type Params<P extends string> =
  P extends \`\${string}:\${infer Name}/\${infer Rest}\` ? Name | Params<Rest>
  : P extends \`\${string}:\${infer Name}\` ? Name
  : never;

function link<P extends string>(path: P, params: Record<Params<P>, string>): string {
  return path.replace(/:(\\w+)/g, (_, name) => params[name as Params<P>]);
}

console.log(link('/users/:id/orders/:orderId', { id: '7', orderId: '42' }));
// link('/users/:id', { userId: '7' })   error: id is missing`, '/users/7/orders/42'),
  Q('parse-unknown', 'How do you make sure that data from outside really has the type you wrote?',
    'Treat it as `unknown`, check it once at the border with a parser, and get the type from the parser. After that, the rest of the program can trust it.',
    ['`as User` checks nothing. It only tells the compiler to be quiet. The crash then comes later, far away from the cause.',
      'Write a schema once with a library such as Zod, and take the type from it with `z.infer`. Two separate descriptions would drift apart.',
      'Borders are: API answers, form fields, `JSON.parse`, `localStorage`, settings from the environment, and messages from a queue. Decide what happens when the check fails, and log which field was wrong. "Invalid data" alone does not help anyone at night.'],
    flow([['Outside', 'unknown'], ['Parser', 'checks once'], ['Inside', 'User, really'], ['Wrong data', 'clear error at the border']]),
    ['What does JSON.parse(text) as User check at runtime?', 'Nothing about User', 'That all fields exist', 'That the types of the fields fit', 'as disappears when compiling. Only broken JSON would fail.'],
    `type Parser<T> = (x: unknown) => T;
type Infer<P> = P extends Parser<infer T> ? T : never;

const text: Parser<string> = (x) => { if (typeof x !== 'string') throw new Error('expected text'); return x; };
const num: Parser<number> = (x) => { if (typeof x !== 'number') throw new Error('expected a number'); return x; };
const object = <S extends Record<string, Parser<any>>>(shape: S): Parser<{ [K in keyof S]: Infer<S[K]> }> => (x) =>
  Object.fromEntries(Object.entries(shape).map(([key, parse]) => {
    try { return [key, parse((x as any)?.[key])]; } catch (e) { throw new Error(\`\${key}: \${(e as Error).message}\`); }
  })) as any;

const user = object({ name: text, age: num });
type User = Infer<typeof user>;   // { name: string; age: number }

const ok: User = user(JSON.parse('{"name":"Asha","age":30}'));
console.log(ok.name);
try { user(JSON.parse('{"name":"Ravi","age":"30"}')); } catch (e) { console.log((e as Error).message); }`, 'Asha\nage: expected a number'),
  Q('impossible-states', 'A loading flag, an error and data sit next to each other in one type. What is wrong with that?',
    'It allows states that make no sense, such as loading and failed at once. Use a union, so that each state has only the fields that belong to it.',
    ['`{ loading: boolean; error?: Error; data?: User }` allows eight combinations, and only four are real. Every reader must guess what the others mean.',
      'With a union, `data` exists only in the state "done". You cannot forget to check, because the compiler does not let you read it earlier.',
      'The same idea fits orders, payments and forms: a paid order has a payment date, and an open one has none. Write functions from one state to the next, such as `pay(order: OpenOrder): PaidOrder`. Then nobody can pay a cancelled order.'],
    vs(['Flags', '8 combinations', '4 of them are nonsense', 'Checks everywhere'], ['Union', '4 states', 'Each has its own fields', 'The compiler checks']),
    ['Three independent true/false flags describe one request. How many combinations does the type allow?', '8', '3', '6', '2 × 2 × 2 = 8, and most of them never make sense.'],
    `type Request<T> =
  | { state: 'idle' }
  | { state: 'loading' }
  | { state: 'failed'; error: string }
  | { state: 'done'; data: T };

function view(r: Request<string[]>): string {
  switch (r.state) {
    case 'idle': return 'Press search';
    case 'loading': return 'Loading';
    case 'failed': return \`Problem: \${r.error}\`;
    case 'done': return \`\${r.data.length} results\`;   // data exists only here
  }
}
console.log(view({ state: 'done', data: ['a', 'b'] }));
console.log(view({ state: 'failed', error: 'offline' }));`, '2 results\nProblem: offline'),
];
