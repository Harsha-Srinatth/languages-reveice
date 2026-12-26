import { Q, flow, steps, table, vs, bars } from '../kit.js';

export default [
  Q('attention-code', 'Interview task: write self-attention with a causal mask, without a library for it.',
    'Compare all queries with all keys, divide by √d, hide the future with minus infinity, apply softmax, and take the weighted sum of the values.',
    ['Say the shapes aloud: with T tokens and d dimensions, Q, K and V are T × d. The scores are T × T, and the result is T × d again. Most mistakes are found this way.',
      'The mask comes before the softmax. If you set weights to 0 after it, the rows no longer add up to 1, and information about the future has already changed the others.',
      'Check it with a simple test: change the last token. The results of all earlier positions must stay exactly the same. The next questions are usually: several heads (split d into parts, and calculate side by side), padding (a second mask), and the KV cache (only the last row is new).'],
    table(['', 'the', 'cat', 'sat'], [['the', '1.0', '0', '0'], ['cat', '0.4', '0.6', '0'], ['sat', '0.2', '0.5', '0.3']]),
    ['Why minus infinity and not zero in the mask?', 'softmax then gives exactly 0 for these places', 'It is faster to calculate', 'Zero is not allowed in a matrix', 'e to the power of minus infinity is 0, but e to the power of 0 is 1.'],
    `import numpy as np
def attention(x, Wq, Wk, Wv):
    q, k, v = x @ Wq, x @ Wk, x @ Wv
    scores = q @ k.T / np.sqrt(k.shape[-1])
    scores[np.triu_indices(len(x), 1)] = -np.inf
    w = np.exp(scores - scores.max(axis=1, keepdims=True))
    w /= w.sum(axis=1, keepdims=True)
    return w @ v

rng = np.random.default_rng(1)
x, W = rng.normal(size=(4, 8)), [rng.normal(size=(8, 8)) for _ in range(3)]
changed = x.copy(); changed[-1] = 9
a, b = attention(x, *W), attention(changed, *W)
print(a.shape, np.allclose(a[:3], b[:3]), np.allclose(a[3], b[3]))`, '(4, 8) True False'),
  Q('serve-llm', 'You run your own language model. With many users, it gets slow and expensive. What do you change?',
    'Change the batch while it runs: when one answer is finished, a new question takes its place at once. This is called continuous batching, and it brings the most.',
    ['With normal batches, all wait for the longest answer. The graphics card then calculates mostly for empty places.',
      'Next comes the memory for the KV cache. It decides how many people fit at the same time. Paged memory (as in vLLM) avoids gaps. If many questions begin with the same long instruction, prefix caching calculates it only once.',
      'Separate two numbers: the time to the first word, and the words per second after it. A long question (prefill) slows down the answers of all others, so large systems cut it into pieces or use separate machines for it. After that: smaller numbers (quantization), a smaller model for simple questions, and a limit for the length of the answer.'],
    vs(['Fixed batch', 'All wait for the longest', 'Places stay empty', 'New ones wait outside'], ['Continuous batch', 'Finished: out at once', 'Next one moves in', 'The card is always busy']),
    ['Four answers with 10, 20, 30 and 200 words run in a fixed batch. How many steps does it take?', '200', '65', '260', 'The batch ends with its longest answer.'],
    `lengths = [10, 200, 20, 30, 40, 50, 60, 70]
places = 4

fixed = sum(max(lengths[i:i + places]) for i in range(0, len(lengths), places))
free = [0] * places                       # when is each place free again?
for n in lengths:
    free[free.index(min(free))] += n
print('fixed:', fixed, 'continuous:', max(free))`, 'fixed: 270 continuous: 200'),
  Q('cache-memory', 'How much memory does the KV cache need, and why does it limit the number of users?',
    'For each token, every layer stores two vectors (key and value). So: 2 × layers × heads × size of a head × tokens × bytes. It grows with every word and every user.',
    ['An example: 32 layers, 8 KV heads of 128 numbers, and 2 bytes each. That is 2 × 32 × 8 × 128 × 2 = 131,072 bytes per token. With 8,000 tokens, one user needs about 1 GB.',
      'So a card with 24 GB, of which the model takes 14, has room for about 10 such users. The memory is full long before the calculating power is used up.',
      'What helps: fewer KV heads (grouped-query attention), 8 bit for the cache, sharing the same beginning between users, and a limited window for old tokens. Moving it to normal memory is possible, but reading it back takes time. This is also why long contexts cost more, although the model is the same.'],
    bars([['1,000 tokens', 0.13], ['8,000 tokens', 1.05], ['32,000 tokens', 4.19]], ' GB per user'),
    ['The number of KV heads falls from 32 to 8. What happens to the cache?', 'It needs a quarter of the memory', 'It stays the same', 'It needs half the memory', 'The size grows in proportion to the KV heads.'],
    `def cache_gb(tokens, layers=32, kv_heads=8, head=128, bytes_=2):
    return round(2 * layers * kv_heads * head * bytes_ * tokens / 1e9, 2)

print(cache_gb(1000), cache_gb(8000), cache_gb(8000, kv_heads=32))
print('users in 10 GB:', int(10 // cache_gb(8000)))`, '0.13 1.05 4.19\nusers in 10 GB: 9'),
  Q('finetune-data', 'You want to fine-tune a model on 500 examples. It gets worse. What went wrong?',
    'Often the format does not fit, the examples are not good or not varied enough, or the learning rate is too high. With 500 examples, every single one counts.',
    ['Check the format first. The template with the special tokens must be exactly the one that is used later. Print one finished example as text, and look at it. A missing end token leads to answers that never stop.',
      'Calculate the loss only on the answers, and not on the questions. Then read 50 examples yourself. If they contradict each other, the model learns the average of a contradiction.',
      'Forgetting is normal: the model gets better at your task and worse at others. So measure both, before and after. LoRA with a small learning rate and 1 to 3 rounds is a good start. And ask first whether you need it at all. Good instructions with a few examples often solve it on the same day. Fine-tuning teaches a style or a format well, and new facts badly.'],
    flow([['Print one example', 'template correct?'], ['Loss on answers only', ''], ['Read 50 examples', 'contradictions?'], ['Measure', 'your task and others']]),
    ['After fine-tuning, the answers never stop. What is the most likely cause?', 'The end token was missing in the training examples', 'The learning rate was too low', 'There were too many examples', 'The model has never seen how an answer ends.'],
    `IGNORE = -100                                   # places that do not count for the loss
question, answer = [11, 12, 13], [21, 22]
END = 2
tokens = question + answer + [END]
labels = [IGNORE] * len(question) + answer + [END]
print(tokens, labels)`, '[11, 12, 13, 21, 22, 2] [-100, -100, -100, 21, 22, 2]'),
  Q('lost-in-middle', 'A model has a window of a million tokens. Why not simply put all documents into it?',
    'You can, but it is slow, expensive, and less reliable. Models find things at the beginning and end better than in the middle, and every extra text can distract.',
    ['The cost grows with every question, because the whole text is read again each time. Prompt caching makes this much cheaper, if the beginning stays exactly the same.',
      'Finding one sentence in a long text works well today. Connecting five facts from different places is much harder, and there the quality falls long before the window is full.',
      'A practical way: search first, but generously. Give 20 good pages instead of 1,000. Put the instructions and the question at the end, after the documents. Test with your own questions: put the important fact at different places, and compare the results. If the whole collection is small, for example 50 pages, then leave out the search and give it everything.'],
    bars([['fact at the start', 95], ['in the middle', 78], ['at the end', 94]], '% right', 'A typical pattern. The numbers depend on the model.'),
    ['A fact stands in the middle of 200 pages and is often missed. What helps most?', 'Give only the pages that fit the question', 'Ask the same question louder', 'Use a higher temperature', 'Less distracting text, and the fact is no longer lost.'],
    `price = 3 / 1_000_000                    # $ per input token, as an example
pages, per_page, questions = 1000, 600, 500
everything = pages * per_page * price * questions
search = 20 * per_page * price * questions
print(round(everything), round(search))`, '900 18'),
];
