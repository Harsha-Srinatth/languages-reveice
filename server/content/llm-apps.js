import { Q, flow, loop, vs, table, bars, layers, tree, steps, cells, plot } from './kit.js';

export default {
  id: 'llm-apps', name: 'Building with LLMs', field: 'AI and data', lang: 'python',
  blurb: 'Call language models from your own programs: requests, prompts, cost, speed, and errors.',
  startNote: 'You need basic Python. Most examples use a small stand-in for the model, so you can run them without an account.',
  resources: [
    ['read', 'Prompt Engineering Guide', 'DAIR.AI', 'https://www.promptingguide.ai/', 'Ways to write prompts, with examples'],
    ['docs', 'Claude API docs', 'Anthropic', 'https://platform.claude.com/docs/en/home', 'Requests, streaming, caching and fixed output'],
    ['docs', 'OpenAI API docs', 'OpenAI', 'https://developers.openai.com/api/docs', 'The same ideas at another provider'],
    ['course', 'LLM Course', 'Hugging Face', 'https://huggingface.co/learn/llm-course/chapter1/1', 'Free course on models and how to use them'],
  ],
  easy: [
    Q('what-is-llm-app', 'What is an app built on a language model?',
      'A normal program that sends text to a language model and does something useful with the answer.',
      ['The model is only one part. The program around it brings the data, checks the answer, and shows it.',
       'You do not train anything. You rent a finished model and pay for each request.'],
      flow([['User', 'types a question'], ['Your program', 'adds data and rules'], ['Model', 'writes text'], ['Your program', 'checks and shows it']]),
      ['Which part do you write yourself?', 'The program around the model', 'The training of the model', 'The text of every answer', 'The model comes finished. Your work is everything around it.']),
    Q('request-parts', 'What is in a request to a model?',
      'Three things at least: which model, the messages, and how long the answer may be.',
      ['You send it over the internet as JSON. The answer comes back as JSON too, with the text, the reason why it ended, and the number of tokens.',
       'The names of the fields differ a little from provider to provider. The idea is the same.'],
      table(['Field', 'Example'], [['model', 'the name of the model'], ['messages', '[{role: user, content: "Hi"}]'], ['max_tokens', '500']]),
      ['Which field holds the question of the user?', 'messages', 'model', 'max_tokens', 'Everything that is said is in the list of messages.'],
      `import json
request = {
    'model': 'small-model',
    'max_tokens': 500,
    'messages': [{'role': 'user', 'content': 'What is a token?'}],
}
print(json.dumps(request)[:43])`, '{"model": "small-model", "max_tokens": 500,'),
    Q('stateless', 'Does the model remember your last message?',
      'No. Each request starts from zero. To have a conversation, you send all earlier messages again every time.',
      ['It looks like memory, but your program does the remembering.',
       'This is why long chats get slower and more expensive: the text that you send grows with every turn.'],
      steps([['Request 1', '"I am Asha."', 'Hello Asha!'], ['Request 2, alone', '"What is my name?"', 'I do not know.'], ['Request 2, with history', '"I am Asha." … "What is my name?"', 'Asha.']]),
      ['The bot forgets the name after one message. What is wrong?', 'The program does not send the history', 'The model needs to be trained again first', 'The name is too short for the model', 'The model knows only what is in the request.'],
      `def model(messages):                       # a stand-in for a real model
    for m in messages:
        if m['content'].startswith('I am '):
            return m['content'][5:]
    return 'I do not know'

history = [{'role': 'user', 'content': 'I am Asha'}]
question = {'role': 'user', 'content': 'What is my name?'}
print(model([question]), '|', model(history + [question]))`, 'I do not know | Asha'),
    Q('roles', 'What are the roles system, user and assistant?',
      'System: your rules for the model. User: what the person says. Assistant: what the model said before.',
      ['The system text sets the job, tone and limits. The user normally does not see it, but do not treat it as a secret.',
       'In the history, user and assistant take turns, like in a play.'],
      table(['Role', 'Example'], [['system', '"You help with orders. Answer in two sentences."'], ['user', '"Where is my order?"'], ['assistant', '"It arrives on Monday."']]),
      ['Where do you write "Answer in two sentences"?', 'In the system text', 'In an assistant message', 'In the name of the model', 'It is a rule for all the answers.']),
    Q('count-tokens', 'What is a token, and how many are in a text?',
      'A token is a piece of text, often a word or part of a word. In English, 100 tokens are about 75 words.',
      ['You pay per token, and the limits are counted in tokens. So it is good to have a feeling for them.',
       'Other languages and code often need more tokens for the same content. For exact numbers, use the counting function of the provider.'],
      cells([['text', ['Un', 'believ', 'able', '!', ' I', ' like', ' it']]], 'About one token per short word, more for long ones.'),
      ['A page has 300 English words. About how many tokens is that?', '400', '300', '75', '300 divided by 0.75.'],
      `def estimate(words):
    return round(words / 0.75)
print(estimate(300), estimate(1500))`, '400 2000'),
    Q('price', 'How is the price of a request calculated?',
      'Tokens you send times the input price, plus tokens the model writes times the output price. Output costs more, often about five times.',
      ['Prices are given per million tokens. One request costs little, but a million requests do not.',
       'So the cheapest change is often to ask for shorter answers.'],
      bars([['input, 2,000 tokens', 0.4], ['output, 400 tokens', 0.4]], ' cents', 'Example prices: $2 and $10 per million tokens.'),
      ['Which tokens are normally the most expensive?', 'The ones that the model writes', 'The ones that you send to it', 'Both cost the same', 'Writing needs one step of the model for each token.'],
      `def cost(sent, written, price_in=2, price_out=10):     # dollars per million tokens
    return (sent * price_in + written * price_out) / 1_000_000
print(f'\${cost(2000, 400):.4f} each, \${cost(2000, 400) * 100_000:.0f} for 100,000 requests')`, '$0.0080 each, $800 for 100,000 requests'),
    Q('stop-reason', 'The answer ends in the middle of a sentence. Why?',
      'It probably reached the limit for its length. The response says why it stopped. Always look at this field.',
      ['The model does not plan for your limit. It is simply cut off when the limit is reached.',
       'Other reasons: it was finished, it wants to use a tool, or it refused. Each needs a different reaction from your program.'],
      table(['Why it stopped', 'What you do'], [['finished', 'use the answer'], ['length limit', 'raise the limit or ask for less'], ['wants a tool', 'run the tool'], ['refused', 'tell the user kindly']]),
      ['You ask for JSON, and the end is missing. What do you check first?', 'Why the answer stopped', 'The spelling in the prompt', 'The speed of the internet', 'At the length limit, the last bracket is simply missing.'],
      `answer = {'text': '{"items": ["tea", "mi', 'stop_reason': 'max_tokens'}
if answer['stop_reason'] == 'max_tokens':
    print('cut off, do not read it as JSON')`, 'cut off, do not read it as JSON'),
    Q('streaming', 'What is streaming?',
      'The answer arrives piece by piece while the model is still writing. The user sees the first words quickly.',
      ['The whole answer is not finished any earlier. But two seconds until the first word feel much better than fifteen seconds of nothing.',
       'For work in the background, you do not need it.'],
      steps([['0.6 s', 'Your', ''], ['0.7 s', 'Your order', ''], ['0.9 s', 'Your order is on', ''], ['1.2 s', 'Your order is on its way.', 'finished']]),
      ['What does streaming improve?', 'The wait until the first words', 'The price of the whole answer', 'The truth of the answer', 'The total time stays about the same.'],
      `def model():
    yield from ['Your ', 'order ', 'is on ', 'its way.']

text = ''
for piece in model():
    text += piece
    print(piece, end='', flush=True)
print(f' ({len(text)} characters)')`, 'Your order is on its way. (25 characters)'),
    Q('prompt-template', 'What is a prompt template?',
      'A prompt with gaps. The program fills in the data for each request, and the rest stays the same.',
      ['Keep templates in their own files or in one place, with a version. Then you can see what changed when answers get worse.',
       'Put clear marks around the data, so that the model can tell the data from your instructions.'],
      flow([['Template', '"Sum up this review: {review}"'], ['Data', '"Tea is good, box was broken"'], ['Prompt', 'ready to send']]),
      ['Why put marks such as <review> around the data?', 'It separates data from instructions', 'It makes the request a little cheaper', 'The internet connection needs it', 'The model sees where the foreign text begins and ends.'],
      `TEMPLATE = 'Sum up the review in {n} words.\\n<review>\\n{review}\\n</review>'
print(TEMPLATE.format(n=5, review='Tea is good, box was broken.'))`, 'Sum up the review in 5 words.\n<review>\nTea is good, box was broken.\n</review>'),
    Q('few-shot', 'What are few-shot examples?',
      'Two to five finished examples in the prompt. The model sees the pattern and continues in the same way.',
      ['Examples often explain better than rules, above all for tone, format and difficult cases.',
       'Choose different ones, also a hard one. If all examples have the same answer, the model leans towards this answer.'],
      table(['Message', 'Group'], [['"Where is my parcel?"', 'delivery'], ['"I was charged twice"', 'payment'], ['"The cup is broken"', 'returns'], ['"When will it arrive?"', '?']], [3], 'Three examples, then the new case.'),
      ['All five examples have the answer "delivery". What can happen?', 'The model says "delivery" too often', 'The model refuses to answer at all', 'The answer becomes much longer', 'It copies the pattern that it sees.'],
      `examples = [('Where is my parcel?', 'delivery'), ('I was charged twice', 'payment')]
prompt = '\\n'.join(f'Message: {m}\\nGroup: {g}' for m, g in examples)
print(prompt + '\\nMessage: When will it arrive?\\nGroup:')`, 'Message: Where is my parcel?\nGroup: delivery\nMessage: I was charged twice\nGroup: payment\nMessage: When will it arrive?\nGroup:'),
    Q('ask-for-fields', 'Your program needs fields, not a nice text. What do you do?',
      'Describe the fields as a schema and send it along. Most providers can then make sure that the answer fits the schema.',
      ['A schema names each field, its type and the allowed values. This is much safer than "please answer in JSON".',
       'The schema checks the form, not the truth. A wrong total can still be a perfect number.'],
      vs(['Text', '"The total is about 40 dollars, I think."', 'Hard to read for a program'], ['Fields', '{"total": 40, "currency": "USD"}', 'Ready to use']),
      ['The answer fits the schema. What can still be wrong?', 'The values', 'The names of the fields', 'The types of the fields', 'Only the form is guaranteed.'],
      `import json
schema = {'total': float, 'currency': str}
answer = json.loads('{"total": 40.0, "currency": "USD"}')
print(all(isinstance(answer.get(k), t) for k, t in schema.items()))`, 'True'),
    Q('key-on-server', 'Where does the key for the model belong?',
      'On your server, in an environment variable. Never in the web page or the phone app, because everyone can read it there.',
      ['With your key, strangers can use the model, and you pay the bill.',
       'So the page calls your server, and your server calls the model. There you can also check who is asking and how often.'],
      flow([['Web page', 'no key'], ['Your server', 'has the key, checks the user'], ['Model', '']]),
      ['A key was in a public web page for an hour. What do you do?', 'Make a new key, turn the old one off', 'Hide the key better in the page code', 'Wait and look at the next bill', 'Someone may have copied it already.'],
      `import os
os.environ['MODEL_KEY'] = 'demo'            # normally set outside the program
key = os.environ.get('MODEL_KEY')
print('key found' if key else 'key is missing')`, 'key found'),
    Q('error-codes', 'Which errors can a model service give you?',
      '400: your request is wrong. 401: the key is wrong. 429: too many requests. 500 and above: the service has a problem.',
      ['Repeating helps only with 429 and with 500 and above. A wrong request stays wrong, no matter how often you send it.',
       'Show the user a calm sentence and write the details into the log.'],
      table(['Code', 'Meaning', 'Try again?'], [['400', 'bad request', 'no'], ['401', 'wrong key', 'no'], ['429', 'too fast', 'yes, after a wait'], ['500, 503, 529', 'service has a problem', 'yes, after a wait']], [2, 3]),
      ['Which error goes away if you wait and try again?', '429', '400', '401', 'It only means that you were too fast.'],
      `def try_again(code):
    return code == 429 or code >= 500
print([code for code in (400, 401, 429, 500, 529) if try_again(code)])`, '[429, 500, 529]'),
    Q('retry-wait', 'How do you try again without making it worse?',
      'Wait a little, then longer each time: 1, 2, 4 seconds. Add a small random part, and stop after a few tries.',
      ['If all programs come back at the same moment, the service is overloaded again. The random part spreads them.',
       'If the response says how long to wait, follow it. Many SDKs do all this for you, so check before you build it.'],
      bars([['try 1', 1], ['try 2', 2], ['try 3', 4], ['try 4', 8]], ' s', 'Wait before each new try.'),
      ['Why add a random part to the wait?', 'So that not everyone returns at once', 'So that the waiting time becomes shorter', 'So that the request becomes cheaper', 'A thousand programs would otherwise come back in the same second.'],
      `def call_with_retry(call, tries=4):
    for i in range(tries):
        try:
            return call()
        except TimeoutError:
            print('wait', 2 ** i, 's')       # a real program sleeps here
    return 'please try later'

answers = iter([TimeoutError(), TimeoutError(), 'done'])
def call():
    a = next(answers)
    if isinstance(a, Exception):
        raise a
    return a
print(call_with_retry(call))`, 'wait 1 s\nwait 2 s\ndone'),
    Q('timeouts', 'What happens if the model takes very long?',
      'Without a time limit, your program waits and waits, and so does the user. Set a limit, and plan what comes then.',
      ['Long answers need longer limits. With streaming, better limit the time between two pieces.',
       'After the limit: try once more, take a faster model, or say honestly that it did not work.'],
      flow([['Send', ''], ['Wait at most 30 s', ''], ['Nothing?', 'one more try'], ['Still nothing?', 'tell the user']]),
      ['With streaming, which limit makes the most sense?', 'The time without any new piece', 'The time of the whole answer', 'The number of words so far', 'As long as pieces arrive, it is working.'],
      `import asyncio
async def slow_model():
    await asyncio.sleep(5)
    return 'answer'

async def ask():
    try:
        return await asyncio.wait_for(slow_model(), timeout=0.05)
    except TimeoutError:
        return 'This takes too long. Please try again.'
print(asyncio.run(ask()))`, 'This takes too long. Please try again.'),
    Q('which-model', 'Large or small model: how do you choose?',
      'Start with a strong model until the task works. Then test whether a smaller one is good enough. It is cheaper and faster.',
      ['Sorting and short extracts often work with a small model. Hard thinking and long code need a large one.',
       'Decide with your own examples, and not with a ranking from the internet.'],
      table(['Task', 'Often enough'], [['Sort mails into groups', 'small'], ['Pull out a date', 'small'], ['Answer questions about a contract', 'medium or large'], ['Repair a hard bug', 'large']]),
      ['A small model gets 98 of 100 of your examples right, a large one 99. It costs ten times more. Which one for sorting mails?', 'The small one', 'The large one', 'Both together for every mail', 'One more hit in 100 is rarely worth ten times the price.']),
    Q('different-answers', 'The same question gives different answers. Is that a bug?',
      'No. The model picks each token from several likely ones. So the words can change from call to call.',
      ['You can ask for less chance with some models (temperature 0). Even then, small differences can remain.',
       'So do not test for the exact text. Test whether the important facts are in it.'],
      tree(['"The order …"', 'next token', [['arrives (50%)', ''], ['is (30%)', ''], ['will (15%)', ''], ['other (5%)', '']]]),
      ['How do you test an answer that is worded differently each time?', 'Check whether the facts are in it', 'Compare it letter by letter with the old one', 'Do not test it at all', 'The wording may change. The facts may not.'],
      `answers = ['It arrives on Monday.', 'Your order comes Monday.', 'It arrives on Tuesday.']
print(['Monday' in a for a in answers])`, '[True, True, False]'),
    Q('prompt-cache', 'What is prompt caching?',
      'The service keeps the work for the beginning of your prompt. If the next request starts in exactly the same way, this part is much cheaper and faster.',
      ['Good for long rules, documents or examples that are the same each time. Reading from the cache often costs about a tenth of the normal price.',
       'The start must be the same to the letter. Even a clock time in the first line breaks it.'],
      layers([['Rules and documents', 'same each time: from the cache'], ['History', 'grows at the end'], ['New question', 'always new']]),
      ['Which line at the top of the prompt destroys the cache?', '"It is 10:42:07 now."', '"You help with orders."', '"Answer in two sentences."', 'It is different in each request, so nothing after it can be reused.'],
      `def same_start(a, b):
    n = 0
    while n < min(len(a), len(b)) and a[n] == b[n]:
        n += 1
    return n
rules = 'You help with orders. ' * 50
print(same_start(rules + 'Q1', rules + 'Q2'), same_start('10:41 ' + rules, '10:42 ' + rules))`, '1101 4'),
    Q('batch', 'What is a batch request?',
      'You hand in many requests at once and get the answers later, within hours. It often costs half as much.',
      ['It suits work where nobody is waiting: tagging a million products, or summing up yesterday’s calls.',
       'The results may come back in another order. So give each request its own id.'],
      vs(['Normal request', 'Answer in seconds', 'Full price'], ['Batch', 'Answer within hours', 'Often half the price']),
      ['Which job fits a batch?', 'Tag 50,000 old reviews tonight', 'Answer a customer in the chat', 'Suggest the next word while typing', 'Nobody waits in front of the screen.'],
      `requests = {'r1': 'good tea', 'r2': 'broken cup'}
results = [('r2', 'negative'), ('r1', 'positive')]        # another order than sent
print({requests[i]: answer for i, answer in results})`, "{'broken cup': 'negative', 'good tea': 'positive'}"),
    Q('images', 'Can you send a picture to a model?',
      'Yes, many models read pictures and PDF files. You send them in the same message as your question.',
      ['Good for receipts, screenshots and diagrams. Small print and counting many things are weak points.',
       'A picture also costs tokens, and a large one costs more. So make it no larger than needed to read it.'],
      flow([['Photo of a receipt', ''], ['+ "What is the total?"', ''], ['Model', ''], ['"18.50"', 'check it']]),
      ['Which task is risky with a picture?', 'Counting 200 screws in a box', 'Saying what is on a screenshot', 'Reading a large headline', 'Models often miscount when there are many things.']),
    Q('thinking', 'What does it mean when a model "thinks" first?',
      'It writes steps for itself before the answer. This makes hard tasks better, but it takes longer and costs tokens.',
      ['Good for maths, code and planning. Not needed for "Which group does this mail belong to?".',
       'You can often set how much it should think. Start low, and raise it if your tests show that it helps.'],
      vs(['Answer at once', 'Fast and cheap', 'Good for easy tasks'], ['Think first', 'Slower, more tokens', 'Good for hard tasks']),
      ['For which task is thinking a waste?', 'Sorting mails into three groups', 'Finding a bug in a long program', 'Planning a trip with many rules', 'The easy decision does not get better.']),
    Q('latency', 'Why is my app slow, and what helps?',
      'Two parts count: the time until the first token, and the time for each further token. Long answers are the most common reason.',
      ['Shorter answers help at once. After that: a smaller model, streaming, caching, and doing independent calls at the same time.',
       'Measure first. Sometimes it is not the model that is slow but your own search before it.'],
      bars([['Search', 0.4], ['First token', 0.8], ['600 more tokens', 7.5]], ' s'),
      ['8.7 s in total, of which 7.5 s for writing. What helps most?', 'A shorter answer', 'A faster search', 'A shorter question', 'Most of the time goes into writing.'],
      `def seconds(tokens, first=0.8, per_second=80):
    return first + tokens / per_second
print(f'{seconds(600):.1f} s, {seconds(150):.1f} s')`, '8.3 s, 2.7 s'),
    Q('long-history', 'The chat gets longer and longer. What do you do with the history?',
      'Keep the last messages in full, and replace the older ones with a short summary. Rules always stay.',
      ['Then the price stays the same per message, and the text still fits into the model.',
       'A summary loses details. So keep important facts, such as an order number, in their own list.'],
      layers([['Rules', 'always'], ['Facts', 'order 1023, name Asha'], ['Summary', 'of the old messages'], ['Last 6 messages', 'in full']]),
      ['What should never fall out of the history?', 'The rules in the system text', 'The greeting at the beginning', 'The oldest question of the user', 'Without them, the bot behaves differently.'],
      `history = [f'message {i}' for i in range(1, 11)]
keep = 3
short = [f'summary of {len(history) - keep} messages'] + history[-keep:]
print(short)`, "['summary of 7 messages', 'message 8', 'message 9', 'message 10']"),
    Q('chain', 'When do you split one prompt into several?',
      'When the task has clear steps, for example: pull out the facts, check them, write the mail. Each step gets its own short prompt.',
      ['You can test each step alone and see where it goes wrong. Between the steps, normal code can check.',
       'It costs more calls and time. So do not split what works in one.'],
      flow([['Pull out facts', 'model'], ['Check numbers', 'code'], ['Write the mail', 'model']]),
      ['What is the greatest gain of small steps?', 'You see which step goes wrong', 'You need fewer model calls in total', 'You need no tests any more', 'With one large prompt, you only see that the end is bad.'],
      `facts = lambda mail: {'order': 1023, 'days_late': 4}          # stands for a model call
write = lambda f: f"Sorry, order {f['order']} is {f['days_late']} days late."
data = facts('My order 1023 should have come on Monday …')
assert data['days_late'] >= 0
print(write(data))`, 'Sorry, order 1023 is 4 days late.'),
    Q('when-not', 'When should you not use a language model?',
      'When a simple rule gives the right answer every time. Adding numbers, sorting, checking an email address: code is faster, cheaper and always the same.',
      ['Good for models: free text, many ways of saying the same thing, writing.',
       'Often the best is a mix: the model understands the text, and the code calculates.'],
      table(['Task', 'Better with'], [['Add up an invoice', 'code'], ['Is this mail angry?', 'model'], ['Is the date valid?', 'code'], ['Sum up a long talk', 'model']]),
      ['A customer asks for the total of five items. Who should add?', 'Code, with the numbers', 'The model, in its head', 'The customer', 'Code adds right every time.'],
      `items = [19.99, 5.5, 12.0, 3.25, 7.0]
print(f'{sum(items):.2f}')`, '47.74'),
  ],
  medium: [
    Q('router', 'What is a router between models?',
      'A quick decision at the start: easy requests go to a small model, hard ones to a large one. This saves money without making hard answers worse.',
      ['The decision can come from rules, from a small classifier, or from the small model itself: if its answer fails a check, the large one gets a try.',
       'Measure the mistakes of the router too. If hard requests land at the small model, users see bad answers, and your bill looks wonderful.'],
      flow([['Request', ''], ['Router', 'easy or hard?'], ['Small model', '80% of requests'], ['Large model', '20% of requests']]),
      ['What must you check besides the money saved?', 'Hard requests at the small model', 'The number of models in the list', 'The colour of the answer box', 'Wrongly sorted requests get worse answers.'],
      `def ask(question, small, large, good):
    answer = small(question)
    return ('small', answer) if good(answer) else ('large', large(question))

small = lambda q: '' if 'contract' in q else 'Monday'
large = lambda q: 'Clause 7 applies.'
print(ask('When does it arrive?', small, large, bool), ask('Is this contract valid?', small, large, bool))`, "('small', 'Monday') ('large', 'Clause 7 applies.')"),
    Q('cache-order', 'How do you arrange a prompt so that caching works well?',
      'From "never changes" to "always changes": tools, rules, documents, history, and the new question last.',
      ['A cache works from the start up to the first difference. Everything behind that is calculated again at full price.',
       'Typical mistakes: a date in the first line, tools in a different order each time, or JSON with keys that change their order. Writing to the cache can cost a little more than normal, so it pays off only when the start is used again soon.'],
      layers([['Tools', 'same for all'], ['Rules', 'same for all'], ['Documents', 'same for this user'], ['History', 'only grows at the end'], ['Question and date', 'new each time']]),
      ['You need today’s date in the prompt. Where do you put it?', 'Near the end, by the question', 'In the first line of the rules', 'Before the list of tools', 'Then everything in front of it stays the same.'],
      `import json
a, b = {'name': 'find', 'id': 1}, {'id': 1, 'name': 'find'}       # same tool, other order
print(json.dumps(a) == json.dumps(b), json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True))`, 'False True'),
    Q('parallel-calls', 'You have 500 texts to process. How do you do it fast without errors?',
      'Send several at the same time, but only a fixed number, such as 10. All 500 at once would hit the limit of the service.',
      ['Use an asynchronous client and a counter that lets only 10 through (a semaphore). Keep the finished results, so that one error does not mean starting again.',
       'Two limits count at the service: requests per minute and tokens per minute. With long texts, you reach the second one first.'],
      bars([['one by one', 1000], ['10 at a time', 100], ['50 at a time', 20]], ' s', '500 calls of 2 seconds each.'),
      ['One of the 500 calls fails. What should happen to the other results?', 'They are kept', 'They are all done again', 'They are thrown away', 'Save each result as soon as it arrives.'],
      `import asyncio
running = most = 0
async def call(n, gate):
    global running, most
    async with gate:
        running += 1; most = max(most, running)
        await asyncio.sleep(0.001)
        running -= 1
        return n * 2

async def main():
    gate = asyncio.Semaphore(10)
    return await asyncio.gather(*(call(n, gate) for n in range(100)))
results = asyncio.run(main())
print(len(results), 'results, at most', most, 'at the same time')`, '100 results, at most 10 at the same time'),
    Q('similar-cache', 'Can you reuse an answer if the new question is only similar?',
      'Yes, by comparing the meaning of the questions. But "similar" is not "the same", and a wrong hit gives a wrong answer very quickly.',
      ['"How do I cancel my order?" and "How do I cancel my account?" look alike to a computer. The answers are different.',
       'So use it only for general questions, with a strict limit, never across users for personal data, and with an end date. Often it is enough to reuse exactly the same questions.'],
      table(['Question', 'Similarity', 'Same answer?'], [['How can I cancel my order?', '0.97', 'yes'], ['How do I cancel my account?', '0.93', 'no'], ['When do you open?', '0.21', 'no']], [1], 'Compared with "How do I cancel my order?"'),
      ['Which question must never be answered from a shared cache?', '"What is my balance?"', '"When do you open on Sundays?"', '"How do I return a product?"', 'The answer belongs to one person only.'],
      `import re
cache = {}
key = lambda q: ' '.join(re.findall(r'\\w+', q.lower()))
def ask(q):
    k = key(q)
    if k in cache:
        return 'cache: ' + cache[k]
    cache[k] = 'at 9'                    # stands for a model call
    return 'model: ' + cache[k]
print(ask('When do you open?'), '|', ask('when do you open'))`, 'model: at 9 | cache: at 9'),
    Q('token-budget', 'Rules, documents, history and question do not fit. What do you leave out?',
      'Give each part a budget. Rules and question always go in. Then the best documents, then the newest messages, until the space is full.',
      ['Reserve the space for the answer first. This is forgotten most often, and then the answer is cut off.',
       'More text is not automatically better. Unimportant text distracts the model and costs money. So stay well below the limit.'],
      bars([['Answer (reserved)', 1000], ['Rules', 800], ['Question', 200], ['Documents', 4000], ['History', 2000]], ' tokens', 'A budget of 8,000 tokens.'),
      ['Which part do you reserve first?', 'The space for the answer', 'The oldest messages of the chat', 'All the documents', 'Without space, the answer ends in the middle.'],
      `def fit(parts, space):
    chosen = []
    for name, tokens in parts:                  # the most important first
        if tokens <= space:
            chosen.append(name)
            space -= tokens
    return chosen, space
parts = [('rules', 800), ('question', 200), ('doc 1', 2500), ('doc 2', 3000), ('doc 3', 1200)]
print(fit(parts, 6000 - 1000))`, "(['rules', 'question', 'doc 1', 'doc 3'], 300)"),
  ],
  hard: [
    Q('long-document', 'A document has 900 pages, and you need one summary. How do you do it?',
      'Split it into parts, sum up each part at the same time, and then sum up the summaries. This is called map and reduce.',
      ['The danger: what one part does not find important is lost for ever. So tell each step what the end result is for, and let it keep numbers, names and page numbers.',
       'Connections between far parts are also lost: "page 12 says A, page 700 says not A". For these, a second way fits better: go through the parts in order and carry a growing list of notes. This is slower, because nothing runs at the same time. If the whole document fits into a model with a large window, compare that as well. And if you need answers to questions and not a summary, search is the better tool.'],
      tree(['Summary', '', [['Summary A', 'chapters 1–3', [['Part 1', ''], ['Part 2', '']]], ['Summary B', 'chapters 4–6', [['Part 3', ''], ['Part 4', '']]]]]),
      ['What is easily lost with map and reduce?', 'Links between far parts', 'The first page of the book', 'The title of the book', 'No single step ever sees both parts together.'],
      `import math
def calls(parts, group=10):
    total = parts                     # one summary for each part
    while parts > 1:
        parts = math.ceil(parts / group)
        total += parts
    return total
print(calls(180), 'calls for 180 parts')`, '201 calls for 180 parts'),
    Q('provider-down', 'The model service is down for 20 minutes. How does your app survive?',
      'Notice it quickly, stop sending for a while, and switch to a second model. If there is none, do less but stay honest.',
      ['A counter watches the errors. After five in a row it "opens": for 30 seconds, nothing is sent, and the second way is used at once. Then one request tests whether the service is back. This is called a circuit breaker. Without it, every user waits for the full time limit.',
       'The second model must be tested in advance with your own examples. Prompts do not work equally well everywhere, and fields and limits differ. A fallback that nobody has ever tried is only a hope. Turn it on for 1% of the requests all the time, then you know that it works.'],
      loop([['Closed', 'all goes through'], ['Open', 'after 5 errors: use plan B'], ['Test', 'one request after 30 s'], ['Closed again', 'if it worked']]),
      ['Why stop sending for a while after five errors?', 'Users get plan B without waiting', 'The service will repair itself faster', 'The provider pays the money back', 'Otherwise each request waits until the time limit first.'],
      `class Breaker:
    def __init__(self, limit=3):
        self.errors, self.limit = 0, limit
    def ask(self, main, backup):
        if self.errors >= self.limit:
            return 'backup at once'
        try:
            return main()
        except ConnectionError:
            self.errors += 1
            return backup()

def down(): raise ConnectionError
b = Breaker()
print([b.ask(down, lambda: 'backup after waiting') for _ in range(5)])`, "['backup after waiting', 'backup after waiting', 'backup after waiting', 'backup at once', 'backup at once']"),
    Q('repair-answer', 'One in fifty answers breaks your program. How do you make this reliable?',
      'Check every answer in code. If it fails, send the exact error back once. If it fails again, put it aside for a person, and never guess.',
      ['Separate three kinds of errors: cut off (raise the limit), wrong form (use a schema at the provider), and wrong sense (your own rules, for example "the end is after the start").',
       'If 2% fail and one repair works in 90% of these cases, only 0.2% are left. But look at them, because they are not spread by chance. Often one kind of document causes almost all of them. Then change the prompt, and not the number of tries. And write down the repair rate over time. If it climbs from 2% to 6%, something has changed, even though no user has noticed yet.'],
      flow([['Answer', ''], ['Check', '98% fine'], ['Send the error back', '1 try'], ['Check again', '0.2% left'], ['Person', '']]),
      ['What do you send with the second try?', 'The answer and the exact error', 'The same prompt with no change', 'Only the words "try harder"', 'The model can then repair exactly this spot.'],
      `import json
def check(text):
    try:
        d = json.loads(text)
    except ValueError:
        return 'not valid JSON'
    return None if d.get('end', '') >= d.get('start', '') else 'end is before start'

answers = iter(['{"start": "2026-05-09", "end": "2026-05-01"}', '{"start": "2026-05-01", "end": "2026-05-09"}'])
def ask(tries=2):
    note = None
    for _ in range(tries):
        text = next(answers)            # a real call would send the note along
        note = check(text)
        if note is None:
            return json.loads(text)['end']
        print('sent back:', note)
    return 'to a person'
print(ask())`, 'sent back: end is before start\n2026-05-09'),
    Q('history-cost', 'Why does a chat of 40 messages cost far more than 40 single questions?',
      'Because every request carries the whole history. The tokens you send grow with each turn, so the total grows with the square of the length.',
      ['If each turn adds 500 tokens, turn 40 sends 20,000. All turns together send 410,000, and not 20,000. Twice as long means about four times the price.',
       'Three things help. Caching makes the old part cheap, as long as you only add at the end. Summing up cuts it, but it changes the start and so empties the cache once. That is why you sum up rarely and then a lot, and not a little every turn. And large tool results should be shortened before they get into the history, because you pay for them again in each later turn.'],
      plot('turn', 'tokens sent so far (thousands)', [['whole history', [0.5, 27.5, 105, 232.5, 410]], ['each question alone', [0.5, 5, 10, 15, 20]]], 'Points at turns 1, 10, 20, 30 and 40.'),
      ['Each turn adds 500 tokens. You double the length of the chat. What happens to the tokens sent in total?', 'About four times as many', 'Twice as many', 'They stay the same', 'More turns, and each of them is longer.'],
      `def sent(turns, each=500):
    return sum(each * t for t in range(1, turns + 1))
print(sent(20), sent(40), round(sent(40) / sent(20), 1))`, '105000 410000 3.9'),
    Q('slow-few', 'Most answers take 2 seconds, but some take 15. What do you do about these few?',
      'Look at the slowest 5% and not at the average. Then find the cause: long answers, retries, or a busy service. For the rest, set a limit and send a second request.',
      ['An average hides the problem. "95% are faster than 4 seconds" (the p95 value) says more. If one page makes 5 calls, and each is slow in 5% of the cases, then 23% of the pages are slow.',
       'Against chance slowness, a second request helps: if there is no first token after 3 seconds, send it again and take whichever comes first. That costs few extra requests, because only the slow ones get a twin. Never do this for calls that change something. And check the length first, because an answer with 2,000 tokens is slow for a good reason, and a twin only doubles the bill.'],
      bars([['average', 2.7], ['half are below', 2], ['95% are below', 6], ['99% are below', 15]], ' s'),
      ['A page makes 5 calls. Each is slow in 5% of the cases. How often is the page slow?', 'About 23%', 'About 5%', 'About 1%', '1 - 0.95 to the power 5. One slow call is enough.'],
      `import asyncio
async def model(delay, name):
    await asyncio.sleep(delay)
    return name

async def with_twin(first, second, wait=0.03):
    a = asyncio.create_task(first)
    done, _ = await asyncio.wait({a}, timeout=wait)
    if done:
        second.close()
        return a.result()
    b = asyncio.create_task(second)
    done, rest = await asyncio.wait({a, b}, return_when=asyncio.FIRST_COMPLETED)
    for task in rest:
        task.cancel()
    return done.pop().result()

print(asyncio.run(with_twin(model(0.5, 'first'), model(0.01, 'twin'))))`, 'twin'),
  ],
};
