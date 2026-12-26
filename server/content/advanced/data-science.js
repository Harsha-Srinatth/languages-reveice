import { Q, flow, steps, table, vs, bars, plot } from '../kit.js';

export default [
  Q('srm', 'Your A/B test should split 50 to 50, but you see 50,500 and 49,500 people. Can you use the result?',
    'No. Such a difference almost never happens by chance with so many people. This is called sample ratio mismatch: something in the test is broken.',
    ['Check with a chi-square test. Here it gives 10, which means a probability of about 0.2%. Check this before you look at any result.',
      'Causes: the new page is slower and some people leave before they are counted, bots are treated differently, a redirect exists only in one group, or the assignment was changed during the test.',
      'You cannot repair it by removing people until it fits. The missing people are not random. Often they are exactly the ones who did not like the new version, so the rest looks too good. Find the cause, repair it, and start again. Compare the groups by browser, country and day, to see where the difference comes from.'],
    table(['Group', 'Expected', 'Seen'], [['A', '50,000', '50,500'], ['B', '50,000', '49,500']]),
    ['The split is broken, but the result is very positive. What do you do?', 'Do not use it, and look for the cause', 'Use it, because the effect is large', 'Remove people from A until it fits', 'The missing people can be the reason for the good result.'],
    `import math
seen, expected = [50_500, 49_500], [50_000, 50_000]
chi2 = sum((s - e) ** 2 / e for s, e in zip(seen, expected))
p = math.erfc(math.sqrt(chi2 / 2))            # one degree of freedom
print(chi2, round(p, 4))`, '10.0 0.0016'),
  Q('peeking', 'You look at the A/B test every day and stop as soon as p is below 0.05. What is wrong with that?',
    'Each look is another chance for a false alarm. With daily looks, even two equal versions show a "winner" in 20 to 30% of all tests, instead of 5%.',
    ['The p-value moves up and down during the test. If you wait for the first moment below 0.05, you will often catch a random swing.',
      'Decide the length before you start, from the smallest effect that would matter to you. Run for whole weeks, because Monday and Sunday differ.',
      'If you need to look earlier, use a method that is made for it: sequential tests, or always-valid confidence intervals. They ask for more proof at the beginning. You may look at any time for damage, though. If sales fall by half, stop at once. Stopping for harm and stopping for joy are two different things.'],
    plot(['1', '5', '10', '15', '20'], 'false alarms in %', [['daily looks', [5, 14, 19, 22, 25]], ['one look at the end', [5, 5, 5, 5, 5]]], 'Two equal versions. Days on the x-axis.'),
    ['Two versions are equal. How often does a single look at the end show p < 0.05?', 'in about 5% of the tests', 'never', 'in about 25% of the tests', 'That is exactly what the limit of 0.05 means.'],
    `import random
random.seed(4)
def false_alarm(looks, per_look=200):
    diff = n = 0
    for _ in range(looks):
        diff += sum(random.gauss(0, 1) for _ in range(per_look))
        n += per_look
        if abs(diff / n ** 0.5) > 1.96:
            return True
    return False

one = sum(false_alarm(1) for _ in range(400)) / 400
daily = sum(false_alarm(15) for _ in range(400)) / 400
print(one < 0.09, daily > 0.15)`, 'True True'),
  Q('bootstrap', 'How do you get a confidence interval for a median, or for any number without a formula?',
    'With the bootstrap. Draw a new sample of the same size from your data, with putting back. Calculate the number. Repeat 10,000 times, and take the middle 95%.',
    ['It treats your sample as a small picture of the world, and asks: how much would the result change if I had met other people?',
      'It works for almost anything: medians, ratios, the difference between two models, the AUC. You need no normal distribution.',
      'It does not do magic. It cannot see what is missing in your sample. With 10 values it is not reliable, and for the maximum it fails. If your rows belong together, for example many orders of one customer, draw whole customers and not single orders. Otherwise the interval is much too narrow. This is the most common mistake in practice.'],
    flow([['Your 200 values', ''], ['Draw 200', 'with putting back'], ['Calculate the median', '10,000 times'], ['Middle 95%', 'your interval']]),
    ['Each customer has about 20 orders. What do you draw?', 'Whole customers', 'Single orders', 'Only the first order of each', 'Orders of one person are similar. Drawing them singly pretends that you have more information than you do.'],
    `import random
random.seed(1)
waits = [2, 3, 3, 4, 4, 5, 5, 6, 7, 9, 12, 30]

def median(x):
    x = sorted(x); m = len(x) // 2
    return (x[m] + x[m - 1]) / 2 if len(x) % 2 == 0 else x[m]

draws = sorted(median(random.choices(waits, k=len(waits))) for _ in range(5000))
low, high = draws[125], draws[-126]
print(median(waits), low <= median(waits) <= high, high - low < 6)`, '5.0 True True'),
  Q('regression-mean', 'You coach the 10 worst shops, and next month they are better. Did the coaching work?',
    'You cannot know. The worst shops of a month were partly unlucky. Without any help, most of them would be better next month. This is called regression to the mean.',
    ['Every result is ability plus luck. If you choose the most extreme ones, you mostly choose extreme luck. And luck does not repeat.',
      'It works the other way too: the best shops of this month are usually worse next month. It is not because praise made them lazy.',
      'The only honest way is a comparison group. Take the 20 worst, choose 10 of them at random for coaching, and compare the two halves. If you cannot, compare with similar shops of earlier years. You meet this everywhere: new medicine for people at their worst moment, a new trainer after five defeats, and "our worst pages improved after the redesign".'],
    vs(['Before', 'The worst 10', 'Little ability', 'and bad luck'], ['After', 'Same ability', 'Normal luck', 'Better without help']),
    ['How do you find out whether the coaching works?', 'Coach a random half of the worst shops and compare', 'Compare the worst shops before and after', 'Compare them with the best shops', 'Both halves regress to the mean. The rest of the difference is the coaching.'],
    `import random
random.seed(3)
ability = [random.gauss(100, 5) for _ in range(500)]
month = lambda: [a + random.gauss(0, 15) for a in ability]
first, second = month(), month()                     # nobody got any help

worst = sorted(range(500), key=lambda i: first[i])[:50]
mean = lambda x: sum(x[i] for i in worst) / 50
print(mean(second) - mean(first) > 15)`, 'True'),
  Q('survival', 'How long do customers stay on average, if most of them are still customers today?',
    'Do not leave out those who are still there, and do not count today as their end. Use survival analysis: the Kaplan-Meier curve handles both.',
    ['If you take only those who left, you find the short stories, and the average is much too low. The others are "censored": you know only that they stayed at least until today.',
      'The idea: for each month, look at those who were still there at its beginning, and calculate the share that stayed. Multiply these shares. Somebody who joined three months ago helps for months 1 to 3 and then leaves the calculation.',
      'Give the median and not the average, because you often do not know the end of the curve. To compare groups, use the log-rank test, and for several reasons at once, a Cox model. The result there is a hazard ratio: 0.8 means 20% lower risk of leaving at any time. The same tools work for machines until failure and employees until they quit.'],
    plot(['0', '1', '2', '3', '4'], 'still customers', [['share', [1, 0.83, 0.67, 0.44, 0.44]]], 'Months since joining.'),
    ['You average only the customers who have already left. What happens?', 'The time comes out too short', 'The time comes out too long', 'Nothing, if there are enough of them', 'Everyone who stays long is missing.'],
    `people = [(1, True), (2, True), (2, False), (3, True), (4, False), (4, False)]   # (months, has left)

share, curve = 1.0, []
for month in sorted({m for m, left in people if left}):
    there = sum(m >= month for m, _ in people)
    gone = sum(m == month and left for m, left in people)
    share *= 1 - gone / there
    curve.append((month, round(share, 2)))
print(curve)`, '[(1, 0.83), (2, 0.67), (3, 0.44)]'),
];
