import { Q, flow, steps, table, vs, bars, loop } from '../kit.js';

export default [
  Q('build-loop', 'Interview task: write the main loop of an agent without a framework.',
    'Send the conversation to the model. If it asks for a tool, run it, add the result, and ask again. If it answers with text, stop. Also stop after a fixed number of steps.',
    ['It is only about 20 lines. The value lies in the details: a limit for steps, money and time, and a result for every tool call, also after an error.',
      'Give errors back to the model as text, such as "city not found, did you mean Pune?". It can often correct itself. If you raise them, the whole run ends.',
      'If the model asks for several tools at once, run them at the same time, but only if they just read. Save every step with input, output and cost. Without this trace, you will never understand why it did something strange last Tuesday. And check the arguments with a schema before you run anything.'],
    loop([['Ask the model', 'whole conversation'], ['Tool wanted?', 'if not: finished'], ['Run the tool', 'with limits'], ['Add the result', 'also errors']]),
    ['A tool raises an error. What should the loop do?', 'Give the error to the model as the result', 'End the run at once', 'Leave the call out of the conversation', 'The model can then try another way.'],
    `def weather(city):
    if city != 'Pune':
        raise KeyError(f'unknown city {city}')
    return '31 degrees'

script = iter([('tool', 'Poona'), ('tool', 'Pune'), ('text', 'It is 31 degrees in Pune.')])
model = lambda messages: next(script)            # stands for the real model

def run(question, max_steps=5):
    messages = [question]
    for step in range(1, max_steps + 1):
        kind, value = model(messages)
        if kind == 'text':
            return value, step
        try:
            messages.append(weather(value))
        except Exception as e:
            messages.append(f'Error: {e}')
    return 'Stopped: too many steps', max_steps

print(run('How warm is it in Poona?'))`, "('It is 31 degrees in Pune.', 3)"),
  Q('tool-set', 'An agent has 60 tools and often picks the wrong one. How do you improve it?',
    'Give it fewer and clearer tools. Join those that are always used together, remove double ones, and load rare ones only when they are needed.',
    ['Test it like this: can a new colleague tell from name and description alone which tool is right? If not, the model cannot either. "Use this when …, not when …" in the description helps a lot.',
      'Build tools around tasks, not around your API. One `find_free_slot(people, length)` is better than `list_users`, `list_events` and `get_event`, because the model does not have to join the data itself.',
      'Make the results small. An answer with 2,000 rows fills the context. Give the first 20, say how many there are, and offer a filter. Use names instead of long ids where possible. Then measure with 50 typical tasks, and change one thing at a time. Reading the traces shows you the confusing pairs quickly.'],
    vs(['60 small tools', 'list_users, list_events, …', 'Model joins the data', 'Many steps, many mistakes'], ['12 good tools', 'find_free_slot(people, length)', 'Code joins the data', 'One step']),
    ['Two tools, search_orders and find_order, get mixed up all the time. What is the best fix?', 'Make one tool out of them', 'Write "be careful" in the instructions', 'Use a higher temperature', 'If the difference is not clear to people, remove it.'],
    `calls = ['find_order', 'search_orders', 'find_order', 'refund', 'search_orders']   # chosen
right = ['find_order', 'find_order', 'search_orders', 'refund', 'search_orders']   # expected

from collections import Counter
mixed = Counter(tuple(sorted(p)) for p in zip(calls, right) if p[0] != p[1])
print(mixed.most_common(1))`, "[(('find_order', 'search_orders'), 2)]"),
  Q('judge', 'You let a model grade the answers of your agent. How do you know that the grades are right?',
    'Grade 100 answers by hand, and compare. Only if the model and people mostly agree may it grade the other 10,000.',
    ['Ask for yes or no with a clear rule, and not for a mark from 1 to 10. "Does the answer name the return period of 30 days?" is measurable. "Is it helpful?" is not.',
      'Known mistakes: judges prefer longer answers, the first one of two, and texts in their own style. So compare in both orders, and use another model than the one that wrote the answer.',
      'Do not use a model for what a program can check. Whether the database has the right row at the end is a fact, not an opinion. Look at agreement for good and bad cases separately. If 95% of all answers are good, a judge that always says "good" is right in 95% of the cases and is worthless. Check it again after each change.'],
    table(['', 'Judge: good', 'Judge: bad'], [['Person: good', '90', '2'], ['Person: bad', '6', '2']]),
    ['The judge agrees with people in 92% of the cases, but finds only 2 of 8 bad answers. Is it useful?', 'No, it misses most of the bad ones', 'Yes, 92% is enough', 'Yes, if it runs twice', 'Finding bad answers is its whole job, and it finds only 25%.'],
    `person = ['good'] * 92 + ['bad'] * 8
judge = ['good'] * 90 + ['bad'] * 2 + ['good'] * 6 + ['bad'] * 2

agree = sum(p == j for p, j in zip(person, judge)) / len(person)
found = sum(p == j == 'bad' for p, j in zip(person, judge)) / person.count('bad')
print(agree, found)`, '0.92 0.25'),
  Q('resume-run', 'An agent works for 40 minutes, and at minute 35 the server restarts. How do you avoid starting again?',
    'Save the state after each step, and make each action harmless if it is repeated. After a restart, go on from the last saved step.',
    ['Saving alone is not enough. The crash can come after the email was sent and before this was saved. So give every action a fixed id, such as `run-7/step-3`, and let the receiving system ignore repeats.',
      'Repeat only what has effects outside with care. Calls to the model can give another answer the second time. So store the answer, and do not ask again.',
      'Tools such as Temporal or a simple table in the database do this. It also makes waiting possible: "Is the refund of 900 euros all right?" can wait two days for a person without a running process. Let the user see the progress and cancel. And when you change the program, old runs must still fit, so save a version number with them.'],
    steps([['Step 1', 'Read the order. Saved.', 'done'], ['Step 2', 'Email sent. Crash before saving.', 'unknown'], ['Restart', 'Step 2 again with the same id.', 'ignored: already sent'], ['Step 3', 'Go on.', 'done']]),
    ['The crash comes after sending and before saving. What prevents a second email?', 'The same id for the same step', 'Saving more often', 'A second server', 'The email service sees that it has already done run-7/step-2.'],
    `sent, saved = set(), {}

def send_email(key):
    if key in sent:
        return 'already sent'
    sent.add(key)
    return 'sent'

def run(crash_at=None):
    for step in (1, 2, 3):
        key = f'run-7/step-{step}'
        if key in saved:
            continue
        result = send_email(key)
        if step == crash_at:
            return 'crash'
        saved[key] = result
    return saved

print(run(crash_at=2))
print(list(run().values()), len(sent))`, "crash\n['sent', 'already sent', 'sent'] 3"),
  Q('agent-cost', 'One task of your agent costs 2 dollars, and it should cost 20 cents. Where do you start?',
    'Look at one trace and count. Mostly, the same long conversation is sent again in every step. So use prompt caching, shorten the results of tools, and need fewer steps.',
    ['With 30 steps, the tokens of the first step are paid 30 times. The cost grows with the square of the number of steps. Halving the steps saves about three quarters.',
      'For the cache, the beginning must stay exactly the same. A date with seconds in the first line destroys everything. Put fixed things first: tools, then instructions, then the conversation. Changing things go to the end.',
      'After that: a small model for simple steps such as sorting or summarising, and a large one for planning. Move fixed steps out of the agent into normal code. Compare the cost per solved task, and not per call. A cheap model that needs three tries and then a person is more expensive.'],
    bars([['30 steps', 465], ['15 steps', 120], ['15 steps, cached', 25]], ' thousand tokens paid', 'Each step adds 1,000 tokens. Reading from the cache costs a tenth.'),
    ['Each step adds 1,000 tokens, and everything is sent again each time. How many input tokens do 10 steps need?', '55,000', '10,000', '100,000', '1,000 + 2,000 + … + 10,000 = 55,000.'],
    `def tokens(steps, per_step=1000, cached=1.0):
    total = 0
    for n in range(1, steps + 1):
        total += (n - 1) * per_step * cached + per_step     # old part, new part
    return round(total)

print(tokens(30), tokens(15), tokens(15, cached=0.1))`, '465000 120000 25500'),
];
