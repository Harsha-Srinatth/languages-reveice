import { Q, flow, steps, table, vs, tree } from '../kit.js';

export default [
  Q('find-deleted-code', 'A function existed last year and is gone now. How do you find out when and why it was removed?',
    'Search the changes, not the files: `git log -S "functionName"` shows every commit in which the number of times this text appears has changed.',
    ['`git blame` cannot help, because it only explains lines that still exist. `grep` only sees the files of today.',
      '`-S` counts the text: it finds commits that added or removed it. `-G` looks for a pattern in every changed line, so it also finds commits that only moved or edited it. Add `-p` to see the change itself.',
      'To follow one function through time, use `git log -L :name:file.js`. Then read the message of the commit and the pull request. This is the moment when "fix" as a message annoys you, and "Remove retry, the bank blocks us after 3 calls" saves you a day.'],
    table(['Question', 'Command'], [['Who changed this line?', 'git blame'], ['When did this text come or go?', 'git log -S'], ['Which changes touch this pattern?', 'git log -G'], ['How did this function develop?', 'git log -L']]),
    ['A text was moved inside the same file. Which command shows this commit?', 'git log -G', 'git log -S', 'git blame', '-S compares how often it appears. One time before and one time after makes no difference.'],
    `git init -q . && git config user.name Asha && git config user.email asha@example.com
echo 'retry()' > pay.js && git add . && git commit -qm 'Add retry'
echo 'pay()' > pay.js && git commit -qam 'Remove retry, the bank blocks us after 3 calls'
echo 'pay() // ok' > pay.js && git commit -qam 'Add comment'
git log -S'retry()' --format=%s`, 'Remove retry, the bank blocks us after 3 calls\nAdd retry'),
  Q('worktree', 'You are in the middle of a big change, and an urgent bug comes in. How do you work on both?',
    'Use `git worktree add ../hotfix main`. You get a second folder with another branch, and your unfinished work stays as it is.',
    ['`git stash` also works, but only for short breaks. You must install packages again, restart the server, and remember the stash later.',
      'Both folders share one history. A commit in one is visible in the other at once. A second clone would need more space and its own fetch.',
      'A branch can be open in only one worktree at a time. Files that Git ignores, such as `node_modules` and `.env`, are missing in the new folder, so install them there. Remove it with `git worktree remove` when you are done. It is also useful for running a long test on one version while you go on with another, or for several coding agents side by side.'],
    tree(['one .git', [['shop/', ['branch: big-change', 'unfinished files']], ['hotfix/', ['branch: fix-login', 'clean']]]]),
    ['What do two worktrees of one repository share?', 'All commits and branches', 'The unsaved changes', 'The node_modules folder', 'Files are separate, and the history is the same.'],
    `git worktree add -b fix-login ../hotfix origin/main
cd ../hotfix && npm ci
# repair, commit, push
cd ../shop && git worktree remove ../hotfix`),
  Q('wrong-branch', 'You made three commits on main by mistake. How do you move them to a new branch?',
    'Create the branch where you are, and then set main back to the version of the server. Nothing has been pushed, so nobody notices.',
    ['A branch is only a name that points to a commit. `git branch feature` gives the last commit a second name. After that, main can go back without losing anything.',
      '`git reset --hard` also throws away unsaved changes, so run `git status` first. `git reset --keep` is safer, because it stops if something would be lost.',
      'If the branch already exists, use `git cherry-pick main~3..main` on it, and then set main back. If the commits are already pushed to a shared main, do not reset. Use `git revert`. And protect main on the server, so that this cannot happen again.'],
    steps([['Now', 'main has 3 commits too many.', 'main → C3'], ['git branch feature', 'A second name.', 'main, feature → C3'], ['git reset --keep origin/main', 'main goes back.', 'main → C0'], ['git switch feature', 'Go on working.', 'feature → C3']]),
    ['Why are the commits not lost after the reset of main?', 'The new branch still points to them', 'reset saves them in the stash', 'The server has a copy', 'A commit stays as long as a name leads to it.'],
    `git init -q -b main . && git config user.name Asha && git config user.email asha@example.com
git commit -q --allow-empty -m start
for n in 1 2 3; do git commit -q --allow-empty -m "work $n"; done
git branch feature
git reset -q --keep HEAD~3
git log --format=%s main
echo "feature has $(git rev-list --count main..feature) commits"`, 'start\nfeature has 3 commits'),
  Q('hotfix-old-version', 'Version 2.3 runs at a customer and has a bug. main is already far ahead. How do you repair 2.3?',
    'Branch from the tag of 2.3, bring only the repair there, and publish 2.3.1. The same repair must also be in main.',
    ['Repair main first, and then copy the commit with `git cherry-pick -x`. If you do it the other way round, people forget main, and the bug comes back in 2.4.',
      '`-x` writes the number of the original commit into the message. A year later, you still see where it came from.',
      'Often it does not fit without conflicts, because the code has changed. Then the repair must be tested again on the old version. That is the real price of supporting old versions: every one needs its own tests and builds. So say clearly how long you support each one.'],
    flow([['Repair on main', 'with a test'], ['Branch from v2.3.0', 'release/2.3'], ['cherry-pick -x', 'only this commit'], ['Tag v2.3.1', 'build and deliver']]),
    ['Why repair main first?', 'So the bug does not come back in the next version', 'Because old versions cannot be changed', 'Because tags only work on main', 'A repair that is only in the old branch is easily forgotten.'],
    `git switch -c release/2.3 v2.3.0
git cherry-pick -x 4f2c91a          # the repair from main
npm test
git tag -a v2.3.1 -m "Fix login with old passwords"
git push origin release/2.3 v2.3.1`),
  Q('huge-repo', 'Cloning the repository takes 20 minutes. What makes it so big, and what do you do?',
    'Usually large files in the history: videos, archives or builds. Deleting them today does not help, because Git keeps every old version.',
    ['First look: `git count-objects -vH` shows the size, and `git-sizer` or `git filter-repo --analyze` shows the largest files.',
      'To clone faster without changing anything: `git clone --filter=blob:none` loads old file contents only when you need them. For CI, `--depth 1` loads only the last commit. In a huge monorepo, `git sparse-checkout` shows only your folders.',
      'To make it really smaller, you must rewrite the history with `git filter-repo`. All commits get new numbers, open pull requests break, and everyone has to clone again. So plan it for one day and tell everyone. After that, keep large files in Git LFS or in a storage, and let CI refuse files above some megabytes.'],
    table(['Way', 'Helps', 'Price'], [['--filter=blob:none', 'faster clone', 'needs the network later'], ['--depth 1', 'fast CI', 'no history'], ['filter-repo', 'really smaller', 'everyone clones again']]),
    ['You delete a 2 GB video and commit. How big is a full clone now?', 'As big as before', '2 GB smaller', '2 GB bigger', 'The old commit still contains the video.'],
    `git count-objects -vH
git clone --filter=blob:none https://example.com/shop.git
git rev-list --objects --all \\
  | git cat-file --batch-check='%(objectsize) %(rest)' | sort -rn | head -5`),
];
