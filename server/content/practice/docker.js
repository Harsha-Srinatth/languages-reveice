import { P, table, cells, vs, flow, steps, bars, layers, check, need, sum, and, short, big, WORDS } from './kit.js';

const S = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export default [
  P('port-map', 'medium', (r) => {
    const make = () => ({ o: r.pick([80, 443, 5000, 5433, 6000, 7000, 8000, 8080, 8081, 8888, 9000, 9090]), i: r.pick([80, 3000, 3001, 4000, 5000, 5432, 6379, 8000, 8080, 9000]), n: r.pick(WORDS) }), A = make(), B = make(), kind = r.int(0, 2); need(A.o !== A.i && B.o !== B.i);
    const [ask, right, wrongs, why] = [
      [`The app ${B.n} listens on port ${B.i} in its container. You want to open it at localhost:${B.o}. Which option do you need?`, `-p ${B.o}:${B.i}`, [`-p ${B.i}:${B.o}`, `-p ${B.i}`, `-e PORT=${B.o}`], 'Outside first, inside second.'],
      [`docker run --name ${B.n} -p ${B.o}:${B.i} … Which address do you open in your browser?`, `localhost:${B.o}`, [`localhost:${B.i}`, `${B.n}:${B.i}`], 'The first number is the port on your computer.'],
      [`docker run --name ${B.n} -p ${B.o}:${B.i} … Another container in the same network calls it. Which address does it use?`, `${B.n}:${B.i}`, [`localhost:${B.o}`, `${B.n}:${B.o}`], 'Inside the network, the name and the inner port count. -p is only for the outside.'],
    ][kind];
    return {
      q: `What does docker run --name ${A.n} -p ${A.o}:${A.i} connect?`,
      a: `Port ${A.o} of your computer with port ${A.i} in the container. You open \`localhost:${A.o}\`.`,
      e: [`Other containers in the same network do not need \`-p\`. They call \`${A.n}:${A.i}\` directly.`, 'The app must listen on `0.0.0.0` in the container. With `127.0.0.1`, the port is open but nobody gets an answer.', '`-p` opens the port to the whole network, past many firewalls. For yourself only, write `-p 127.0.0.1:8080:80`.'],
      v: flow([['Your browser', `localhost:${A.o}`], ['Docker', `${A.o} → ${A.i}`], [A.n, `listens on ${A.i}`]]),
      k: check(ask, right, wrongs, why),
      c: `docker run -d --name ${A.n} -p ${A.o}:${A.i} ${A.n}:1.0\ncurl localhost:${A.o}`,
    };
  }),
  P('layer-cache', 'medium', (r) => {
    const make = () => { const f = r.some([['COPY package*.json ./', 1], ['RUN npm ci', 0], ['COPY public ./public', 2], ['COPY src ./src', 3], ['RUN npm run build', 0], ['COPY config.json ./', 4]], 5), at0 = (x) => f.findIndex((y) => y[0].startsWith(x)); need(at0('RUN npm ci') > at0('COPY package') && at0('COPY package') >= 0 && (at0('RUN npm run') < 0 || (at0('RUN npm run') > at0('RUN npm ci') && at0('RUN npm run') > at0('COPY src')))); const t = [r.int(5, 40), ...f.map((x) => (x[0] === 'RUN npm ci' ? r.int(30, 90) : x[0] === 'RUN npm run build' ? r.int(10, 60) : r.int(1, 4)))], l = [['FROM node:24-slim', 0], ...f]; const cp = l.map((x, i) => (x[1] ? i : -1)).filter((i) => i > 0), at = r.pick(cp); return { l, t, at, s: sum(t.slice(at)), all: sum(t) }; };
    const A = make(), B = make(), F = ['', 'package.json', 'a file in public', 'a file in src', 'config.json'], say = (m) => m.l.map((x, i) => `${x[0]} (${m.t[i]} s)`).join('; ');
    return {
      q: `A Dockerfile has ${A.l.map((x) => x[0]).join('; ')}. You change ${F[A.l[A.at][1]]}. How long does the next build take?`,
      a: `${S(A.s, 'second')} instead of ${A.all}. The first changed layer is \`${A.l[A.at][0]}\`, and everything after it is built again.`,
      e: ['Docker looks at the files for `COPY`, and at the text of the line for `RUN`. That is why `RUN apt-get update` can stay old for months.', 'Order: first what rarely changes (libraries), then what often changes (your code).', 'In CI, each run starts on a fresh machine without a cache. Use `--cache-from` or the cache of your CI service.'],
      v: table(['Layer', 'Seconds', ''], A.l.map((x, i) => [x[0], A.t[i], i < A.at ? 'from the cache' : 'again']), A.l.map((_, i) => i).filter((i) => i >= A.at)),
      k: check(`Build times: ${say(B)}. Everything is in the cache. Then ${F[B.l[B.at][1]]} changes. How many seconds does the next build take?`, B.s, [B.all, B.t[B.at], B.s - B.t[B.at], sum(B.t.slice(0, B.at))], `Everything from "${B.l[B.at][0]}" on is built again.`),
      c: A.l.map((x) => x[0]).join('\n'),
    };
  }),
  P('pods-per-node', 'medium', (r) => {
    const make = () => { const c = r.pick([2, 4, 8, 16]), m = c * r.pick([2, 4]), pc = r.pick([100, 200, 250, 400, 500]), pm = r.pick([128, 256, 512, 1024]), k = r.int(0, 3) * 100 + 100, a = Math.floor((c * 1000 - k) / pc), b = Math.floor((m * 1024 - 512) / pm); need(a !== b && Math.min(a, b) <= 100); return { c, m, pc, pm, k, a, b, n: Math.min(a, b) }; };
    const A = make(), B = make();
    return {
      q: `A machine has ${A.c} cores and ${A.m} GB. The system uses ${A.k}m and 512 MB. How many pods with requests of ${A.pc}m and ${A.pm} MB fit?`,
      a: `${A.n}. The processor is enough for ${A.a} and the memory for ${A.b}. The smaller number decides.`,
      e: [`1000m is one core. So the machine has ${A.c * 1000}m, and ${A.c * 1000 - A.k}m of it are free for pods.`, 'Kubernetes looks at requests, not at the real use. A machine can be "full" while it does almost nothing.', `Here the ${A.a < A.b ? 'processor' : 'memory'} runs out first, and the rest of the ${A.a < A.b ? 'memory' : 'processor'} is paid for but not used. Another machine type may fit better.`],
      v: bars([['processor allows', A.a], ['memory allows', A.b]], ' pods'),
      k: check(`A machine has ${B.c} cores (${B.c * 1000}m) and ${B.m} GB (${B.m * 1024} MB). The system needs ${B.k}m and 512 MB. A pod requests ${B.pc}m and ${B.pm} MB. How many pods fit?`, B.n, [Math.max(B.a, B.b), B.n + 1, B.a + B.b], `Processor: ${B.a}, memory: ${B.b}. The smaller one counts.`),
      c: `resources:\n  requests:\n    cpu: ${A.pc}m\n    memory: ${A.pm}Mi`,
    };
  }),
  P('rollout-counts', 'medium', (r) => {
    const make = () => { const n = r.int(3, 40), s = r.pick([0, 1, 2, 3, '25%', '50%']), u = r.pick([0, 1, 2, '25%', '50%']); need(s || u); const up = typeof s === 'string' ? Math.ceil(n * parseInt(s) / 100) : s, down = typeof u === 'string' ? Math.floor(n * parseInt(u) / 100) : u; need(down < n && (up || down)); return { n, s, u, up, down, max: n + up, min: n - down }; };
    const A = make(), B = make(), k = r.int(0, 1);
    return {
      q: `A Deployment has ${A.n} pods, maxSurge ${A.s} and maxUnavailable ${A.u}. How many pods run during an update?`,
      a: `At most ${A.max}, and at least ${A.min} are always ready. maxSurge is how many extra, and maxUnavailable how many may be missing.`,
      e: ['Percentages: maxSurge is rounded up, and maxUnavailable is rounded down. So Kubernetes is on the safe side.', `You need room for ${A.max} pods in the cluster. Otherwise the update waits, with pods in the state "Pending".`, 'For safe updates: maxUnavailable 0, maxSurge 1 or more, and a readiness probe that really checks whether the app can work.'],
      v: bars([['normal', A.n], ['most at once', A.max], ['ready at least', A.min]], ' pods'),
      k: k
        ? check(`${B.n} pods, maxSurge ${B.s}, maxUnavailable ${B.u}. How many pods can exist at most during an update?`, B.max, [B.n, B.max + 1, B.n + B.down + B.up, B.n * 2], `${B.n} plus ${B.up}${typeof B.s === 'string' ? ' (rounded up)' : ''}.`)
        : check(`${B.n} pods, maxSurge ${B.s}, maxUnavailable ${B.u}. How many are surely ready during an update?`, B.min, [B.n + B.up, B.min - 1, B.min + 1, B.n - B.up], `${B.n} minus ${B.down}${typeof B.u === 'string' ? ' (rounded down)' : ''}.`),
      c: `spec:\n  replicas: ${A.n}\n  strategy:\n    rollingUpdate:\n      maxSurge: ${A.s}\n      maxUnavailable: ${A.u}`,
    };
  }),
  P('image-sharing', 'medium', (r) => {
    const make = () => { const b = r.int(3, 30) * 10, l = r.int(1, 20) * 10, a = Array.from({ length: r.int(2, 5) }, () => r.int(1, 60)); return { b, l, a, real: b + l + sum(a), shown: a.map((x) => x + b + l) }; };
    const A = make(), B = make(), k = r.int(0, 1);
    return {
      q: `${A.a.length} images share a base of ${A.b} MB and libraries of ${A.l} MB. Their own code is ${A.a.join(', ')} MB. How much disk do they use?`,
      a: `${A.real} MB. Shared layers are stored once: ${A.b} + ${A.l} + ${sum(A.a)}. \`docker images\` shows ${sum(A.shown)} MB if you add up the sizes.`,
      e: ['The same is true for downloads. A server that already has the base only gets the new layers.', 'So use the same base image in all your projects. Many different small bases can need more space than one larger one.', 'Layers are shared only if they are exactly the same, with the same layers below them.'],
      v: layers([[`Code of ${S(A.a.length, 'image')}`, `${A.a.join(' + ')} MB`], ['Libraries', `${A.l} MB, once`], ['Base', `${A.b} MB, once`]]),
      k: k
        ? check(`${B.a.length} images share the same base (${B.b} MB) and libraries (${B.l} MB). Their own layers are ${B.a.join(', ')} MB. How much disk do they need together?`, `${B.real} MB`, [`${sum(B.shown)} MB`, `${sum(B.a)} MB`, `${B.b + sum(B.a)} MB`], `${B.b} + ${B.l} once, plus ${sum(B.a)}.`)
        : check(`A server has version 1 of an app: base ${B.b} MB, libraries ${B.l} MB, code ${B.a[0]} MB. In version 2, only the code changed (${B.a[1]} MB). How much does it download?`, `${B.a[1]} MB`, [`${B.b + B.l + B.a[1]} MB`, `${B.l + B.a[1]} MB`, `${B.b + B.l} MB`], 'All other layers are already there.'),
      c: 'docker images\ndocker system df -v   # shows shared and unique size',
    };
  }),
  P('hpa-formula', 'hard', (r) => {
    const make = () => { const n = r.int(2, 14), t = r.pick([50, 60, 70, 75, 80]), u = r.int(4, 34) * 5, lo = r.int(1, 4), hi = r.pick([10, 12, 15, 20]), raw = Math.ceil(n * u / t - 1e-9), near = Math.abs(u / t - 1) <= 0.1; need(n <= hi && n >= lo && Math.abs(Math.abs(u / t - 1) - 0.1) > 0.005); return { n, t, u, lo, hi, raw, near, out: near ? n : Math.min(hi, Math.max(lo, raw)) }; };
    const A = make(), B = make(), why = (m) => (m.near ? 'the difference is within 10%, so nothing changes' : m.out !== m.raw ? `${m.raw} is outside the limits ${m.lo} to ${m.hi}` : `${m.n} × ${m.u} ÷ ${m.t} = ${short(m.n * m.u / m.t)}, rounded up`);
    return {
      q: `${S(A.n, 'pod')} run at ${A.u}% of their processor request, and the target is ${A.t}% (min ${A.lo}, max ${A.hi}). How many pods does the autoscaler want?`,
      a: `${A.out}: ${why(A)}.`,
      e: ['The percentage is based on the request, not on the limit. That is why it can be above 100%.', 'It scales up quickly, but waits 5 minutes before it scales down. So it does not jump up and down.', 'Processor is not always the right signal. An app that waits for a database is slow at 20%. Then use the length of a queue or requests per second.'],
      v: flow([[`${A.n} × ${A.u} ÷ ${A.t}`, short(A.n * A.u / A.t)], ['Round up', String(A.raw)], ['Within 10%?', A.near ? 'yes, stay' : 'no'], [`${A.lo} to ${A.hi}`, String(A.out)]]),
      k: check(`${B.n} pods, average use ${B.u}%, target ${B.t}%, min ${B.lo}, max ${B.hi}. How many pods are wanted? (No change within 10% of the target.)`, B.out, [B.raw, Math.floor(B.n * B.u / B.t), B.out + 1, B.n], `${why(B)[0].toUpperCase()}${why(B).slice(1)}.`),
      c: `kubectl autoscale deployment shop --cpu=${A.t}% --min=${A.lo} --max=${A.hi}\nkubectl get hpa`,
    };
  }),
  P('probe-timing', 'hard', (r) => {
    const make = () => ({ d: r.int(0, 12) * 5, p: r.pick([5, 10, 15, 20, 30]), f: r.int(2, 6), s: r.int(10, 200) }), A = make(), B = make(), limit = (m) => m.d + (m.f - 1) * m.p, dies = (m) => m.s > limit(m), k = r.int(0, 1); need(Math.abs(A.s - limit(A)) > 3 && Math.abs(B.s - limit(B)) > 3);
    return {
      q: `A liveness probe has initialDelay ${A.d} s, period ${A.p} s and failureThreshold ${A.f}. The app needs ${A.s} s to start. What happens?`,
      a: `${dies(A) ? 'It is restarted again and again and never gets ready' : 'It starts in time'}. The last chance is the ${A.f}${A.f === 2 ? 'nd' : A.f === 3 ? 'rd' : 'th'} check, at ${limit(A)} seconds: ${A.d} + ${A.f - 1} × ${A.p}.`,
      e: ['A `startupProbe` is the clean solution. It gives a long time for the start, and the liveness probe begins only after it has succeeded.', 'Do not make liveness too strict. Under high load the app answers slowly, gets restarted, and the others get even more load.', 'Liveness should check only the process itself, and never the database.'],
      v: table(['Check', 'At second', 'Answer'], Array.from({ length: A.f }, (_, i) => [i + 1, A.d + i * A.p, A.d + i * A.p >= A.s ? 'ok' : 'fails'])),
      k: k
        ? check(`initialDelaySeconds ${B.d}, periodSeconds ${B.p}, failureThreshold ${B.f}. The first check comes exactly after the delay. The app never answers. At which second does the last allowed check fail?`, limit(B), [B.d + B.f * B.p, B.f * B.p, B.d + B.p], `${B.d} + ${B.f - 1} × ${B.p}.`)
        : check(`An app needs ${B.s} s to start. Liveness: delay ${B.d} s, every ${B.p} s, ${B.f} failures allowed in a row until restart. What happens?`, dies(B) ? `it is restarted after ${limit(B)} s` : `it survives, the limit is ${limit(B)} s`, [dies(B) ? `it survives, the limit is ${B.s + B.p} s` : `it is restarted after ${B.d} s`, dies(B) ? `it is restarted after ${B.d + B.p * B.f + B.p} s` : `it is restarted after ${limit(B)} s`], `The checks come at ${Array.from({ length: B.f }, (_, i) => B.d + i * B.p).join(', ')} s.`),
      c: `startupProbe:            # up to ${Math.ceil((A.s + 30) / 10) * 10} seconds for the start\n  httpGet: { path: /health, port: 3000 }\n  periodSeconds: 10\n  failureThreshold: ${Math.ceil((A.s + 30) / 10)}`,
    };
  }),
  P('backoff-wait', 'hard', (r) => {
    const w = (n) => Array.from({ length: n }, (_, i) => Math.min(300, 10 * 2 ** i)), say = (s) => (s % 60 ? `${Math.floor(s / 60) ? `${Math.floor(s / 60)} min ` : ''}${s % 60} s` : `${s / 60} min`);
    const n = r.int(3, 8), m = r.int(3, 30), run = r.int(1, 40), t = sum(w(m)) + m * run, x = r.int(1, 40);
    return {
      q: `A pod crashes ${x} s after every start. How long does Kubernetes wait before each of the first ${n} restarts?`,
      a: `${w(n).join(', ')} seconds. The wait doubles each time, up to 5 minutes. This is what CrashLoopBackOff means.`,
      e: [`After ${n} crashes, ${say(sum(w(n)) + n * x)} have passed. So a fix can seem to do nothing, although the pod is only waiting. Delete the pod to start at once.`, 'After 10 minutes without a crash, the counter starts again.', 'The status is not the cause. Look at `kubectl logs --previous` and at the exit code in `kubectl describe pod`.'],
      v: bars(w(n).map((s, i) => [`restart ${i + 1}`, s]), ' s'),
      k: check(`A container runs ${run} s and crashes, every time. The waits are 10, 20, 40 … s, at most 300. How long after the first start does restart number ${m} begin?`, say(t), [say(sum(w(m))), say(t + run), say(10 * m + m * run), say(t - w(m).at(-1))], `${m} runs of ${run} s, plus waits of ${sum(w(m))} s in total.`),
      c: 'kubectl get pods -w\nkubectl logs shop-7d9f --previous\nkubectl delete pod shop-7d9f   # a fresh start without waiting',
    };
  }),
  P('schedule-pods', 'hard', (r) => {
    const make = () => { const nodes = r.some(WORDS, 3).map((n) => [n, r.int(3, 12) * 100, r.int(3, 14) * 128]), pc = r.int(3, 9) * 100, pm = r.int(3, 10) * 128, fit = nodes.filter((n) => n[1] >= pc && n[2] >= pm).map((n) => n[0]); return { nodes, pc, pm, fit }; };
    const A = make(), B = make(), why = (m, n) => (n[1] < m.pc && n[2] < m.pm ? 'both too small' : n[1] < m.pc ? 'too little processor' : n[2] < m.pm ? 'too little memory' : 'fits'), say = (m) => m.nodes.map((n) => `${n[0]} ${n[1]}m / ${n[2]} MB`).join(', '), none = 'none, it stays Pending'; need(A.fit.length < 3 && B.fit.length < 3);
    return {
      q: `Free on the machines: ${say(A)}. Where can a pod with requests ${A.pc}m and ${A.pm} MB run?`,
      a: `${A.fit.length ? `On ${and(A.fit)}` : 'Nowhere. It stays "Pending"'}. Both requests must fit on the same machine.`,
      e: [`In total, ${sum(A.nodes.map((n) => n[1]))}m and ${sum(A.nodes.map((n) => n[2]))} MB are free. That does not help, because a pod cannot be split over machines.`, '`kubectl describe pod` shows the reason: "0/3 nodes are available: 2 Insufficient cpu, 1 Insufficient memory".', 'Taints, node selectors and rules such as "not two copies on one machine" can exclude more machines.'],
      v: table(['Machine', 'Processor', 'Memory', ''], A.nodes.map((n) => [n[0], `${n[1]}m`, `${n[2]} MB`, why(A, n)]), A.nodes.map((n, i) => (A.fit.includes(n[0]) ? i : -1)).filter((i) => i >= 0)),
      k: check(`Free: ${say(B)}. A pod requests ${B.pc}m and ${B.pm} MB. Where can it run?`, B.fit.length ? and(B.fit) : none, [and(B.nodes.filter((n) => n[1] >= B.pc).map((n) => n[0])) || none, and(B.nodes.filter((n) => n[2] >= B.pm).map((n) => n[0])) || none, and(B.nodes.map((n) => n[0])), none, B.nodes[0][0]], B.nodes.map((n) => `${n[0]}: ${why(B, n)}`).join(', ') + '.'),
      c: 'kubectl describe pod shop-7d9f | tail -5\nkubectl describe node | grep -A 6 "Allocated resources"',
    };
  }),
  P('quota-left', 'hard', (r) => {
    const make = () => { const n = r.int(2, 6), c = r.int(1, 8) * 100, m = r.pick([128, 256, 384, 512]), g = r.int(2, 8), qc = r.int(n * c / 1000 + 1, 12), qm = Math.ceil(n * m / 1024) + r.int(1, 8), a = Math.floor((qc * 1000 - n * c) / c), b = Math.floor((qm * 1024 - n * m) / m); need(a !== b); return { n, c, m, g, qc: Math.floor(qc), qm }; };
    const f = (x) => { const a = Math.floor(x.qc * 1000 / x.c), b = Math.floor(x.qm * 1024 / x.m); return { a, b, t: Math.min(a, b) }; }, A = make(), B = make(), X = f(A), Y = f(B); need(X.a !== X.b && Y.a !== Y.b && X.t > A.n && Y.t > B.n);
    return {
      q: `A namespace may request ${A.qc} cores and ${A.qm} GB. A Deployment has ${S(A.n, 'pod')} of ${A.c}m and ${A.m} MB. How many more pods can it get?`,
      a: `${X.t - A.n}. In total ${X.t} fit: the processor allows ${X.a}, and the memory ${X.b}. ${A.n} are already running.`,
      e: ['When the quota is used up, new pods are refused. The Deployment then shows fewer pods than wanted, and the reason is in the events of the ReplicaSet.', 'Remember rolling updates: with maxSurge 1, you need room for one extra pod. If the quota is completely full, updates hang.', 'With a quota, every pod must set requests. A `LimitRange` can give default values.'],
      v: bars([['processor allows', X.a], ['memory allows', X.b], ['running', A.n]], ' pods'),
      k: check(`Quota: ${B.qc} cores and ${B.qm} GB of requests. ${B.n} pods of ${B.c}m and ${B.m} MB are running. How many more of them are allowed?`, Y.t - B.n, [Y.t, Math.max(Y.a, Y.b) - B.n, Y.t - B.n + 1, Y.t - B.n + 2], `Total: the smaller of ${Y.a} (processor) and ${Y.b} (memory).`),
      c: `apiVersion: v1\nkind: ResourceQuota\nmetadata: { name: team }\nspec:\n  hard:\n    requests.cpu: "${A.qc}"\n    requests.memory: ${A.qm}Gi`,
    };
  }),
];
