import { P, table, cells, vs, flow, steps, bars, layers, check, need, and, NAMES, WORDS } from './kit.js';

const ABC = [...'ABCDEFGHJKLMNP'];
const S = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

export default [
  P('head-back', 'medium', (r) => {
    const make = () => { const n = r.int(5, 8), c = r.some(WORDS, n), a = r.int(1, 3), b = r.int(0, Math.min(3, n - 2 - a)); return { c, a, b, at: c[n - 1 - a - b], ref: b ? `HEAD~${a}~${b}` : `HEAD~${a}` }; };
    const A = make(), B = make(), k = r.int(0, 1), n = B.c.length, back = r.int(1, n - 2);
    return {
      q: `Commits from old to new: ${A.c.join(', ')}. Which one is ${A.ref}?`,
      a: `${A.at}. HEAD is ${A.c.at(-1)}, and every step after ~ goes one commit back${A.b ? `: first ${A.a}, then ${A.b} more` : ''}.`,
      e: ['`^` is different: `HEAD^2` means the second parent of a merge commit, not two steps back. `HEAD^^` is the same as `HEAD~2`.', 'You can use it everywhere: `git show main~3:app.js` shows a file as it was three commits ago.', '`@` is short for HEAD.'],
      v: cells([['commit', A.c, [A.c.indexOf(A.at)]], ['steps back', A.c.map((_, i) => A.c.length - 1 - i)]]),
      k: k
        ? check(`Commits from old to new: ${B.c.join(', ')}. Which one is ${B.ref}?`, B.at, [B.c[n - B.a - B.b], B.c[B.a + B.b], B.c[Math.max(0, n - 2 - B.a - B.b)], B.c[n - 1]], `${B.a + B.b} ${B.a + B.b === 1 ? 'step' : 'steps'} back from ${B.c.at(-1)}.`)
        : check(`Commits from old to new: ${B.c.join(', ')}. How do you write commit ${B.c[n - 1 - back]} with HEAD?`, `HEAD~${back}`, [`HEAD~${back + 1}`, `HEAD~${back - 1}`, `HEAD^${back + 1}`], `It is ${S(back, 'step')} before ${B.c.at(-1)}.`),
      c: `git show ${A.ref}\ngit diff ${A.ref} HEAD`,
    };
  }),
  P('range-count', 'medium', (r) => {
    const make = () => ({ base: r.int(2, 30), m: r.int(1, 25), f: r.int(1, 25), w: r.pick(WORDS) }), A = make(), B = make(), kind = r.int(0, 2); need(B.m !== B.f);
    const [ask, right, why] = [[`git log --oneline main..${B.w}`, B.f, `Commits that ${B.w} has and main does not.`], [`git log --oneline ${B.w}..main`, B.m, `Commits that main has and ${B.w} does not.`], [`git log --oneline main...${B.w} (three dots)`, B.m + B.f, 'Three dots: commits that are on one side only, from both sides.']][kind];
    return {
      q: `Branch ${A.w} left main after commit ${A.base}. Since then main got ${A.m} and ${A.w} got ${A.f} new. How many does git log main..${A.w} show?`,
      a: `${A.f}. \`A..B\` means: commits that B has and A does not. The other way round, it would be ${A.m}.`,
      e: ['Look at `git log main..branch` before you open a pull request. This is exactly what others will see.', 'For `git diff`, the dots mean something else: `git diff main...branch` shows what the branch changed since it left main. This is what a pull request shows.', '`git fetch` and then `git log ..origin/main` shows what is new on the server.'],
      v: table(['Command', 'Shows'], [[`main..${A.w}`, `${A.f}`], [`${A.w}..main`, `${A.m}`], [`main...${A.w}`, `${A.m + A.f}`]], [0]),
      k: check(`main and ${B.w} share ${B.base} commits. Since then main has ${B.m} more, and ${B.w} has ${B.f} more. How many lines does this show: ${ask}?`, right, [B.f, B.m, B.m + B.f, B.base + B.f], why),
      c: `git log --oneline main..${A.w}\ngit diff --stat main...${A.w}`,
    };
  }),
  P('reset-state', 'medium', (r) => {
    const make = () => { const n = r.int(5, 7), k = r.int(1, 3), t = r.pick(['--soft', '--mixed', '--hard']); const c = r.some(WORDS, n); return { c, n, k, t, at: c[n - 1 - k] }; };
    const A = make(), B = make(), where = { '--soft': 'in staging', '--mixed': 'in the files, but not staged', '--hard': 'gone from the files' };
    return {
      q: `Commits from old to new: ${A.c.join(', ')}. You run git reset ${A.t} HEAD~${A.k}. Where are you, and what happens to the changes?`,
      a: `The branch points to ${A.at}. The changes of the last ${S(A.k, 'commit')} are ${where[A.t]}.`,
      e: ['Commits that were cut off are not deleted at once. `git reflog` still finds them for some weeks, also after `--hard`.', 'What was never committed is really lost after `--hard`.', 'On a shared branch, use `git revert`. Reset changes the history that others already have.'],
      v: table(['Option', 'Branch', 'Staging', 'Files'], [['--soft', A.at, 'keeps changes', 'keeps changes'], ['--mixed', A.at, 'cleared', 'keeps changes'], ['--hard', A.at, 'cleared', `like ${A.at}`]], [['--soft', '--mixed', '--hard'].indexOf(A.t)]),
      k: check(`Commits from old to new: ${B.c.join(', ')}. After git reset ${B.t} HEAD~${B.k}: where does the branch point, and where are the changes?`, `${B.at}; ${where[B.t]}`, [...Object.values(where).filter((x) => x !== where[B.t]).map((x) => `${B.at}; ${x}`), `${B.c.at(-1)}; ${where[B.t]}`], { '--soft': 'soft moves only the branch.', '--mixed': 'mixed also clears staging. It is the default.', '--hard': 'hard changes everything, including the files.' }[B.t]),
      c: `git reset ${A.t} HEAD~${A.k}\ngit reflog   # the way back`,
    };
  }),
  P('stash-pile', 'medium', (r) => {
    const make = () => { const w = r.some(WORDS, 4); let p = []; const log = []; let last; w.forEach((x, i) => { p.unshift(x); log.push(`stash ${x}`); if (i && p.length > 1 && r.int(0, 1)) { const at = r.int(0, 1); last = p.splice(at, 1)[0]; log.push(at ? 'pop stash@{1}' : 'pop'); } }); return { w, p, log, last }; };
    const A = make(), B = make(); need(A.p.length >= 2 && B.p.length >= 2 && B.last && A.last);
    return {
      q: `You do: ${A.log.join(', ')}. What is in the stash list, newest first?`,
      a: `${A.p.join(', ')}. The newest one is always \`stash@{0}\`, and \`pop\` takes it. The others then move up.`,
      e: ['`git stash pop` brings changes back and removes them from the list. `git stash apply` keeps them there.', 'If there is a conflict, `pop` does not delete the stash. Nothing is lost.', 'Give each one a name with `git stash push -m "login half done"`. After a week, nobody knows what "WIP on main" was. For longer work, a branch is better.'],
      v: cells([['name', A.p.map((_, i) => `stash@{${i}}`)], ['content', A.p, [0]]]),
      k: check(`You do: ${B.log.join(', ')}. What is in the list now, newest first?`, B.p.join(', '), [[...B.p].reverse().join(', '), B.w.filter((x) => x !== B.p[0]).join(', '), [B.last, ...B.p.slice(1)].join(', ')], 'New ones go on top as stash@{0}. pop takes the top one, if no number is given.'),
      c: A.log.map((x) => (x.startsWith('stash ') ? `git stash push -m "${x.slice(6)}"` : `git stash ${x}`)).join('\n'),
    };
  }),
  P('squash-list', 'medium', (r) => {
    const make = () => { const n = r.int(4, 6), w = r.some(WORDS, n), a = w.map((_, i) => (i === 0 ? 'pick' : r.pick(['pick', 'squash', 'fixup', 'drop']))); return { w, a, left: a.filter((x) => x === 'pick').length, msg: w.filter((_, i) => a[i] === 'pick' || a[i] === 'squash') }; };
    const A = make(), B = make(), kind = r.int(0, 1), say = (m) => m.w.map((x, i) => `${m.a[i]} ${x}`).join(', '); need(A.left < A.w.length - 1 && B.left < B.w.length && B.msg.length < B.w.length);
    return {
      q: `git rebase -i shows ${say(A)}. How many commits are left?`,
      a: `${A.left}. Only \`pick\` keeps its own commit. \`squash\` and \`fixup\` join the one before, and \`drop\` deletes.`,
      e: ['The list goes from old to new, the opposite of `git log`. "The one before" is the line above.', '`squash` keeps the message, and `fixup` throws it away. Both keep the changes.', 'Rebase makes new commits. Do it before you share the branch. After that, others have the old ones.'],
      v: table(['Line', 'Commit', 'Result'], A.w.map((x, i) => [A.a[i], x, { pick: 'stays', squash: 'joined, message kept', fixup: 'joined, no message', drop: 'deleted' }[A.a[i]]])),
      k: kind
        ? check(`The list is: ${say(B)}. How many commits are there after the rebase?`, B.left, [B.w.length, B.w.length - B.a.filter((x) => x === 'drop').length, B.left + 1, B.left + 2], 'Count only the lines with pick.')
        : check(`The list is: ${say(B)}. The names are also the messages, and you keep what Git suggests. Which messages survive?`, and(B.msg), [and(B.w), and(B.w.filter((_, i) => B.a[i] === 'pick')), and(B.w.filter((_, i) => B.a[i] !== 'drop')), and(B.msg.slice(1))], 'pick and squash keep their message. fixup and drop lose it.'),
      c: `git rebase -i HEAD~${A.w.length}\n${A.w.map((x, i) => `# ${A.a[i]} ${x}`).join('\n')}`,
    };
  }),
  P('bisect-steps', 'hard', (r) => {
    const make = () => { const n = r.int(12, 4000); return { n, s: Math.ceil(Math.log2(n)), t: r.int(2, 12) }; }, A = make(), B = make(), kind = r.int(0, 1);
    return {
      q: `One of ${A.n} commits broke the app. How many tests does git bisect need at most?`,
      a: `${A.s}. Every test halves the rest, and 2^${A.s} = ${2 ** A.s} is the first power of two that is at least ${A.n}.`,
      e: [`One after another, you would need up to ${A.n - 1} tests. At ${A.t} minutes each, bisect takes about ${A.s * A.t} minutes.`, 'With a script it runs alone: `git bisect run ./test.sh`. Exit code 0 means good, 1 means bad, and 125 means "cannot test this one, skip it".', 'It works only if the problem stays once it has appeared. A test that sometimes fails leads to the wrong commit.'],
      v: bars([['one after another', A.n - 1], ['bisect', A.s]], ' tests'),
      k: kind
        ? check(`There are ${B.n} commits that could be the bad one. How many tests does git bisect need at most?`, B.s, [B.s + 1, B.s - 1, Math.ceil(B.n / 2)], `2^${B.s - 1} = ${2 ** (B.s - 1)} is too small, and 2^${B.s} = ${2 ** B.s} is enough.`)
        : check(`${B.n} commits could be bad, and one test takes ${B.t} minutes. How long does git bisect take at most?`, `${B.s * B.t} minutes`, [`${(B.s - 1) * B.t} minutes`, `${(B.s + 2) * B.t} minutes`, `${B.n * B.t} minutes`], `${B.s} tests of ${B.t} minutes, because 2^${B.s} = ${2 ** B.s} is at least ${B.n}.`),
      c: `git bisect start HEAD HEAD~${A.n}\ngit bisect run ./test.sh\ngit bisect reset`,
    };
  }),
  P('rebase-merge', 'hard', (r) => {
    const make = () => ({ b: r.int(2, 20), m: r.int(1, 15), f: r.int(1, 12), w: r.pick(WORDS) }), A = make(), B = make(), kind = r.int(0, 3), all = (m) => m.b + m.m + m.f;
    const [ask, right, wrongs, why] = [
      ['merge it into main with git merge --no-ff', all(B) + 1, [all(B), B.b + B.m + 1, B.b + B.f + 1], `${B.b} + ${B.m} + ${B.f}, plus one merge commit.`],
      ['rebase it onto main and then merge with fast-forward', all(B), [all(B) + 1, B.b + B.m + 1, B.b + B.f], `${B.b} + ${B.m} + ${B.f}, and no merge commit.`],
      ['merge it with "squash and merge"', B.b + B.m + 1, [all(B), all(B) + 1, B.b + B.m], `${B.b} + ${B.m}, plus one commit that contains everything.`],
      [`rebase ${B.w} onto main. How many commits get a new id (count only those)`, B.f, [B.m, B.m + B.f, all(B)], 'Only the commits of the branch are made again.'],
    ][kind];
    return {
      q: `main and ${A.w} share ${A.b} commits. Then main got ${A.m} more and ${A.w} got ${A.f}. How many commits has main after a merge, a rebase or a squash?`,
      a: `Merge: ${all(A) + 1}. Rebase and fast-forward: ${all(A)}. Squash: ${A.b + A.m + 1}.`,
      e: ['Merge shows honestly what happened, with an extra commit. Rebase gives a straight line. Squash makes one commit from each pull request.', 'After a squash, Git does not know that your branch is merged. Delete it, and start new work from main.', 'Choose one way for the whole team. `git bisect` and `git revert` are easiest with squash or clean rebased commits.'],
      v: table(['Way', 'Commits on main', 'Extra'], [['merge --no-ff', all(A) + 1, 'one merge commit'], ['rebase + fast-forward', all(A), 'none, new ids'], ['squash', A.b + A.m + 1, `${A.f} become 1`]]),
      k: check(`main and ${B.w} share ${B.b} commits. main has ${B.m} more, and ${B.w} has ${B.f} more. You ${ask}${kind === 3 ? '?' : '. How many commits does main have then?'}`, right, wrongs, why),
      c: `git switch ${A.w} && git rebase main\ngit switch main && git merge --ff-only ${A.w}`,
    };
  }),
  P('three-way', 'hard', (r) => {
    const make = () => { const w = r.some(WORDS, 4), rows = w.map((x) => { const b = r.int(1, 50), k = r.int(0, 3), y = b + r.int(1, 30), t = y + r.int(1, 30); return k === 0 ? [x, b, y, b, y] : k === 1 ? [x, b, b, y, y] : k === 2 ? [x, b, y, t, 'conflict'] : [x, b, y, y, y]; }); need(rows.some((x) => x[4] === 'conflict') && rows.some((x) => x[4] !== 'conflict')); return rows; };
    const A = make(), B = make(), bad = (l) => l.filter((x) => x[4] === 'conflict').map((x) => x[0]), ok = B.filter((x) => x[4] !== 'conflict');
    return {
      q: `Two branches changed a file with ${A.map((x) => x[0]).join(', ')}. Where does the merge need you?`,
      a: `At ${and(bad(A))}. There, both sides changed the same line in different ways. Everywhere else, Git decides alone.`,
      e: ['Git compares both sides with the last common version. Only one side changed: this change wins. Both made the same change: also fine.', 'Set `merge.conflictStyle` to `zdiff3`. You then also see the common version, and understand what each side wanted.', 'In real files, changes in lines next to each other also conflict, although they are different lines.'],
      v: table(['Line', 'Common', 'Ours', 'Theirs', 'Result'], A, A.map((x, i) => (x[4] === 'conflict' ? i : -1)).filter((i) => i >= 0)),
      k: check(`Common → ours / theirs: ${B.map((x) => `${x[0]} ${x[1]} → ${x[2]} / ${x[3]}`).join('; ')}. Which ${bad(B).length === 1 ? 'line conflicts' : 'lines conflict'}?`, and(bad(B)), [and(B.filter((x) => x[2] !== x[1]).map((x) => x[0])) || 'none', and(ok.map((x) => x[0])), and(B.map((x) => x[0])), ...ok.map((x) => x[0])], 'Only where both sides differ from the common version and from each other.'),
      c: `git config --global merge.conflictStyle zdiff3\ngit merge feature`,
    };
  }),
  P('revert-chain', 'hard', (r) => {
    const make = () => { const s = r.int(1, 30), ch = Array.from({ length: r.int(3, 4) }, () => r.int(1, 15)), k = r.int(0, ch.length - 1), again = r.int(0, 1); return { s, ch, k, again, end: s + sum(ch) - (again ? 0 : ch[k]), n: ch.length + 1 + again }; };
    const sum = (x) => x.reduce((a, b) => a + b, 0), A = make(), B = make(), name = (i) => ABC[i], say = (m) => m.ch.map((x, i) => `${name(i)} adds ${x}`).join(', '), last = 'lines, each in a different place', kind = r.int(0, 1);
    return {
      q: `A file has ${A.s} lines. Commit ${say(A)} ${last}. You revert ${name(A.k)}${A.again ? ', and then revert that revert' : ''}. How many lines are left?`,
      a: `${A.end}. ${A.again ? 'Reverting a revert brings the change back.' : `A revert does the opposite of one commit: it takes its ${A.ch[A.k]} lines away again.`} All other changes stay.`,
      e: [`The history gets longer, not shorter: ${A.n} commits now. That is why revert is safe on shared branches.`, 'If later commits changed the same lines, a revert can conflict, like a merge.', 'A trap: after reverting a merge, merging the branch again brings nothing, because Git thinks its commits are already in. First revert the revert.'],
      v: steps([['start', '', String(A.s)], ...A.ch.map((x, i) => [name(i), `+${x}`, String(A.s + sum(A.ch.slice(0, i + 1)))]), [`revert ${name(A.k)}`, `−${A.ch[A.k]}`, String(A.s + sum(A.ch) - A.ch[A.k])], ...(A.again ? [['revert the revert', `+${A.ch[A.k]}`, String(A.end)]] : [])]),
      k: kind
        ? check(`A file has ${B.s} lines. Commit ${say(B)} ${last}. Then git revert of ${name(B.k)}${B.again ? ', and a revert of that revert' : ''}. How many lines has it now?`, B.end, [B.s + sum(B.ch) - (B.again ? B.ch[B.k] : 0), B.s + sum(B.ch.slice(0, B.k)), B.s, B.end + 1], B.again ? 'The second revert brings the change back.' : `Only the ${B.ch[B.k]} from ${name(B.k)} ${B.ch[B.k] === 1 ? 'is' : 'are'} taken away.`)
        : check(`A file has ${B.s} lines. Commit ${say(B)} ${last}. Then git reset --hard to the commit before ${name(B.k)}. How many lines has it now?`, B.s + sum(B.ch.slice(0, B.k)), [B.s + sum(B.ch) - B.ch[B.k], B.s + sum(B.ch), B.s + sum(B.ch.slice(0, B.k + 1))], `Reset goes back: ${name(B.k)} and everything after it is gone.`),
      c: `git revert ${name(A.k)}${A.again ? '\ngit revert HEAD   # brings the change back' : ''}`,
    };
  }),
  P('ahead-behind', 'hard', (r) => {
    const make = () => ({ a: r.int(1, 15), b: r.int(1, 15), n: r.int(1, 9), w: r.pick(WORDS) }), A = make(), B = make(), kind = r.int(0, 2), s = (a, b) => `${a} ahead, ${b} behind`; need(B.a !== B.b);
    const [ask, right, wrongs, why] = [
      ['git pull --rebase', s(B.a, 0), [s(B.a + 1, 0), s(0, 0), s(B.a, B.b)], 'Your commits are put on top. You still have to push them.'],
      ['git pull --no-rebase (with a merge)', s(B.a + 1, 0), [s(B.a, 0), s(0, 0), s(B.a + B.b, 0)], 'Your commits, plus one merge commit.'],
      [`git fetch, while someone has pushed ${B.n} more`, s(B.a, B.b + B.n), [s(B.a, B.b), s(B.a + B.n, B.b), s(B.a, 0)], 'fetch only updates what you know about the server.'],
    ][kind];
    return {
      q: `git status says that ${A.w} is ${A.a} ahead and ${A.b} behind origin/${A.w}. What does it mean?`,
      a: `You have ${S(A.a, 'commit')} that the server does not have, and it has ${A.b} that you do not have. The histories have split.`,
      e: [`A push is refused now. After \`git pull --rebase\` you are ${s(A.a, 0)}, and after a pull with merge ${s(A.a + 1, 0)}.`, 'The numbers are as old as your last `git fetch`. "Up to date" can be wrong until then.', 'After your own rebase, the numbers look strange: the old and new versions of your commits both count. In that case, use `git push --force-with-lease`.'],
      v: table(['After', 'Ahead', 'Behind'], [['now', A.a, A.b], ['pull --rebase', A.a, 0], ['pull with merge', A.a + 1, 0], ['then push', 0, 0]], [0]),
      k: check(`Your branch ${B.w} is ${s(B.a, B.b)}. You run ${ask}. There are no conflicts. What does git status say then?`, right, wrongs, why),
      c: `git fetch\ngit status -sb\ngit rev-list --left-right --count HEAD...@{upstream}   # ${A.a} ${A.b}`,
    };
  }),
];
