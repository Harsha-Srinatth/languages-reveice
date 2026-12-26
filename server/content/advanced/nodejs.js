import { Q, flow, steps, table, vs, bars } from '../kit.js';

export default [
  Q('async-context', 'Logs of many users are mixed together. How do you see which line belongs to which request?',
    'Give each request an id, and keep it in `AsyncLocalStorage`. Every function called during this request can read it, without passing it along.',
    ['A global variable does not work. While one request waits, another one runs and overwrites it.',
      '`AsyncLocalStorage` follows the flow through `await`, timers and callbacks. Loggers and tracing tools such as OpenTelemetry are built on it.',
      'Take the id from the `traceparent` header if there is one, and send it on to other services. Then one search shows the whole way through ten services. Do not use this storage for normal values. A function that reads hidden input is hard to test.'],
    flow([['Request in', 'id = 7'], ['store.run(7, …)', ''], ['await database', 'others run'], ['log()', 'still reads 7']]),
    ['Why does a global variable fail here?', 'Another request changes it while this one waits', 'Global variables are read-only in modules', 'Each function has its own copy', 'Between two awaits, many other requests can run.'],
    `import { AsyncLocalStorage } from 'node:async_hooks';
const store = new AsyncLocalStorage();
const log = (text) => console.log(\`[\${store.getStore()}] \${text}\`);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function handle(ms) {
  log('start');
  await wait(ms);
  log('done');
}
await Promise.all([store.run('req-1', handle, 20), store.run('req-2', handle, 5)]);`, '[req-1] start\n[req-2] start\n[req-2] done\n[req-1] done'),
  Q('token-bucket', 'Interview task: allow each user 10 requests per second, with short bursts.',
    'Use a token bucket. Each request takes one token. Tokens come back at a steady rate, up to a maximum. No token means: answer 429.',
    ['You do not need a timer. Save the time of the last request, and calculate how many tokens have come back since then.',
      'A simple counter per second has a hole at the border: 10 requests at 0.99 s and 10 at 1.01 s are 20 in a moment.',
      'With several servers, each one would count alone, and the user gets the limit several times. Keep the bucket in Redis, and change it in one step with a Lua script. Decide what happens if Redis is down: usually let people in. And send `Retry-After`, so that good clients know when to come back.'],
    steps([['Start', 'The bucket is full.', '3 tokens'], ['3 requests', 'All are allowed.', '0 tokens'], ['4th request', 'Refused with 429.', '0 tokens'], ['1 second later', 'Two came back.', '2 tokens']]),
    ['A bucket holds 5 and refills 2 per second. It is empty. How many requests are allowed after 10 seconds, all at once?', '5', '20', '2', '20 would have come back, but the bucket holds only 5.'],
    `function bucket({ size, perSecond }) {
  let tokens = size, last = 0;
  return (now) => {
    tokens = Math.min(size, tokens + (now - last) * perSecond);
    last = now;
    if (tokens < 1) return false;
    tokens--;
    return true;
  };
}
const allow = bucket({ size: 3, perSecond: 2 });
console.log([0, 0, 0, 0].map(allow));   // four at second 0
console.log([1, 1, 1].map(allow));      // three at second 1`, '[ true, true, true, false ]\n[ true, true, false ]'),
  Q('blocked-loop', 'One request makes the whole server stop for 20 seconds. How is that possible?',
    'It keeps the single thread busy: a huge `JSON.parse`, a large loop, or a bad regular expression. While it runs, nobody else gets an answer.',
    ['The classic trap is a regular expression with a repeat inside a repeat, such as `/^(a+)+$/`. For a text that almost fits, it tries every combination, and each extra letter doubles the time. Attackers know this. It is called ReDoS.',
      'How to find it: `monitorEventLoopDelay` measures how late the loop is. If all answers are slow while the database is fast, look here. `node --cpu-prof` then shows the function.',
      'How to fix it: limit the size of the input first. Rewrite the expression without nested repeats. Move real calculations to a worker thread. For big JSON, read it as a stream.'],
    bars([['20 letters', 1], ['22 letters', 4], ['24 letters', 16], ['26 letters', 64]], '× time', 'Each extra letter doubles the work.'),
    ['20 letters take 10 ms, and each extra letter doubles it. How long do 30 letters take?', 'about 10 seconds', 'about 100 ms', 'about 15 ms', '10 more letters mean 2^10 = 1,024 times as long.'],
    `const safe = /^a+$/, bad = /^(a+)+$/;    // both mean: only the letter a
const time = (re, text) => { const t = performance.now(); re.test(text); return performance.now() - t; };
const evil = 'a'.repeat(24) + '!';
console.log(safe.test('aaa'), bad.test('aaa'));
console.log('bad is much slower:', time(bad, evil) > 50 * time(safe, evil));`, 'true true\nbad is much slower: true'),
  Q('websocket-scale', 'A chat works with one server. With three servers, some messages do not arrive. Why?',
    'Each server knows only its own connections. If Asha is on server 1 and Ravi on server 3, server 1 cannot reach him. Connect the servers with a message channel.',
    ['With Redis Pub/Sub, each server publishes every message and listens for messages of the others. It then sends them to its own connected people.',
      'Pub/Sub forgets at once. If a server restarts at that moment, the message is lost. So save the message in the database first. When a client connects again, it asks for everything after the last id it has seen.',
      'More to think about: the load balancer must allow long connections. Send a ping regularly to find dead ones. And when a server restarts, thousands reconnect at the same moment, so clients should wait a random time before they try again.'],
    flow([['Asha', 'server 1'], ['Save', 'database'], ['Publish', 'Redis'], ['All servers', 'look for Ravi'], ['Ravi', 'server 3']]),
    ['Ravi was offline for two minutes. How does he get the missed messages?', 'His app asks for all after the last id it has', 'Redis Pub/Sub sends them again', 'The load balancer has kept them', 'Pub/Sub keeps nothing. The database has them.'],
    `import { EventEmitter } from 'node:events';
const redis = new EventEmitter();   // stands for Redis Pub/Sub

class Server {
  people = new Map();
  constructor(name) { this.name = name; redis.on('chat', (m) => this.people.get(m.to)?.(\`\${this.name}: \${m.text}\`)); }
  connect(user, socket) { this.people.set(user, socket); }
  send(to, text) { redis.emit('chat', { to, text }); }
}
const [one, two, three] = ['server 1', 'server 2', 'server 3'].map((n) => new Server(n));
three.connect('Ravi', console.log);
one.send('Ravi', 'hello');`, 'server 3: hello'),
  Q('single-flight', '500 users ask for the same report at once, and the database gets 500 equal queries. What do you do?',
    'Keep the running promise in a `Map`. The first request starts the query, and all others wait for the same promise.',
    ['This is called single flight. It is not a cache: when the query is done, the promise is removed. Together with a short cache, it is even better.',
      'Store the promise at once, before any `await`. If you wait first and store later, all 500 have already passed the check.',
      'Remove it in `finally`, also after an error. Otherwise one failure would be given to everyone forever. The key must contain everything that changes the result, above all the user or the company. If it does not, somebody sees the data of others.'],
    steps([['Request 1', 'Starts the query.', '1 query'], ['Requests 2 to 500', 'Wait for the same promise.', '1 query'], ['Done', 'All get the result. The entry is removed.', 'empty map']]),
    ['When must the promise be put into the map?', 'Directly after starting it, before any await', 'After the result has arrived', 'Only if a second request comes', 'Otherwise others pass the check while the first one waits.'],
    `const running = new Map();
function once(key, work) {
  if (!running.has(key)) running.set(key, work().finally(() => running.delete(key)));
  return running.get(key);
}

let queries = 0;
const report = async () => { queries++; await new Promise((r) => setTimeout(r, 10)); return 42; };
const all = await Promise.all(Array.from({ length: 500 }, () => once('report:company-7', report)));
console.log(all.length, all[499], 'queries:', queries, 'left:', running.size);`, '500 42 queries: 1 left: 0'),
];
