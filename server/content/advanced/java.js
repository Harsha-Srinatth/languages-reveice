import { Q, flow, steps, table, vs, bars } from '../kit.js';

export default [
  Q('mutable-key', 'You put an object into a HashMap, and later get() returns null. What happened?',
    'The key changed after it was put in. Its `hashCode` is different now, so Java looks in the wrong place. Use keys that cannot change.',
    ['The map stores the entry in a place that depends on the hash at that moment. It does not notice later changes.',
      'The entry is still in the map: `size()` counts it, and a loop finds it. But `get`, `containsKey` and `remove` do not. In a cache, this is a memory leak.',
      'The other common cause: the class has `equals` but no `hashCode`. Two equal objects then have different hashes. A `record` gives you both, and its fields are final.'],
    steps([['put(key)', 'The hash points to place 5.', 'stored in 5'], ['key.name = "Ravi"', 'The hash is different now.', 'still in 5'], ['get(key)', 'Java looks in place 9.', 'null']]),
    ['A class overrides equals but not hashCode. What happens in a HashSet?', 'Equal objects can be in it twice', 'It does not compile', 'Different objects count as equal', 'The set first compares hashes, and they differ. equals is never asked.'],
    `class Key {
    String name;
    Key(String n) { name = n; }
    public boolean equals(Object o) { return o instanceof Key k && k.name.equals(name); }
    public int hashCode() { return name.hashCode(); }
}
var map = new HashMap<Key, Integer>();
var key = new Key("Asha");
map.put(key, 1);
key.name = "Ravi";
System.out.println(map.get(key) + " " + map.size());`, 'null 1'),
  Q('deadlock', 'What is a deadlock, and how do you prevent it?',
    'Two threads each hold one lock and wait for the lock of the other. Both wait forever. Prevent it by always taking locks in the same order.',
    ['The usual example: one transfer goes from account A to B, and another from B to A at the same moment. Each has locked its first account.',
      'Fixed order: always lock the account with the smaller id first, whatever the direction. Then a circle is impossible.',
      'Other ways: `tryLock` with a time limit, or a single lock for both. To find one in production, run `jstack` or `jcmd <pid> Thread.print`. It says "Found one Java-level deadlock" and shows the lines.'],
    vs(['Deadlock', 'Thread 1: locks A, waits for B', 'Thread 2: locks B, waits for A', 'Nobody moves'], ['Fixed order', 'Both lock A first', 'One waits, then goes on', 'No circle possible']),
    ['Transfers always lock the smaller id first. Why does this work?', 'Threads can never wait for each other in a circle', 'Each thread needs only one lock', 'Java then finds and ends the deadlock', 'Whoever holds the smaller one can always get the next one in the end.'],
    `record Account(int id, int[] money) {}
class Bank {
    static void transfer(Account from, Account to, int sum) {
        Account first = from.id() < to.id() ? from : to, second = first == from ? to : from;
        synchronized (first) { synchronized (second) {
            from.money()[0] -= sum; to.money()[0] += sum;
        } }
    }
}
var a = new Account(1, new int[]{100}); var b = new Account(2, new int[]{100});
var t1 = new Thread(() -> { for (int i = 0; i < 9000; i++) Bank.transfer(a, b, 1); });
var t2 = new Thread(() -> { for (int i = 0; i < 9000; i++) Bank.transfer(b, a, 1); });
t1.start(); t2.start(); t1.join(); t2.join();
System.out.println(a.money()[0] + " " + b.money()[0]);`, '100 100'),
  Q('thread-pool', 'A thread pool has core 2, maximum 10, and a queue without a limit. Why does it never use more than 2 threads?',
    'New threads above the core number are created only when the queue is full. A queue without a limit is never full.',
    ['The order surprises most people: first fill the core threads, then the queue, then add threads up to the maximum, and then reject.',
      '`Executors.newFixedThreadPool` uses such an endless queue. Under heavy load it does not fail. It collects work until the memory is full, and every answer gets later and later.',
      'For real services, set a limit for the queue and choose what happens when it is full. `CallerRunsPolicy` lets the sender do the work itself, which slows the input down. How many threads? For calculations about as many as cores, and for waiting work many more.'],
    flow([['Core free?', 'use it'], ['Queue has room?', 'wait there'], ['Below maximum?', 'new thread'], ['Otherwise', 'reject']]),
    ['Core 2, maximum 4, queue for 3 tasks. 10 long tasks arrive at once. How many are rejected?', '3', '6', '4', '4 threads and 3 places in the queue take 7. The other 3 are rejected.'],
    `var pool = new ThreadPoolExecutor(2, 4, 1, TimeUnit.SECONDS, new ArrayBlockingQueue<>(3));
var hold = new CountDownLatch(1);
int rejected = 0;
for (int i = 0; i < 10; i++) {
    try { pool.execute(() -> { try { hold.await(); } catch (InterruptedException e) { } }); }
    catch (RejectedExecutionException e) { rejected++; }
}
System.out.println(pool.getPoolSize() + " threads, " + pool.getQueue().size() + " waiting, " + rejected + " rejected");
hold.countDown();
pool.shutdown();`, '4 threads, 3 waiting, 3 rejected'),
  Q('completable-future', 'A page needs data from three services. How do you load them at the same time in Java?',
    'Start each call with `CompletableFuture.supplyAsync`, and join the results with `thenCombine` or `allOf`. The page then takes as long as the slowest call.',
    ['Do not call `join()` directly after each start. Then the calls run one after another, and nothing is won.',
      'Give it your own pool as the second argument. Without one, all of them share the common pool, which has only about as many threads as cores. A few slow calls then block the whole program.',
      'Plan for failure: `orTimeout(2, SECONDS)` sets a limit, and `exceptionally` gives a value instead, such as "no recommendations". One less important service must not break the page.'],
    bars([['one after another', 900], ['at the same time', 400]], ' ms', 'Three calls: 200, 300 and 400 ms.'),
    ['Calls take 200, 300 and 400 ms, and you start them all before joining. How long does it take?', 'about 400 ms', 'about 900 ms', 'about 300 ms', 'They run side by side, so the slowest one decides.'],
    `var user = CompletableFuture.supplyAsync(() -> "Asha");
var orders = CompletableFuture.supplyAsync(() -> 3);
var tips = CompletableFuture.<String>supplyAsync(() -> { throw new IllegalStateException("down"); })
    .exceptionally(e -> "no tips");
var page = user.thenCombine(orders, (u, o) -> u + ", " + o + " orders").thenCombine(tips, (p, t) -> p + ", " + t);
System.out.println(page.join());`, 'Asha, 3 orders, no tips'),
  Q('producer-consumer', 'One part of a program is faster than the next one. How do you connect them safely?',
    'Put a `BlockingQueue` with a limit between them. If it is full, the fast side waits. If it is empty, the slow side waits.',
    ['The limit is the important part. Without it, the work piles up in memory. With it, the slow part slows the fast part down. This is called backpressure.',
      'You could write this with `wait` and `notifyAll`, and interviewers like to ask for it. Two rules then: call them only inside `synchronized`, and check the condition in a `while`, not an `if`. A thread can wake up without a reason.',
      'How does the consumer know that it is finished? Send a special last item, often called a poison pill. With three consumers, send three.'],
    flow([['Producer', 'put() waits if full'], ['Queue', 'at most 2 items'], ['Consumer', 'take() waits if empty']]),
    ['Why "while" and not "if" around wait()?', 'The condition may be false again after waking up', 'An if does not compile there', 'A while loop is faster', 'Another thread may have taken the item first, and threads can wake up without a reason.'],
    `var queue = new ArrayBlockingQueue<Integer>(2);
var producer = new Thread(() -> {
    try { for (int i = 1; i <= 5; i++) queue.put(i); queue.put(-1); } catch (InterruptedException e) { }
});
producer.start();
int sum = 0;
for (int x; (x = queue.take()) != -1; ) sum += x;
System.out.println(sum);`, '15'),
];
