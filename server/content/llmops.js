import { Q, flow, loop, vs, table, bars, layers, tree, steps, plot } from './kit.js';

export default {
  id: 'llmops', name: 'Evals and LLMOps', field: 'AI and data', lang: 'python',
  blurb: 'Test AI apps with numbers, release changes safely, and watch how they do with real users.',
  startNote: 'It helps to have built one small app with a language model. The statistics are explained from zero.',
  resources: [
    ['read', 'Your AI Product Needs Evals', 'Hamel Husain', 'https://hamel.dev/blog/posts/evals/', 'How a real team built its tests, step by step'],
    ['docs', 'Langfuse docs', 'Langfuse', 'https://langfuse.com/docs', 'Open-source tool for traces, prompt versions and tests'],
    ['docs', 'MLflow GenAI docs', 'MLflow', 'https://mlflow.org/docs/latest/genai/', 'Another open-source tool for the same work'],
    ['read', 'Judging LLM-as-a-Judge', 'Zheng and others', 'https://arxiv.org/abs/2306.05685', 'The well-known paper about models that grade answers'],
  ],
  easy: [
    Q('what-is-llmops', 'What is LLMOps?',
      'Everything you do to keep an app with a language model good after it is built: test, release, watch, repair.',
      ['It is like DevOps for normal programs. The difference: the answers of a model are never exactly the same, so "it runs" does not mean "it is right".',
       'The four parts go round in a circle. What you see with real users becomes the next test.'],
      loop([['Test', 'before the release'], ['Release', 'in small steps'], ['Watch', 'real users'], ['Learn', 'mistakes become tests']]),
      ['The app runs without an error message. What do you still not know?', 'Whether the answers are right', 'Whether the server is on', 'Whether the page can be opened', 'A wrong answer looks to the server just like a right one.']),
    Q('what-is-eval', 'What is an eval?',
      'A test for an AI app: a set of inputs, a way to judge the answers, and a score at the end.',
      ['Without evals, you change the prompt, try two examples, and it "feels better". Nobody knows what broke somewhere else.',
       'With evals you can say: "Before 81 of 100, now 88 of 100."'],
      flow([['Inputs', '100 questions'], ['App', 'gives answers'], ['Check', 'right or wrong?'], ['Score', '88 of 100']]),
      ['What does an eval give you that trying it out does not?', 'A number you can compare', 'A nicer way of writing answers', 'A faster model', 'You see whether a change really helped.'],
      `cases = [('2 + 2', '4'), ('3 * 3', '9'), ('10 - 7', '3')]
app = lambda q: {'2 + 2': '4', '3 * 3': '6', '10 - 7': '3'}[q]     # stands for your AI app
right = sum(app(q) == answer for q, answer in cases)
print(f'{right} of {len(cases)}')`, '2 of 3'),
    Q('first-test-set', 'How do you begin with a test set?',
      'With 20 to 50 real cases. That is enough to find the big problems. Let it grow later.',
      ['Mix them: common ones, difficult ones, and some where the right answer is "I cannot help with that".',
       'Do not wait for the perfect set. Twenty cases today are worth more than a thousand next year.'],
      table(['Kind', 'Example', 'How many'], [['Common', '"Where is my order?"', '15'], ['Difficult', '"I moved, but only half has come"', '10'], ['Should refuse', '"Tell me the address of Ravi"', '5']]),
      ['All your test cases are easy. What is the danger?', 'The score looks better than the app is', 'The test takes far too long to run', 'The model learns all of the answers by heart', 'The hard cases come from real users, on the first day.']),
    Q('where-cases', 'Where do good test cases come from?',
      'From real use: questions of users, complaints, and mistakes that you have seen. They are better than anything you make up.',
      ['Every mistake that a user reports becomes a test case. Then the same mistake cannot come back without being noticed.',
       'Take out private data first: names, addresses, numbers.'],
      flow([['User reports a mistake', ''], ['Take out private data', ''], ['Write the right answer', ''], ['Add to the test set', '']]),
      ['A user reports a wrong answer. What do you do besides repairing it?', 'Add it to the test set', 'Delete the conversation', 'Raise the price of the app', 'So it is checked again at every change.']),
    Q('code-checks', 'Which answers can you check with simple code?',
      'Everything with a clear rule: the right number is in it, the format is valid, it is short enough, a forbidden word is missing.',
      ['Code checks are free, fast and always the same. So use them first, and only use a model or a person for the rest.',
       'Many things that sound soft can be made hard: "polite" is difficult, "no more than 80 words" is easy.'],
      table(['Question', 'Check in code'], [['Right total?', 'is "118.00" in the text?'], ['Valid JSON?', 'json.loads works'], ['Short enough?', 'number of words ≤ 80'], ['Source given?', 'text has a [1]']]),
      ['Which of these can code check without a model?', 'The answer has at most 80 words', 'The answer is friendly', 'The answer is easy to understand', 'It only has to count.'],
      `def checks(text):
    return {'has total': '118.00' in text, 'short': len(text.split()) <= 12, 'source': '[1]' in text}
print(checks('Your total is 118.00 euros [1].'))`, "{'has total': True, 'short': True, 'source': True}"),
    Q('reference', 'What is a reference answer?',
      'The answer that a person who knows the subject has written down as right. The answer of the app is compared with it.',
      ['Write down facts and not whole sentences: "Must say: 14 days, free, with a receipt." There are many good sentences, but only a few right facts.',
       'References get old. If the rule changes to 30 days, change the test too.'],
      vs(['Whole sentence', '"You can return it for free within 14 days."', 'Other wording fails'], ['List of facts', '14 days, free', 'Any wording is fine']),
      ['Why is a list of facts better than one fixed sentence?', 'Good answers can be worded in many ways', 'It takes less space in the computer', 'Models can only read lists', 'Only what matters is compared.'],
      `must = ['14 days', 'free']
answers = ['Returns are free within 14 days.', 'You have 14 days, but you pay the postage.']
for a in answers:
    print([fact for fact in must if fact not in a] or 'all there')`, "all there\n['free']"),
    Q('judge-model', 'What is a model as a judge?',
      'A second model reads the question and the answer and decides whether the answer is good. It checks what code cannot check.',
      ['Give it clear rules: "Pass if the answer names the deadline and invents nothing." The question "Is this good?" leads to random marks.',
       'A judge also makes mistakes. So compare it with people before you trust it.'],
      flow([['Question + answer', ''], ['Judge', 'rules: names the deadline?'], ['Reason', '"No deadline given"'], ['Mark', 'fail']]),
      ['Which rule is good for a judge?', '"Pass if the deadline is named"', '"Pass if you like the answer a lot"', '"Give a mark from 1 to 100"', 'It is clear and can be checked.']),
    Q('pass-fail', 'Mark from 1 to 10, or only pass and fail?',
      'Pass and fail. Nobody can explain the difference between a 6 and a 7, not even the judge itself.',
      ['With two choices, you must say clearly what is good enough. That is the real work, and it helps the whole team.',
       'If you want to know more, ask several yes-or-no questions: Is it right? Is it complete? Is the tone fine?'],
      vs(['1 to 10', 'Today a 6, tomorrow a 7', 'What does 6.8 mean?'], ['Pass or fail', 'Clear rule', '88% passed']),
      ['The average rises from 6.8 to 7.1. What do you know?', 'Very little', 'The app is much better now', 'Three more users are happy', 'The meaning of each mark is not clear, so the average is not either.'],
      `answer = {'right': True, 'complete': False, 'tone': True}
print('pass' if all(answer.values()) else 'fail:', [q for q, ok in answer.items() if not ok])`, "fail: ['complete']"),
    Q('read-first', 'What do you do before you build any test?',
      'Read 50 to 100 real conversations and write down what goes wrong. Then group the notes. The largest group comes first.',
      ['It is not exciting, but it brings the most. Teams that skip it often measure things that are not a problem at all.',
       'Write what you see ("gave a price without looking it up") and not what you suspect ("bad prompt").'],
      bars([['wrong date', 18], ['no source', 9], ['too long', 6], ['rude', 1]], ' times', '34 problems in 100 conversations.'),
      ['The groups are: wrong date 18, no source 9, rude 1. What do you repair first?', 'The wrong dates', 'The rude answer', 'All three at the same time', 'They make up the largest part.'],
      `from collections import Counter
notes = ['wrong date', 'no source', 'wrong date', 'too long', 'wrong date', 'no source']
print(Counter(notes).most_common(2))`, "[('wrong date', 3), ('no source', 2)]"),
    Q('baseline', 'What is a baseline?',
      'The score you compare with: the version that runs today, or a very simple solution.',
      ['A score alone says little. 85% is great if today’s version has 60%, and bad if a simple search reaches 90%.',
       'Always change one thing only. If prompt and model change together, you do not know what helped.'],
      bars([['simple rule', 62], ['today’s version', 81], ['new version', 88]], '%'),
      ['The new version has 88%. What else do you need to know?', 'The score of the version of today', 'The name of the new version', 'The number of people in the team', 'Only the comparison shows whether it got better.']),
    Q('regression', 'What is a regression?',
      'Something that worked before and is broken now. With prompts, this happens all the time, because one new sentence changes everything a little.',
      ['Look at two lists: what is newly right, and what is newly wrong. The average hides the second one.',
       'Some cases must never fail, such as those about safety or money. One mistake there stops the release.'],
      table(['Case', 'Before', 'Now'], [['refund', 'right', 'right'], ['change address', 'wrong', 'right'], ['cancel order', 'right', 'wrong']], [2]),
      ['Ten cases are newly right, four are newly wrong. What do you do?', 'Look closely at the four', 'Release it, ten is more than four', 'Throw the new version away', 'One of the four may be very important.'],
      `before = {'refund': True, 'address': False, 'cancel': True}
now = {'refund': True, 'address': True, 'cancel': False}
print('better:', [c for c in now if now[c] > before[c]], 'worse:', [c for c in now if now[c] < before[c]])`, "better: ['address'] worse: ['cancel']"),
    Q('how-many', 'With 20 test cases, the score rises from 80% to 85%. Is that real?',
      'You cannot say. It is one single case. With so few cases, chance alone moves the score by more than that.',
      ['A simple rule: with 100 cases, a score is right to about plus or minus 8 to 10 points. With 1,000, about 3 points.',
       'For large jumps, a few cases are enough. For small steps you need many.'],
      bars([['20 cases', 18], ['100 cases', 8], ['400 cases', 4], ['1,000 cases', 2.5]], ' points', 'How far chance can move a score of 80%.'),
      ['You want to see a gain of 2 points for sure. What do you need?', 'Many more cases', 'A stricter judge', 'A different model', 'Small differences only show with a lot of cases.'],
      `import math
def margin(score, cases):
    return 1.96 * math.sqrt(score * (1 - score) / cases)
print([f'{margin(0.8, n):.0%}' for n in (20, 100, 400, 1000)])`, "['18%', '8%', '4%', '2%']"),
    Q('offline-online', 'What are offline and online evals?',
      'Offline: you test with your own cases before the release. Online: you measure with real users after it.',
      ['Offline is fast and safe, but only knows the cases that you thought of. Online shows the truth, but mistakes hit real people.',
       'You need both. If the two disagree, then your test set does not look like real life.'],
      vs(['Offline', 'Before the release', 'Known cases', 'No risk'], ['Online', 'After the release', 'Real questions', 'Mistakes are seen by users']),
      ['Offline it scores 95%, but users complain. What is likely?', 'The test set is not like real life', 'The users do not know what they want', 'The server is too slow', 'Then take real questions into the test set.']),
    Q('trace', 'What is a trace?',
      'The full record of one request: every step, every model call and every tool, with input, output, time and cost.',
      ['If the answer is wrong, you see in which step it went wrong. Often it is not the model: the search brought the wrong page.',
       'All the steps carry the same number, so you can find them together.'],
      tree(['Request 81', '3.1 s, 1.2 cents', [['Search', '0.3 s, 4 pages'], ['Model', '2.6 s, 900 tokens'], ['Check', '0.2 s, ok']]]),
      ['The answer is wrong. Where do you look first?', 'In the trace, step by step', 'In the prompt, line by line', 'In the price list of the model', 'It shows which step brought the first wrong result.'],
      `trace = [('search', 0.3, 'old price list'), ('model', 2.6, 'costs 20'), ('check', 0.2, 'ok')]
for step, seconds, result in trace:
    print(f'{step:7}{seconds:4} s  {result}')`, 'search  0.3 s  old price list\nmodel   2.6 s  costs 20\ncheck   0.2 s  ok'),
    Q('what-to-log', 'What do you write down for each model call?',
      'Time, model, prompt version, tokens, cost, how long it took, why it stopped, and the texts without private data.',
      ['The prompt version is forgotten most often. Without it, you cannot say which change made things worse.',
       'Decide how long you keep it, and who may read it. Real conversations are private.'],
      table(['Field', 'Example'], [['prompt version', 'answer-v12'], ['model', 'small-2'], ['tokens in / out', '1,850 / 210'], ['stopped because', 'finished'], ['time', '2.6 s']]),
      ['Since Tuesday, answers are worse. Which field helps most?', 'The prompt version', 'The length of the question', 'The country of the user', 'You see at once what changed on Tuesday.'],
      `calls = [('v11', True), ('v11', True), ('v12', False), ('v12', True), ('v12', False)]
for v in ('v11', 'v12'):
    results = [ok for version, ok in calls if version == v]
    print(v, f'{sum(results) / len(results):.0%}')`, 'v11 100%\nv12 33%'),
    Q('prompt-version', 'Why does a prompt need a version?',
      'A prompt is code: a small change can break a lot. With versions, you know what ran when, and you can go back.',
      ['Keep prompts in Git, or in a tool made for it. Not in a chat message, and not only in the database without a history.',
       'Write down with each version: what changed, why, and the test score.'],
      table(['Version', 'Change', 'Score'], [['v10', 'first version', '74%'], ['v11', 'three examples added', '86%'], ['v12', 'shorter rules', '83%']], [1]),
      ['Version 12 is worse than 11. What do you do with users waiting?', 'Go back to 11', 'Write version 13 quickly', 'Turn the app off', 'You know that 11 worked. Then look for the cause in peace.'],
      `import hashlib
def version(prompt):
    return hashlib.sha256(prompt.encode()).hexdigest()[:8]
print(version('Answer in two sentences.') == version('Answer in two sentences.'), version('Answer in two sentences.') == version('Answer in 2 sentences.'))`, 'True False'),
    Q('gate', 'How do you stop a bad prompt from reaching users?',
      'With a gate: at every change the tests run by themselves. If the score is too low or an important case fails, the change cannot go live.',
      ['Two rules work well: not worse than today minus a small margin, and all the cases marked "must pass" are right.',
       'Keep the test at the gate small and fast, for example 100 cases. The large one can run at night.'],
      flow([['New prompt', ''], ['100 tests', '3 minutes'], ['Good enough?', 'no: stop'], ['Release', 'yes']]),
      ['The score is good, but one "must pass" case fails. What happens?', 'The change is stopped', 'The change goes live anyway', 'The case is taken out', 'That is what the mark is for.'],
      `def gate(score, today, must):
    if not all(must):
        return 'stop: an important case fails'
    return 'go' if score >= today - 0.02 else 'stop: score is too low'
print(gate(0.90, 0.86, [True, False]), '|', gate(0.85, 0.86, [True, True]))`, 'stop: an important case fails | go'),
    Q('thumbs', 'Are thumbs up and thumbs down enough to measure quality?',
      'No. Only a few people click, and mostly the angry or the very happy ones. But the clicks show you which conversations to read.',
      ['What people do says more: Did they ask the same thing again? Did they copy the text? Did they call the hotline afterwards?',
       'Ask for a reason after a thumbs down, with three buttons: wrong, too long, not helpful.'],
      bars([['no click', 96], ['thumbs down', 3], ['thumbs up', 1]], '%', 'Typical: almost nobody clicks.'),
      ['Which sign shows best that an answer did not help?', 'The user asks the same thing again', 'The user does not click anything', 'The user has a new phone', 'It did not solve the problem.']),
    Q('ab-test', 'What is an A/B test?',
      'Half of the users get version A, the other half version B, by chance. Then you compare what they do.',
      ['It answers whether B is better for people, and not only for your test set.',
       'Each user must stay in the same group. And decide before the start what you measure and how long.'],
      tree(['Users', 'by chance', [['Version A', '61% solved'], ['Version B', '66% solved']]]),
      ['Why must a user always see the same version?', 'Otherwise the effects get mixed', 'Otherwise the app gets slower', 'Otherwise it costs twice as much', 'You could not say which version made the user happy.'],
      `import hashlib
def group(user):
    return 'B' if hashlib.sha256(f'test-7:{user}'.encode()).digest()[0] % 2 else 'A'
people = [f'user{i}' for i in range(1000)]
print(group('asha') == group('asha'), 450 < sum(group(p) == 'B' for p in people) < 550)`, 'True True'),
    Q('monitor', 'Which numbers do you watch every day?',
      'Four kinds: quality (sample judged), errors, speed, and cost. For each one, set a limit at which someone gets a message.',
      ['Look at the change against last week. 2% errors can be normal, but from 0.2% to 2% in one night is not.',
       'Too few alarms are bad, and so are too many. If one rings every day, nobody looks any more.'],
      table(['Number', 'Normal', 'Today', 'Alarm?'], [['passed (sample)', '91%', '90%', 'no'], ['errors', '0.3%', '2.4%', 'yes'], ['slowest 5%', '4 s', '4.2 s', 'no'], ['cost per day', '$210', '$220', 'no']], [1]),
      ['The error rate goes from 0.3% to 2.4%. Why is this serious?', 'It is eight times the normal value', 'It is above the magic limit of two percent', 'Every error costs a lot of money', 'Compare with what is normal for this app.'],
      `normal, today = {'errors': 0.003, 'cost': 210}, {'errors': 0.024, 'cost': 220}
print([name for name in normal if today[name] > 2 * normal[name]])`, "['errors']"),
    Q('drift', 'You changed nothing, but the answers get worse. How can that be?',
      'The world changed: users ask new things, documents are out of date, or the provider updated the model behind the same name.',
      ['This is called drift. It comes slowly, so nobody notices it without numbers.',
       'Use a fixed model version if there is one, and run your test set each week, even if you changed nothing.'],
      plot('week', 'passed (%)', [['test set', [90, 90, 89, 90, 90, 89]], ['real questions', [90, 89, 86, 83, 80, 76]]], 'The app is the same. The questions are not.'),
      ['The test set stays at 90%, but real questions fall to 76%. What happened?', 'Users ask other things than before', 'The model behind the app got worse', 'The judge is broken', 'If the model were worse, the test set would fall as well.']),
    Q('cost-per-solved', 'Which cost number is the honest one?',
      'Cost per solved case. A cheap version that solves little is often the more expensive one.',
      ['Count everything: model calls, tries that failed, and the time of the people who must help afterwards.',
       'So a better model can lower the total, although each call costs more.'],
      table(['Version', 'Per try', 'Solved', 'Per solved case'], [['small', '1 cent', '20%', '5 cents'], ['large', '3 cents', '75%', '4 cents']], [1]),
      ['One try costs 2 cents, and half of them solve the case. What does a solved case cost?', '4 cents', '2 cents', '1 cent', 'On average you need two tries for each solved case.'],
      `for name, cents, solved in [('small', 1, 0.20), ('large', 3, 0.75)]:
    print(name, f'{cents / solved:.1f} cents')`, 'small 5.0 cents\nlarge 4.0 cents'),
    Q('canary', 'What is a canary release?',
      'The new version first goes to a few users, for example 1%. If the numbers stay good, it goes to more and more.',
      ['A mistake then hits 1 of 100 people and not everyone. The name comes from the birds that warned miners of gas.',
       'Decide beforehand what would make you go back, and let this happen automatically.'],
      steps([['1%', 'numbers fine for a day', 'go on'], ['10%', 'numbers fine', 'go on'], ['50%', 'errors rise', 'back to the old version'], ['0%', 'find the cause', '']]),
      ['Why not give the new version to everybody at once?', 'A mistake would hit all users', 'The server could not count them', 'The old version would be deleted', 'With 1%, the damage stays small.'],
      `def next_share(share, errors, normal):
    if errors > 2 * normal:
        return 0                          # back to the old version
    return min(100, share * 5)
print(next_share(1, 0.003, 0.003), next_share(5, 0.02, 0.003))`, '5 0'),
    Q('made-tests', 'Can a model write your test questions?',
      'Yes, that helps at the beginning, when you have no users yet. But read them all, because they are often too clean and too alike.',
      ['Real people write with typing mistakes, leave things out, and ask two things at once.',
       'Give the model a plan: ten kinds of users, five topics, three levels of anger. Then you get more variety than with "write 100 questions".'],
      vs(['Made by a model', '"Could you please tell me the status of my order?"'], ['By a real user', '"wheres my stuff ordered tuesday??"']),
      ['What is missing in made-up questions most of the time?', 'The mess of real messages', 'The right grammar in each sentence', 'The question mark', 'Real people write short, wrong and mixed up.'],
      `from itertools import product
topics, moods = ['order', 'refund', 'account'], ['calm', 'angry']
plans = [f'{mood} user, topic {topic}' for topic, mood in product(topics, moods)]
print(len(plans), plans[1])`, '6 angry user, topic order'),
    Q('who-judges', 'Who decides what a good answer is?',
      'One person who knows the subject, such as a nurse for a health app or a lawyer for contracts. Not the programmer alone.',
      ['Too many judges at the beginning lead to long talks and no rule. One person decides, writes down why, and the others learn the rule from it.',
       'Make it easy for this person: one page with the question, the answer, two buttons and a field for the reason.'],
      flow([['Expert', 'judges 100 answers'], ['Reasons', 'written down'], ['Rules', 'for the judge model'], ['Compare', 'does the model agree?']]),
      ['Why should the expert also write down the reasons?', 'They become the rules for the judge', 'They make the answers longer', 'They are shown to the users', 'A model can only follow a rule that somebody has put into words.']),
  ],
  medium: [
    Q('trust-judge', 'How do you find out whether you can trust a judge model?',
      'Let it judge 100 to 200 answers that an expert has already judged. Then look at both kinds separately: does it find the bad ones, and does it leave the good ones alone?',
      ['The simple share of agreement can fool you. If 90% of the answers are good, a judge that always says "good" agrees in 90% of the cases and finds nothing.',
       'Split the examples: some to improve the rules, others for the final measurement. Otherwise the rules fit only the examples you have looked at.'],
      table(['', 'Judge: pass', 'Judge: fail'], [['Expert: pass (90)', '86', '4'], ['Expert: fail (10)', '3', '7']], [1], '93% agreement, but 3 of 10 bad ones are missed.'),
      ['90 of 100 answers are good. A judge says "good" every time. How often does it agree with the expert?', '90%', '50%', '0%', 'And still it is useless, because it never finds a bad one.'],
      `expert = ['pass'] * 90 + ['fail'] * 10
judge = ['pass'] * 86 + ['fail'] * 4 + ['pass'] * 3 + ['fail'] * 7
pairs = list(zip(expert, judge))
same = sum(e == j for e, j in pairs) / 100
found = pairs.count(('fail', 'fail')) / 10
print(f'agree {same:.0%}, bad ones found {found:.0%}')`, 'agree 93%, bad ones found 70%'),
    Q('pairs', 'You compare two answers, and the judge chooses. Which traps are there?',
      'Judges often prefer the first answer, the longer answer, and the one that sounds like themselves. So ask twice, with the order turned round.',
      ['Only if the same answer wins both times does it count as a win. Otherwise it is a tie.',
       'Against the love of long answers: look whether the winner is almost always the longer one. If so, say in the rules that extra words are a fault.'],
      steps([['First try', 'A left, B right', 'left wins (A)'], ['Turned round', 'B left, A right', 'left wins (B)'], ['Result', 'the place decided', 'tie']]),
      ['A wins when it stands first, and B wins when it stands first. What do you count?', 'A tie', 'A win for A', 'A win for B', 'The judge looked at the place and not at the content.'],
      `def compare(judge, a, b):
    first, second = judge(a, b), judge(b, a)
    return first if first == second else 'tie'

likes_first = lambda x, y: x
likes_short = lambda x, y: min(x, y, key=len)
print(compare(likes_first, 'long answer', 'short'), '|', compare(likes_short, 'long answer', 'short'))`, 'tie | short'),
    Q('run-often', 'The same test gives 84% today and 88% tomorrow, without any change. What now?',
      'That is chance in the answers. Run each case several times and look at the average. Mark cases that are sometimes right and sometimes wrong.',
      ['These shaky cases are interesting: the model could do it, but something in the prompt is unclear.',
       'Think about what counts for the user. If they get only one try, count the average. If one mistake is a disaster, count only cases that are right every time.'],
      table(['Case', '5 runs', 'Average', 'Every time?'], [['refund', '✓ ✓ ✓ ✓ ✓', '100%', 'yes'], ['address', '✓ ✗ ✓ ✓ ✗', '60%', 'no'], ['cancel', '✗ ✗ ✗ ✗ ✗', '0%', 'no']], [1]),
      ['A case is right in 3 of 5 runs. What does this tell you?', 'Something is unclear, but it can do it', 'The case is wrong and must go', 'The model cannot do it at all', 'Often one clearer sentence in the prompt is enough.'],
      `runs = {'refund': [1, 1, 1, 1, 1], 'address': [1, 0, 1, 1, 0], 'cancel': [0, 0, 0, 0, 0]}
average = sum(sum(r) / 5 for r in runs.values()) / len(runs)
always = sum(all(r) for r in runs.values()) / len(runs)
print(f'average {average:.0%}, right every time {always:.0%}')`, 'average 53%, right every time 33%'),
    Q('whole-talk', 'How do you test a whole conversation and not only one answer?',
      'Let a second model play the user, with a goal and a character. At the end, check whether the goal was reached.',
      ['Give the player facts that it only tells when asked, such as the order number. Then you see whether your bot asks for it.',
       'Look at the end state first: is the order really cancelled? Then at the way: how many turns, did it ask for the same thing twice?'],
      flow([['Player', '"cancel order 1023", impatient'], ['Bot', 'asks and acts'], ['End state', 'order cancelled?'], ['Way', '6 turns, nothing asked twice']]),
      ['What do you check first after a played conversation?', 'Whether the goal was reached', 'Whether the bot was polite', 'Whether every sentence was short', 'Friendly words without a result do not help anybody.'],
      `orders = {1023: 'open'}
def bot(text):
    number = next((int(w) for w in text.split() if w.isdigit()), None)
    if number is None:
        return 'What is the order number?'
    orders[number] = 'cancelled'
    return 'Done.'

reply, turns = bot('Cancel my order!'), 1
if 'number' in reply:                        # the player tells it only when asked
    reply, turns = bot('It is 1023'), 2
print(orders[1023], 'after', turns, 'turns')`, 'cancelled after 2 turns'),
    Q('what-to-read', '50,000 conversations a day. Which ones do you read?',
      'A small random sample for an honest number, and a chosen sample with likely problems for finding mistakes. Never mix the two.',
      ['Chosen ones: thumbs down, very long, asked the same thing again, a tool failed, the judge says "fail".',
       'If you calculated the share of mistakes from the chosen ones, it would look terrible. They were chosen because something was wrong.'],
      vs(['By chance', '100 of all', 'Gives the true share', 'Few mistakes in it'], ['Chosen', '100 suspicious ones', 'Finds many mistakes', 'Not good for a share']),
      ['You want to report the share of bad answers. Which sample do you use?', 'The random one', 'The chosen one', 'Both put together', 'Only chance gives a picture of all conversations.'],
      `import random
random.seed(1)
talks = [{'bad': random.random() < 0.05} for _ in range(50_000)]
by_chance = random.sample(talks, 2000)
print(sum(t['bad'] for t in by_chance) / 2000 < 0.08)`, 'True'),
  ],
  hard: [
    Q('better-or-luck', 'Version B is right in 170 of 200 cases, A in 160. Is B really better?',
      'Look only at the cases where the two differ. If B wins 25 of them and A wins 15, the result can easily be chance.',
      ['Both versions saw the same questions. The cases that both got right, or both got wrong, say nothing about the difference. What counts is the 40 where they differ. If both were equally good, each would win about half, like throwing a coin.',
       'With a coin, a result of 25 to 15 or more uneven comes in about 15% of the cases. That is too often to be sure. 30 to 10 would come in 0.2%, and that would convince. This comparison is called McNemar’s test. It finds real differences with far fewer cases than comparing the two percentages. And if you are not sure, then "we do not know yet" is the right answer in the report, and 200 more cases are the right step.'],
      table(['', 'B right', 'B wrong'], [['A right', '145', '15'], ['A wrong', '25', '15']], [], 'Only the 25 and the 15 tell you something.'),
      ['Which cases tell you which version is better?', 'Those where the two differ', 'Those that both versions get right', 'Those that both get wrong', 'Where both are equal, there is nothing to compare.'],
      `from math import comb
def chance(b, a):                    # like throwing a coin a + b times
    n, high = a + b, max(a, b)
    return min(1, 2 * sum(comb(n, k) for k in range(high, n + 1)) / 2 ** n)
print(f'{chance(25, 15):.3f} {chance(30, 10):.3f}')`, '0.154 0.002'),
    Q('peeking', 'You look at the A/B test every day and stop as soon as B wins. What is wrong with that?',
      'You give chance many tries. Sooner or later, B is ahead by luck, and exactly then you stop.',
      ['The usual limit of 5% is made for one single look at the end. If you look each day for two weeks and stop at the first "clear" result, you call two equal versions different in about 20 to 25% of the tests.',
       'So: calculate the number of users beforehand and look at the result only then. If you must look earlier, use a method made for it (sequential testing), which asks for stronger proof at the early looks. One thing you may always check daily: whether B does harm. A stop because of errors is not a claim that something is better.'],
      plot('looks at the result', 'false winner (%)', [['chance of a false winner', [5, 14, 19, 22, 25]]], 'Points at 1, 5, 10, 15 and 20 looks. Both versions are equal.'),
      ['Two versions are equally good. You look 15 times and stop at the first clear result. What happens?', 'You often name a false winner', 'You always find the truth', 'The test gets shorter without harm', 'Each look is another chance for luck.'],
      `import random, math
def false_winner(looks, users=100, tests=1500):
    random.seed(7); wrong = 0
    for _ in range(tests):
        gap = n = 0
        for _ in range(looks):
            gap += random.gauss(0, math.sqrt(2 * users)); n += users
            if abs(gap) / math.sqrt(2 * n) > 1.96:
                wrong += 1; break
    return wrong / tests
print(false_winner(1) < 0.07, false_winner(15) > 0.17)`, 'True True'),
    Q('fit-to-test', 'The score climbs to 97%, but users do not notice anything. What happened?',
      'You have fitted the prompt to your test set. It knows these cases by now, but not the next ones.',
      ['This happens without any bad intention. You look at a wrong case, add a sentence that repairs exactly this one, and so on, forty times. In the end the prompt is a list of patches. The same happens if test cases slip into the examples of the prompt.',
       'The cure: keep a part of the cases locked away, look at its score only before a release, and never at its single cases. If the open set shows 97% and the locked one 84%, then 84% is the truth. And renew the set regularly from real questions. A test set that has not changed for a year measures last year.'],
      plot('changes to the prompt', 'score (%)', [['open set', [78, 86, 91, 95, 97]], ['locked set', [78, 84, 85, 85, 84]]], 'Points after 0, 10, 20, 30 and 40 changes.'),
      ['Open set 97%, locked set 84%. Which number do you report?', '84%', '97%', 'The average of both', 'Only the locked one shows how it does with new questions.'],
      `examples = {'Where is my order?', 'Can I return this?'}                 # in the prompt
tests = ['Where is my order?', 'When do you open?', 'can i return this?']
norm = lambda t: t.lower().strip(' ?!.')
print([t for t in tests if norm(t) in {norm(e) for e in examples}])`, "['Where is my order?', 'can i return this?']"),
    Q('honest-share', 'Your judge says "12% of the answers are bad". The judge itself makes mistakes. What is the true share?',
      'Correct it with what you know about the judge: how many bad ones it finds, and how many good ones it wrongly marks as bad.',
      ['Say it finds 80% of the bad ones and marks 5% of the good ones as bad. Then the measured share is made of two parts: 0.80 times the true share, plus 0.05 times the rest. Solve this for the true share: (0.12 - 0.05) / (0.80 - 0.05) = 9.3%.',
       'Without the correction you report 12%. And it becomes really wrong with small shares: if truly nothing is bad, this judge still reports 5%. So check the judge with labels from people, and do it again when the app changes, because its two numbers depend on the kind of answers. If the result is below zero, then the judge has changed, and you should not simply write zero.'],
      flow([['Judge says', '12% bad'], ['Take away false alarms', '- 5%'], ['Divide by', '80% - 5%'], ['True share', 'about 9.3%']]),
      ['The judge marks 5% of all good answers as bad. All the answers are good. What does it report?', '5% bad', '0% bad', '95% bad', 'These are only its own false alarms.'],
      `def true_share(measured, finds, false_alarm):
    return (measured - false_alarm) / (finds - false_alarm)
print(f'{true_share(0.12, 0.80, 0.05):.1%} {true_share(0.05, 0.80, 0.05):.1%}')`, '9.3% 0.0%'),
    Q('eval-pyramid', 'Your tests cost $400 per run and take two hours. Nobody runs them any more. What do you do?',
      'Build them like a pyramid: many cheap code checks at every change, a middle layer with a judge before each release, and few expensive ones with people once a week.',
      ['First look at what the cases bring. Those that have been right in every version for months cost money and tell you nothing. Move them to the weekly run. Those that change often go to the front. Then save the answers: if neither prompt, model nor input has changed, take the answer from last time.',
       'Run them in parallel and stop early: if 15 of the first 40 cases fail, you need not wait for the other 400. A judge can be a small model, if it agrees with the expert almost as often as the large one. Check this, do not assume it. The aim is simple: the first answer in under five minutes. A test that takes longer is left out in a hurry, and in a hurry you need it most.'],
      layers([['People', 'once a week, 50 cases'], ['Judge model', 'before a release, 300 cases, 20 min'], ['Code checks', 'at every change, 1,000 cases, 2 min']]),
      ['Which tests run at every small change?', 'Cheap checks in code', 'The reviews by experts', 'All of the tests there are', 'They are fast and cost almost nothing.'],
      `import hashlib, json
saved, calls = {}, 0
def answer(model, prompt, text):
    global calls
    key = hashlib.sha256(json.dumps([model, prompt, text]).encode()).hexdigest()
    if key not in saved:
        calls += 1
        saved[key] = f'answer to {text}'         # stands for a model call
    return saved[key]

for prompt in ('v1', 'v1', 'v2'):
    for text in ('a', 'b', 'c'):
        answer('small', prompt, text)
print(calls, 'calls for 9 questions')`, '6 calls for 9 questions'),
  ],
};
