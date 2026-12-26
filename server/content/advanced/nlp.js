import { Q, flow, steps, table, vs, bars } from '../kit.js';

export default [
  Q('rag-wrong', 'Your document assistant gives wrong answers. How do you find out which part is guilty?',
    'Look at the two halves separately. First: was the right passage among the found texts? If not, repair the search. If yes, repair the answer.',
    ['Take 50 real questions, and note by hand which passage contains the answer. Then measure how often it is in the first 5 results (recall@5). Without this list, you only guess.',
      'If the search is guilty: pieces are cut in the wrong place, tables are broken, or the question uses other words than the text. Combined search with words and vectors, and a re-ranker, help most.',
      'If the passage was there and the answer is still wrong: too many texts, two versions that contradict each other, or the model used its own knowledge. Allow "I cannot find this in the documents", and demand a source for each sentence. Then check the source by program: does the quote really stand there?'],
    flow([['Right text found?', 'recall@5'], ['No', 'repair the search'], ['Yes', 'answer based on it?'], ['No', 'repair the instructions']]),
    ['recall@5 is 55%. What is the best answer rate you can expect?', 'about 55%', 'about 100% with a better model', 'about 5%', 'What is not found cannot be answered correctly from the documents.'],
    `questions = {                      # found pieces (best first), right piece
    'holiday days': (['p4', 'p9', 'p2'], 'p9'),
    'sick leave':   (['p1', 'p7', 'p3'], 'p8'),
    'parental':     (['p5', 'p2', 'p6'], 'p5'),
}
recall = sum(right in found for found, right in questions.values()) / len(questions)
mrr = sum(1 / (found.index(right) + 1) if right in found else 0 for found, right in questions.values()) / len(questions)
print(round(recall, 2), mrr)`, '0.67 0.5'),
  Q('rerank', 'Vector search finds 50 texts, but the best one is at place 14. How do you bring it to the top?',
    'Add a second step: a re-ranker reads the question and each text together and gives a better order. You then keep the first 5.',
    ['Vector search makes one vector for the question and one for each text, without seeing them together. That is fast, but details get lost, such as "not" or a version number.',
      'A re-ranker (cross-encoder) puts both texts into one model. It is much more exact and much slower. So it sees only the 50 candidates, never the whole collection.',
      'It can only sort what is already there. If the right text is not among the 50, get more candidates or improve the first search. Measure the time too: 50 pairs cost around 50 to 200 ms. Often this lets you send 5 good texts to the language model instead of 20. The answer is then better and also cheaper.'],
    flow([['1 million texts', ''], ['Vector search', '50 candidates, 10 ms'], ['Re-ranker', 'reads in pairs, 100 ms'], ['Best 5', 'to the language model']]),
    ['The right text is not among the 50 candidates. What does the re-ranker do?', 'Nothing useful, it can only sort what is there', 'It searches the whole collection again', 'It writes the missing text', 'Then the first step must get better.'],
    `question = {'refund', 'without', 'receipt'}
texts = {'a': 'refund with receipt in 30 days', 'b': 'refund without receipt only as voucher', 'c': 'opening hours'}
first = ['a', 'c', 'b']                                              # order of the vector search
pair_score = lambda name: len(question & set(texts[name].split()))   # stands for the cross-encoder
print(sorted(first, key=pair_score, reverse=True))`, "['b', 'a', 'c']"),
  Q('label-noise', 'Your text classifier is stuck at 85%, whatever model you try. What could be the reason?',
    'Perhaps the labels are wrong or unclear. If two people agree in only 85% of the cases, no model can be measured above that.',
    ['Let two people label the same 200 texts, and calculate Cohen’s kappa. It shows how much better than chance they agree. Below 0.6, the rules are not clear enough.',
      'Then read the 50 mistakes in which the model was most certain. Often the model is right and the label is wrong. This is the best hour you can spend.',
      'Write better rules with examples for the difficult cases: "Delivery late but product good" is what? Perhaps one text needs two labels. Clean the test set first, because otherwise you do not see any progress. Labels from a language model are cheap and useful, but check a sample by hand. They have their own systematic mistakes.'],
    table(['', 'B: good', 'B: bad'], [['A: good', '45', '5'], ['A: bad', '10', '40']]),
    ['Two people agree in 90% of the cases, but 90% of all texts are "good". Is this a strong agreement?', 'No, much of it happens by chance', 'Yes, 90% is always strong', 'Yes, if there are more than 100 texts', 'If both say "good" 90% of the time, they agree by chance in 82% of the cases.'],
    `def kappa(both_good, a_only, b_only, both_bad):
    n = both_good + a_only + b_only + both_bad
    agree = (both_good + both_bad) / n
    a, b = (both_good + a_only) / n, (both_good + b_only) / n
    chance = a * b + (1 - a) * (1 - b)
    return round((agree - chance) / (1 - chance), 2)

print(kappa(45, 5, 10, 40), kappa(85, 5, 5, 5))`, '0.7 0.44'),
  Q('extract-fields', 'You must read name, amount and date from 100,000 invoices a month. How do you build this?',
    'Let a language model return JSON with a fixed schema. Then check everything that a program can check, and send only the unclear cases to people.',
    ['Checks find most mistakes: do the items add up to the total? Is the date possible? Does the tax number have the right check digit? Does the amount really appear in the text? If one fails, ask the model once more with the error message.',
      'Allow `null`, and say when to use it. If a field is required, the model invents something.',
      'Think of the cost: a small model for the simple 90%, and a large one for the rest. For five suppliers with a fixed form, simple rules are cheaper and never change their mind. Measure each field separately. 98% for the amount and 80% for the date is not "89% good". And keep the original with the position in the text, so that a person can check with one look.'],
    flow([['Invoice', 'text or picture'], ['Model', 'JSON with a schema'], ['Checks', 'sum, date, number'], ['All fine', 'save'], ['Not fine', 'to a person']]),
    ['Why must the schema allow null?', 'Otherwise the model invents missing values', 'Because JSON has no empty text', 'It makes the answer shorter', 'If it has to fill in something, it will.'],
    `invoice = {'items': [120.0, 80.5], 'total': 200.5, 'date': '2026-02-30'}

from datetime import date
def problems(x):
    out = []
    if abs(sum(x['items']) - x['total']) > 0.01:
        out.append('total')
    try:
        date.fromisoformat(x['date'])
    except ValueError:
        out.append('date')
    return out

print(problems(invoice))`, "['date']"),
  Q('near-duplicates', 'You have 10 million texts for training, and many are almost the same. How do you find them without comparing all pairs?',
    'Make a short fingerprint of each text with MinHash. Similar texts get similar fingerprints, and texts with an equal part land in the same box. Compare only within a box.',
    ['Comparing all pairs would be 50 trillion comparisons. An exact hash of the whole text finds only complete copies, because one changed letter gives a different hash.',
      'Cut the text into short overlapping pieces (shingles). The similarity of two texts is: shared pieces divided by all pieces (Jaccard). MinHash estimates this number from about 128 small numbers.',
      'Why it matters: repeated texts make a model learn them by heart, and it may repeat private data word for word. And if test texts are also in the training data, all your results are too good. So always compare training and test with the same method. For texts with the same meaning in other words, use vectors instead.'],
    table(['Text', 'Pieces shared', 'Similarity'], [['"the cat sat" and "the cat sits"', 'the cat', '1 of 3'], ['exact copy', 'all', '1.0'], ['other topic', 'none', '0']]),
    ['Why is an exact hash of each text not enough?', 'One changed letter gives a completely different hash', 'Hashes need too much memory', 'Two different texts often have the same hash', 'So it finds only perfect copies.'],
    `def pieces(text, n=2):
    words = text.split()
    return {tuple(words[i:i + n]) for i in range(len(words) - n + 1)}

def similar(a, b):
    a, b = pieces(a), pieces(b)
    return round(len(a & b) / len(a | b), 2)

print(similar('the cat sat on the mat', 'the cat sat on the sofa'), similar('the cat sat', 'stocks fell today'))`, '0.67 0.0'),
];
