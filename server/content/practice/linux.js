import { posix } from 'node:path';
import { P, table, cells, vs, flow, steps, bars, check, need, sum, and, NAMES, WORDS } from './kit.js';

const rwx = (d) => `${d & 4 ? 'r' : '-'}${d & 2 ? 'w' : '-'}${d & 1 ? 'x' : '-'}`;
const letters = (m) => [...m].map((d) => rwx(Number(d))).join('');
const two = (n) => String(n).padStart(2, '0');

export default [
  P('chmod-digits', 'medium', (r) => {
    const make = () => `${r.pick([7, 6, 5, 4])}${r.int(0, 7)}${r.int(0, 7)}`, A = make(), B = make(), kind = r.int(0, 1), rev = [...B].reverse().join(''), sw = [...B].map((d) => ({ 0: 0, 1: 4, 2: 2, 3: 6, 4: 1, 5: 5, 6: 3, 7: 7 }[d])).join('');
    const near = `${B[0]}${B[1]}${(Number(B[2]) + 1) % 8}`;
    return {
      q: `What does chmod ${A} mean?`,
      a: `\`${letters(A)}\`. Each digit is a sum of read (4), write (2) and run (1), for the owner, the group and all others.`,
      e: [`Here others ${Number(A[2]) ? `get ${rwx(Number(A[2]))}` : 'get nothing'}. ${Number(A[2]) & 2 ? 'They may change the file. That is almost always a mistake.' : 'They may not change the file, which is good.'}`, 'The system takes the first group that fits you. An owner with 0 cannot read the file, even if everyone else can.', 'For folders: `r` lists the names, and `x` lets you go in. `w` with `x` lets you delete files in it, even files of other people.'],
      v: table(['Who', 'Digit', 'Sum', 'Letters'], ['Owner', 'Group', 'Others'].map((w, i) => [w, A[i], [4, 2, 1].filter((x) => A[i] & x).join(' + ') || '0', rwx(Number(A[i]))])),
      k: kind
        ? check(`A file shows -${letters(B)} in ls -l. Which number is that?`, B, [rev, sw, near], 'Add 4 for r, 2 for w and 1 for x, in each group of three.')
        : check(`What does ls -l show after chmod ${B}?`, letters(B), [letters(rev), letters(sw), letters(near)], [...B].map((d) => `${d} is ${rwx(Number(d))}`).join(', ') + '.'),
      c: `chmod ${A} deploy.sh\nls -l deploy.sh   # -${letters(A)}`,
    };
  }),
  P('cd-path', 'medium', (r) => {
    const make = () => { const w = r.some(WORDS, 5), start = `/${w[0]}/${w[1]}/${w[2]}`, go = r.pick([`../${w[3]}`, `../../${w[3]}`, `${w[3]}/../${w[4]}`, `/${w[3]}`, `./${w[3]}/${w[4]}`, `../${w[3]}/../${w[4]}`, `../../${w[3]}/${w[4]}`]); return { w, start, go, end: posix.resolve(start, go) }; };
    const A = make(), B = make(), tail = B.go.replace(/^(\.\.?\/)+/, '').replace(/\w+\/\.\.\//, '').replace(/^\//, '');
    return {
      q: `You are in ${A.start} and run cd ${A.go}. Where are you?`,
      a: `In \`${A.end}\`. ${A.go.startsWith('/') ? 'A path with `/` at the start does not depend on where you are.' : '`..` goes one folder up, and `.` stays where you are.'}`,
      e: ['`cd` alone goes home, and `cd -` goes back to the last folder.', 'In a script, do not trust the start folder. Write `cd "$(dirname "$0")"` first, or use full paths.', 'If `cd` fails and the script goes on, the next `rm` works in the wrong folder. So write `cd dir || exit 1`.'],
      v: steps([[A.start, 'start', A.start], ...A.go.split('/').filter(Boolean).map((p, i, l) => [p, p === '..' ? 'one up' : p === '.' ? 'stay' : 'go in', posix.resolve(A.go.startsWith('/') ? '/' : A.start, l.slice(0, i + 1).join('/'))])]),
      k: check(`You are in ${B.start} and run cd ${B.go}. What does pwd show?`, B.end, [`${B.start}/${tail}`, `/${tail}`, `/${B.w[0]}/${tail}`, `/${B.w[0]}/${B.w[1]}/${tail}`], B.go.startsWith('/') ? 'It starts at the top.' : 'Follow the parts one by one.'),
      c: `realpath -m ${posix.isAbsolute(A.go) ? A.go : `${A.start}/${A.go}`}   # shows where a path leads`, o: A.end,
    };
  }),
  P('cron-line', 'medium', (r) => {
    const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const make = () => { const m = r.int(0, 59), h = r.int(0, 23), k = r.int(0, 3), n = r.pick([5, 10, 15, 20, 30]), d = r.int(0, 6), dom = r.int(1, 28); return k === 0 ? [`${m} ${h} * * *`, `every day at ${two(h)}:${two(m)}`, `every hour at minute ${m}`, `every day at ${two(m % 24)}:${two(h)}`] : k === 1 ? [`${m} ${h} * * ${d}`, `every ${D[d]} at ${two(h)}:${two(m)}`, `every ${D[(d + 1) % 7]} at ${two(h)}:${two(m)}`, `on day ${d + 1} of each month at ${two(h)}:${two(m)}`] : k === 2 ? [`${m} ${h} ${dom} * *`, `on day ${dom} of each month at ${two(h)}:${two(m)}`, `every ${dom} days at ${two(h)}:${two(m)}`, `on day ${dom} of each month at ${two(m % 24)}:${two(h)}`] : [`*/${n} ${h} * * *`, `every ${n} minutes from ${two(h)}:00 to ${two(h)}:59`, `every ${n} minutes, all day`, `every day at ${two(h)}:${two(n)}`]; };
    const A = make(), B = make(), kind = r.int(0, 1);
    return {
      q: `When does the cron line "${A[0]}" run?`,
      a: `${A[1][0].toUpperCase()}${A[1].slice(1)}. The five fields are minute, hour, day of the month, month and day of the week. A star means "every".`,
      e: ['The most common mistake is a star for the minute: `* 3 * * *` runs 60 times, once in every minute from 3:00 to 3:59.', 'cron uses the time zone of the server, which is often UTC.', 'If a job takes longer than the pause between two runs, they overlap. `flock -n /tmp/job.lock ./job.sh` prevents that.'],
      v: table(['Minute', 'Hour', 'Day', 'Month', 'Weekday'], [A[0].split(' ')]),
      k: kind ? check(`Which cron line runs ${B[1]}? (0 = Sunday)`, B[0], [[...B[0].split(' ').slice(0, 2).reverse(), ...B[0].split(' ').slice(2)].join(' '), `* ${B[0].split(' ').slice(1).join(' ')}`, `${B[0].split(' ').slice(0, 2).join(' ')} * 1 *`], 'Minute first, then the hour.') : check(`When does "${B[0]}" run? (0 = Sunday)`, B[1], B.slice(2), 'Minute, hour, day of the month, month, weekday.'),
      c: `${A[0]} /home/asha/job.sh >> /home/asha/job.log 2>&1`,
    };
  }),
  P('grep-count', 'medium', (r) => {
    const make = () => { const w = r.some(WORDS, 2), l = Array.from({ length: r.int(6, 7) }, () => `${r.pick(['error', 'ok', 'warn'])} ${r.pick(w)}`), t = r.pick(w); return { w, l, t, e: l.filter((x) => x.startsWith('error')).length, v: l.filter((x) => x.startsWith('error') && !x.endsWith(t)).length, b: l.filter((x) => x.startsWith('error') && x.endsWith(t)).length }; };
    const A = make(), B = make(), not = r.int(0, 1), n = not ? B.v : B.b; need(A.e > 1 && B.e > 0);
    return {
      q: `A log has the lines ${A.l.join(', ')}. What does grep error log | grep -vc ${A.t} show?`,
      a: `${A.v}. ${A.e} lines contain "error", and \`-v\` drops those with "${A.t}". \`-c\` counts the rest.`,
      e: ['Every step in the pipe sees only what the one before lets through.', '`grep` ends with code 1 when nothing is found. With `set -e`, that stops your script. Add `|| true` where zero is allowed.', '`grep -c` counts lines, not hits. For all hits use `grep -o word | wc -l`.'],
      v: table(['Line', 'error?', `without ${A.t}?`], A.l.map((x) => [x, x.startsWith('error') ? 'yes' : 'no', !x.startsWith('error') ? '-' : x.endsWith(A.t) ? 'no' : 'counted'])),
      k: check(`Log lines: ${B.l.join(', ')}. What does grep error log | grep ${not ? '-vc' : '-c'} ${B.t} show?`, n, [not ? B.b : B.v, B.e, B.l.filter((x) => x.endsWith(B.t)).length, n + 1, n + 2], not ? `Lines with "error" but without "${B.t}".` : `Lines with "error" and "${B.t}".`),
      c: `printf '%s\\n' ${A.l.map((x) => `'${x}'`).join(' ')} > log\ngrep error log | grep -vc ${A.t}${A.v ? '' : ' || true'}`, o: String(A.v),
    };
  }),
  P('uniq-top', 'medium', (r) => {
    const make = () => { const w = r.some(WORDS, 3), c = r.some([1, 2, 3, 4], 3), l = r.some(w.flatMap((x, i) => Array(c[i]).fill(x)), sum(c)), top = w.map((x, i) => [x, c[i]]).sort((a, b) => b[1] - a[1]); return { w, l, top, raw: l.filter((x, i) => x !== l[i - 1]).length }; };
    const A = make(), B = make(), i = r.int(0, 1);
    return {
      q: `A file has the lines ${A.l.join(', ')}. What does sort | uniq -c | sort -rn show?`,
      a: `${A.top.map(([x, n]) => `${n} ${x}`).join(', ')}. First equal lines come together, then they are counted, then the largest number goes on top.`,
      e: [`Without the first \`sort\`, \`uniq\` would find ${A.raw} groups, because it only compares neighbours.`, 'In the second sort, `-n` compares numbers instead of text, and `-r` puts the largest first. Add `| head -3` for the top three.', 'For very large files, `awk \'{n[$0]++} END {for (k in n) print n[k], k}\'` counts without sorting.'],
      v: steps([['start', '', A.l.join(' ')], ['sort', '', [...A.l].sort().join(' ')], ['uniq -c', '', [...A.top].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([x, n]) => `${n} ${x}`).join(', ')], ['sort -rn', '', A.top.map(([x, n]) => `${n} ${x}`).join(', ')]]),
      k: i
        ? check(`Lines: ${B.l.join(', ')}. What is the first line of sort | uniq -c | sort -rn?`, `${B.top[0][1]} ${B.top[0][0]}`, [`${B.top[1][1]} ${B.top[1][0]}`, `${B.top[2][1]} ${B.top[2][0]}`, `${B.top[0][1]} ${B.top[1][0]}`], `${B.top[0][0]} comes ${B.top[0][1]} times.`)
        : check(`Lines: ${B.l.join(', ')}. How many lines does uniq print without sorting first?`, B.raw, [3, B.l.length, B.raw + 1, B.raw - 1], 'It joins only equal lines next to each other.'),
      c: `printf '%s\\n' ${A.l.join(' ')} | sort | uniq -c | sort -rn | awk '{print $1, $2}'`, o: A.top.map(([x, n]) => `${n} ${x}`).join('\n'),
    };
  }),
  P('umask', 'hard', (r) => {
    const make = () => { const u = `0${r.int(0, 7)}${r.int(0, 7)}`, f = (b) => [...u].map((d) => b & ~Number(d)).join(''); return { u, file: f(6), dir: f(7) }; };
    const A = make(), kind = r.int(0, 3), m = `${r.int(0, 7)}${r.int(0, 7)}${r.int(0, 7)}`, u = `0${r.int(0, 7)}${r.int(0, 7)}`, f = (b) => [...u].map((d) => b & ~Number(d)).join('');
    const bits = (x) => [...x].map((d) => rwx(Number(d))).join(' ');
    const [ask, right, wrongs, why] = kind < 2
      ? [`umask is ${u}. Which rights does a new ${kind ? 'folder' : 'file'} get?`, kind ? f(7) : f(6), [kind ? f(6) : f(7), [...u].map((d) => 7 - d).join(''), kind ? `7${u.slice(1)}` : `6${u.slice(1)}`, '777', '644'], `Start with ${kind ? 777 : 666} and take away the bits of ${u}.`]
      : [`A file has ${m}. What is it after chmod ${kind === 2 ? 'g+w,o-r' : 'a+r,go-w'}?`, kind === 2 ? `${m[0]}${m[1] | 2}${m[2] & ~4}` : `${m[0] | 4}${(m[1] | 4) & ~2}${(m[2] | 4) & ~2}`, [m, kind === 2 ? `${m[0]}${m[1] & ~2}${m[2] | 4}` : `${m[0] | 4}${m[1] | 4}${m[2] | 4}`, `${m[0]}${m[1] ^ 1}${m[2] ^ 1}`, '644'], kind === 2 ? 'The group gets write (2), and others lose read (4).' : 'Everyone gets read (4). Group and others lose write (2).'];
    return {
      q: `umask is ${A.u}. Which rights do new files and folders get?`,
      a: `Files get ${A.file} and folders ${A.dir}. Files start with 666, folders with 777, and the umask takes its bits away.`,
      e: ['It takes bits away and does not subtract. 666 with umask 077 is 600. With 033 it is 644, although 666 − 033 would be 633.', 'Files never get the run right automatically. You add it with `chmod +x`.', 'A service that writes secrets should set `umask 077` first. Then there is no moment in which others can read the file.'],
      v: table(['', 'Start', 'umask', 'Result'], [['File', bits('666'), bits(A.u), bits(A.file)], ['Folder', bits('777'), bits(A.u), bits(A.dir)]]),
      k: check(ask, right, wrongs, why),
      c: `printf '%03o %03o\\n' $(( 0666 & ~0${A.u} )) $(( 0777 & ~0${A.u} ))`, o: `${A.file} ${A.dir}`,
    };
  }),
  P('and-or-chain', 'hard', (r) => {
    const make = () => { const w = r.some(WORDS, 4), ok = w.map(() => r.int(0, 1)), op = [0, 1, 2].map(() => r.pick(['&&', '||', ';'])), out = []; let st = 0; const run = w.map((x, i) => { const go = i === 0 || op[i - 1] === ';' || (op[i - 1] === '&&' ? st === 0 : st !== 0); if (go) { out.push(x); st = ok[i] ? 0 : 1; } return go; }); return { w, ok, op, out, run, st, line: w.map((x, i) => `${x}${i < 3 ? (op[i] === ';' ? ';' : ` ${op[i]}`) : ''}`).join(' '), bad: w.filter((_, i) => !ok[i]) }; };
    const A = make(), B = make(); need(A.out.length < 4 && B.out.length < 4 && A.bad.length && B.bad.length);
    return {
      q: `Which commands run in "${A.line}", if ${and(A.bad)} ${A.bad.length === 1 ? 'fails' : 'fail'}?`,
      a: `${and(A.out)}. \`&&\` goes on after success, \`||\` after a failure, and \`;\` always. A command that is skipped does not change the result so far.`,
      e: ['It is read from left to right. `a && b || c` is not a real if/else: c also runs when a works but b fails. Use `if` for that.', `The exit code of the whole line is that of the last command that ran, here ${A.st}.`, 'With `set -e`, a failure inside such a chain does not stop the script, unless it is the last command in the chain.'],
      v: table(['Command', 'Would', 'Runs?'], A.w.map((x, i) => [i ? `${A.op[i - 1]} ${x}` : x, A.ok[i] ? 'work' : 'fail', A.run[i] ? 'yes' : 'skipped'])),
      k: check(`"${B.line}". Failing: ${and(B.bad)}. All others work. Which commands run?`, and(B.out), [and(B.w), and(B.w.filter((_, i) => B.ok[i])) || 'none', B.w[0], and(B.out.slice(0, -1)) || 'none', and(B.w.filter((x) => !B.out.includes(x)))], 'Go from left to right and remember the last result.'),
      c: `${A.w.map((x, i) => `${x}() { echo ${x}; return ${A.ok[i] ? 0 : 1}; }`).join('\n')}\n${A.line}`, o: A.out.join('\n'),
    };
  }),
  P('awk-sum', 'hard', (r) => {
    const make = () => { const rows = r.some(NAMES, 5).map((n) => [n, r.pick(['200', '404', '500']), r.int(1, 90) * 10]), c = r.pick(['200', '404', '500']), hit = rows.filter((x) => x[1] === c); return { rows, c, hit, s: sum(hit.map((x) => x[2])) }; };
    const A = make(), B = make(), all = sum(B.rows.map((x) => x[2])), min = r.int(10, 60) * 10, over = B.rows.filter((x) => x[2] > min), kind = r.int(0, 1); need(A.hit.length > 1 && B.hit.length > 1 && over.length);
    const text = B.rows.map((x) => x.join(' ')).join(' / ');
    return {
      q: `The log has "name code bytes": ${A.rows.map((x) => x.join(' ')).join(' / ')}. What does awk '$2 == ${A.c} { s += $3 } END { print s }' show?`,
      a: `${A.s}. For each line with ${A.c} in column 2, it adds column 3. At the end, it prints the sum.`,
      e: ['`$1` is the first column, `$NF` the last, `$0` the whole line, and `NR` the line number.', 'A new variable starts as 0, so you do not have to prepare `s`. But if no line fits, it prints an empty line. `print s + 0` shows 0.', 'For other separators: `awk -F,` for simple CSV. For JSON use `jq`.'],
      v: table(['$1', '$2', '$3', 'Added?'], A.rows.map((x) => [...x, x[1] === A.c ? 'yes' : 'no'])),
      k: kind
        ? check(`Lines are "name code bytes": ${text}. What does awk '$2 == ${B.c} { s += $3 } END { print s }' show?`, B.s, [all, all - B.s, B.hit.length, B.hit[0][2]], B.hit.map((x) => x[2]).join(' + ') + '.')
        : check(`Lines are "name code bytes": ${text}. What does awk '$3 > ${min} { n++ } END { print n }' show?`, over.length, [sum(over.map((x) => x[2])), 5 - over.length, over.length + 1, over.length + 2], `It counts lines with more than ${min} in column 3.`),
      c: `printf '%s\\n' ${A.rows.map((x) => `'${x.join(' ')}'`).join(' ')} |\n  awk '$2 == ${A.c} { s += $3 } END { print s }'`, o: String(A.s),
    };
  }),
  P('name-cut', 'hard', (r) => {
    const E = ['tar.gz', 'min.js', 'test.ts', 'log.gz', 'd.ts'], make = () => { const w = r.some(WORDS, 2), e = r.pick(E), f = `/${w[0]}/${w[1]}.${e}`, X = { '${f##*/}': f.split('/').at(-1), '${f%/*}': `/${w[0]}`, '${f%.*}': f.slice(0, f.lastIndexOf('.')), '${f%%.*}': f.slice(0, f.indexOf('.')), '${f##*.}': e.split('.')[1], '${f#*.}': e }; return { f, X, k: r.pick(Object.keys(X)) }; };
    const A = make(), B = make(), OP = { '${f##*/}': 'the file name: everything up to the last slash is cut off at the front', '${f%/*}': 'the folder: the last slash and what follows is cut off at the end', '${f%.*}': 'the path without the last ending', '${f%%.*}': 'the path without all endings', '${f##*.}': 'only the last ending', '${f#*.}': 'all endings' };
    return {
      q: `f="${A.f}". What is ${A.k} in bash?`,
      a: `\`${A.X[A.k]}\`. This is ${OP[A.k]}.`,
      e: ['`#` cuts at the front, and `%` cuts at the end. On the keyboard, # stands before $ and % after it. One sign cuts the shortest piece, two signs the longest.', 'It is much faster than starting `basename` or `sed` for each file in a loop.', 'Also useful: `${name:-guest}` gives a default value, and `${f/old/new}` replaces.'],
      v: table(['Expression', 'Result'], Object.entries(A.X), [Object.keys(A.X).indexOf(A.k)]),
      k: check(`f="${B.f}". What is ${B.k}?`, B.X[B.k], r.some(Object.entries(B.X).filter(([k]) => k !== B.k).map((x) => x[1]), 5), `This is ${OP[B.k]}.`),
      c: `f="${A.f}"\necho "${A.k}"`, o: A.X[A.k],
    };
  }),
  P('load-disk', 'hard', (r) => {
    const make = () => { const g = r.int(4, 40) * 10, u = r.int(40, 94), d = r.int(1, 12) / 2, left = g * (100 - u) / 100; need(Number.isInteger(left * 10) && Number.isInteger(left / d * 10)); return { g, u, d, left, days: left / d }; };
    const A = make(), B = make(), kind = r.int(0, 1), c = r.pick([2, 4, 8, 16]), l = r.int(3, 60), wait = l - c; need(wait > 0);
    return {
      q: `A disk of ${A.g} GB is ${A.u}% full, and the logs grow by ${A.d} GB a day. When is it full?`,
      a: `In about ${A.days} days: ${A.left} GB are free, and ${A.left} ÷ ${A.d} = ${A.days}.`,
      e: ['A full disk stops databases and logins, often at night. So set an alert that looks at the days left, not only at the percentage.', '`logrotate` packs old logs and deletes them after some days. For systemd: `journalctl --vacuum-time=14d`.', 'df says "full", but du finds nothing? Then a deleted file is still open (`lsof +L1`), or the disk has no free inodes (`df -i`).'],
      v: bars([['used', A.g - A.left], ['free', A.left]], ' GB'),
      k: kind
        ? check(`A disk of ${B.g} GB is ${B.u}% full and grows by ${B.d} GB a day. In how many days is it full?`, B.days, [B.g / B.d, B.left, Math.round((B.g - B.left) / B.d), B.days * 2].map((x) => Math.round(x * 10) / 10), `${B.left} GB are free.`)
        : check(`A server has ${c} processor cores and a load average of ${l}. Nothing waits for the disk. About how many processes wait for a core?`, wait, [l, c, l + c, wait + 1], `${l} want to run, and ${c} can.`),
      c: `df -h /var\ndu -sh /var/log/* | sort -h | tail -5\nsudo journalctl --vacuum-time=14d`,
    };
  }),
];
