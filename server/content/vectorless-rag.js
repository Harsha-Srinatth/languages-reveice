import { Q, flow, loop, vs, table, bars, cells, tree, steps, plot } from './kit.js';

export default {
  id: 'vectorless-rag', name: 'Vectorless RAG', field: 'AI and data', lang: 'python',
  blurb: 'Find the right text without embeddings: keywords, document trees, SQL and graphs.',
  startNote: 'Learn RAG first, or at least its first ten days. This subject shows the other ways to search.',
  resources: [
    ['docs', 'PageIndex', 'Vectify AI', 'https://github.com/VectifyAI/PageIndex', 'Open-source RAG that walks through a document tree. No vectors'],
    ['read', 'Practical BM25', 'Elastic', 'https://www.elastic.co/blog/practical-bm25-part-2-the-bm25-algorithm-and-its-variables', 'The BM25 formula, explained part by part'],
    ['docs', 'Full text search', 'PostgreSQL', 'https://www.postgresql.org/docs/current/textsearch.html', 'Keyword search in a database you may already have'],
    ['docs', 'GraphRAG', 'Microsoft', 'https://microsoft.github.io/graphrag/', 'RAG with a graph of people, places and things'],
  ],
  easy: [
    Q('what-is-vectorless', 'What is vectorless RAG?',
      'RAG that finds the right text without embeddings and without a vector database. It uses keywords, the structure of the document, SQL, or a graph.',
      ['The idea of RAG stays the same: first find, then answer. Only the way of finding changes.',
       'The term became popular with tools such as PageIndex, where a model reads the table of contents and opens the right section, like a person does.'],
      vs(['Vector RAG', 'Texts become numbers', 'Find the nearest numbers'], ['Vectorless RAG', 'Keywords, tree, SQL or graph', 'Find by words, structure or facts']),
      ['What does vectorless RAG leave out?', 'The embeddings', 'The language model', 'The search step', 'It still searches and still lets a model write the answer.']),
    Q('why-vectorless', 'Why would you want RAG without vectors?',
      'Because similar is not the same as right. Also, you can see why a text was found, and there is no extra database to run.',
      ['"What was the profit in 2023?" In a yearly report, fifty paragraphs sound similar to this. Only one table holds the answer.',
       'With keywords or a tree you can explain the result: "found because section 4.2 is called Profit". With vectors you only have a number.'],
      table(['Problem with vectors', 'Way without vectors'], [['Finds similar, not right', 'read the table of contents'], ['Misses codes and names', 'keyword search'], ['Cannot add up numbers', 'SQL'], ['Does not see connections', 'graph']]),
      ['A lawyer asks why the system chose this paragraph. Which system can tell?', 'One that follows sections and headings', 'One that compares lists of 1,024 numbers', 'Neither of the two can do this', 'A path such as "Contract → Delays → 7.3" can be read and checked.']),
    Q('keyword-search', 'How does keyword search work?',
      'It looks for texts that contain the words of the question, and puts the ones with the best matching words first.',
      ['It is fast, cheap and exact. "Error TS-999" finds TS-999 and not TS-998.',
       'Its weakness is the same as its strength. It finds "car" but not "automobile", unless you help it.'],
      flow([['Question', '"error TS-999"'], ['Words', 'error, ts-999'], ['Texts with these words', '3 found'], ['Order', 'best match first']]),
      ['What does a simple keyword search for "car" miss?', 'A text that says only "automobile"', 'A text where "car" is the last word', 'A text with "car" in the heading', 'It compares words, not meanings.']),
    Q('inverted-index', 'What is an inverted index?',
      'A list that says, for each word, in which texts it appears. It works like the index at the end of a book.',
      ['Without it, the search would have to read every text for each question. With it, the program looks up two or three words.',
       'It is called inverted because it turns things round. Not "text → words" but "word → texts".'],
      table(['Word', 'Texts'], [['leave', '1, 3'], ['lunch', '2'], ['days', '1'], ['sick', '3']], [0]),
      ['You search for "leave". What does the index give at once?', 'The numbers of the texts with this word', 'Other words with the same meaning', 'The first line of each text that fits the word', 'The list was built before, so nothing has to be read.'],
      `texts = {1: 'leave days', 2: 'lunch time', 3: 'sick leave'}
index = {}
for number, text in texts.items():
    for word in text.split():
        index.setdefault(word, []).append(number)
print(index['leave'], index['lunch'])`, '[1, 3] [2]'),
    Q('rare-words', 'Why do rare words count more in a search?',
      'A word that is in every text does not help to choose. A word that is in only two texts almost gives the answer.',
      ['In "the refund for TS-999", the word "the" is everywhere, "refund" is in some texts, and "TS-999" is in one.',
       'The number for this is called IDF, inverse document frequency. It is high for rare words and near zero for common ones.'],
      bars([['the', 0.0], ['refund', 2.2], ['TS-999', 6.5]], '', 'Weight of each word in 1,000 texts.'),
      ['Which word should count most in "the printer shows E42"?', 'E42', 'the', 'shows', 'It is in very few texts, so it points to the right one.'],
      `import math
texts = 1000
for word, found_in in [('the', 1000), ('refund', 110), ('TS-999', 1)]:
    print(word, round(math.log(1 + (texts - found_in + 0.5) / (found_in + 0.5)), 1))`, 'the 0.0\nrefund 2.2\nTS-999 6.5'),
    Q('bm25', 'What is BM25?',
      'The most used formula for keyword search. It gives a text points for each word of the question: more for rare words, and more if the word comes often.',
      ['Two details make it good. The tenth repeat of a word adds almost nothing. And long texts do not win just because they contain more words.',
       'It is from the 1990s, needs no training, and is still hard to beat. Elasticsearch, OpenSearch and many others use it.'],
      plot('how often the word appears', 'points', [['BM25', [0, 1, 1.43, 1.67, 1.82, 1.92, 2]], ['simple counting', [0, 1, 2, 3, 4, 5, 6]]], 'With BM25, the points grow more and more slowly.'),
      ['A text repeats "cheap" 100 times. What does BM25 do?', 'It gives little more than for 5 times', 'It puts the text in first place every time', 'It removes the text from the results', 'This also stops people who fill pages with the same word.']),
    Q('search-prepare', 'What do you do with words before you put them into the index?',
      'Make them comparable: small letters, no punctuation, and often only the stem, so "refunds" and "refund" are the same.',
      ['Do exactly the same with the question. Otherwise the two do not meet.',
       'Be careful with codes and names. If you cut "TS-999" into "ts" and "999", you find a lot of rubbish. Keep such words whole as well.'],
      flow([['"Refunds, please!"', ''], ['small letters', 'refunds, please!'], ['no punctuation', 'refunds please'], ['stem', 'refund pleas']]),
      ['The texts are stored with stems, but the question is not. What happens?', '"refunds" does not find "refund"', 'All texts are found', 'The search only becomes slower', 'Both sides must go through the same steps.'],
      `def prepare(text):
    words = [w.strip('.,!?') for w in text.lower().split()]
    return [w[:-1] if w.endswith('s') and len(w) > 3 else w for w in words]
print(prepare('Refunds, please!'), prepare('A refund'))`, "['refund', 'please'] ['a', 'refund']"),
    Q('synonyms', 'Users say "laptop", the texts say "notebook". How does keyword search still find them?',
      'Add other words to the question. They come from a list of synonyms, or a language model suggests them.',
      ['A list is exact and free, but someone has to look after it. A model knows many words at once, but costs one short call.',
       'Look at the searches with no result. They show you which words are missing.'],
      flow([['Question', '"laptop broken"'], ['Add words', 'laptop, notebook, broken, damaged, defect'], ['Search', 'finds "notebook defect"']]),
      ['Where do you see which synonyms are missing?', 'In searches that found nothing', 'In the longest texts of the index', 'In the prices of the model', 'Each one is a word that your users use and your texts do not.'],
      `same = {'laptop': ['notebook'], 'broken': ['damaged', 'defect']}
question = ['laptop', 'broken']
print([w for q in question for w in [q, *same.get(q, [])]])`, "['laptop', 'notebook', 'broken', 'damaged', 'defect']"),
    Q('tree-index', 'What is a tree index?',
      'A detailed table of contents. Each section has a title, a short summary and its pages, and holds its smaller sections.',
      ['It keeps the order that the author gave the document. A vector index throws this order away.',
       'For a report of 200 pages, the tree may have 100 to 300 entries. It is small enough for a model to read.'],
      tree(['Annual report 2025', [['1 Business, pages 3–40', ['1.1 Products', '1.2 Markets']], ['2 Finances, pages 41–120', ['2.1 Profit, pages 44–51', '2.2 Debt, pages 52–60']]]]),
      ['What does each entry of a tree index hold?', 'Title, summary and pages', 'A list of 1,024 numbers', 'The full text of the document', 'It is enough to decide whether opening this part is worth it.']),
    Q('tree-search', 'How does a model find an answer with a tree index?',
      'It reads the titles and summaries, chooses the part that fits, opens it, and goes on until it has the text.',
      ['You do the same with a thick book. You do not read all pages. You look at the contents and turn to the right chapter.',
       'The model can also go back. If section 2.1 does not have the answer but says "see note 14", it opens note 14.'],
      steps([['Question', '"How much debt did they have in 2025?"', 'start at the top'], ['Level 1', 'Business or Finances? → Finances', 'pages 41–120'], ['Level 2', 'Profit or Debt? → Debt', 'pages 52–60'], ['Read', 'pages 52–60', 'answer with the page number']]),
      ['How does this search choose the next part?', 'The model thinks about titles and summaries', 'The part with the nearest numbers always wins', 'It opens all the parts one by one', 'It is a decision with a reason, and you can read the path later.']),
    Q('summaries', 'What makes a good summary for an entry in the tree?',
      'It says which questions the section can answer, not only what it is about. Names, years and special cases belong in it.',
      ['Bad: "This section is about finances." Good: "Debt at the end of 2024 and 2025, interest rates, and what is due in the next five years."',
       'The model decides only from this text. If the summary is empty, a good section is never opened. A cheap model can write the summaries, once for each document.'],
      vs(['Weak', '"Information about finances"', 'Fits everything'], ['Strong', '"Debt 2024 and 2025, interest, due dates"', 'Fits exactly these questions']),
      ['A section with the answer is never opened. What do you check first?', 'Its summary', 'Its length in pages', 'Its font size', 'The model can only choose it if the summary promises the answer.']),
    Q('similar-not-relevant', 'What does "similar is not relevant" mean?',
      'A text can sound like the question and still not answer it. And the answer can use quite different words.',
      ['Question: "Did we break the loan agreement?" Similar: a page that explains what loan agreements are. Relevant: a table with the debt ratio of 3.8 and a footnote with the limit of 3.5.',
       'To see that the table is relevant, you have to think. This is why some systems let a model choose the text.'],
      table(['Text', 'Similar?', 'Relevant?'], [['"A loan agreement is a contract …"', 'yes', 'no'], ['"Debt ratio 3.8, limit 3.5"', 'no', 'yes']], [1]),
      ['Which text answers "Can I bring my dog?"', '"No animals except guide dogs"', '"Dogs have lived with people for ages"', '"My dog is called Bruno"', 'It does not sound most like the question, but it decides it.']),
    Q('sql-instead', 'When is SQL better than searching texts?',
      'When the answer has to be counted, added up or sorted. The data is already in tables, so let the model write a query.',
      ['"Which customer bought most in May?" No text contains this sentence. The database knows it exactly.',
       'This is called text-to-SQL. The model gets the names of the tables and columns, writes the query, your code runs it, and the model explains the result.'],
      flow([['Question', '"best customer in May?"'], ['Model writes SQL', 'SELECT … SUM(amount)'], ['Database', 'Asha, 4,200'], ['Answer', '"Asha, with 4,200"']]),
      ['Which question belongs to SQL?', '"How many orders came in last week?"', '"What does the warranty say about water?"', '"Why was the project delayed?"', 'It has to count rows.'],
      `import sqlite3
db = sqlite3.connect(':memory:')
db.executescript("""create table orders(customer, amount);
insert into orders values ('Asha', 3000), ('Ravi', 2500), ('Asha', 1200);""")
sql = 'select customer, sum(amount) from orders group by customer order by 2 desc limit 1'
print(db.execute(sql).fetchone())`, "('Asha', 4200)"),
    Q('knowledge-graph', 'What is a knowledge graph?',
      'Facts stored as things and the connections between them, such as "Meena → leads → Team Falcon".',
      ['Each fact has three parts: from, connection, to. This is called a triple.',
       'Such facts often stand in different documents. The graph joins them in one place.'],
      table(['From', 'Connection', 'To'], [['Meena', 'leads', 'Team Falcon'], ['Team Falcon', 'built', 'Pay app'], ['Pay app', 'uses', 'Postgres']]),
      ['How is one fact stored in a knowledge graph?', 'From, connection, to', 'As a page with a title', 'As a list of 1,024 numbers', 'For example: Team Falcon, built, Pay app.'],
      `facts = [('Meena', 'leads', 'Team Falcon'), ('Team Falcon', 'built', 'Pay app')]
print([to for start, link, to in facts if start == 'Team Falcon'])`, "['Pay app']"),
    Q('graph-questions', 'Which questions are good for a graph?',
      'Questions with several steps: "Who leads the team that built the Pay app?" You follow the connections from one thing to the next.',
      ['A text search would need one document that says it all. Often there is none.',
       'Each step is called a hop. This question needs two: from the app to the team, and from the team to its leader.'],
      flow([['Pay app', 'start'], ['built by', 'Team Falcon'], ['led by', 'Meena']]),
      ['"In which city does the leader of the team that built X live?" How many hops?', '3', '1', '2', 'X → team → leader → city.'],
      `back = {('Pay app', 'built'): 'Team Falcon', ('Team Falcon', 'leads'): 'Meena'}
thing = 'Pay app'
for link in ['built', 'leads']:
    thing = back[(thing, link)]
print(thing)`, 'Meena'),
    Q('agent-grep', 'How do coding agents find things in a project without an index?',
      'Like a developer: they search for a word in all files, open a hit, read, and search for the next word.',
      ['Tools such as grep search the real files at that moment. Nothing has to be built before, and nothing can be out of date.',
       'It works well for code, because names are exact there. It needs more steps than one search in an index.'],
      loop([['Search a word', 'grep "refund("'], ['Open a hit', 'payments.py'], ['Learn a new name', 'create_credit'], ['Search again', 'until it is clear']]),
      ['What is an advantage over an index?', 'It always sees the current files', 'It needs only one step', 'It understands other words with the same meaning', 'An index can be old. The file itself cannot.'],
      `files = {'pay.py': 'def refund(o):\\n    create_credit(o)', 'credit.py': 'def create_credit(o):\\n    save(o)'}
grep = lambda word: [(name, n) for name, text in files.items() for n, line in enumerate(text.split('\\n'), 1) if word in line]
print(grep('create_credit'))`, "[('pay.py', 2), ('credit.py', 1)]"),
    Q('search-as-tool', 'How does a model get access to a search?',
      'You describe the search as a tool: its name, when to use it, and what to put in. The model asks for it, and your code runs it.',
      ['The model can then search several times with better words, just as you do.',
       'Return short results: title, place, two lines of text. The model opens the full text only if it looks right.'],
      flow([['Model', 'search("leave part-time")'], ['Your code', '3 short hits'], ['Model', 'open("leave.md", part 2)'], ['Answer', '"12 days"']]),
      ['Why return short hits and not full texts?', 'The model reads only what it needs', 'Models cannot read texts of more than a page', 'Full texts cannot be found', 'It saves tokens and keeps the important part visible.']),
    Q('live-data', 'Is asking an API also a kind of RAG?',
      'Yes. The system gets fresh facts and gives them to the model. For the state of an order or the weather, this is the best way.',
      ['Never put quickly changing data into an index. It would be wrong a minute later.',
       'Fixed texts, such as rules, come from a search. Changing values, such as a balance, come from the system that owns them.'],
      vs(['Search in documents', 'Return rules', 'Manuals', 'Changes seldom'], ['Ask the system', 'State of my order', 'Stock, balance', 'Changes every minute']),
      ['"Where is my parcel?" Where does the answer come from?', 'From the shipping system, right now', 'From an index that was built last night', 'From the training of the model', 'Only this system knows the current place.']),
    Q('no-search', 'What is the simplest way of all without vectors?',
      'Put the whole text into the prompt. If all documents together are small enough, you do not need a search.',
      ['There is then no search that can miss something. With prompt caching, the repeated text costs only a fraction.',
       'It ends when the text gets too long, too expensive, or when each user may see different documents.'],
      flow([['Count the tokens', 'all documents'], ['Small?', 'whole text in the prompt'], ['Large?', 'now choose a search']]),
      ['The whole knowledge is 40 pages. What do you build?', 'A prompt with all 40 pages', 'A vector database for 40 pages', 'A knowledge graph of them', 'It fits easily, and nothing can be missed.']),
    Q('trace', 'What does "traceable" mean for a search?',
      'You can show the way to the answer: which words matched, or which sections were opened, and why.',
      ['In medicine, law and finance, "the numbers were close" is not a good enough reason.',
       'The trace also helps you repair the system. You see at which fork it took the wrong way.'],
      steps([['Opened', 'Finances', '"the question is about debt"'], ['Opened', '2.2 Debt', '"names 2025"'], ['Read', 'page 54', '"total debt 1.2 billion"']]),
      ['A trace shows that the wrong chapter was opened first. What do you repair?', 'The titles or summaries', 'The number of pages', 'The colour of the links', 'There the model got the wrong hint.']),
    Q('postgres-search', 'Can a normal database do keyword search?',
      'Yes. Postgres has full text search built in: `to_tsvector` prepares the text, and `to_tsquery` or `websearch_to_tsquery` the question.',
      ['For many projects this is enough, and you have one system less to run and pay for.',
       'Its ranking is simpler than BM25. If the order matters a lot, look at an extension for BM25, or at Elasticsearch or OpenSearch.'],
      flow([['Text', '"The refunds were sent"'], ['to_tsvector', "'refund' 'sent'"], ['GIN index', 'word → rows'], ['Question', "'refund'"]]),
      ['You already use Postgres and need search for 50,000 texts. What do you try first?', 'Its built-in full text search', 'A new Elasticsearch cluster with three servers', 'A graph database', 'It is there already, and 50,000 texts are not many.']),
    Q('model-calls', 'What does a search with reasoning cost?',
      'More calls to a model. A keyword search takes milliseconds. A tree search asks the model at each level, which takes seconds.',
      ['It pays off if the questions are hard and wrong answers are expensive, as with contracts and reports.',
       'For a shop search with thousands of requests per second, it is far too slow.'],
      table(['Way', 'Time', 'Cost for a question'], [['Keyword', 'about 10 ms', 'almost nothing'], ['Vector', 'about 50 ms', 'very little'], ['Tree with a model', 'some seconds', 'several model calls']]),
      ['A shop needs suggestions while people type. Which way does not fit?', 'A tree search with a model', 'A keyword search', 'A list of popular searches', 'Several seconds for each letter is too slow.']),
    Q('good-for-tree', 'For which documents is a tree index good?',
      'Long documents with a clear order: reports, laws, contracts, manuals, textbooks.',
      ['Bad for it are many short texts without order, such as chat messages or tweets. There is no table of contents to follow.',
       'If a document has no headings, a model can add them first. This works better, the more order there really is.'],
      vs(['Good', 'Annual report of 300 pages', 'Building law', 'Machine manual'], ['Not good', '2 million chat messages', 'Product reviews', 'Loose notes']),
      ['Which one fits a tree index best?', 'A law with 12 parts and 400 paragraphs', 'One million product reviews from different shops', 'A folder with 9,000 photos', 'It already has a clear order that you can follow.']),
    Q('choose-way', 'How do you choose the way to search?',
      'Look at the questions. Exact words: keywords. Same meaning, other words: vectors. Long ordered documents: tree. Numbers: SQL. Connections: graph.',
      ['Collect 50 real questions and sort them into these groups. The largest group decides what you build first.',
       'Most teams start with keywords and vectors and add SQL. Trees and graphs come later, for special documents.'],
      table(['Question', 'Way'], [['"Error TS-999"', 'keywords'], ['"Screen stays dark"', 'vectors'], ['"What does the contract say about delays?"', 'tree'], ['"Sales in May?"', 'SQL'], ['"Who works with whom?"', 'graph']]),
      ['"How many returns were there in each month?" Which way?', 'SQL', 'Vectors', 'A tree index', 'Counting per month is a job for a database.']),
    Q('mix-ways', 'Can you mix these ways?',
      'Yes, and most good systems do. A first step decides where to search, and each source is searched in the way that suits it.',
      ['A vectorless search can also stand behind a vector search. The vectors choose the right document out of 10,000, and the tree finds the right page in it.',
       'Every way you add must be looked after. Add one only when a group of questions really needs it.'],
      tree(['Question', [['Number?', ['SQL']], ['Code or name?', ['keywords']], ['Something in a long report?', ['choose the report', 'then follow its tree']]]]),
      ['10,000 reports, and each has 200 pages. What works well?', 'Find the report first, then follow its tree', 'Give the model all 10,000 trees at the same time', 'Read all pages for each question', 'Each step makes the rest much smaller.']),
  ],
  medium: [
    Q('bm25-formula', 'Explain the parts of the BM25 formula.',
      'Weight of the word (rare is high) times how often it appears (with a ceiling), corrected by the length of the text.',
      ['Two settings: k1, often 1.2 to 2, says how quickly repeats stop counting. b, mostly 0.75, says how strongly long texts are held back. With b = 0 the length does not matter.',
       'Product names in short titles do not need the length, so a small b fits. For long articles of very different length, the normal value is good. Change them only with test questions.'],
      table(['Part', 'Effect'], [['IDF', 'rare words give more points'], ['k1', 'ceiling for repeated words'], ['b', 'long texts are held back'], ['text length / average', 'how long this text is']]),
      ['You set b to 0. What changes?', 'The length of a text no longer matters', 'Rare words no longer give more points', 'Repeated words are ignored', 'b controls only the correction for length.'],
      `import math

def bm25(freq, length, average, texts, found_in, k1=1.5, b=0.75):
    idf = math.log(1 + (texts - found_in + 0.5) / (found_in + 0.5))
    return idf * freq * (k1 + 1) / (freq + k1 * (1 - b + b * length / average))

for freq, length in [(1, 100), (5, 100), (5, 400)]:
    print(freq, length, round(bm25(freq, length, 100, 1000, 10), 2))`, '1 100 4.56\n5 100 8.76\n5 400 5.77'),
    Q('build-tree', 'How do you build a tree index from a PDF?',
      'Read the headings with their pages, put them in order by level, and let a model write a short summary for each section, from the bottom to the top.',
      ['First look for a real table of contents or bookmarks in the file. If there is none, use font size and numbers such as 2.1.3. Only then ask a model.',
       'Check the result: do the pages have gaps, does each section start where the tree says? Split very long sections, so that the last step never opens 60 pages at once.'],
      steps([['Read', 'headings with page and level', '87 headings'], ['Order', 'levels become parents and children', 'tree'], ['Sum up', 'small sections first, then their parents', 'summaries'], ['Check', 'no gaps, no overlaps', 'ready']]),
      ['Why write the summaries from the bottom to the top?', 'A parent can use the summaries of its children', 'The last pages are the most important ones', 'The model reads pages backwards', 'So the model never has to read the whole document at once.'],
      `headings = [(1, 'Business', 3), (1, 'Finances', 41), (2, 'Profit', 44), (2, 'Debt', 52)]
last_page = 60
for i, (level, title, start) in enumerate(headings):
    end = next((s - 1 for l, _, s in headings[i + 1:] if l <= level), last_page)
    print('  ' * (level - 1) + f'{title} {start}-{end}')`, 'Business 3-40\nFinances 41-60\n  Profit 44-51\n  Debt 52-60'),
    Q('safe-sql', 'A model writes SQL. How do you run it safely?',
      'With a database user that may only read, only on certain tables, with a time limit and a limit on rows.',
      ['Do not rely on a check of the text such as "contains no DELETE". Rights in the database cannot be talked round.',
       'Give users their own rows only, for example with row level security. And show the query together with the result. People who know the data see quickly if the wrong column was used.'],
      flow([['Model', 'writes SQL'], ['Check', 'one SELECT, known tables'], ['Database user', 'may only read, 5 seconds'], ['Result', 'at most 1,000 rows']]),
      ['What is the most reliable protection against DELETE?', 'A user without the right to delete', 'A line in the prompt', 'A search for the word DELETE in the query', 'The database refuses, whatever the model writes.'],
      `import sqlite3
db = sqlite3.connect(':memory:')
db.execute('create table orders(id)')
db.execute('pragma query_only = on')          # this connection may only read
try:
    db.execute('delete from orders')
except sqlite3.Error as e:
    print(e)`, 'attempt to write a readonly database'),
    Q('extract-graph', 'How do you turn texts into a graph?',
      'A model reads each text and writes down facts as triples. Then you join names that mean the same thing, and store the source of each fact.',
      ['The joining is the hard part. "IBM", "I.B.M." and "International Business Machines" must become one point, or the ways break off.',
       'Fix the allowed kinds of things and connections before you start, for example Person, Team, Product, and leads, built, uses. Without this, you get 400 kinds of connections that nobody can search.'],
      flow([['Text', '"Meena’s team built the Pay app"'], ['Triples', 'Meena leads …, … built Pay app'], ['Join names', 'Pay-App = Pay app'], ['Store', 'with the source']]),
      ['"IBM" and "I.B.M." are two points in the graph. What is the result?', 'Facts about it are split', 'The graph becomes faster', 'Each fact is counted twice', 'A question finds only the facts that hang on one of the two.'],
      `import re
def key(name):
    return re.sub(r'[^a-z0-9]', '', name.lower())
names = ['IBM', 'I.B.M.', 'Pay-App', 'Pay app']
print(sorted({key(n) for n in names}))`, "['ibm', 'payapp']"),
    Q('fields', 'Should a word in the title count as much as in the text?',
      'No. Search engines store fields, such as title, headings and text, and you give each one a weight.',
      ['A page called "Refunds" is probably about refunds. A page that says the word once in line 80 is probably not.',
       'Start with small weights, such as title 3, headings 2, text 1, and test with real questions. Weights that are too high bring pages with a good title and no content.'],
      table(['Page', 'Title × 3', 'Text × 1', 'Points'], [['Refunds', '1', '2', '5'], ['Shop news', '0', '4', '4']], [0]),
      ['"refund" is once in the title (weight 3) and twice in the text (weight 1). How many points?', '5', '3', '9', '1 × 3 + 2 × 1.'],
      `weight = {'title': 3, 'text': 1}
pages = {'Refunds': {'title': 1, 'text': 2}, 'Shop news': {'title': 0, 'text': 4}}
print({p: sum(weight[f] * n for f, n in hits.items()) for p, hits in pages.items()})`, "{'Refunds': 5, 'Shop news': 4}"),
  ],
  hard: [
    Q('many-documents', 'A tree works for one report. How do you search 50,000 reports?',
      'In two steps. First choose a few documents with cheap ways: metadata, keywords, or a summary of each document. Then follow the trees of these few.',
      ['Metadata is the best start. "Profit of ACME in 2024" already names the company and the year, and both are in a table. That leaves one report.',
       'If the question names nothing, search the summaries of the documents by keyword or with vectors, and take 5 to 10. Follow the trees at the same time, not one after the other. Measure the first step alone. If the right document is not among the ten, the best tree cannot help.'],
      flow([['50,000 reports', ''], ['Company and year', '1 to 20 left'], ['Read summaries', '3 left'], ['Follow 3 trees', 'at the same time'], ['Answer', 'with report and page']]),
      ['Which mistake can the tree search never repair?', 'The right document was not chosen', 'A summary was a little long', 'Two sections were opened', 'It searches only inside the chosen documents.'],
      `reports = [('ACME', 2023), ('ACME', 2024), ('Bolt', 2024)] * 3
question = {'company': 'ACME', 'year': 2024}
left = {r for r in reports if r == (question['company'], question['year'])}
print(len(set(reports)), '->', len(left))`, '3 -> 1'),
    Q('graphrag', 'What can GraphRAG answer that normal RAG cannot?',
      'Questions about the whole collection, such as "What are the main themes in these 5,000 reports?". No single chunk holds this answer.',
      ['It builds a graph from all texts, finds groups of things that hang together, and writes a summary for each group in advance. A question about the whole is answered from these summaries.',
       'The price is the preparation. A model has to read every text and write facts, which can cost far more than embeddings. Changes are also harder, because a new text can move the groups. Use it if questions about the whole are really asked. Otherwise a plain search is enough.'],
      steps([['Read', 'things and connections from each text', 'graph'], ['Group', 'parts with many connections', '40 groups'], ['Sum up', 'one summary for each group', '40 texts'], ['Answer', 'from the summaries', 'themes of the whole']]),
      ['Which question needs GraphRAG most?', '"What do most complaints have in common?"', '"What is the phone number of the office?"', '"When does the contract with Bolt end?"', 'The answer is spread over all the texts.']),
    Q('compare-ways', 'How do you prove that vectorless is better than vectors for your data?',
      'With the same questions, the same model for the answer, and three numbers: right answers, time, and cost for each question.',
      ['Take 100 real questions with the page that holds the answer. Sort them into kinds: exact word, other words, numbers, several steps. The average hides that each way wins in a different kind.',
       'Be careful with tests by the makers of a tool. They choose the documents and the questions. A tree is strong for financial reports and has nothing to offer for chat messages. And compare with a good vector system, with keyword search and a reranker, and not with the simplest one.'],
      table(['Kind of question', 'Vectors + keywords', 'Tree'], [['Exact word', '94%', '90%'], ['Other words', '88%', '81%'], ['Section of a long report', '71%', '92%'], ['Time', '0.6 s', '6 s']], [2], 'Example values. Your data decides.'),
      ['A tool shows 98% in its own test. What do you do?', 'Test it with your own questions', 'Take it, 98% is enough', 'Refuse it, the number must be false', 'The number may be true, but only for their documents and questions.'],
      `results = {'exact': (94, 90), 'section': (71, 92)}
share = {'exact': 0.7, 'section': 0.3}              # what your users really ask
print([round(sum(results[k][i] * share[k] for k in share), 1) for i in (0, 1)])`, '[87.1, 90.6]'),
    Q('agent-limits', 'An agent searches again and again and does not come to an end. How do you control it?',
      'Give it a budget for searches and tokens, show it what it has already tried, and define when enough is enough.',
      ['Typical loops: the same words in another order, or opening one page after the other because "the answer could be there". A list of former searches in the prompt stops the first. A limit stops the second.',
       'Stop with an honest result: "I looked in A, B and C and did not find it." This is more useful than a guess. In most cases, three to five searches are enough, so look closely at all requests that need more. Often a summary or a synonym is missing there.'],
      loop([['Search', 'budget: 5'], ['Judge', 'does it answer the question?'], ['Note', 'tried words and pages'], ['Go on or stop', 'answer, or "not found"']]),
      ['The agent repeats a search in other words. What helps most?', 'A list of what was already tried', 'A larger number of results', 'A higher temperature', 'It then sees that this way is already closed.'],
      `tried, budget = set(), 4
for words in ['leave part-time', 'part-time leave', 'holiday part-time', 'leave part-time']:
    key = frozenset(words.split())
    if key in tried:
        print('skip:', words)
        continue
    tried.add(key)
print(len(tried), 'searches, budget', budget)`, 'skip: part-time leave\nskip: leave part-time\n2 searches, budget 4'),
    Q('router', 'How do you send each question to the right search?',
      'With a router. Simple rules decide clear cases, a small model decides the rest, and unclear questions go to two searches at once.',
      ['Rules are free and exact: a pattern such as TS-999 goes to keywords, "how many" to SQL. Only what is left needs a model. Give it the sources with a sentence each, and let it answer with a fixed list of names.',
       'Measure the router alone, with the right source marked for each test question. If it is wrong in 10% of the cases, no later step can bring more than 90%. If it is unsure, ask two sources. That costs a little more and saves many wrong answers.'],
      tree(['Question', [['Rule: has a code', ['keywords']], ['Rule: how many, total', ['SQL']], ['Small model decides', ['tree of the handbook', 'live API']], ['Unsure', ['two sources at once']]]]),
      ['The router is right in 90% of the cases. How good can the whole system be, if each question goes to one source?', 'At most 90%', 'At most 99%', 'Always 100%', 'In the other 10% it looks in the wrong place.'],
      `import re
def route(question):
    if re.search(r'\\b[A-Z]{2}-\\d+\\b', question): return 'keywords'
    if re.search(r'how many|total|average', question.lower()): return 'sql'
    return 'ask a small model'
for q in ['What is TS-999?', 'How many returns in May?', 'May I bring my dog?']:
    print(route(q))`, 'keywords\nsql\nask a small model'),
  ],
};
