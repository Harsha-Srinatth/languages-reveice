import { Q, flow, vs, table, bars, cells, layers, tree, steps } from './kit.js';

export default {
  id: 'rag', name: 'RAG', field: 'AI and data', lang: 'python',
  blurb: 'Let a language model answer from your own documents, using vector search.',
  startNote: 'Basic Python helps. Every AI term is explained when it first appears.',
  resources: [
    ['read', 'Contextual retrieval', 'Anthropic', 'https://www.anthropic.com/research/contextual-retrieval', 'Clear explanation of RAG and how to improve the search, with measured results'],
    ['docs', 'pgvector', 'pgvector', 'https://github.com/pgvector/pgvector', 'Vector search inside Postgres. A good first vector database'],
    ['read', 'What is a vector database?', 'Pinecone', 'https://www.pinecone.io/learn/vector-database/', 'How the search works inside, with pictures'],
    ['docs', 'Ragas', 'Ragas', 'https://docs.ragas.io/', 'Ready-made scores for testing a RAG system'],
  ],
  easy: [
    Q('what-is-rag', 'What is RAG?',
      'RAG means retrieval-augmented generation. The program first finds the right texts, then gives them to the language model, and the model answers from them.',
      ['Think of an exam with the book open. The model does not have to remember the fact. It only has to read the right page.',
       'The name has three parts. Retrieval is the search, augmented means the found text is added to the prompt, and generation is writing the answer.'],
      flow([['Question', '"How many leave days?"'], ['Search', 'find the leave policy'], ['Prompt', 'question + policy'], ['Answer', '"24 days a year"']]),
      ['What does the R in RAG do?', 'Finds the texts that can answer the question', 'Trains the model again on your documents', 'Checks the spelling of the final answer', 'R stands for retrieval, which is the search step.']),
    Q('why-rag', 'Why not simply ask the language model?',
      'It does not know your private documents, and its knowledge ends at a certain date. It may also guess and sound sure.',
      ['A company handbook, yesterday’s prices or a customer’s contract were never in its training.',
       'With RAG you can also show the source, so the user can check the answer.'],
      vs(['Model alone', 'Knowledge ends at a date', 'Does not know your files', 'No source to check'], ['Model with RAG', 'Reads current documents', 'Knows your files', 'Can show the source']),
      ['Which question needs RAG most?', '"What does our contract with Acme say about delays?"', '"What is the capital of France, and where is it?"', '"Can you write a short poem about the rain?"', 'Only your own documents hold that answer.']),
    Q('two-phases', 'What are the two phases of a RAG system?',
      'Indexing prepares the documents once. Answering runs for every question.',
      ['Indexing: load the files, cut them into pieces, turn each piece into numbers, and store them.',
       'Answering: turn the question into numbers, find the nearest pieces, build the prompt, and ask the model.'],
      tree(['RAG', [['Indexing, before any question', ['load', 'cut into chunks', 'embed', 'store']], ['Answering, for each question', ['embed the question', 'search', 'build the prompt', 'ask the model']]]]),
      ['When are the documents turned into numbers?', 'Before any question arrives', 'Each time a user asks something', 'After the answer is written', 'This is done once for each document, and again only when it changes.']),
    Q('embedding', 'What is an embedding?',
      'A list of numbers that stands for the meaning of a text. Texts with a similar meaning get similar numbers.',
      ['A special model, called an embedding model, makes it. Real embeddings have hundreds or thousands of numbers.',
       '"Cheap flights" and "low-cost air tickets" share no word, but their embeddings lie close together.'],
      table(['Text', 'Numbers (shortened)'], [['cheap flights', '0.81, 0.12, 0.40'], ['low-cost air tickets', '0.79, 0.15, 0.38'], ['banana bread', '0.05, 0.92, 0.11']], [0, 1], 'The first two lie close together.'),
      ['Two texts have almost the same embedding. What does that mean?', 'Their meaning is similar', 'They have the same length', 'They use exactly the same words', 'The numbers describe meaning, not letters.']),
    Q('similarity', 'How does a program measure that two embeddings are close?',
      'Mostly with cosine similarity. It compares the direction of the two lists. 1 means the same direction, and 0 means nothing in common.',
      ['Multiply the numbers pair by pair and add them up. Then divide by the length of both lists.',
       'The exact value differs from model to model. So compare values with each other, and do not trust a fixed limit such as 0.8.'],
      bars([['cheap flights ↔ air tickets', 0.98], ['cheap flights ↔ hotel', 0.55], ['cheap flights ↔ banana bread', 0.21]], '', 'Example values.'),
      ['Cosine similarity is 1. What does that say?', 'Both lists point the same way', 'The texts have one word in common', 'One text is the start of the other', 'It is the highest possible value.'],
      `import math

def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (math.hypot(*a) * math.hypot(*b))

flight, ticket, bread = [0.9, 0.1], [0.8, 0.2], [0.1, 0.9]
print(round(cosine(flight, ticket), 2), round(cosine(flight, bread), 2))`, '0.99 0.22'),
    Q('top-k', 'What does "top k" mean in the search?',
      'The k pieces that are closest to the question. With k = 5, the five best pieces go to the model.',
      ['The search always returns k results, even if none of them is useful. Nearest does not mean relevant.',
       'Common values lie between 3 and 20.'],
      cells([['score', ['0.82', '0.79', '0.74', '0.51', '0.48'], [0, 1, 2]], ['piece', ['B', 'E', 'A', 'D', 'C'], [0, 1, 2]]], 'With k = 3, the pieces B, E and A go to the model.'),
      ['The documents say nothing about the question. What does a top 5 search return?', 'Five pieces that do not help', 'An empty list, because nothing fits', 'An error message that nothing fits', 'It always gives the nearest ones, even if they are far away.'],
      `scores = {'A': 0.74, 'B': 0.82, 'C': 0.48, 'D': 0.51, 'E': 0.79}
k = 3
print(sorted(scores, key=scores.get, reverse=True)[:k])`, "['B', 'E', 'A']"),
    Q('vector-db', 'What is a vector database?',
      'A database that stores embeddings and quickly finds the ones nearest to a given embedding.',
      ['With each embedding it also stores the text and extra facts, such as the file name and date.',
       'Known names are Pinecone, Qdrant, Weaviate, Milvus and Chroma. Postgres can do it too, with the pgvector extension. For a few thousand pieces, a simple list in memory is fast enough.'],
      table(['id', 'Embedding', 'Text', 'File'], [['1', '0.81, 0.12, …', 'Employees get 24 days …', 'leave.pdf'], ['2', '0.05, 0.92, …', 'Lunch is from 12 to 2 …', 'office.pdf']]),
      ['What can a vector database do that a normal table cannot do quickly?', 'Find the most similar entries', 'Store text next to a number', 'Delete a row by its id', 'It is built for the search by similarity.']),
    Q('load-clean', 'Why is reading the documents often the hardest part?',
      'Real files are messy. A PDF can have columns, tables, headers on every page, or only scanned pictures. If the text is broken, the search is broken too.',
      ['Look at the text that comes out, not at the PDF. Two columns are often mixed line by line.',
       'Remove repeated headers and page numbers. Scanned pages need OCR, which reads text from pictures.'],
      vs(['What the file shows', 'Two neat columns', 'A table of prices', 'A scanned letter'], ['What a simple reader gives', 'Lines of both columns mixed', 'Numbers without their names', 'Nothing at all']),
      ['A scanned contract gives an empty text. What is missing?', 'OCR', 'A larger k', 'A better prompt', 'The page is a picture, so something has to read the letters first.']),
    Q('chunk', 'What is a chunk, and why cut documents into chunks?',
      'A chunk is a small piece of a document. Small pieces can be found exactly, and they fit into the prompt.',
      ['One embedding for a book of 300 pages would mix all its topics into one point. It would match everything a little and nothing well.',
       'You also pay for each word you send. Three good paragraphs are cheaper and clearer than the whole book.'],
      flow([['Document', '40 pages'], ['Cut', '120 chunks'], ['Embed', '120 embeddings'], ['Find', 'only the 4 that fit']]),
      ['Why not make one embedding for a whole book?', 'It mixes too many topics', 'Books contain too few words', 'Embeddings work only for questions', 'A clear topic gives a clear embedding.']),
    Q('chunk-size', 'How long should a chunk be?',
      'Often 200 to 500 tokens, about one to three paragraphs. A chunk should answer a question on its own.',
      ['Too short, and it loses its meaning: "This does not apply to them." Too long, and the one good sentence disappears between others.',
       'There is no size that is always right. Try two or three with real questions and measure.'],
      vs(['Too short', '"It is 24 days."', 'What is 24 days?'], ['Good', '"Annual leave: full-time employees get 24 days a year."', 'Clear without the rest']),
      ['A chunk says only "It rises by 5% after that." What is wrong?', 'It cannot be understood alone', 'It has a number in it', 'It is too long for the model', 'Nobody can tell what rises, or after what.']),
    Q('chunk-where', 'Where should you cut a document?',
      'At its natural borders: headings, paragraphs, list items. Cut by a fixed number of characters only if there is nothing better.',
      ['A common way is to try large borders first. Split at headings. If a part is still too long, split at paragraphs, and then at sentences.',
       'Keep a table in one piece, and keep the heading together with its text.'],
      tree(['Handbook', [['Leave', ['Annual leave', 'Sick leave']], ['Travel', ['Booking', 'Costs']]]], 'Each part at the end becomes one chunk.'),
      ['What is the best place to cut a manual?', 'At its headings', 'After every 500 letters', 'In the middle of each page', 'The author has already split it by topic.'],
      `text = """# Annual leave
You get 24 days a year.
# Sick leave
Call before 9 o'clock."""

chunks = ['# ' + part.strip() for part in text.split('# ') if part.strip()]
print(len(chunks))
print(chunks[1])`, "2\n# Sick leave\nCall before 9 o'clock."),
    Q('overlap', 'What is chunk overlap?',
      'The end of one chunk is repeated at the start of the next. So a thought at the border stays complete in at least one of them.',
      ['10 to 20% is common. With chunks of 400 tokens, that is about 40 to 80.',
       'More overlap means more chunks, more cost, and the same sentence several times in the results. If you cut at headings, you need little or none.'],
      cells([['chunk 1', ['s1', 's2', 's3', '', ''], [2]], ['chunk 2', ['', '', 's3', 's4', 's5'], [2]]], 'Sentence 3 is in both.'),
      ['What is a cost of a large overlap?', 'More chunks to store and search', 'Sentences get lost at the borders', 'The model can no longer cite', 'The same text is stored several times.'],
      `sentences = ['s1', 's2', 's3', 's4', 's5']
size, overlap = 3, 1
step = size - overlap
print([sentences[i:i + size] for i in range(0, len(sentences) - overlap, step)])`, "[['s1', 's2', 's3'], ['s3', 's4', 's5']]"),
    Q('metadata', 'What is metadata, and why store it with each chunk?',
      'Facts about the chunk: file, page, date, department, language. You use them to filter the search and to show the source.',
      ['"What is the travel policy for 2026?" The search alone may return the policy of 2023, because the text is almost the same. A filter on the year solves this.',
       'Collect it when you load the file. Adding it later means doing the whole indexing again.'],
      table(['Text', 'File', 'Page', 'Year'], [['Hotels up to 90 euros', 'travel.pdf', '4', '2023'], ['Hotels up to 120 euros', 'travel.pdf', '5', '2026']], [1], 'Same topic, different year. Only the filter can tell which one is right.'),
      ['The search returns last year’s price list. What helps?', 'A filter on the date', 'A larger language model', 'Shorter questions', 'Both lists have almost the same text, so similarity cannot decide.'],
      `chunks = [{'text': 'up to 90 euros', 'year': 2023}, {'text': 'up to 120 euros', 'year': 2026}]
print([c['text'] for c in chunks if c['year'] == 2026])`, "['up to 120 euros']"),
    Q('build-prompt', 'What does the prompt of a RAG system look like?',
      'Instructions, then the found chunks with a number for each, then the question.',
      ['Say clearly: answer only from these texts, name the number of the text, and say so if the answer is not there.',
       'Mark where each text begins and ends. Then the model does not confuse the documents with your instructions.'],
      layers([['Instructions', 'use only the texts, name the source'], ['Text 1', 'leave.pdf, page 2'], ['Text 2', 'handbook.pdf, page 9'], ['Question', '"How many leave days do I get?"']]),
      ['Why give each text in the prompt a number?', 'So the answer can name its source', 'So the model reads them faster', 'So that they are sorted by age', 'The answer can then say "24 days [1]".'],
      `chunks = ['Full-time: 24 days a year.', 'Part-time: 12 days a year.']
texts = '\\n'.join(f'[{i}] {c}' for i, c in enumerate(chunks, 1))
prompt = f"""Answer only from the texts and name the number.
If the answer is not there, say so.

{texts}

Question: How many leave days are there for part-time?"""
print(prompt.splitlines()[4])`, '[2] Part-time: 12 days a year.'),
    Q('citations', 'Why should a RAG answer show its sources?',
      'So people can check it. A wrong answer with a link is found quickly. A wrong answer without one is believed.',
      ['Give the file and page, best as a link that opens at the right place.',
       'The model can also name a wrong source. So let your code check that the named chunk was really in the prompt.'],
      flow([['Answer', '"24 days a year [1]"'], ['Source 1', 'leave.pdf, page 2'], ['User', 'opens it and checks']]),
      ['The answer names source [7], but only 4 texts were sent. What should your code do?', 'Reject the answer or ask again', 'Show it, the model knows best', 'Remove the texts from the database', 'The source is made up, so the answer cannot be trusted.'],
      `import re
answer = 'You get 24 days [1], and unused days expire [7].'
sent = 4
named = [int(n) for n in re.findall(r'\\[(\\d+)\\]', answer)]
print([n for n in named if not 1 <= n <= sent])`, '[7]'),
    Q('no-answer', 'What should happen when the documents hold no answer?',
      'The system should say "I did not find this in the documents" and, if possible, name a person to ask.',
      ['Without this rule the model fills the gap with a guess that sounds good. This is the most dangerous mistake of a RAG system.',
       'Test it with questions that have no answer on purpose. About one in five test questions should be of this kind.'],
      vs(['Bad', '"Parental leave is usually 12 weeks."', 'a guess'], ['Good', '"The handbook does not mention parental leave. Please ask HR."', 'honest and useful']),
      ['How do you test this?', 'Ask questions the documents cannot answer', 'Ask the same question ten times', 'Remove the instructions from the prompt', 'The right result is that the system says it does not know.']),
    Q('same-model', 'Why must questions and documents use the same embedding model?',
      'Each model has its own number space. Numbers from two models cannot be compared, just like metres and kilos.',
      ['If you change the model, you have to embed all documents again.',
       'Store the name of the model with the data. Then nobody mixes them by accident.'],
      vs(['Same model', 'Question → model A', 'Documents → model A', 'Scores make sense'], ['Two models', 'Question → model B', 'Documents → model A', 'Scores are random']),
      ['You switch to a better embedding model. What must you do?', 'Embed all documents again', 'Only embed new questions with it', 'Raise k until it works again', 'Old and new numbers do not belong to the same space.']),
    Q('rag-or-finetune', 'RAG or fine-tuning: which one adds knowledge?',
      'RAG. Fine-tuning changes how the model behaves, such as its style or format. It is a poor way to teach facts.',
      ['Facts change. In RAG you replace a document, and the next answer is right. After fine-tuning you would have to train again.',
       'RAG also shows the source and can respect who may see what. Both can be used together.'],
      vs(['RAG', 'New facts at once', 'Shows the source', 'Search needed for each question'], ['Fine-tuning', 'Fixed style or format', 'No source', 'Training needed for each change']),
      ['Prices change every week. What do you use?', 'RAG', 'Fine-tuning', 'Neither, a model cannot do this', 'You update the price list, and the model stays as it is.']),
    Q('rag-or-long', 'Models can read hundreds of pages at once. Do you still need RAG?',
      'For a small set of documents, no: put them all into the prompt. For many documents, or many questions, yes.',
      ['Anthropic gives a simple rule: below about 200,000 tokens, or 500 pages, try the whole text with prompt caching first.',
       'Above that, sending everything each time is slow and expensive, and models can miss a detail in the middle of a long text.'],
      table(['Situation', 'Good start'], [['One contract of 30 pages', 'everything in the prompt'], ['20,000 support articles', 'RAG'], ['Documents that differ for each user', 'RAG with filters']]),
      ['You have one manual of 60 pages. What do you try first?', 'Put the whole manual into the prompt', 'Set up a vector database with three servers', 'Fine-tune a model on the manual', 'It fits, and there is no search that can fail.']),
    Q('vector-weak', 'Where does vector search fail?',
      'With exact things: product codes, names, numbers and the word "not". It finds what sounds similar, not what is the same.',
      ['Someone searches for error TS-999. Vector search returns texts about errors in general, maybe even TS-998.',
       'So many systems also run a keyword search, and merge both lists. This is called hybrid search.'],
      table(['Question', 'Better search'], [['"My screen stays dark"', 'vector: other words, same meaning'], ['"Error TS-999"', 'keyword: exact text'], ['"Invoice 2026-0417"', 'keyword: exact text']]),
      ['Which question will vector search handle badly?', '"Part number 88-A-120"', '"How do I return something I bought?"', '"My order never arrived, what now?"', 'A code has no meaning that could be similar to another text.']),
    Q('keep-fresh', 'A document changes. What has to happen in the index?',
      'Delete the old chunks of this file and add the new ones. Otherwise the old and the new version are both found.',
      ['Store a hash, which is a short fingerprint of the text, for each file. If it is the same as last time, there is nothing to do.',
       'Do not forget deleted files. If they stay in the index, the system still quotes them.'],
      flow([['File changed', 'new hash'], ['Delete', 'all chunks of this file'], ['Add', 'the new chunks'], ['Search', 'finds only the new version']]),
      ['You add new chunks but keep the old ones. What happens?', 'Answers mix old and new rules', 'The database refuses to work', 'The new version always comes first', 'Both versions are similar to the question.'],
      `import hashlib
stamp = lambda text: hashlib.sha256(text.encode()).hexdigest()[:8]
known = {'leave.txt': stamp('24 days'), 'lunch.txt': stamp('12 to 2')}
now = {'leave.txt': '26 days', 'lunch.txt': '12 to 2'}
print([f for f, text in now.items() if stamp(text) != known.get(f)])`, "['leave.txt']"),
    Q('follow-up', 'A user asks: "And for part-time?" Why does the search find nothing useful?',
      'The question alone has no topic. First let a model rewrite it as a full question, using the conversation. Then search.',
      ['"And for part-time?" becomes "How many leave days do part-time employees get?".',
       'A small, cheap model is enough for this. Search with the new question, but keep showing the user their own words.'],
      steps([['User', '"How many leave days are there?"', '24 days'], ['User', '"And for part-time?"', 'no topic to search for'], ['Rewrite', '"How many leave days do part-time employees get?"', 'now it can be searched'], ['Search', 'finds the part-time rule', '12 days']]),
      ['What do you search with after "And in winter?"', 'A full question made from the chat', 'The words "and in winter" as they are', 'The last answer of the model', 'The search does not know the conversation.']),
    Q('garbage-in', 'Why do the documents matter more than the model?',
      'The model can only repeat what it is given. If three files name three different prices, no model can know the right one.',
      ['Before you build anything, ask who owns each document and which one counts.',
       'Leave out drafts, old versions and copies. A small clean set beats a large messy one.'],
      bars([['all 12,000 files', 61], ['3,000 checked files', 84]], '%', 'Example: right answers with the same model.'),
      ['Two policies contradict each other. Who has to solve this?', 'The owner of the documents', 'The language model', 'The vector database', 'It is a question about the company, not about technology.']),
    Q('where-fails', 'A RAG answer is wrong. Where do you look first?',
      'At the chunks that were found. If the answer is not in them, the search is the problem. If it is there, the prompt or the model is.',
      ['This one look tells you which half to repair. Many teams change the prompt for days, although the text was never found.',
       'So store the question, the found chunks and the answer for every request.'],
      tree(['Is the answer in the found chunks?', [['No', ['Is it in the documents at all?', 'Cut, search or filter is wrong']], ['Yes', ['Prompt unclear?', 'Too many chunks?', 'Model too weak?']]]]),
      ['The right text was in the prompt, but the answer is still wrong. What do you NOT need to change?', 'The search', 'The prompt', 'The model', 'The search did its job.']),
    Q('rag-tools', 'Do you need LangChain or LlamaIndex to build RAG?',
      'No. A simple RAG system is about 50 lines: cut, embed, search, prompt. These libraries save time when you need many file types or ready-made parts.',
      ['Build a small one yourself first. Then you know what the library does when something goes wrong.',
       'Interviewers often ask you to explain the steps without a library.'],
      vs(['By hand', 'You see every step', 'Few dependencies', 'You write the file readers'], ['Library', 'Readers for many file types', 'Quick first version', 'Harder to see inside']),
      ['Why build one by hand first?', 'You understand each step', 'Libraries cannot use vector databases', 'It is the only way to use Python', 'That makes later problems much easier to find.']),
  ],
  medium: [
    Q('small-to-big', 'Small chunks are found better, but large chunks answer better. How do you get both?',
      'Search with small chunks, and send the larger part around them to the model. This is called parent-child or small-to-big retrieval.',
      ['Cut each section into sentences or short pieces, and embed those. Each one remembers its section.',
       'If three small hits belong to the same section, send the section only once. This also removes doubles from the prompt.'],
      flow([['Search', 'small pieces of 100 tokens'], ['Hit', 'piece 12, from section 3'], ['Send', 'all of section 3']]),
      ['Three hits come from the same section. What do you send?', 'The section, once', 'The section, three times', 'Only the three small pieces', 'Repeating the same text costs money and helps nobody.'],
      `parent = {'a1': 'Leave', 'a2': 'Leave', 'b1': 'Travel', 'a3': 'Leave'}
hits = ['a2', 'b1', 'a3']                       # best first
print(list(dict.fromkeys(parent[h] for h in hits)))`, "['Leave', 'Travel']"),
    Q('contextual', 'What is contextual retrieval?',
      'Before a chunk is embedded, a model adds one or two sentences that say where it comes from. Then the chunk makes sense alone.',
      ['"Revenue grew by 3% over the previous quarter" could be any company. With "From the report of ACME, second quarter 2023" in front, it can be found.',
       'Anthropic measured 35% fewer failed searches with this, 49% together with keyword search, and 67% with a reranker as well. You pay once for each chunk, and prompt caching keeps that cheap.'],
      bars([['plain embeddings', 5.7], ['+ context', 3.7], ['+ keyword search', 2.9], ['+ reranker', 1.9]], '% of searches fail', 'Anthropic, 2024: how often the right chunk is missing from the first 20.'),
      ['When is the extra sentence written?', 'Once, while indexing', 'For each question', 'After the answer', 'So it adds no waiting time for the user.'],
      `chunk = 'Revenue grew by 3% over the previous quarter.'
context = 'ACME, report for Q2 2023.'          # written by a small model
question = {'acme', '2023'}

words = lambda text: set(text.lower().replace(',', '').replace('.', '').split())
print(len(question & words(chunk)), len(question & words(context + ' ' + chunk)))`, '0 2'),
    Q('query-change', 'Users ask badly. How can you improve the question before the search?',
      'Rewrite it, split it into parts, or search with several versions and merge the results.',
      ['Splitting helps with "Which is cheaper, plan A or plan B?". No text compares them, so search for each plan alone.',
       'HyDE is another trick. The model writes an invented answer, and you search with that, because an answer looks more like a document than a question does. Each trick adds a call to a model, so measure if it is worth the time.'],
      table(['Trick', 'Good for'], [['Rewrite', 'follow-up questions, typing errors'], ['Split', 'questions with several parts'], ['Several versions', 'short or unclear questions'], ['HyDE', 'when questions and texts use different words']]),
      ['"Did sales grow more in Pune or in Delhi?" Which trick fits?', 'Split into two searches', 'A higher temperature', 'A smaller k', 'The numbers for the two cities stand in different places.']),
    Q('filter-order', 'Should you filter before or after the vector search?',
      'Before or during it. If you filter afterwards, there may be nothing left from the top k.',
      ['Example: only 2% of the chunks belong to this customer. Of the best 10 overall, probably none is theirs, and the user sees "nothing found".',
       'Good vector databases filter while they search. Test this with a small customer, because a narrow filter can make an approximate search miss results.'],
      vs(['Filter after', 'Top 10 of all customers', 'Then remove others', 'Often empty'], ['Filter first', 'Only this customer’s chunks', 'Then the top 10', 'Always full']),
      ['1 of 100 chunks belongs to the customer. You take the top 20 and then filter. What do you expect?', 'Often nothing at all', 'Exactly 20 chunks', 'About 10 chunks', 'On average only 0.2 of the 20 chunks belong to them.'],
      `chunks = [('B', .9), ('B', .8), ('A', .7), ('B', .6), ('A', .5)]    # customer, score
after = [c for c in chunks[:2] if c[0] == 'A']
first = [c for c in chunks if c[0] == 'A'][:2]
print(after, first)`, "[] [('A', 0.7), ('A', 0.5)]"),
    Q('index-types', 'Which index types do vector databases offer?',
      'Flat compares with everything and is exact. IVF searches only the nearest groups. HNSW walks through a graph. PQ makes the vectors smaller.',
      ['Up to some 100,000 vectors, flat is often fast enough, and it never misses anything. Above that, HNSW is the usual choice. It is fast and accurate, but it needs a lot of memory.',
       'IVF needs less memory, but it has to be trained on your data first. PQ can be combined with both. It loses some accuracy, so fetch more results and compare those again with the full vectors.'],
      table(['Index', 'Speed', 'Memory', 'Misses results?'], [['Flat', 'slow with many', 'normal', 'never'], ['IVF', 'fast', 'normal', 'sometimes'], ['HNSW', 'very fast', 'high', 'seldom'], ['IVF + PQ', 'fast', 'very low', 'more often']]),
      ['You have 20,000 vectors. Which index is a good start?', 'Flat', 'IVF with PQ', 'HNSW on five servers', 'It is exact, simple and quick enough at this size.']),
  ],
  hard: [
    Q('retrieval-metrics', 'Which numbers tell you how good the search is?',
      'Recall@k: is the right chunk among the first k? MRR: how far up is the first right one? nDCG: are the better ones above the weaker ones?',
      ['Recall@k matters most for RAG. What is not found cannot be used. Precision matters less, because the model can ignore some noise.',
       'MRR is the average of 1 / place. First place gives 1, second 0.5, not found 0. Use it when only the first result counts. nDCG fits when there are several useful chunks of different value. You need 50 to 200 questions with the right chunk marked by hand.'],
      table(['Question', 'Place of the right chunk', 'Found in top 3?', '1 / place'], [['q1', '1', 'yes', '1'], ['q2', '4', 'no', '0.25'], ['q3', '2', 'yes', '0.5']]),
      ['The right chunk is always at place 3. What are recall@5 and MRR?', '1 and 0.33', '0.6 and 1', '0.33 and 0.33', 'It is always in the first five, and 1 / 3 is 0.33.'],
      `places = [1, 4, 2]
recall_at_3 = sum(p <= 3 for p in places) / len(places)
mrr = sum(1 / p for p in places) / len(places)
print(round(recall_at_3, 2), round(mrr, 2))`, '0.67 0.58'),
    Q('access', 'Employees may see different documents. How do you prevent leaks in RAG?',
      'Store the allowed groups with each chunk, and filter in the search by the groups of the logged-in user. The model must never see a text that the user may not see.',
      ['"Do not talk about salaries" in the prompt is not protection. If the text is in the prompt, someone will get it out.',
       'Take the groups from the login, never from the chat. When rights change in the source system, they must change in the index too, so sync them often or ask the source again before you send the text. Watch your caches as well: an answer stored for a manager must not be shown to a trainee.'],
      flow([['Login', 'user is in "sales"'], ['Search', 'filter: groups contain "sales"'], ['Prompt', 'only allowed texts'], ['Answer', 'nothing to leak']]),
      ['Where does the check belong?', 'In the search, before the prompt', 'In the instructions to the model', 'In the browser, when showing the answer', 'What the model never sees, it cannot tell.'],
      `chunks = [('Salary bands 2026', {'hr'}), ('Price list', {'sales', 'hr'}), ('Lunch menu', {'all'})]
user_groups = {'sales', 'all'}
print([text for text, allowed in chunks if allowed & user_groups])`, "['Price list', 'Lunch menu']"),
    Q('corrective', 'What is corrective or agentic RAG?',
      'The system checks the found texts before it answers. If they are not good enough, it searches again with other words or in another place.',
      ['Simple RAG goes one way: search, answer. Here a model or a rule judges the results: useful, unclear, or useless. After that it answers, asks again, or gives up honestly.',
       'It helps with questions that need several steps, such as "Who leads the team that built product X?". Set a limit of two or three rounds. Each one costs time, and most questions do not need it. So send easy questions the short way.'],
      steps([['Search', '"product X team lead"', '0 useful texts'], ['Check', 'not good enough', 'try again'], ['Search', '"product X built by"', 'Team Falcon'], ['Search', '"Team Falcon lead"', 'Meena Rao'], ['Answer', 'Meena Rao, with both sources', 'done']]),
      ['Why limit the number of rounds?', 'Time and cost grow with each one', 'The database forgets old searches', 'The model allows only two', 'After three tries without a result, "not found" is the better answer.']),
    Q('tables-pictures', 'The answers are in tables, charts and scanned pages. What do you do?',
      'Keep the structure. Turn tables into Markdown or rows with their column names, and let a vision model describe charts, or embed the page as a picture.',
      ['A table as plain text loses its meaning: "120 95 88". Each row should carry its headings: "Region North, first quarter, sales 120".',
       'Embed a short summary of the table for the search, but send the full table to the model. For sums over many rows, do not use RAG at all. Load the table into a database and let the model write SQL, because models are bad at adding up long columns.'],
      vs(['Table as plain text', '120 95 88', 'Nobody knows what it means'], ['Row with headings', 'North, Q1: 120', 'Can be found and read']),
      ['"What is the total of all 4,000 invoices?" What fits?', 'SQL on a table', 'Top 20 chunks', 'A larger chunk size', 'A search returns a few pieces, not all rows.'],
      `head, rows = ['Region', 'Q1', 'Q2'], [['North', 120, 95], ['South', 88, 101]]
for row in rows:
    print(', '.join(f'{h}: {v}' for h, v in zip(head, row)))`, 'Region: North, Q1: 120, Q2: 95\nRegion: South, Q1: 88, Q2: 101'),
    Q('model-swap', 'You must change the embedding model for 50 million chunks, while people use the system. How?',
      'Build a second index next to the old one, fill it in the background, compare both, and then switch. Never mix them in one index.',
      ['While it fills, write every new or changed document to both. Otherwise the new index is already old when it is ready.',
       'Test the new one with your marked questions first. A model with better scores in a public table can be worse for your texts. Then send 5% of the users to it, watch, and go up. Keep the old index for a week, so that you can go back with one setting. Plan the cost: 50 million chunks of 400 tokens are 20 billion tokens.'],
      steps([['Build', 'New index next to the old one', 'users: old'], ['Fill', 'Old documents in the background, new ones to both', 'users: old'], ['Compare', 'Same questions, both indexes', 'users: old'], ['Switch', '5%, then all', 'users: new'], ['Clean up', 'Delete the old one after a week', 'done']]),
      ['Why write new documents to both indexes during the change?', 'So the new one is complete at the switch', 'So the old one becomes faster', 'So users can choose between them', 'Otherwise everything since the start would be missing.'],
      `chunks, tokens, price = 50_000_000, 400, 0.02      # price per million tokens
print(f'{chunks * tokens / 1e9:.0f} billion tokens, {chunks * tokens / 1e6 * price:.0f} dollars')`, '20 billion tokens, 400 dollars'),
  ],
};
