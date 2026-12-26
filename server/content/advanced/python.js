import { Q, flow, steps, table, vs, loop } from '../kit.js';

export default [
  Q('lru-cache', 'Interview task: build a cache that keeps only the most recently used items.',
    'Keep the items in an `OrderedDict`. Move an item to the end when it is used. When the cache is full, remove the first one.',
    ['Say the requirement first: `get` and `put` should both be O(1). A plain list fails, because finding and moving an item in it is O(n).',
      'Underneath, this is a dictionary plus a doubly linked list. The dictionary finds the item, and the list remembers the order. Many interviewers ask you to build the list yourself as the next step.',
      'In real code, use `functools.lru_cache` for function results. Take care with methods: the cache holds `self`, so the object is never freed. Results that can change also need an expiry time.'],
    steps([['put a, put b', 'Two places, both used.', 'a, b'], ['get a', 'a moves to the end.', 'b, a'], ['put c', 'Full: the first one leaves.', 'a, c'], ['get b', 'It is gone.', 'None']]),
    ['A cache with 2 places: put a, put b, get a, put c. Which item is removed?', 'b', 'a', 'c', 'a was used after b, so b has not been used for the longest time.'],
    `from collections import OrderedDict

class LRU:
    def __init__(self, size):
        self.size, self.items = size, OrderedDict()
    def get(self, key):
        if key not in self.items:
            return None
        self.items.move_to_end(key)
        return self.items[key]
    def put(self, key, value):
        self.items[key] = value
        self.items.move_to_end(key)
        if len(self.items) > self.size:
            self.items.popitem(last=False)

c = LRU(2)
c.put('a', 1); c.put('b', 2)
c.get('a')
c.put('c', 3)
print(c.get('b'), list(c.items))`, "None ['a', 'c']"),
  Q('big-file', 'A log file has 50 GB and your computer has 8 GB of memory. How do you find the most common error?',
    'Read it line by line. A file is already an iterator, so only one line is in memory at a time. A chain of generators does the rest.',
    ['`f.read()` and `f.readlines()` load everything and crash. `for line in f` does not.',
      'Each generator takes one line, works on it, and passes it on. The memory stays the same for 50 MB and 50 GB. Only the counter grows, with the number of different errors.',
      'What if there are too many different errors for memory? Split the lines into files by `hash(error) % 100`, and count each file alone. Equal errors always land in the same file. This is the idea behind MapReduce.'],
    flow([['File', 'one line at a time'], ['Keep errors', 'generator'], ['Take the text', 'generator'], ['Counter', 'the only thing that grows']]),
    ['Which line loads the whole file into memory?', 'sorted(f)', 'for line in f', 'sum(1 for _ in f)', 'Sorting needs all lines at once. The other two look at one line and forget it.'],
    `from collections import Counter
import io

f = io.StringIO('INFO start\\nERROR disk\\nERROR net\\nINFO ok\\nERROR disk\\n')  # stands for open('app.log')
errors = (line for line in f if line.startswith('ERROR'))
names = (line.split()[1] for line in errors)
print(Counter(names).most_common(1))`, "[('disk', 2)]"),
  Q('thread-lock', 'Two threads add to the same counter, and the result is too small. Why, if there is a GIL?',
    '`count += 1` is three steps: read, add, write. The GIL can change threads between them, so one addition overwrites the other. Use a `Lock`.',
    ['The GIL protects Python’s own memory, not your logic. "Check, then act" has the same problem: `if key not in d: d[key] = make()`.',
      'It may work a thousand times and fail in production. Newer versions of Python change threads at fewer places, which hides the mistake but does not fix it. In the build without a GIL, it appears at once.',
      'Better than many locks: share nothing. Give each thread its own counter and add them up at the end, or send the work through a `queue.Queue`, which is already safe.'],
    steps([['Thread A reads', '', 'count 5'], ['Thread B reads', '', 'count 5'], ['A writes 6', '', 'count 6'], ['B writes 6', 'One addition is lost.', 'count 6, not 7']]),
    ['Which of these is safe without a lock?', 'Each thread fills its own list, joined at the end', 'if user not in cache: cache[user] = load(user)', 'balance = balance - price', 'Nothing is shared there. The other two read first and write later.'],
    `import threading
count, lock = 0, threading.Lock()

def add():
    global count
    for _ in range(50_000):
        with lock:
            count += 1

threads = [threading.Thread(target=add) for _ in range(4)]
for t in threads: t.start()
for t in threads: t.join()
print(count)`, '200000'),
  Q('retry-decorator', 'Interview task: write a decorator that tries a function again when it fails.',
    'A decorator with settings has three levels: one takes the settings, one takes the function, and one runs instead of it.',
    ['Use `functools.wraps`. Without it, the function loses its name and its help text, and logs show "wrapper" everywhere.',
      'Do not catch everything. Retry only what can pass by itself, such as a timeout. A wrong password will be wrong again. And after the last try, raise the error instead of hiding it.',
      'In real systems, wait longer each time and add a random part (jitter). Otherwise a thousand clients come back in the same second and knock the server over again. Retry payments only with an idempotency key.'],
    flow([['retry(times=3)', 'takes the settings'], ['decorator(fn)', 'takes the function'], ['wrapper(*args)', 'runs in its place'], ['fn(*args)', 'the real work']]),
    ['What does @retry(times=3) above a function do first?', 'Calls retry(times=3), which returns the decorator', 'Calls the function three times', 'Passes the function to retry as the first argument', 'The brackets run first. Their result then receives the function.'],
    `import functools

def retry(times, on):
    def decorator(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return fn(*args, **kwargs)
                except on:
                    if attempt == times:
                        raise
        return wrapper
    return decorator

calls = 0

@retry(times=3, on=TimeoutError)
def load():
    global calls
    calls += 1
    if calls < 3:
        raise TimeoutError
    return 'data'

print(load(), calls, load.__name__)`, 'data 3 load'),
  Q('own-context', 'How do you write your own "with" block, and why would you?',
    'Give a class `__enter__` and `__exit__`, or use `@contextmanager` on a function with one `yield`. The cleaning up then always happens, also after an error.',
    ['Use it for everything that comes in pairs: open and close, lock and unlock, begin and commit, start and stop a timer.',
      'With `@contextmanager`, the `yield` must stand inside `try`. If the block fails, the error is raised at the `yield`. Without `try`, the code after it never runs.',
      '`__exit__` receives the error. If it returns `True`, the error disappears. This is useful for `contextlib.suppress`, and a bad surprise everywhere else.'],
    flow([['__enter__', 'begin'], ['Your block', 'may fail'], ['No error', 'commit'], ['Error', 'roll back, pass it on']]),
    ['__exit__ returns True after an error in the block. What happens?', 'The program goes on after the block', 'The error is raised again', 'The block runs once more', 'True means: I have dealt with it.'],
    `from contextlib import contextmanager

@contextmanager
def transaction(rows):
    before = list(rows)
    try:
        yield rows
        print('commit')
    except Exception:
        rows[:] = before
        print('rollback')
        raise

rows = ['Asha']
try:
    with transaction(rows) as r:
        r.append('Ravi')
        raise ValueError
except ValueError:
    print(rows)`, "rollback\n['Asha']"),
];
