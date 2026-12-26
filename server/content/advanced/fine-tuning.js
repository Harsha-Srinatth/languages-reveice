import { Q, flow, table, vs, layers, steps, bars, plot } from '../kit.js';

export default [
  Q('should-we', 'Interview question: "We want to fine-tune our own model." How do you find out whether that is a good idea?',
    'Ask what is wrong today, build a test, try the cheap ways first, and then calculate. Often the answer is "not yet".',
    ['Ask for 20 examples in which today’s solution fails, and sort them. If knowledge is missing, search helps. If the format is wrong, a schema or examples in the prompt help. If the model can do it, but is too slow or too expensive, then fine-tuning a small one is a strong idea. If nobody can say what a good answer is, then no training helps.',
      'Then calculate honestly. The training itself is often the cheapest part, sometimes under 100 dollars. What costs money is the data (people who write and check), the tests, a server that runs day and night, and somebody who does it all again when a better base model appears in six months.',
      'Good reasons to say yes: a narrow task with many requests, data that must not leave the house, a very special style or language, or a limit on time that no large model keeps. Suggest a small trial with an end: two weeks, 500 examples, a goal such as "as good as the large model at a fifth of the price". If it misses the goal, you stop.'],
    table(['What is wrong?', 'What helps'], [['Does not know our facts', 'search'], ['Wrong format', 'schema, examples in the prompt'], ['Right, but too expensive', 'fine-tune a small model'], ['Nobody knows what "good" is', 'define and test first']]),
    ['The model does not know the rules of the company. What do you suggest?', 'Search in the documents', 'Fine-tuning on the rules', 'A model of your own from zero', 'Rules change, and people want to see the source.'],
    `def months_to_pay_back(build, own_fixed, own_each, large_each, requests):
    saved = requests * (large_each - own_each) - own_fixed
    return None if saved <= 0 else round(build / saved, 1)
print(months_to_pay_back(20_000, 1_500, 0.0005, 0.01, 1_000_000), 'months with 1,000,000 requests')
print(months_to_pay_back(20_000, 1_500, 0.0005, 0.01, 100_000), 'with 100,000 requests')`, '2.5 months with 1,000,000 requests\nNone with 100,000 requests'),
  Q('distill-project', 'A large model sorts support mails well, but costs $30,000 a month. Plan a small model that takes over.',
    'Collect real mails, let the large model label them, check the labels, train a small one, run both side by side, and keep the large one for unsure cases.',
    ['Take real mails from several months, without private data, and more of the rare groups than there are in reality. Otherwise the small model never sees them. Let the large model label them, twice in different ways. Where the two answers differ, a person decides. These are the most valuable examples.',
      'Train and compare on mails that people have labelled, and not on the labels of the large model. Otherwise you measure only how well the small one copies it. Look at each group by itself: 95% in total can mean that "wants to cancel" is found only half of the time.',
      'Then side by side: for two weeks, both decide, and only the large one counts. After that the small one takes over, and hands on cases in which it is unsure, say 10%. This keeps the quality and saves most of the money. And the handed-on cases, with the answer of the large one, are the training data for the next round.'],
    flow([['20,000 real mails', 'rare groups too'], ['Large model', 'labels twice'], ['Person', 'where they differ'], ['Small model', 'trained'], ['In use', '10% unsure → large']]),
    ['On which labels do you measure the small model in the end?', 'On labels made by people', 'On labels made by the large model', 'On its own labels', 'Otherwise the mistakes of the large model count as right.'],
    `first = {'m1': 'refund', 'm2': 'cancel', 'm3': 'login', 'm4': 'refund'}
second = {'m1': 'refund', 'm2': 'login', 'm3': 'login', 'm4': 'refund'}
sure = {m: g for m, g in first.items() if second[m] == g}
print('train:', sure, '| ask a person:', [m for m in first if m not in sure])

large, small, unsure = 30_000, 1_200, 0.10
print(f'\${small + unsure * large:,.0f} a month')`, "train: {'m1': 'refund', 'm3': 'login', 'm4': 'refund'} | ask a person: ['m2']\n$4,200 a month"),
  Q('out-of-memory', 'You get "CUDA out of memory" when training a model with 8 billion numbers on a card with 24 GB. What do you do, in which order?',
    'First calculate what needs the memory. Then change what costs no quality, and only at the end what does.',
    ['Calculate: in 16 bits, the weights alone take 16 GB. Full training needs about 128 GB, so this can never work. With LoRA you have 16 GB plus a little for the adapter, and the rest goes to intermediate results. These grow with batch size times length.',
      'In this order: LoRA and not full training. Batch size 1 with accumulation, which gives the same result and only takes longer. Gradient checkpointing: do not store intermediate results but calculate them again, about 20 to 30% slower. Cut off or sort out the few very long examples. Then QLoRA with 4 bits: 4 GB and not 16.',
      'If the error comes only after 300 steps, then it is not the model but one very long example. So sort by length and try the longest ones first. Then a mistake shows in the first minute and not after three hours. This tip shows that you have really done it.'],
    bars([['full training', 128], ['LoRA, 16 bits', 22], ['+ checkpointing', 18], ['QLoRA, 4 bits', 8]], ' GB', 'Rough values for 8 billion numbers. The card has 24 GB.'),
    ['The error comes only after 300 steps. What is the most likely cause?', 'One very long example', 'The model is too large', 'The learning rate is too high', 'If the model did not fit, it would fail at once.'],
    `def memory_gb(billions, bits, full=False, adapter_millions=40):
    weights = billions * bits / 8
    if full:
        return billions * 16
    return round(weights + adapter_millions * 16 / 1000, 1)
print(memory_gb(8, 16, full=True), memory_gb(8, 16), memory_gb(8, 4))
lengths = [300, 280, 7900, 410]
print('try first:', sorted(lengths, reverse=True)[:2])`, '128 16.6 4.6\ntry first: [7900, 410]'),
  Q('data-plan', 'You have 300 good examples and need a model that answers in the style of your company. How do you get to a good data set?',
    'Clean the 300, find the gaps, let a model write suggestions for the gaps, check them by hand, and stop when more data no longer helps.',
    ['Sort the 300 by topic and difficulty. You will see that 200 are about delivery and none about complaints. A model learns what it sees, so gaps in the data become gaps in its behaviour. Also write examples for the edges: when it should say no, when it should ask back, and when a person must take over.',
      'For the gaps, a large model can make suggestions, with three of your best examples as a pattern. Do not take them unread. People correct them faster than they write new ones. Throw out what is almost the same: compare the texts and keep only one of each group.',
      'Then find out whether you need more: train with 100, 200 and 400 examples, and compare. If the curve still rises, go on. If it is flat, the next hour is better spent on the rules or on the wrong examples. And write the rules for good answers down on one page. If two people of the team would answer differently, then the model will waver as well.'],
    plot('examples', 'score (%)', [['score', [58, 74, 83, 87, 88]]], 'Points at 0, 100, 200, 400 and 800 examples.'),
    ['All 300 examples are normal questions. What is missing most?', 'Cases in which it must refuse or ask back', 'Another 3,000 normal questions', 'Examples in a second file format', 'What the model never sees, it cannot learn.'],
    `import re
def words(t):
    return set(re.findall(r'\\w+', t.lower()))
def alike(a, b):
    a, b = words(a), words(b)
    return len(a & b) / len(a | b)

kept = []
for text in ['Where is my order?', 'Where is my order now?', 'I want to complain.', 'where is my order']:
    if all(alike(text, k) < 0.7 for k in kept):
        kept.append(text)
print(kept)`, "['Where is my order?', 'I want to complain.']"),
  Q('serve-adapters', 'A hundred customers each want their own fine-tuned model. How do you run this without a hundred servers?',
    'One base model in memory and a small adapter for each customer. The server picks the right adapter for each request, even within the same batch.',
    ['Calculate first: a merged model of 16 GB times 100 is 1.6 TB of card memory. One base model and 100 adapters of 100 MB are 26 GB. Servers such as vLLM can load several adapters and calculate requests of different customers together.',
      'Not all of them must be loaded. Keep the 20 most used ones in the card, others in normal memory, and load them when needed. The first request then takes a little longer. If one customer has very many requests, it can still be worth giving this one a merged model of its own.',
      'Think about what is easily forgotten. The adapter must be chosen from the login and never from a field in the request, or customer A reads the style and maybe the data of customer B. All adapters belong to exactly one version of the base model. If you change it, you must train and test all hundred again. So build the training as a pipeline from the first day, with a test for each customer that decides whether the new version goes live.'],
    layers([['Requests', 'customer from the login'], ['Adapters', '20 in the card, 80 waiting'], ['Base model', 'once, 16 GB']]),
    ['You want to change the base model. What happens to the hundred adapters?', 'All must be trained again', 'They go on working as they are', 'Only the largest must be trained again', 'An adapter fits only the weights it was trained with.'],
    `from collections import OrderedDict
class Adapters:
    def __init__(self, space=2):
        self.loaded, self.space = OrderedDict(), space
    def get(self, customer):
        if customer in self.loaded:
            self.loaded.move_to_end(customer)
            return 'ready'
        if len(self.loaded) >= self.space:
            self.loaded.popitem(last=False)          # the one not used for longest
        self.loaded[customer] = True
        return 'loaded'

a = Adapters()
print([a.get(c) for c in ('rao', 'iyer', 'rao', 'khan', 'iyer')], list(a.loaded))
print(100 * 16, 'GB or', 16 + 100 * 0.1, 'GB')`, "['loaded', 'loaded', 'ready', 'loaded', 'loaded'] ['khan', 'iyer']\n1600 GB or 26.0 GB"),
];
