import { Q, flow, steps, table, vs, bars, plot } from '../kit.js';

export default [
  Q('recommender', 'Design the recommendations for an online shop with a million products.',
    'Work in two stages. First, find a few hundred possible products quickly. Then a better, slower model puts them in order.',
    ['The first stage must be fast, so it compares vectors: people and products get numbers, and near ones fit together. Add simple sources too, such as "bought together" and "popular in your city".',
      'The second stage knows more: price, time of day, the last clicks. It predicts a click or a purchase. A last step applies rules: nothing sold out, not five black shoes in a row, and a few new products that nobody knows yet.',
      'Talk about the traps. The model sees only what was shown, and position 1 gets clicks because it is position 1. So show a small part at random, and learn from it. For new customers without history, use popular products and ask for interests. In the end, an A/B test on sales decides, and not the offline value.'],
    flow([['1,000,000', 'all products'], ['500', 'fast vector search'], ['50', 'ranking model'], ['10', 'rules and variety']]),
    ['Why not rank all million products with the good model?', 'It would take too long for each visitor', 'The model can only read 50 products', 'Customers do not want exact results', 'The first stage removes 99.95% cheaply.'],
    `people = {'Asha': [0.9, 0.1]}
products = {'running shoes': [0.8, 0.2], 'cook book': [0.1, 0.9], 'yoga mat': [0.7, 0.3]}

def score(a, b):
    return sum(x * y for x, y in zip(a, b))

near = sorted(products, key=lambda p: -score(people['Asha'], products[p]))[:2]   # stage 1
in_stock = {'yoga mat', 'cook book'}
print(near, [p for p in near if p in in_stock])                                  # rules`, "['running shoes', 'yoga mat'] ['yoga mat']"),
  Q('threshold-cost', 'A fraud model gives a probability. From which value on do you block a payment?',
    'Not simply from 50%. Calculate what each mistake costs, and choose the value with the lowest total cost.',
    ['A missed fraud may cost 100 euros, and a wrongly blocked customer 5 euros. Then it is worth blocking already from a low probability: 5 ÷ (100 + 5), which is about 5%.',
      'This simple formula is only right if the probabilities are honest (calibrated). If the model says 5%, about 5 of 100 such cases must really be fraud. Check this first.',
      'Often three ways are better than two: let it pass, ask for a second check, or block. Then the limit also depends on people: if the team can check 200 cases a day, take the 200 with the highest expected loss, which is probability × amount. Look at the limit again every few months, because fraud changes.'],
    bars([['limit 50%', 200], ['limit 20%', 100], ['limit 5%', 10]], ' € cost', 'The same model on six payments, with three different limits.'),
    ['A missed case costs 90, and a false alarm costs 10. From which probability should you act?', '10%', '50%', '90%', '10 ÷ (90 + 10) = 0.1.'],
    `cases = [(0.9, 1), (0.3, 1), (0.15, 0), (0.08, 1), (0.06, 0), (0.01, 0)]   # (model says, is fraud)

def cost(limit, missed=100, alarm=5):
    return sum(missed if fraud and p < limit else alarm if not fraud and p >= limit else 0
               for p, fraud in cases)

for limit in (0.5, 0.2, 0.05):
    print(limit, cost(limit))`, '0.5 200\n0.2 100\n0.05 10'),
  Q('time-split', 'You predict sales. Cross-validation shows an error of 3%, but in real use it is 12%. Why?',
    'Normal cross-validation mixes the days. The model learned from Thursday to predict Wednesday. For data over time, always train on the past and test on the future.',
    ['Do it several times: train until March and test April, train until April and test May. This is called walk-forward validation, and it shows how much the error changes.',
      'Leave a gap if your features look back or your answer comes late. If you predict seven days ahead, the last seven days before the test must not be in the training.',
      'The same mistake exists without time. If one patient has ten pictures, all ten must be on the same side. Otherwise the model recognises the patient and not the disease. Before any model, calculate a simple one, such as "the same as last week". Many complicated models do not beat it.'],
    table(['Round', 'Train', 'Test'], [['1', 'Jan to Mar', 'April'], ['2', 'Jan to Apr', 'May'], ['3', 'Jan to May', 'June']]),
    ['Several X-rays of the same patient are in training and test. What is the problem?', 'The test result looks better than it is', 'The model learns too slowly', 'The test set becomes too small', 'The model can recognise the patient. Split by patient.'],
    `sales = [100, 102, 105, 103, 110, 112, 115, 113]     # one number per week

def walk_forward(data, start):
    for t in range(start, len(data)):
        yield data[:t], data[t]                      # only the past is known

errors = [abs(past[-1] - real) for past, real in walk_forward(sales, 4)]   # guess: same as last week
print(errors, sum(errors) / len(errors))`, '[7, 2, 3, 2] 3.5'),
  Q('explain-model', 'A bank model refuses a loan. The customer asks why. What do you answer?',
    'Give the reasons for this one case, for example with SHAP values. They split the difference to an average customer among the features.',
    ['Global importance ("income matters most") does not answer this. The customer wants to know what counted for them.',
      'The idea of SHAP: add the features in every possible order, and measure how much each one changes the result on average. Together, the parts give exactly the prediction minus the average.',
      'Be honest about the limits. SHAP explains the model, not the world: "ice cream causes sunburn" can be a correct explanation of a bad model. Features that belong together share the credit in strange ways. For decisions about people, a simple model that everyone can read is often the better choice, and in some countries, clear reasons are required by law. Also check for unfairness: a postcode can stand for origin.'],
    steps([['Average customer', '', '60 points'], ['Income', '+10', '70'], ['Late payments', '−35', '35'], ['Age of the account', '−5', '30 points']], 'Each reason moves the result, from the average to this customer.'),
    ['The average is 60 points, and this customer has 30. What do all SHAP values together give?', '−30', '30', '90', 'They explain the difference: 30 − 60.'],
    `from itertools import permutations

average = {'income': 40, 'late': 1}
customer = {'income': 50, 'late': 4}
model = lambda x: 2 * x['income'] - 10 * x['late'] - 10

def shap(name):
    total = 0
    orders = list(permutations(average))
    for order in orders:
        x = dict(average)
        for f in order:
            before = model(x)
            x[f] = customer[f]
            if f == name:
                total += model(x) - before
    return total / len(orders)

print(model(average), {f: shap(f) for f in average}, model(customer))`, "60 {'income': 20.0, 'late': -30.0} 50"),
  Q('serving-skew', 'The model is good in the notebook and bad in production, from the first day. What do you check?',
    'Usually the features are calculated differently. Training used Python and one table, and production uses another program. This is called training-serving skew.',
    ['Test it directly: take 1,000 real requests from production, with the features as they were then. Calculate the same features again with the training code, and compare number by number.',
      'Typical differences: other rounding, another time zone, a missing value that is 0 in one place and −1 in the other, or a value that arrives a day late in reality. In training, "orders in the last 7 days" was complete. Live, the last hours are missing.',
      'The best cure is one piece of code for both. A feature store helps, and so does this simple trick: save the features at the moment of each prediction, and train the next model on them. Then the model learns from exactly what it will see. If the model was good at first and got worse over months, it is drift, and not this.'],
    flow([['Request in production', 'save its features'], ['Same request again', 'training code'], ['Compare', 'column by column'], ['Difference', 'here is the mistake']]),
    ['How do you tell this problem apart from drift?', 'It is there from the first day', 'It only appears after months', 'It only affects large models', 'Drift grows slowly, because the world changes.'],
    `live     = {'age': 34, 'orders_7d': 2, 'city': 'pune'}
training = {'age': 34, 'orders_7d': 5, 'city': 'Pune'}     # same customer, same moment
print([name for name in live if live[name] != training[name]])`, "['orders_7d', 'city']"),
];
