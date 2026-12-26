import { Q, flow, loop, vs, table, bars, layers, tree, steps, plot, cells } from './kit.js';

export default {
  id: 'fine-tuning', name: 'Fine-tuning LLMs', field: 'AI and data', lang: 'python',
  blurb: 'Train a finished language model a bit further on your own examples: data, LoRA, training, and testing.',
  startNote: 'You need basic Python. It helps to know what a transformer is. You can learn everything here without your own graphics card.',
  resources: [
    ['course', 'smol course', 'Hugging Face', 'https://huggingface.co/learn/smol-course/unit0/1', 'Free course: fine-tune small models yourself'],
    ['docs', 'TRL docs', 'Hugging Face', 'https://huggingface.co/docs/trl/index', 'The library used in the code examples'],
    ['docs', 'PEFT docs', 'Hugging Face', 'https://huggingface.co/docs/peft/index', 'LoRA and other cheap ways to train'],
    ['docs', 'Unsloth docs', 'Unsloth', 'https://unsloth.ai/docs', 'Free notebooks that train on one small graphics card'],
  ],
  easy: [
    Q('what-is-finetuning', 'What is fine-tuning?',
      'You take a finished model and train it a bit more on your own examples. Afterwards it does your task better.',
      ['It is like a trained cook who learns the dishes of your restaurant. The cooking itself is already there.',
       'The weights of the model change a little. A prompt, on the other hand, changes nothing in the model.'],
      flow([['Finished model', 'knows language'], ['Your examples', '500 to 5,000'], ['Training', 'minutes to hours'], ['Your model', 'does your task better']]),
      ['What does fine-tuning change?', 'The weights of the model', 'Only the text of the prompt', 'The size of the context window', 'Training moves the numbers inside the model.']),
    Q('try-first', 'What do you try before fine-tuning?',
      'First a better prompt, then examples in the prompt, then documents through search. Fine-tuning only if these are not enough.',
      ['The first three take hours and are easy to change. Fine-tuning needs data, computing time and somebody who looks after the model.',
       'And you need tests anyway. Without them, you do not know whether training helped.'],
      steps([['1', 'Better prompt', 'an hour'], ['2', 'Examples in the prompt', 'an hour'], ['3', 'Search in documents', 'days'], ['4', 'Fine-tuning', 'weeks with data and tests']]),
      ['The model gives good answers, but in the wrong format. What do you try first?', 'A clearer prompt with an example', 'Fine-tuning with 5,000 examples', 'Training a model from zero', 'It is the cheapest step and often enough.']),
    Q('good-for', 'What is fine-tuning good for, and what not?',
      'Good for form and behaviour: style, format, a fixed task. Bad for facts that change, such as prices or stock.',
      ['The model learns facts from a few examples only badly, and you cannot easily take them out again. Search is better for facts.',
       'A second good reason: a small fine-tuned model can do one task as well as a large one, much faster and cheaper.'],
      table(['Wish', 'Better way'], [['Always answer in our style', 'fine-tuning'], ['Sort mails into 40 groups', 'fine-tuning'], ['Know today’s prices', 'search or a tool'], ['Answer from the handbook', 'search']]),
      ['Prices change each day, and the bot must know them. What do you use?', 'A tool that looks them up', 'Fine-tuning every night', 'A larger model with more knowledge', 'Then the answer is always up to date.']),
    Q('base-chat', 'What is the difference between a base model and a chat model?',
      'A base model only continues text. A chat model has also been trained to answer questions and follow instructions.',
      ['For your own task, you normally start with the chat model (often called "instruct"). It can already do more.',
       'The base model is useful if you want a quite different behaviour and have a lot of data.'],
      vs(['Base model', '"What is tea?"', '→ "What is coffee? What is milk?"'], ['Chat model', '"What is tea?"', '→ "Tea is a drink made from leaves."']),
      ['You have 800 examples of customer answers. Where do you start?', 'With a chat model', 'With a base model', 'With an empty model', 'It already knows how to answer.']),
    Q('training-example', 'What does one training example look like?',
      'It is a pair: what the user says, and the perfect answer. The model learns to write this answer.',
      ['Usually each example is one line of JSON in a file (JSONL), in the same form as the chat later.',
       'The answer must be exactly what you want to see. The model copies mistakes as eagerly as good things.'],
      flow([['User', '"Where is order 1023?"'], ['Perfect answer', '"It arrives on Monday."'], ['One line', 'in train.jsonl']]),
      ['Your example answers have many spelling mistakes. What happens?', 'The model learns the mistakes too', 'The model corrects them by itself', 'The training stops with an error', 'It copies what it sees.'],
      `import json
example = {'messages': [
    {'role': 'user', 'content': 'Where is order 1023?'},
    {'role': 'assistant', 'content': 'It arrives on Monday.'},
]}
line = json.dumps(example)
print(json.loads(line)['messages'][-1]['content'])`, 'It arrives on Monday.'),
    Q('how-much-data', 'How many examples do you need?',
      'Often 100 to 1,000 good ones are enough for a clear task. Quality beats quantity.',
      ['Start with 100, train, and test. If twice as many examples help clearly, collect more. If not, look at the quality.',
       'A thousand almost equal examples teach no more than one. Variety counts.'],
      plot('examples', 'score (%)', [['score', [62, 80, 86, 89, 90]]], 'Points at 0, 100, 300, 1,000 and 3,000 examples: the gain gets smaller.'),
      ['From 1,000 to 3,000 examples, the score rises from 89 to 90. What do you do?', 'Improve the examples, not the number', 'Collect 30,000 of the same kind', 'Take only 100 examples from now on', 'More of the same brings almost nothing.']),
    Q('split-data', 'Why do you keep some examples out of the training?',
      'To test with questions that the model has never seen. Otherwise you only measure how well it remembers.',
      ['Three parts: training (the largest), validation to watch during training, and test for the end.',
       'Take care with near copies: the same customer or the same text must not be in two parts.'],
      bars([['training', 80], ['validation', 10], ['test', 10]], '%'),
      ['You test with examples from the training. What do you get?', 'A score that is too good', 'A score that is much too bad', 'The true score', 'The model has seen the answers already.'],
      `import random
examples = [f'case {i}' for i in range(100)]
random.Random(1).shuffle(examples)
train, val, test = examples[:80], examples[80:90], examples[90:]
print(len(train), len(val), len(test), set(train) & set(test))`, '80 10 10 set()'),
    Q('clean-data', 'How do you clean training data?',
      'Throw out what is double, empty, wrong or private. Then read 50 examples yourself.',
      ['Reading is the most important step. You find things that no program looks for: rude answers, old rules, half sentences.',
       'If you would not show an example to a new colleague, it does not belong in the training.'],
      flow([['1,000 raw', ''], ['Remove doubles', '870'], ['Remove empty and broken', '820'], ['Remove private data', '790'], ['Read 50', 'by hand']]),
      ['What do you do after all the automatic checks?', 'Read some examples yourself', 'Start the training at once', 'Double the number by copying', 'Programs find only what you told them to look for.'],
      `rows = [('Hi', 'Hello!'), ('hi ', 'Hello!'), ('Price?', ''), ('Open?', 'From 9 to 5.')]
seen, clean = set(), []
for q, a in rows:
    key = q.strip().lower()
    if a.strip() and key not in seen:
        seen.add(key)
        clean.append((q, a))
print(clean)`, "[('Hi', 'Hello!'), ('Open?', 'From 9 to 5.')]"),
    Q('chat-template', 'What is a chat template?',
      'The rule for turning messages into one long text with special marks. Each model family has its own.',
      ['Use the same template in training and later in use. A wrong one is among the most common reasons for strange answers.',
       'The tokenizer of the model brings the template along: apply_chat_template does the work.'],
      flow([['Messages', 'user, assistant'], ['Template', 'adds marks'], ['Text', '<|user|>Hi<|end|><|assistant|>Hello<|end|>'], ['Tokens', '']]),
      ['After training, the model gives strange answers in your app, but not in the test. What do you check?', 'Whether the template is the same', 'Whether the server is new enough', 'Whether the questions are polite', 'Other marks look to the model like a foreign language.'],
      `def template(messages):                     # every model has its own marks
    return ''.join(f"<|{m['role']}|>{m['content']}<|end|>" for m in messages)
print(template([{'role': 'user', 'content': 'Hi'}, {'role': 'assistant', 'content': 'Hello'}]))`, '<|user|>Hi<|end|><|assistant|>Hello<|end|>'),
    Q('sft', 'What does SFT mean?',
      'Supervised fine-tuning: the model sees the question and learns to write the given answer, token by token.',
      ['It is the normal kind of fine-tuning and nearly always the first step.',
       'For each token of the answer, training makes the right one a little more likely.'],
      steps([['Question', '"Where is my order?"', ''], ['Right token', '"It"', '20% → 35%'], ['Right token', '"arrives"', '10% → 28%'], ['Right token', '"Monday"', '5% → 31%']]),
      ['What does the model learn in SFT?', 'To write the given answers', 'To choose between two answers', 'To search in documents', 'The right answer is in every example.'],
      `# pip install trl
from trl import SFTTrainer
from datasets import load_dataset

trainer = SFTTrainer(
    model='Qwen/Qwen3-0.6B',
    train_dataset=load_dataset('json', data_files='train.jsonl', split='train'),
)
trainer.train()`),
    Q('loss', 'What does the loss tell you?',
      'How surprised the model is by the right answer. A small number means: it expected exactly this.',
      ['For each token: minus the logarithm of the probability that the model gave to the right one. Then the average.',
       'The loss shows whether the training works. It does not show whether the answers are useful. For this you need your test.'],
      bars([['sure (90%)', 0.11], ['unsure (50%)', 0.69], ['wrong (5%)', 3]], '', 'Loss for one token, by the probability of the right one.'),
      ['The model gave the right token 90%. How large is the loss?', 'Small', 'Large', 'Exactly zero', 'It was hardly surprised.'],
      `import math
for p in (0.9, 0.5, 0.05):
    print(p, round(-math.log(p), 2))`, '0.9 0.11\n0.5 0.69\n0.05 3.0'),
    Q('epoch-batch', 'What are batch, step and epoch?',
      'A batch is a small group of examples. A step is one update of the weights after a batch. An epoch is once through all examples.',
      ['With 1,000 examples and batches of 10, one epoch has 100 steps.',
       'For fine-tuning, 1 to 3 epochs are often enough. More easily leads to learning by heart.'],
      flow([['1,000 examples', ''], ['Batches of 10', '100 batches'], ['100 steps', '= 1 epoch'], ['3 epochs', '= 300 steps']]),
      ['600 examples, batches of 20, 2 epochs. How many steps?', '60', '30', '1,200', '600 ÷ 20 = 30 steps per epoch, times 2.'],
      `import math
examples, batch, epochs = 1000, 10, 3
print(math.ceil(examples / batch) * epochs, 'steps')`, '300 steps'),
    Q('learning-rate', 'What is the learning rate?',
      'How large each change of the weights is. Too large: the model forgets what it could do. Too small: nothing happens.',
      ['For LoRA, people often start with about 0.0002, and for full fine-tuning much lower, such as 0.00002.',
       'If the loss jumps up and down, try a rate that is three times smaller.'],
      plot('step', 'loss', [['good', [2.0, 1.4, 1.1, 0.95, 0.9]], ['too large', [2.0, 2.6, 1.9, 3.4, 4.1]], ['too small', [2.0, 1.98, 1.96, 1.94, 1.92]]]),
      ['The loss jumps wildly and rises. What do you change?', 'Make the learning rate smaller', 'Make the learning rate larger', 'Train for more epochs', 'The steps were too large.'],
      `def train(rate, steps=5):                 # find the lowest point of x * x
    x = 1.0
    for _ in range(steps):
        x -= rate * 2 * x
    return round(abs(x), 3)
print(train(0.3), train(1.2), train(0.001))`, '0.01 5.378 0.99'),
    Q('overfitting', 'How do you see that the model is only learning by heart?',
      'The loss on the training examples goes on falling, but on the validation examples it rises again.',
      ['Take the state at the lowest point of the validation loss. So save the model from time to time.',
       'What helps: fewer epochs, more variety in the examples, a smaller LoRA rank.'],
      plot('epoch', 'loss', [['training', [1.6, 1.0, 0.6, 0.3, 0.15]], ['validation', [1.7, 1.2, 1.0, 1.15, 1.4]]], 'After epoch 3, the model learns by heart.'),
      ['Validation loss: 1.7, 1.2, 1.0, 1.15, 1.4. Which epoch do you take?', 'The third', 'The last', 'The first', 'There it is the lowest.'],
      `val = [1.7, 1.2, 1.0, 1.15, 1.4]
best = min(range(len(val)), key=val.__getitem__)
print('epoch', best + 1)`, 'epoch 3'),
    Q('forgetting', 'What is catastrophic forgetting?',
      'The model gets good at your task and worse at everything else, because the same weights are used for all.',
      ['An example: after training on short order answers, it answers every question in one line, even "Explain photosynthesis".',
       'What helps: a small learning rate, few epochs, LoRA, and some general examples in the mix.'],
      bars([['your task before', 62], ['your task after', 91], ['general before', 80], ['general after', 58]], '%'),
      ['What do you also test after the training?', 'Tasks that have nothing to do with yours', 'Only the examples that were used in training', 'Only the speed of the answers', 'This shows what was lost.']),
    Q('lora-idea', 'How does LoRA save so much?',
      'It leaves the large model as it is and trains only small extra parts, often less than 1% of the numbers.',
      ['Imagine a printed book with thin notes stuck in. The book stays the same, and you only write the notes.',
       'The extra parts are called an adapter. One adapter is often only 10 to 200 MB.'],
      layers([['Large model', 'frozen, 7 billion numbers'], ['Adapter', 'trained, about 20 million numbers']]),
      ['What do you save after LoRA training?', 'Only the small adapter', 'The whole model again', 'Only the training examples', 'The large model has not changed.'],
      `from peft import LoraConfig
from trl import SFTTrainer

trainer = SFTTrainer(
    model='Qwen/Qwen3-0.6B',
    train_dataset=dataset,
    peft_config=LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05),
)
trainer.train()
trainer.save_model('my-adapter')         # only the small part`),
    Q('rank', 'What does the rank r mean in LoRA?',
      'How large the extra parts are. A higher rank can learn more, but needs more memory and learns by heart more easily.',
      ['Common values are 8, 16 and 32. Start with 16. Doubling the rank doubles the number of trained values.',
       'A simple change of style needs a small rank. New knowledge of a whole field needs a larger one, and often more data.'],
      bars([['r = 8', 65536], ['r = 16', 131072], ['r = 32', 262144]], '', 'Trained numbers for one table of 4,096 × 4,096.'),
      ['You go from r = 8 to r = 16. What happens to the size of the adapter?', 'It doubles', 'It stays the same', 'It becomes four times as large', 'Both small tables have r columns or rows.'],
      `def trained(rows, columns, r):
    return rows * r + r * columns
print(trained(4096, 4096, 8), trained(4096, 4096, 16))`, '65536 131072'),
    Q('qlora', 'What does QLoRA do on top of LoRA?',
      'It loads the frozen model in a compressed form, with 4 bits per number and not 16. So it needs only a quarter of the memory.',
      ['A model with 7 billion numbers then takes about 3.5 GB and not 14. It can be trained on a normal gaming graphics card.',
       'It is somewhat slower, and there is a small loss of accuracy. The adapter itself stays in full precision.'],
      bars([['16 bits', 14], ['8 bits', 7], ['4 bits', 3.5]], ' GB', 'Only the weights of a model with 7 billion numbers.'),
      ['What is compressed in QLoRA?', 'The frozen large model', 'The small trained adapter', 'The training examples', 'The adapter needs its precision for learning.'],
      `def weights_gb(billions, bits):
    return billions * bits / 8
print(weights_gb(7, 16), weights_gb(7, 4))`, '14.0 3.5'),
    Q('gpu-memory', 'Why does training need so much more memory than using the model?',
      'For each number you also store its gradient (which way to change it) and notes for the optimizer. Full training needs about eight times as much.',
      ['Using a model with 7 billion numbers takes about 14 GB. Training it in full takes over 100 GB. LoRA needs little more than 14.',
       'On top come the intermediate results. They grow with the length of the texts and the size of the batch.'],
      bars([['use', 14], ['LoRA', 18], ['full training', 112]], ' GB', 'Model with 7 billion numbers, without intermediate results.'),
      ['The memory is not enough. What helps without a new graphics card?', 'Smaller batches or QLoRA', 'More and longer training examples', 'A larger learning rate', 'Both reduce what has to be stored at the same time.'],
      `billions = 7
use = billions * 2                        # 2 bytes for each number
full = billions * (2 + 2 + 4 + 4 + 4)     # weights, gradients, optimizer (3 parts)
print(use, 'GB', full, 'GB')`, '14 GB 112 GB'),
    Q('accumulation', 'Only 2 examples fit into memory, but you want batches of 16. What do you do?',
      'Calculate 8 small batches one after the other, add up the gradients, and only then change the weights.',
      ['This is called gradient accumulation. The result is almost the same as with one large batch. It only takes longer.',
       'Larger batches make the training calmer, because one strange example has less influence.'],
      flow([['2 examples', 'add up'], ['2 examples', 'add up'], ['…', '8 times'], ['Update', 'as with 16']]),
      ['Batch 4, accumulation 8. How many examples count for one update?', '32', '12', '4', '4 × 8.'],
      `data = [3.0, 5.0, 4.0, 8.0]
whole = sum(data) / 4
small = (sum(data[:2]) / 2 + sum(data[2:]) / 2) / 2
print(whole, small)`, '5.0 5.0'),
    Q('merge', 'What do you do with the adapter after training?',
      'Either load it next to the large model, or merge both into one model.',
      ['Next to it: one large model can serve many adapters, for example one for each customer.',
       'Merged: a bit faster and easier to run, but each version is as large as the whole model.'],
      vs(['Separate', '1 model + 20 adapters', 'Little space'], ['Merged', '20 whole models', 'Simple, but large']),
      ['20 customers each have their own small adjustment. What do you choose?', 'One model with 20 adapters', '20 merged models', 'One prompt with 20 pages', 'It needs only a little more memory than one model.'],
      `model_gb, adapter_gb, customers = 14, 0.1, 20
print(model_gb + customers * adapter_gb, 'GB or', customers * model_gb, 'GB')`, '16.0 GB or 280 GB'),
    Q('test-finetuned', 'How do you know that fine-tuning helped?',
      'Compare three on the same test: the old model with a good prompt, the new model, and if possible a large model.',
      ['If the old model with a good prompt is just as good, you save yourself all the work.',
       'Also look at cost and speed. A small gain in score may not be worth it, but the same score at a tenth of the price is.'],
      bars([['small, good prompt', 74], ['small, fine-tuned', 91], ['large, good prompt', 92]], '%'),
      ['Small fine-tuned 91%, large 92%, and the large one costs ten times as much. Which one do you take?', 'Often the small fine-tuned one', 'Always the large one', 'The small one without training', 'One point is rarely worth ten times the price.']),
    Q('data-from-model', 'Can a large model write the training examples for a small one?',
      'Yes. This is called distillation: the large one answers, you throw out bad answers, and the small one learns from the rest.',
      ['It is a fast way to a good small model. But the small one also takes over the mistakes of the large one.',
       'Read the terms first. Some providers forbid using the answers to train a model that competes with them.'],
      flow([['Real questions', ''], ['Large model', 'answers'], ['Filter', 'only good ones'], ['Small model', 'learns']]),
      ['What must you check before using the answers of a paid model for training?', 'Whether its terms allow it', 'Whether the answers are long enough', 'Whether the model is new', 'Not every provider allows it for every purpose.'],
      `teacher = {'2+2': '4', '3*3': '9', '7-5': '3'}        # one answer is wrong
right = {'2+2': 4, '3*3': 9, '7-5': 2}                 # here code can check it
train = {q: a for q, a in teacher.items() if int(a) == right[q]}
print(train)`, "{'2+2': '4', '3*3': '9'}"),
    Q('hosted', 'Do you need your own graphics card?',
      'No. You can rent one by the hour, use free notebooks for small models, or upload your data to a provider that trains for you.',
      ['The provider is the simplest way, but you usually cannot take the model with you.',
       'Before you upload anything: does it contain private data, and are you allowed to give it away?'],
      table(['Way', 'Effort', 'You keep the model?'], [['Provider trains', 'small', 'mostly no'], ['Rented card', 'medium', 'yes'], ['Own card', 'large', 'yes']]),
      ['You want to run the model later on your own server. What do you avoid?', 'Training that stays with a provider', 'Renting a graphics card by the hour', 'A free notebook for small models', 'You usually do not get the weights there.']),
    Q('license', 'May you use any open model for your company?',
      'No. Read the licence first. "Open" often means only that you can download the weights.',
      ['Apache 2.0 and MIT allow almost everything. Other licences limit company use, the number of users, or some purposes.',
       'The licence of the data counts too: training texts can belong to somebody.'],
      table(['Licence', 'Company use'], [['Apache 2.0, MIT', 'yes'], ['Own licence of the maker', 'read it, often with limits'], ['"Research only"', 'no']]),
      ['A model has the licence "research only". May your shop use it?', 'No', 'Yes, it can be downloaded', 'Yes, if you fine-tune it first', 'Training does not change the licence.']),
  ],
  medium: [
    Q('mask-prompt', 'Why does the question usually not count for the loss?',
      'The model should learn to answer and not to ask. So only the tokens of the answer count. The question is masked out.',
      ['In the data, the labels of the question tokens are set to -100. The training skips this value.',
       'If the format of the data is prompt and completion, TRL does this by itself. If you forget it with long questions and short answers, the model spends most of its effort on copying questions.'],
      cells([['tokens', ['Where', 'is', 'it', '?', 'On', 'Monday', '.']], ['labels', ['-100', '-100', '-100', '-100', 'On', 'Monday', '.'], [4, 5, 6]]], 'Only the marked tokens count.'),
      ['The label of a token is -100. What does it mean?', 'It does not count for the loss', 'It is a very bad answer of the model', 'It counts a hundred times', 'The training leaves it out.'],
      `import math
probability = [0.1, 0.2, 0.05, 0.3, 0.8, 0.5, 0.9]
labels = [-100, -100, -100, -100, 11, 12, 13]
counted = [-math.log(p) for p, label in zip(probability, labels) if label != -100]
print(len(counted), round(sum(counted) / len(counted), 3))`, '3 0.341'),
    Q('which-layers', 'Where in the model does LoRA put its extra parts?',
      'At the large tables. Often at query and value of the attention, or better at all linear layers.',
      ['More places mean more trained numbers and usually a better result. "All linear layers" with a small rank often beats two places with a large rank.',
       'If you add new tokens to the vocabulary, the table of the words must be trained and saved as well. Otherwise the new tokens mean nothing.'],
      tree(['Block', '', [['Attention', '', [['q, v', 'classic choice'], ['k, o', 'with all layers']]], ['Feed-forward', '', [['up, down', 'with all layers']]]]]),
      ['You added two new tokens, and the model ignores them after training. What was forgotten?', 'To train the table of the words', 'To raise the learning rate', 'To use a larger batch size', 'Their rows in the table still hold random numbers.'],
      `from peft import LoraConfig
config = LoraConfig(
    r=16, lora_alpha=32,
    target_modules='all-linear',
    modules_to_save=['embed_tokens', 'lm_head'],     # only if you added tokens
)`),
    Q('warmup', 'Why does the learning rate rise first and then fall?',
      'At the start, the first steps are uncertain, so they are small. Later small steps help to find the best place.',
      ['This is called warmup and decay. Common: 3 to 10% of the steps to rise, then down in a curve or a straight line.',
       'With a short training of 50 steps, a warmup of 100 steps means that you never reach the full rate. So give it as a share and not as a fixed number.'],
      plot('step', 'learning rate (× 0.0001)', [['rate', [0, 2, 1.5, 1, 0.5, 0]]], 'Points at steps 0, 20, 65, 110, 155 and 200.'),
      ['A training has 50 steps, the warmup 100. What is wrong?', 'The full rate is never reached', 'The training takes twice as long', 'The rate gets much too large', 'After 50 steps you are only half-way up.'],
      `def rate(step, total=200, warm=20, top=2e-4):
    if step < warm:
        return top * step / warm
    return top * (total - step) / (total - warm)
print([f'{rate(s):.1e}' for s in (0, 10, 20, 110, 200)])`, "['0.0e+00', '1.0e-04', '2.0e-04', '1.0e-04', '0.0e+00']"),
    Q('packing', 'Your examples have very different lengths. Why does this waste time?',
      'In a batch, all must be equally long. So short ones are filled with empty tokens (padding), and the card calculates with nothing.',
      ['Two ways out: put examples of similar length together, or pack several short ones into one long row.',
       'With packing, the examples must not see each other. Otherwise the model learns to mix up strange conversations.'],
      cells([['padded', ['A', 'A', '·', '·', '·', '·', '·', '·']], ['', ['B', 'B', 'B', 'B', 'B', 'B', 'B', 'B']], ['packed', ['A', 'A', 'C', 'C', 'C', 'D', 'D', 'D']]], '· is an empty token.'),
      ['Lengths in a batch: 100, 120, 1,000. How many tokens does the card calculate without packing?', '3,000', '1,220', '1,000', 'All are filled up to 1,000.'],
      `def wasted(lengths, batch):
    real = sum(lengths)
    used = sum(max(lengths[i:i + batch]) * len(lengths[i:i + batch]) for i in range(0, len(lengths), batch))
    return 1 - real / used
lengths = [100, 1000, 120, 900, 110, 950]
print(f'{wasted(lengths, 2):.0%} {wasted(sorted(lengths), 2):.0%}')`, '44% 21%'),
    Q('preference-data', 'What are preference data, and when do you need them?',
      'For one question, two answers: a better one (chosen) and a worse one (rejected). They teach taste, which is hard to write down as a rule.',
      ['It comes after SFT: first the model learns how to answer at all, then which of two good answers people prefer.',
       'The pairs must differ in what matters. If the better one is always longer, the model only learns to write longer.'],
      table(['Question', 'Chosen', 'Rejected'], [['"I am angry, my parcel is late!"', '"I’m sorry. It arrives tomorrow, and the postage is free."', '"Parcels can be late."']]),
      ['In all pairs, the chosen answer is the longer one. What does the model learn?', 'To write long answers', 'To write kind answers', 'To write correct answers', 'It takes the simplest pattern it can find.'],
      `pairs = [{'prompt': 'Late parcel!', 'chosen': 'Sorry! It arrives tomorrow.', 'rejected': 'It is late.'},
         {'prompt': 'Open today?', 'chosen': 'Yes, until 5.', 'rejected': 'Our shop has different opening hours.'}]
longer = sum(len(p['chosen']) > len(p['rejected']) for p in pairs) / len(pairs)
print(f'the better one is longer in {longer:.0%}')`, 'the better one is longer in 50%'),
  ],
  hard: [
    Q('dpo-math', 'How does DPO use pairs without a separate reward model?',
      'It compares two models: the one being trained and a frozen copy. The gap between the chosen and the rejected answer should be larger in the new one than in the copy.',
      ['For each answer, take the log-probability under the new model minus the one under the copy. Do this for the chosen and the rejected answer, and take the difference. Multiplied by beta it goes into the sigmoid. The loss is small when the chosen answer has gained and the rejected one has lost.',
       'The copy is the leash: without it, the model could write nonsense, as long as the gap grows. A small beta (0.1 is common) leaves it a long leash, a large one keeps it close. A trap: the loss can also fall when both answers become less likely, only the rejected one faster. So watch the probability of the chosen answers, and test real texts. If it drops a lot, use a smaller learning rate, fewer steps, or first an SFT with the chosen answers.'],
      flow([['Chosen', 'new - copy = +2'], ['Rejected', 'new - copy = -3'], ['Gap', '5 × beta 0.1 = 0.5'], ['Loss', '0.47']]),
      ['At the first step, the new model equals its copy. How large is the loss?', '0.69, as with a coin', '0, because nothing is wrong', '1, the highest value', 'The gap is 0, the sigmoid gives 0.5, and -log(0.5) is 0.69.'],
      `import math
def dpo_loss(chosen_new, chosen_copy, rejected_new, rejected_copy, beta=0.1):
    gap = (chosen_new - chosen_copy) - (rejected_new - rejected_copy)
    return -math.log(1 / (1 + math.exp(-beta * gap)))
print(round(dpo_loss(-20, -20, -25, -25), 3), round(dpo_loss(-18, -20, -28, -25), 3))
print(round(dpo_loss(-30, -20, -45, -25), 3), '<- both answers got less likely')`, '0.693 0.474\n0.313 <- both answers got less likely'),
    Q('lora-math', 'What exactly does a LoRA layer calculate, and why does B start with zeros?',
      'The output is W·x plus a scaled extra part: (alpha / r) · B·(A·x). W is frozen. B starts at zero, so at the beginning the model behaves exactly like the original.',
      ['A makes the large input small (r numbers), and B makes it large again. A starts with small random numbers. If both were zero, neither would get a gradient, and nothing would ever be learned. If both were random, the model would be damaged at the first step.',
       'The factor alpha / r keeps the strength steady when you change the rank. With r = 8 and alpha = 16, it is 2. If you double r and leave alpha, you halve the factor, and this works like a smaller learning rate. That is why two trainings with different ranks are often not a fair comparison. When merging, you calculate W + (alpha / r)·B·A once. After that, the layer is as fast as before. With a base in 4 bits, merge into the unpacked weights, because otherwise the small change is lost in the rounding.'],
      flow([['x', '4,096 numbers'], ['A', 'down to 8'], ['B', 'up to 4,096, starts at 0'], ['× alpha / r', ''], ['+ W·x', 'frozen']]),
      ['r goes from 8 to 32, alpha stays 16. What happens to the factor?', 'It falls from 2 to 0.5', 'It rises from 2 to 8', 'It stays at 2', 'alpha / r: 16 / 8 = 2 and 16 / 32 = 0.5.'],
      `def mul(M, x):
    return [sum(m * v for m, v in zip(row, x)) for row in M]

W = [[1.0, 2.0], [0.0, 1.0]]
A = [[0.5, -0.5]]                         # 1 x 2, random at the start
def layer(x, B, alpha=2, r=1):
    extra = mul(B, mul(A, x))
    return [w + alpha / r * e for w, e in zip(mul(W, x), extra)]

print(layer([3, 1], B=[[0.0], [0.0]]), layer([3, 1], B=[[0.5], [-1.0]]))
BA = [[b[0] * a for a in A[0]] for b in [[0.5], [-1.0]]]
merged = [[w + 2 * e for w, e in zip(rw, re)] for rw, re in zip(W, BA)]
print(mul(merged, [3, 1]))`, '[5.0, 1.0] [6.0, -1.0]\n[6.0, -1.0]'),
    Q('loss-lies', 'The loss is lower than ever, but the answers are worse. How can this happen?',
      'The loss measures how well the model predicts your examples word by word. This is not the same as "a good answer in free use".',
      ['Three common causes. First, the examples themselves are bad or all alike, and the model now copies them perfectly. Second, the template in use differs from the one in training. Third, during training the model always sees the right beginning of the answer. In use it must build on its own words, and a small slip at the start leads it away.',
       'So write real answers every few hundred steps, for 50 fixed questions, and judge them as you would judge them later. Choose the saved state by this score and not by the loss. Print one finished training example as pure text, with all the marks, before you start. Read it from beginning to end. This five-minute check finds more mistakes than any curve: a missing end mark, for example, after which the model never stops writing.'],
      plot('step', 'value', [['loss × 50', [100, 70, 50, 40, 32, 27]], ['good answers (%)', [60, 78, 86, 84, 77, 70]]], 'The best state is in the middle.'),
      ['After training, the model never stops writing. What is most likely missing in the data?', 'The end mark after each answer', 'More examples with long answers', 'A second graphics card', 'It has never seen that an answer comes to an end.'],
      `END = '<|end|>'
rows = ['<|user|>Hi<|assistant|>Hello!<|end|>', '<|user|>Open?<|assistant|>From 9 to 5.']
bad = [i for i, text in enumerate(rows) if not text.endswith(END)]
print('without an end mark:', bad)`, 'without an end mark: [1]'),
    Q('rl-rewards', 'What is reinforcement learning with checkable rewards (such as GRPO)?',
      'The model writes several answers to one question. A program gives points, for example "the tests pass". Answers above the average become more likely.',
      ['You need no perfect answers, only a check: does the sum fit, does the code run, is the JSON right? This is how many models that think before answering were trained. GRPO compares the answers of one group with each other: points minus average, divided by the spread. So it needs no second model that estimates the value.',
       'If all answers in the group get the same points, there is nothing to learn. So the tasks must be neither too easy nor impossible. And the model finds every hole in your check: if you reward "contains the word because", it writes "because" ten times. This is called reward hacking. Read the answers with the highest points regularly. It costs far more computing time than SFT, because it must write many answers. So use it only if a clear check exists and SFT is no longer enough.'],
      steps([['Answer 1', 'tests pass', '1 point → more likely'], ['Answer 2', 'tests fail', '0 points → less likely'], ['Answer 3', 'tests fail', '0 points → less likely'], ['Answer 4', 'tests pass', '1 point → more likely']]),
      ['All four answers get 1 point. What does the model learn from them?', 'Nothing', 'That all four are perfect', 'To write shorter answers', 'None is better than the average of the group.'],
      `from statistics import mean, pstdev
def advantage(points):
    spread = pstdev(points)
    return [round((p - mean(points)) / spread, 2) if spread else 0.0 for p in points]
print(advantage([1, 0, 0, 1]), advantage([1, 0, 0, 0]), advantage([1, 1, 1, 1]))`, '[1.0, -1.0, -1.0, 1.0] [1.73, -0.58, -0.58, -0.58] [0.0, 0.0, 0.0, 0.0]'),
    Q('leaks', 'After the training, the model repeats a customer’s phone number. How did this happen, and what do you do?',
      'It was in the training data, probably several times. Models learn rare, repeated texts by heart. You cannot take it out afterwards, so clean the data and train again.',
      ['A filter in front of the output helps at once, but it is only a plaster: with other words, the number may still come out. Delete the adapter, clean the data, train again. With LoRA this is a matter of hours, and that is one more reason to keep the training small and repeatable.',
       'To prevent it: replace names and numbers with made-up ones of the same form, remove double texts (each repetition makes learning by heart much more likely), and stop early. Then test on purpose. Put a few invented secrets into the data, such as "The code of Zed is 48213", and check after the training whether the model completes them. If it does, it would also give away real ones. And keep a list of which data went into which version. If a customer asks for deletion, you must know which models are affected.'],
      flow([['Training data', 'number appears 14 times'], ['Model', 'learns it by heart'], ['User', '"Call me at …"'], ['Answer', 'the real number']]),
      ['What makes learning by heart most likely?', 'The same text many times', 'A very small learning rate', 'A short training', 'Each repetition burns it in further.'],
      `from collections import Counter
import re
rows = ['Call 555-0134 now', 'My number is 555-0134', 'Order 1023 is late', 'Ring 555-0134', 'Try 555-0199']
numbers = Counter(n for row in rows for n in re.findall(r'\\b555-\\d{4}\\b', row))
print(numbers.most_common())
print([re.sub(r'\\b555-\\d{4}\\b', '[PHONE]', r) for r in rows][:2])`, "[('555-0134', 3), ('555-0199', 1)]\n['Call [PHONE] now', 'My number is [PHONE]']"),
  ],
};
