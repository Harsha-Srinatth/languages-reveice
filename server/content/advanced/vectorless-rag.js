import { Q, flow, steps, table, vs, tree, layers } from '../kit.js';

export default [
  Q('write-bm25', 'Interview task: write a keyword search with BM25 from nothing.',
    'Count the words of each text. For each word of the question, calculate its weight and its points in each text, add them up, and sort.',
    ['Start with the data you need: how often each word is in each text, the length of each text, the average length, and in how many texts each word is. All of it can be calculated once, before the first question.',
      'Then the formula. Say aloud what each part does: rare words count more, repeats count less and less, long texts are held back. If you forget the exact form, explain the idea and write a simpler one.',
      'Good questions to answer without being asked: a word that is in no text gives 0 points and must not cause a crash. The question must go through the same preparation as the texts. And with an inverted index you calculate only for texts that contain at least one of the words.'],
    table(['Text', 'refund', 'late', 'Points'], [['A', '2 times', '0', '0.67'], ['B', '1 time', '2 times', '1.87'], ['C', '0', '0', '0']], [1], 'B wins, because both words are in it.'),
    ['A word of the question is in none of the texts. What should your code do?', 'Give 0 points for it and go on', 'Return no result at all', 'Raise an error to the user', 'The other words can still find good texts.'],
    `import math
from collections import Counter

texts = {'A': 'refund refund rules for shoes', 'B': 'late refund for late orders', 'C': 'lunch is at noon today'}
counts = {n: Counter(t.split()) for n, t in texts.items()}
length = {n: sum(c.values()) for n, c in counts.items()}
average = sum(length.values()) / len(length)
found_in = Counter(w for c in counts.values() for w in c)

def search(question, k1=1.5, b=0.75):
    points = Counter()
    for word in question.lower().split():
        n = found_in[word]
        idf = math.log(1 + (len(texts) - n + 0.5) / (n + 0.5))
        for name, c in counts.items():
            if c[word]:
                points[name] += idf * c[word] * (k1 + 1) / (c[word] + k1 * (1 - b + b * length[name] / average))
    return [(n, round(p, 2)) for n, p in points.most_common()]

print(search('late refund xyz'))`, "[('B', 1.87), ('A', 0.67)]"),
  Q('walk-tree', 'Interview task: let a model find the right pages with a document tree.',
    'Show the model the titles and summaries of one level, let it choose, and repeat with the chosen part until it has no children. Then read those pages.',
    ['The model never sees the whole document, only one level at a time. So even 500 pages need only a few short calls.',
      'Let it choose more than one part, for example up to two, and let it answer "none of these". Without this way out, it takes a wrong part. Check the answer in code: the name must be one of the children.',
      'Store the path. It is the source for the user and the best tool for repairs. In an interview, also name the weak points: wrong summaries, answers spread over several sections, and references such as "see note 14". For the last, give the model a tool that opens a section by its name.'],
    tree(['Report', [['Business', ['Products', 'Markets']], ['Finances', ['Profit, 44–51', 'Debt, 52–60']]]], 'The way for "How much debt?": Finances → Debt.'),
    ['Why allow the answer "none of these"?', 'Otherwise the model must take a wrong part', 'It makes every search shorter and also cheaper', 'The tree can then be deleted', 'Then you can go back or say honestly that nothing was found.'],
    `report = {'title': 'Report', 'parts': [
    {'title': 'Business', 'about': 'products and markets', 'pages': (3, 40)},
    {'title': 'Finances', 'about': 'profit, debt, interest', 'parts': [
        {'title': 'Profit', 'about': 'profit by quarter', 'pages': (44, 51)},
        {'title': 'Debt', 'about': 'debt, interest, due dates', 'pages': (52, 60)}]}]}

def choose(question, parts):                    # stands for the model
    fits = lambda p: sum(w in p['about'] for w in question.lower().split())
    best = max(parts, key=fits)
    return best if fits(best) else None

def walk(question, part, path=()):
    path += (part['title'],)
    if 'pages' in part:
        return path, part['pages']
    chosen = choose(question, part['parts'])
    return walk(question, chosen, path) if chosen else (path, None)

print(walk('interest on debt', report))
print(walk('how many employees', report))`, "(('Report', 'Finances', 'Debt'), (52, 60))\n(('Report',), None)"),
  Q('wrong-sql', 'Your text-to-SQL assistant gives numbers that look right but are wrong. What do you do?',
    'Do not let it guess what "revenue" means. Give it checked definitions, a few good example queries, and views with clear names. And show the query with each answer.',
    ['The query mostly runs without an error. That is the danger. Typical mistakes: returned orders are counted as sales, a join doubles the rows, the time zone moves a day, or "active customer" is made up on the spot.',
      'The best help is a layer between the model and the raw tables. A view called `monthly_revenue` with the right rules already inside leaves little room for mistakes. The model then chooses from 30 checked numbers and does not invent one from 400 tables.',
      'Test with 100 questions, and compare the results and not the text of the SQL, because there are many right ways to write it. Let the assistant ask if a word has two meanings: "Do you mean orders placed or orders paid?". And if it finds no checked definition, it should say so.'],
    vs(['Raw tables', '400 tables, unclear names', 'The model invents the rule', 'Wrong and nobody sees it'], ['Checked views', '30 numbers with a definition', 'The model only chooses', 'Same number for everyone']),
    ['How do you test the queries of the model?', 'Compare their results with the right ones', 'Compare the text of the SQL letter by letter', 'Check that they run without an error', 'Two different queries can both be right, and a query without errors can be wrong.'],
    `import sqlite3
db = sqlite3.connect(':memory:')
db.executescript("""create table orders(month, amount, state);
insert into orders values ('May', 100, 'paid'), ('May', 80, 'returned'), ('May', 50, 'paid');
create view monthly_revenue as select month, sum(amount) as revenue from orders where state = 'paid' group by month;""")
guess = db.execute("select sum(amount) from orders where month = 'May'").fetchone()[0]
checked = db.execute("select revenue from monthly_revenue where month = 'May'").fetchone()[0]
print(guess, checked)`, '230 150'),
  Q('design-reports', 'Design an assistant that answers questions about the annual reports of 500 companies.',
    'Numbers from the tables go into a database, texts keep their tree. A router decides which one is asked, and each answer names report and page.',
    ['Look at the questions first. "What was the profit in 2024?" and "Compare the profit of these ten companies" need numbers. "Which risks do they name?" needs text. "Why did profit fall?" needs both.',
      'Prepare once for each report: read the pages, take out the tables with company, year and unit, build the tree, write the summaries. The unit is a classic trap: thousands in one report, millions in the other. Check sums automatically, for example that the parts add up to the total.',
      'For a question: find company and year, choose number or text, get it, answer with page. Comparisons run at the same time, one search for each company, so that ten companies do not take ten times as long. Test with 200 questions that an expert has answered, and count a right number from the wrong year as wrong.'],
    layers([['Question', 'company, year, kind'], ['Router', 'number, text or both'], ['Sources', 'SQL for numbers, tree for texts'], ['Check', 'unit, year, page'], ['Answer', '"1.2 billion, page 54"']]),
    ['One report writes "in thousands" and another "in millions". Where do you solve this?', 'When the tables are read in', 'In the prompt of each question', 'In the design of the page', 'After that, all numbers in the database have the same unit.'],
    `factor = {'thousands': 1_000, 'millions': 1_000_000}
rows = [('ACME', 2024, 1_250, 'millions'), ('Bolt', 2024, 980_000, 'thousands')]
clean = {(c, y): value * factor[unit] for c, y, value, unit in rows}
print(max(clean, key=clean.get), f"{clean[('Bolt', 2024)]:,}")`, "('ACME', 2024) 980,000,000"),
  Q('vectors-dead', 'Your boss read "vector databases are dead" and wants to rebuild everything. What do you answer?',
    'Neither yes nor no, but a test. Take 100 real questions, look at which ones fail today, and check if another way of searching would repair them.',
    ['Sort the mistakes of the current system. If most fail because exact words are missed, adding keyword search is a change of days, not a rebuild. If they fail in long reports, try a tree for these reports only. If the documents are wrong, no search helps.',
      'Name the price of the change. A tree search with a model takes seconds and costs several calls. With 100,000 questions a day, that is a different bill. Embeddings are cheap and quick, and work for many short texts.',
      'Then propose a small step: two weeks, one kind of document, a clear goal such as "from 71% to 85% right answers in the reports". This is what a good answer in an interview looks like: no side in a fight, but questions, numbers, and a plan that can be stopped.'],
    steps([['Look', 'sort 100 failed questions', '52 need exact words'], ['Cheapest repair', 'add keyword search', '40 of 52 solved'], ['Try', 'tree for long reports', 'two weeks, one goal'], ['Decide', 'with numbers', 'keep, change or stop']]),
    ['52 of 100 mistakes come from missed product codes. What do you do first?', 'Add keyword search', 'Rebuild with document trees', 'Buy a larger vector database', 'It repairs the largest group with the least work.'],
    `from collections import Counter
reasons = ['exact word'] * 52 + ['long report'] * 23 + ['wrong document'] * 15 + ['model'] * 10
effort = {'exact word': 3, 'long report': 15, 'wrong document': 10, 'model': 5}      # days
print(sorted(((round(n / effort[r], 1), r) for r, n in Counter(reasons).items()), reverse=True)[0])`, "(17.3, 'exact word')"),
];
