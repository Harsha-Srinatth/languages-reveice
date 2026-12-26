import { Q, flow, steps, table, vs, bars } from '../kit.js';

export default [
  Q('too-many-files', 'A server suddenly reports "Too many open files". What does it mean, and what do you do?',
    'The process has reached its limit for open files. Network connections count as files too. Find out whether it needs more, or forgets to close them.',
    ['Look at the number and at the trend: `ls /proc/PID/fd | wc -l`. If it grows all day and never falls, it is a leak. Raising the limit only moves the crash to tomorrow.',
      '`lsof -p PID` shows what they are. Hundreds of connections in the state CLOSE_WAIT mean that the other side has hung up, and your program never closed its end.',
      'If the load is simply high, raise the limit where the program is started: `LimitNOFILE=65536` in the systemd file. `ulimit -n` in your own terminal changes nothing for a service. Check it with `cat /proc/PID/limits`, because this shows what is really used.'],
    flow([['Count', '/proc/PID/fd'], ['Growing all day?', 'leak: fix the program'], ['High but stable?', 'raise LimitNOFILE'], ['Check', '/proc/PID/limits']]),
    ['You set ulimit -n 65536 in your terminal, but the service still fails. Why?', 'The limit counts only for programs started from that terminal', 'The limit needs a restart of the computer', 'ulimit works only for real files', 'systemd starts the service with its own settings.'],
    `PID=$(pgrep -o nginx)
ls /proc/$PID/fd | wc -l
grep 'open files' /proc/$PID/limits
sudo lsof -p $PID | awk '{print $5}' | sort | uniq -c | sort -rn
sudo systemctl edit nginx      # [Service] LimitNOFILE=65536`),
  Q('zombie', 'top shows 200 zombie processes. Are they dangerous, and how do you remove them?',
    'A zombie has already ended and only waits until its parent reads its exit code. It uses no memory and no processor, only a number. The fault is in the parent.',
    ['You cannot kill a zombie, because it is already dead. `kill -9` changes nothing.',
      'Find the parent with `ps -o ppid= -p PID`. If the parent ends, process 1 takes over the children and cleans them up. So restarting the parent solves it for now, and repairing its code (it must call `wait`) solves it for good.',
      'A few are normal. Thousands are a problem, because the system has a limited number of process numbers. You see this often in containers, where your app itself is process 1 and does not clean up. `docker run --init` puts a small program in front that does.'],
    vs(['Zombie', 'Has ended', 'Parent did not ask', 'Only a number is used'], ['Orphan', 'Still runs', 'Parent has ended', 'Process 1 takes over']),
    ['How do you get rid of zombies at once?', 'Restart their parent process', 'kill -9 on each zombie', 'Free some memory', 'Process 1 then takes over and reads their exit codes.'],
    `ps -eo pid,ppid,stat,comm | awk '$3 ~ /^Z/'
ps -o pid,comm -p $(ps -eo ppid,stat | awk '$2 ~ /^Z/ {print $1}' | sort -u | paste -sd,)`),
  Q('strace-hang', 'A program hangs. No error, no log, no processor time. How do you find out what it waits for?',
    'Look at its last system call with `strace -p PID`. It shows what the program has asked the system for: a file, a connection or a lock.',
    ['First the state in `ps`: S means it waits normally, and D means it waits for a disk or a network drive and cannot even be killed. R means that it calculates, so use `perf top` instead.',
      'If you see `connect(…)` or `read(5, …)`, find out what number 5 is: `ls -l /proc/PID/fd/5`. Often it is a database that a firewall silently blocks. If you see `futex(…)`, it waits for another thread, so take a thread dump of the program.',
      '`strace` slows the program down a lot, so use it only briefly in production. The long-term answer is a time limit for each call to the outside. A program that waits forever is almost always missing one.'],
    table(['You see', 'It waits for'], [['read(5, …) on a socket', 'an answer over the network'], ['connect(…)', 'a server that does not answer'], ['futex(…)', 'another thread'], ['state D', 'a disk or network drive']]),
    ['strace shows only futex(…). Where do you look next?', 'At the threads of the program', 'At the firewall', 'At the free disk space', 'futex means waiting for a lock that another thread holds.'],
    `ps -o pid,stat,wchan:20,cmd -p 4242
sudo strace -f -p 4242 -e trace=network,read,futex
ls -l /proc/4242/fd/5
ss -tnp | grep 4242`),
  Q('shared-folder', 'A team shares a folder, but nobody can change the files of the others. How do you fix it for good?',
    'Give the folder to a group, and set the setgid bit with `chmod g+s`. New files then belong to the group automatically.',
    ['Without the bit, a new file gets the main group of the person who makes it. So it works after every `chown`, and breaks with the next new file.',
      'The second half is the umask. With 022, the group may only read. Set 002 for these users, or better, use default ACLs: `setfacl -d -m g:team:rwX folder`. They count for everything new in it, whoever creates it.',
      'Never fix it with `chmod 777`. Then every program on the server can change the files, also a hacked one. If people should not delete the files of others, add the sticky bit (`+t`), as in `/tmp`.'],
    table(['Bit on a folder', 'Effect'], [['setgid (2)', 'new files get the group of the folder'], ['sticky (1)', 'only the owner may delete a file'], ['x', 'you may go in']]),
    ['What does chmod 2775 on a folder add, compared with 775?', 'New files get the group of the folder', 'Only the owner may delete files', 'All files in it can be run', 'The 2 in front is the setgid bit.'],
    `sudo groupadd team
sudo usermod -aG team asha          # counts after the next login
sudo mkdir -p /srv/plans
sudo chgrp team /srv/plans
sudo chmod 2775 /srv/plans
sudo setfacl -d -m g:team:rwX /srv/plans`),
  Q('ssh-tunnel', 'A database can only be reached from inside the company network. How do you open it on your laptop?',
    'Through an SSH tunnel: `ssh -L 5433:db.internal:5432 jump.example.com`. Your local port 5433 then leads to the database.',
    ['The middle part, `db.internal:5432`, is seen from the other server. So `localhost` there means the server, and not your laptop. This is the most common mistake.',
      'The database never has to be open to the internet. Everything goes through one door that you can watch. `ProxyJump` in the SSH settings lets you reach servers behind it directly.',
      'Make that door strong: keys instead of passwords, no login as root, and only the users who need it. Do not use agent forwarding (`-A`), because an administrator of that server could use your key. The other direction, `-R`, opens a port on the server that leads to you. Many companies forbid it, for good reason.'],
    flow([['Laptop', 'localhost:5433'], ['SSH', 'encrypted'], ['Jump server', 'inside the network'], ['Database', 'db.internal:5432']]),
    ['In ssh -L 5433:localhost:5432 server, which computer is "localhost"?', 'The server', 'Your laptop', 'The database, wherever it is', 'The address is looked up at the far end of the tunnel.'],
    `ssh -N -L 5433:db.internal:5432 asha@jump.example.com
psql -h localhost -p 5433 shop

# ~/.ssh/config
# Host db-server
#   HostName 10.0.3.7
#   ProxyJump asha@jump.example.com`),
];
