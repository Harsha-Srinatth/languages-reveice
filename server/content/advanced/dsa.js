import { Q, flow, steps, table, cells, tree, vs, bars } from '../kit.js';

export default [
  Q('merge-intervals', 'You get a list of meetings with start and end. How do you join those that overlap?',
    'Sort them by the start. Go through them once: if a meeting starts before the last one ends, make the last one longer. Otherwise begin a new one.',
    ['Sorting is the idea that makes it easy. After it, a meeting can overlap only with the last one in the result. The cost is O(n log n) for sorting, plus one pass.',
      'The typical mistake is to write `last[1] = end` without `max`. A short meeting inside a long one, such as 1–10 and 2–3, would then cut the long one off.',
      'Ask before you start: do 1–3 and 3–5 count as overlapping? A close relative is "How many rooms do we need?". Sort all starts and ends as events, add 1 at a start, subtract 1 at an end, and remember the highest number.'],
    steps([['1–3', 'First one.', '[1,3]'], ['2–6', '2 is before 3: longer.', '[1,6]'], ['8–10', '8 is after 6: new.', '[1,6] [8,10]'], ['9–9', 'Inside: max keeps 10.', '[1,6] [8,10]']]),
    ['What are the joined meetings for 1–4, 2–3 and 5–7?', '1–4 and 5–7', '1–3 and 5–7', '1–7', '2–3 is inside 1–4, and 5 is after 4.'],
    `def merge(meetings):
    out = []
    for start, end in sorted(meetings):
        if out and start <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([start, end])
    return out

print(merge([(8, 10), (1, 3), (9, 9), (2, 6)]))`, '[[1, 6], [8, 10]]'),
  Q('trie', 'How do you build a fast "suggest while typing" for a million words?',
    'With a trie: a tree where each step is one letter. You walk down the letters that are typed, and everything below fits.',
    ['The cost to find the place depends only on the length of the typed text, not on the number of words.',
      'If there are many words below, collecting all of them is slow. So store the best 10 suggestions directly in each node. Adding then costs more, but reading, which happens a million times more often, is immediate.',
      'Know the simpler way too: a sorted list and binary search with `bisect`. All words with the same beginning stand next to each other. It needs far less memory, and is often enough. A dictionary alone cannot do it, because it only finds whole words.'],
    tree(['start', [['c', [['a', ['r (word: car)', 't (word: cat)']]]], ['d', [['o', ['g (word: dog)']]]]]]),
    ['A trie has a million words. How many steps to find the place for "car"?', '3', 'about 20', 'a million', 'One step for each letter. About 20 would be a binary search in a sorted list.'],
    `class Trie:
    def __init__(self):
        self.next, self.word = {}, False
    def add(self, word):
        node = self
        for ch in word:
            node = node.next.setdefault(ch, Trie())
        node.word = True
    def suggest(self, start):
        node = self
        for ch in start:
            if ch not in node.next:
                return []
            node = node.next[ch]
        out, stack = [], [(node, start)]
        while stack:
            n, text = stack.pop()
            if n.word:
                out.append(text)
            stack.extend((child, text + ch) for ch, child in n.next.items())
        return sorted(out)

t = Trie()
for w in ['car', 'cat', 'card', 'dog']:
    t.add(w)
print(t.suggest('car'), t.suggest('x'))`, "['car', 'card'] []"),
  Q('stream-median', 'Numbers arrive one after another. How do you give the median at any time?',
    'Keep two heaps: a max-heap with the smaller half, and a min-heap with the larger half. The median is at their tops.',
    ['Sorting again after each number costs O(n log n) every time. With heaps, adding costs O(log n), and reading the median O(1).',
      'Keep the sizes equal, or the left one larger by 1. Each new number first goes into the left heap, then its largest goes over to the right, and if the right one gets too big, one comes back. Three steps, and no special cases.',
      'Python has only a min-heap, so store the negative numbers for the other one. For the last 1,000 numbers only, you also have to remove old ones. For billions of numbers, an estimate such as t-digest is enough. Monitoring systems use it for the 99th percentile.'],
    vs(['Smaller half (max-heap)', '5 at the top', '3 and 1 below'], ['Larger half (min-heap)', '8 at the top', '9 and 12 below'], 'The median is (5 + 8) ÷ 2 = 6.5.'),
    ['The smaller half has 3 numbers with 7 at the top, the larger half 2 numbers with 9. What is the median?', '7', '8', '9', '5 numbers in total. The one in the middle is the largest of the smaller half.'],
    `import heapq

class Median:
    def __init__(self):
        self.low, self.high = [], []          # low holds negatives
    def add(self, x):
        heapq.heappush(self.low, -x)
        heapq.heappush(self.high, -heapq.heappop(self.low))
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))
    def value(self):
        if len(self.low) > len(self.high):
            return -self.low[0]
        return (-self.low[0] + self.high[0]) / 2

m, seen = Median(), []
for x in [5, 1, 9, 8]:
    m.add(x)
    seen.append(m.value())
print(seen)`, '[5, 3.0, 5, 6.5]'),
  Q('search-answer', 'Packages must be shipped in order within 5 days. What is the smallest ship that can do it?',
    'Search the answer itself with binary search. If a ship of size 15 is enough, every larger one is enough too. So look for the border between "no" and "yes".',
    ['There is no sorted list to see, and that is the trick. The possible sizes are the sorted list: no, no, no, yes, yes, yes.',
      'You need two things. First, limits: the largest package is the minimum, and the sum of all is the maximum. Second, a quick test: go through the packages, and start a new day when the ship is full.',
      'You recognise it by words like "smallest maximum" or "largest minimum": eating bananas in time, splitting a book among readers, placing routers. The cost is O(n × log(sum)). With a sum of a billion, that is only 30 tests.'],
    cells([['size', [13, 14, 15, 16, 17], [2]], ['5 days enough?', ['no', 'no', 'yes', 'yes', 'yes'], [2]]]),
    ['When can you search for an answer like this?', 'If a size works, all larger ones work too', 'If the packages are sorted', 'If all packages have the same weight', 'Only then is there exactly one border between no and yes.'],
    `def days(packages, size):
    used, load = 1, 0
    for p in packages:
        if load + p > size:
            used, load = used + 1, 0
        load += p
    return used

def smallest_ship(packages, limit):
    lo, hi = max(packages), sum(packages)
    while lo < hi:
        mid = (lo + hi) // 2
        if days(packages, mid) <= limit:
            hi = mid
        else:
            lo = mid + 1
    return lo

print(smallest_ship([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5))`, '15'),
  Q('common-ancestor', 'How do you find the lowest common boss of two people in a company tree?',
    'Ask each node: do I find one of the two on my left, and one on my right? The first node where both sides say yes is the answer.',
    ['The function returns one of three things: nothing, the person it found, or the common boss that is already known. This passes the answer up without extra variables.',
      'If one is the boss of the other, that person is the answer. The search stops there and does not look further down. Say this case aloud, because interviewers wait for it.',
      'In a binary search tree it is easier: go left if both are smaller, right if both are larger, and otherwise you are there. If every node knows its parent, it is the same as finding where two lists meet. For millions of questions on the same tree, prepare jumps of 1, 2, 4, 8 … steps up. Each question then takes O(log n).'],
    tree(['Kiran', [['Divya', ['Sam', 'Ravi']], ['Imran', ['Lata']]]]),
    ['In this tree, who is the lowest common boss of Sam and Divya?', 'Divya', 'Kiran', 'Imran', 'Sam is below Divya, so Divya is the answer.'],
    `class Node:
    def __init__(self, name, left=None, right=None):
        self.name, self.left, self.right = name, left, right

def common(node, a, b):
    if node is None or node.name in (a, b):
        return node
    left, right = common(node.left, a, b), common(node.right, a, b)
    return node if left and right else left or right

boss = Node('Kiran', Node('Divya', Node('Sam'), Node('Ravi')), Node('Imran', Node('Lata')))
print(common(boss, 'Sam', 'Ravi').name, common(boss, 'Ravi', 'Lata').name, common(boss, 'Sam', 'Divya').name)`, 'Divya Kiran Divya'),
];
