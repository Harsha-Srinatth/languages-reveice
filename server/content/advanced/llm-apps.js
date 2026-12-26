import { Q, flow, table, vs, layers, steps, bars, loop } from '../kit.js';

export default [
  Q('mail-sorter', 'Interview task: 100,000 customer mails arrive each day. Design a system that sorts them and drafts answers.',
    'Ask about the goal and the numbers first. Then: a queue, a cheap step that sorts everything, a better model only for drafts, and people who send.',
    ['Start with questions: which groups exist today, who works with them, how fast must it be, what does a wrong group cost? Then calculate. 100,000 mails a day are about 1.2 per second, but at nine in the morning it may be ten times as many. So a queue takes the mails, and workers take from it at the speed that the service allows.',
      'Sorting is a small task with a fixed list of groups, plus "unsure". The unsure ones go to people, and so do the ones about law, health or threats to leave. Drafts are only written for groups where the answer is in the help pages, with the source next to it. A person sends. After some weeks, the numbers show for which groups this step can go.',
      'Say how you know that it works: 500 mails sorted by hand, checked at every change, and each day a small sample. Also plan for the same mail arriving twice (use its id), for private data in the logs, and for a day when the model service is down. Then the mails wait in the queue, and nothing is lost.'],
    flow([['Mail', ''], ['Queue', 'nothing is lost'], ['Sort', 'small model + "unsure"'], ['Draft', 'only for known groups'], ['Person', 'checks and sends']]),
    ['Why do you need a queue in front of the model?', 'To take the rush in the morning', 'To make the answers of the model better', 'To save the cost of the model', 'The mails wait there until there is space, and none is lost.'],
    `mails = 100_000
def per_day(tokens_in, tokens_out, price_in, price_out, share=1.0):
    return mails * share * (tokens_in * price_in + tokens_out * price_out) / 1_000_000

sort = per_day(600, 10, 0.5, 2.5)                 # small model, all mails
draft = per_day(3000, 250, 3, 15, share=0.4)      # larger model, 40% of them
print(f'sort \${sort:.0f}, draft \${draft:.0f} a day')`, 'sort $32, draft $510 a day'),
  Q('cut-the-bill', 'Your model bill is $40,000 a month. The boss wants a quarter of it, with the same quality. How do you go about it?',
    'First see where the money goes. Then in this order: remove waste, cache, use smaller models where tests allow it, and move work that can wait into batches.',
    ['Without numbers per feature, you guess. Write for every call: feature, model, tokens in and out, from the cache or not. Often one or two features make up most of the bill, and often it is something silly: a whole document in every request, or a retry loop that never ends.',
      'Then the free gains. Shorter answers, no unused tools in the prompt, only three good documents and not ten. Put the fixed part first, so that the cache works. After that come the changes with a risk: a smaller model for easy features, a router. These need a test set, or you save money and lose users.',
      'Name the order in the interview and why: first what does not touch the answers, last what does. Change one thing at a time, and look at the quality after each step. And set a limit per user and an alarm, or the bill will be back in three months.'],
    bars([['today', 40], ['shorter prompts and answers', 28], ['cache', 17], ['small model for sorting', 11], ['batches at night', 9.5]], ' thousand $', 'An example of the way down.'),
    ['Which step do you take first?', 'Measure the cost of each feature', 'Change to the smallest model at once', 'Shorten all of the answers', 'You must know what is expensive before you change it.'],
    `calls = [('chat', 0.004, 900_000), ('sorting', 0.012, 2_500_000), ('report', 0.90, 4_000), ('search', 0.0004, 7_000_000)]
bill = {name: each * n for name, each, n in calls}
total = sum(bill.values())
for name, money in sorted(bill.items(), key=lambda x: -x[1]):
    print(f'{name:8} {money:8,.0f} {money / total:4.0%}')`, 'sorting    30,000  75%\nchat        3,600   9%\nreport      3,600   9%\nsearch      2,800   7%'),
  Q('new-model', 'A new model comes out, and the old one will be turned off in 60 days. How do you change over safely?',
    'Test the new one with your own cases, adapt the prompts, let it run beside the old one, then move the users in small steps with a way back.',
    ['First read what changes: names of fields, limits, prices, how it counts tokens. Then run your test set with the unchanged prompt. It will be better in some places and worse in others. Look at the cases that were right before and are wrong now. The average hides them.',
      'Prompts carry the scars of old models. "You must ALWAYS…" was written for a weakness that the new one may not have. So first remove, and only then add. Check length and tone too, because users notice these first.',
      'Then the shadow run: real requests also go to the new model, but only the old answer is shown. Compare quality, cost and time. After that 1%, 10%, 50%, 100%, each step with a stop rule set in advance. Keep the model name in the settings and not in the code, so that the way back takes a minute. And do not start on day 55.'],
    steps([['Day 1–10', 'test set, adapt prompts', 'find what got worse'], ['Day 11–20', 'shadow run', 'compare without risk'], ['Day 21–35', '1%, 10%, 50%', 'stop rule for each step'], ['Day 36–45', '100%', 'old one still ready'], ['Day 60', 'old one is off', '']]),
    ['The new model has a better average. What do you still look at?', 'Cases that were right before and now fail', 'The number of its parameters', 'What other companies say about it', 'Users remember what worked yesterday.'],
    `old = {'a': 1, 'b': 1, 'c': 0, 'd': 0, 'e': 0, 'f': 1}
new = {'a': 1, 'b': 0, 'c': 1, 'd': 1, 'e': 1, 'f': 1}
print('average', sum(old.values()), '->', sum(new.values()))
print('now wrong:', [k for k in old if old[k] > new[k]])`, "average 3 -> 5\nnow wrong: ['b']"),
  Q('chat-backend', 'Design the server for a chat like ChatGPT: live text, many devices, and a phone that loses its connection.',
    'Separate writing from showing. A worker gets the answer from the model and saves the pieces. The devices read these pieces from the place where they stopped.',
    ['If the web request itself calls the model, then a lost connection loses the answer. So the server first saves the question and gives the job to a worker. The worker saves each piece with a number, for example in Redis, and at the end the whole answer in the database.',
      'The phone asks: "Give me all pieces after number 41." It does not matter whether it was away for two seconds or has just been opened on a laptop. Server-sent events do this well, because the browser sends the last number by itself when it connects again.',
      'Then the details that show experience: a stop button must really stop the call at the provider, or you go on paying. Two messages sent quickly need an order. Each question carries an id from the phone, so that a second press does not make a second answer. And the limit per user is checked before the worker starts.'],
    flow([['Phone', 'question with an id'], ['Server', 'saves it, starts the job'], ['Worker', 'gets pieces from the model'], ['Store', 'pieces 1, 2, 3 …'], ['Phone', '"all after 41, please"']]),
    ['The phone was offline for 5 seconds. How does it get the missing text?', 'It asks for all pieces after its last number', 'It sends the whole question once more', 'It shows only the pieces from now on', 'The pieces are stored with numbers, so nothing is lost and nothing is paid twice.'],
    `store, jobs = {}, {}
def start(message_id):
    if message_id in jobs:
        return 'already running'
    jobs[message_id] = True
    store[message_id] = ['Your ', 'order ', 'is on ', 'its way.']      # a worker writes these one by one
    return 'started'

def after(message_id, last):
    return list(enumerate(store[message_id], 1))[last:]

print(start('m1'), '|', start('m1'))
print(after('m1', 2))`, "started | already running\n[(3, 'is on '), (4, 'its way.')]"),
  Q('invoices', 'You must read 50,000 invoices a month, and 99.5% of the totals must be right. How do you get there?',
    'Do not hope for a perfect model. Build checks that find doubtful cases, and give those to a person. The goal is met by the system and not by the model alone.',
    ['Invoices have a gift: they check themselves. Items plus tax must be the total. The supplier is in your list. The order number exists. The date is not in the future. If all of this fits, a mistake is very unlikely.',
      'A second opinion helps where there is no such rule. Read the invoice twice, with two models or in two ways, and compare. If they differ, it goes to a person. But two models can make the same mistake with a bad scan, so do not count it as proof.',
      'Now calculate. If the model is right in 96% and the checks find 90% of the mistakes, then 0.4% wrong ones remain. The price is the work of people: the 3.6% that were found, plus false alarms. Show this in the interview as a choice: more people, or a few more mistakes. And check a sample of the "fine" ones each week, because otherwise you never learn what the checks do not see.'],
    flow([['Invoice', '50,000'], ['Read', '96% right'], ['Checks', 'items + tax = total?'], ['Fits', 'booked: 0.4% of all are wrong'], ['Does not fit', 'to a person']]),
    ['How does a system reach 99.5% if the model only reaches 96%?', 'Checks find most of the mistakes', 'The model reads each invoice faster', 'The wrong invoices are not counted', 'A person corrects the ones that were found.'],
    `def doubts(inv, suppliers):
    found = []
    if round(sum(inv['items']) + inv['tax'], 2) != inv['total']:
        found.append('sum does not fit')
    if inv['supplier'] not in suppliers:
        found.append('unknown supplier')
    return found

known = {'Rao Paper'}
print(doubts({'items': [40.0, 60.0], 'tax': 18.0, 'total': 118.0, 'supplier': 'Rao Paper'}, known))
print(doubts({'items': [40.0, 60.0], 'tax': 18.0, 'total': 181.0, 'supplier': 'Rao Papr'}, known))
right, found = 0.96, 0.90
print(f'{(1 - right) * (1 - found):.1%} wrong ones remain')`, "[]\n['sum does not fit', 'unknown supplier']\n0.4% wrong ones remain"),
];
