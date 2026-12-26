import { Q, flow, table, vs, layers, steps, plot, loop } from '../kit.js';

export default [
  Q('build-harness', 'Interview task: write a small program that tests two versions of an AI app and says whether the new one may go live.',
    'Cases with an id and checks, both versions on the same cases, a list of what got better and worse, and a clear decision at the end.',
    ['Begin with the shape of the data. A case has an id, an input, the facts that must be in the answer, and a mark "must pass". With an id you can compare the same case over weeks, even if the order changes.',
      'Run each case on its own: if one breaks with an error, it counts as failed and the others go on. Otherwise you lose the whole run because of one timeout. For real calls, run ten at the same time and save every answer, so that you can judge again without paying again.',
      'The decision is the point that many forget. Say it in one line, with a reason: "Stop: refund is a must-pass case and fails". Then name what you would add with more time: several runs per case, a judge for soft things, and the coin test that tells you whether the difference could be luck.'],
    flow([['Cases', 'id, input, facts, must pass'], ['Both versions', 'same cases'], ['Compare', 'better and worse'], ['Decide', 'go or stop, with a reason']]),
    ['One case breaks off with a timeout. What does the program do?', 'Count it as failed and go on', 'Stop the whole run at this point', 'Leave it out of the result', 'If you left it out, the score would look better than it is.'],
    `CASES = [{'id': 'refund', 'q': 'refund?', 'facts': ['14 days'], 'must': True},
         {'id': 'open', 'q': 'open?', 'facts': ['9'], 'must': False},
         {'id': 'post', 'q': 'postage?', 'facts': ['free'], 'must': False}]

def run(app):
    result = {}
    for case in CASES:
        try:
            text = app(case['q'])
            result[case['id']] = all(f in text for f in case['facts'])
        except Exception:
            result[case['id']] = False
    return result

def decide(old, new):
    broken = [c['id'] for c in CASES if c['must'] and not new[c['id']]]
    if broken:
        return f'stop: {broken} must pass'
    return 'go' if sum(new.values()) >= sum(old.values()) else 'stop: worse than before'

old = run({'refund?': '14 days', 'open?': 'from 9', 'postage?': 'you pay'}.__getitem__)
new = run({'refund?': 'any time', 'open?': 'from 9', 'postage?': 'free'}.__getitem__)
print(sum(old.values()), sum(new.values()), decide(old, new))`, "2 2 stop: ['refund'] must pass"),
  Q('users-say-worse', 'Users say: "It has got worse." Your scores have not changed. How do you find out who is right?',
    'Believe the users first, and look for what the score does not see. Read their conversations, split the numbers into groups, and compare the questions with those in the test set.',
    ['Ask for ten examples and look at their traces. That takes an hour and often solves it. Typical finds: the answers are right but twice as long; the app is slower in the evening; a document is out of date; only one language is affected.',
      'Then split the numbers: by language, customer group, topic, device, and length of the conversation. An average of 90% can hide a group with 55%. And the mix can change: if more hard questions come in, the total falls although each group is as good as before. Or the other way round, and the average hides a real loss.',
      'If the scores really do not see it, then the test is wrong and not the user. Add the new cases, and check whether the judge ever looks at length or tone. Say in the interview how you close the loop: tell the users what was found, and watch the group that complained for two weeks by itself.'],
    table(['Language', 'Questions last month', 'Passed', 'Questions now', 'Passed'], [['English', '900', '92%', '700', '92%'], ['Hindi', '100', '70%', '300', '58%'], ['All', '1,000', '90%', '1,000', '82%']], [1]),
    ['The average stays at 90%, but one group complains. What do you do?', 'Look at the numbers of this group alone', 'Explain to them that 90% is good', 'Wait until the average falls as well', 'The average can hide a small group completely.'],
    `month = {'English': (900, 0.92), 'Hindi': (100, 0.70)}
now = {'English': (700, 0.92), 'Hindi': (300, 0.58)}
average = lambda groups: sum(n * p for n, p in groups.values()) / sum(n for n, _ in groups.values())
print(f'{average(month):.1%} -> {average(now):.1%}')
old_quality = {g: (now[g][0], month[g][1]) for g in now}      # new mix, old quality
print(f'only the mix: {average(old_quality):.1%}')`, '89.8% -> 81.8%\nonly the mix: 85.4%'),
  Q('monitor-design', 'Design the monitoring for an assistant with a million conversations a day.',
    'Cheap signals for all of them, a judge for a small random part, people for a tiny part, and alarms only for what somebody must do something about.',
    ['All conversations: errors, time, tokens, cost, why it stopped, whether the user asked again. That is a few numbers per call and costs almost nothing. Keep the full texts for only a part of them, without private data, and with a date on which they are deleted.',
      'The judge gets, say, 5,000 by chance each day. That gives the share of bad answers to within about half a point. In addition come the suspicious ones for the team to read. People read 100 a week and check the judge at the same time.',
      'Alarms: a fast one (errors have been five times normal for five minutes) wakes somebody up. A slow one (quality 3 points below last week) writes a ticket. Each alarm names the first step to take. If nobody ever acts on an alarm, delete it. And test the alarm itself: build in a mistake for 1% on purpose and see whether it rings.'],
    layers([['1,000,000', 'numbers for every conversation'], ['5,000', 'judged by a model, by chance'], ['300', 'suspicious ones, sorted by type'], ['15', 'read by people each day']]),
    ['Which event should wake somebody at night?', 'Errors at five times the normal rate', 'Quality one point below last week', 'A user who clicked thumbs down', 'It hits many people now, and somebody can do something about it.'],
    `import math
def margin(p, n):
    return 1.96 * math.sqrt(p * (1 - p) / n)
print(f'5,000 judged: 4% +- {margin(0.04, 5000):.1%}')

def alarm(minutes, normal, factor=5, last=5):
    return all(rate > factor * normal for rate in minutes[-last:])
print(alarm([0.002, 0.03, 0.002, 0.002, 0.002], 0.003), alarm([0.02, 0.03, 0.03, 0.04, 0.03], 0.003))`, '5,000 judged: 4% +- 0.5%\nFalse True'),
  Q('judge-wrong', 'Your judge model agrees with the expert in only 70% of the cases. How do you make it better?',
    'Read the cases where they disagree. Some are unclear rules, some are mistakes of the expert, and only the rest are mistakes of the judge.',
    ['First let a second expert mark the same answers. If two people agree in only 75%, then no model can do better, because the rule itself is unclear. Then talk about the rule and not about the prompt.',
      'Next split the question. "Is the answer good?" becomes three: Is each fact in the sources? Does it answer what was asked? Is the tone fine? One narrow question at a time is judged much more reliably. Let the judge write the reason first and the mark after it, and give it two or three hard examples with the marks of the expert.',
      'Work on one half of the examples and measure on the other. Look at both kinds of mistakes separately and decide which is worse. If the judge guards the release, a missed bad answer is worse. Write the version of the judge next to every score. If you change the judge, then old and new scores cannot be compared, and you must run the old answers again.'],
    steps([['70%', 'one question: "good or bad?"', 'start'], ['78%', 'rule made clear with the experts', ''], ['86%', 'three narrow questions', ''], ['91%', 'three hard examples added', 'as good as two people']]),
    ['Two experts agree with each other in only 75%. What do you repair first?', 'The rule, which is not clear', 'The judge, with a larger model', 'The answers of the app', 'If people do not agree, the model cannot know what is wanted.'],
    `experts = [('a', 1, 1), ('b', 1, 0), ('c', 0, 0), ('d', 1, 1), ('e', 0, 1), ('f', 0, 0), ('g', 1, 1), ('h', 1, 1)]
judge = {'a': 1, 'b': 0, 'c': 0, 'd': 0, 'e': 1, 'f': 0, 'g': 1, 'h': 1}
clear = {i: x for i, x, y in experts if x == y}
print('experts agree', len(clear), 'of', len(experts))
print('judge on clear cases', sum(judge[i] == m for i, m in clear.items()), 'of', len(clear))
print('to discuss', [i for i, x, y in experts if x != y])`, "experts agree 6 of 8\njudge on clear cases 5 of 6\nto discuss ['b', 'e']"),
  Q('prompt-pipeline', 'Ten people in the company change prompts, and every week something breaks. Design a process.',
    'One place for prompts, a version for every change, automatic tests, a slow release, and a button to go back. Make the right way the easiest way.',
    ['People change prompts in the live system because it is quick. A rule alone does not help against this. Give them a page where they can try a change on 50 real cases and see at once what gets better and worse. Then they will use it gladly.',
      'A change goes like this: a suggestion with a reason, the tests run, somebody who owns this prompt says yes, 5% of the users, and then all. Texts and model settings belong together in one version, because a prompt that fits one model may fail with another. The app loads the version by name, and the last good one is kept ready in case the prompt store is down.',
      'Shared parts are the hidden trap. If the block "tone of voice" is used in twelve prompts, then changing it needs the tests of all twelve. So keep a list of what uses what. And measure the process as well: how long from idea to users, how many changes were taken back. If it takes three weeks, people will find a way round it.'],
    loop([['Suggest', 'with a reason'], ['Test', 'better and worse'], ['Yes', 'from the owner'], ['5%, then all', 'way back ready'], ['Watch', '']]),
    ['A block of text is used in twelve prompts, and somebody changes it. What must run?', 'The tests of all twelve', 'The tests of the block alone', 'No tests, it is only text', 'Each of the twelve prompts has changed.'],
    `uses = {'refund': ['tone', 'rules'], 'status': ['tone'], 'report': ['format']}
parts = {'tone': 3, 'rules': 7, 'format': 1}
def tests_for(changed):
    return [prompt for prompt, blocks in uses.items() if changed in blocks]
def version(prompt):
    return prompt + ''.join(f'-{b}{parts[b]}' for b in uses[prompt])
print(tests_for('tone'), version('refund'))
parts['tone'] += 1
print(version('refund'), version('report'))`, "['refund', 'status'] refund-tone3-rules7\nrefund-tone4-rules7 report-format1"),
];
