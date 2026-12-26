import { Q, flow, steps, table, vs, bars, plot } from '../kit.js';

export default [
  Q('gpu-memory', 'Training stops with "CUDA out of memory". What fills the memory, and what do you do?',
    'Four things: the weights, their gradients, the memory of the optimizer, and the activations. The activations grow with the batch size, so start there.',
    ['With Adam in 32 bit, each parameter needs 4 bytes for itself, 4 for the gradient and 8 for the optimizer: 16 bytes. A model with a billion parameters needs 16 GB before it has seen a single example.',
      'Try in this order: a smaller batch with gradient accumulation (the same result, but slower), mixed precision, and then gradient checkpointing. That one throws activations away and calculates them again, about 30% slower for much less memory.',
      'If the weights themselves do not fit, train only small additions (LoRA), or spread the model over several GPUs. If memory grows with every step, it is a bug: you keep `loss` in a list and with it everything behind it. Use `loss.item()`.'],
    bars([['weights', 4], ['gradients', 4], ['Adam', 8]], ' GB', 'A billion parameters in 32 bit, without activations.'),
    ['A model has 2 billion parameters. How much memory for weights, gradients and Adam in 32 bit?', '32 GB', '8 GB', '16 GB', '2 billion × 16 bytes.'],
    `def training_gb(parameters, weight=4, gradient=4, adam=8):
    return parameters * (weight + gradient + adam) / 1e9

print(training_gb(1e9), training_gb(2e9), 'frozen base with LoRA:', 1e9 * 2 / 1e9 + training_gb(5e6))`, '16.0 32.0 frozen base with LoRA: 2.08'),
  Q('grad-accumulation', 'You want a batch of 64, but only 16 fit into memory. How do you get the same training?',
    'Calculate the gradients for 4 small batches, add them up, and only then change the weights. The result is the same as with one batch of 64.',
    ['Divide each loss by 4. Without this, the step is four times as large. This is the most common mistake here.',
      'The same is not completely true for batch norm, because it still sees only 16 examples at once. Layer norm does not care.',
      'It costs time but no memory. Remember three details: count warm-up steps in weight updates and not in small batches, limit the gradients only once after adding them up, and with several GPUs, exchange the gradients only at the last small batch (`no_sync`). Texts of different lengths also need care: divide by the number of tokens, not by the number of batches.'],
    steps([['Batch 1 of 16', 'Add the gradients.', 'no update'], ['Batch 2, 3', 'Add more.', 'no update'], ['Batch 4', 'Add, then change the weights.', 'update'], ['zero_grad()', 'Start again.', 'empty']]),
    ['You add up 4 small batches and forget to divide the loss. What happens?', 'The step is 4 times as large', 'The model learns only from the last batch', 'Nothing changes', 'Four gradients are added, and nothing makes an average of them.'],
    `import numpy as np
rng = np.random.default_rng(0)
X, y, w = rng.normal(size=(64, 3)), rng.normal(size=64), np.zeros(3)
gradient = lambda X, y: 2 * X.T @ (X @ w - y) / len(y)

whole = gradient(X, y)
parts = sum(gradient(X[i:i + 16], y[i:i + 16]) / 4 for i in range(0, 64, 16))
print(np.allclose(whole, parts))`, 'True'),
  Q('distillation', 'A large model is good but too slow for a phone. How do you make a small one almost as good?',
    'Let the large model teach the small one. The small one does not learn only "cat", but the full answer: 90% cat, 9% lynx, 1% car.',
    ['The small numbers contain knowledge: a cat looks more like a lynx than like a car. A label alone does not say this. A higher temperature makes the differences between them more visible.',
      'You can use data without labels, because the teacher gives the answers. That is often the largest gain.',
      'Combine it with other ways: quantization (smaller numbers), and pruning (removing whole channels, because single zeros do not make it faster on normal hardware). Then measure on the real phone, not only the number of parameters. Two warnings: the student copies the mistakes of the teacher too, and the licences of some large models do not allow training other models with their answers.'],
    table(['Class', 'Label', 'Teacher', 'Teacher, temperature 3'], [['cat', '1', '0.90', '0.59'], ['lynx', '0', '0.09', '0.28'], ['car', '0', '0.01', '0.13']]),
    ['What does the student learn from the teacher that the label does not contain?', 'Which classes are similar to each other', 'More pictures of cats', 'How many layers it needs', 'The small probabilities of the other classes show this.'],
    `import numpy as np
def soften(p, t):
    x = np.log(p) / t
    return (np.exp(x) / np.exp(x).sum()).round(2)

teacher = np.array([0.90, 0.09, 0.01])
print(soften(teacher, 1), soften(teacher, 3))`, '[0.9  0.09 0.01] [0.59 0.28 0.13]'),
  Q('contrastive', 'How can a model learn from millions of pictures without a single label?',
    'Change a picture in two ways and tell the model: these two belong together, all others do not. To solve this, it must understand what is in the picture.',
    ['This is contrastive learning, as in SimCLR. CLIP does it with a picture and its text from the web. That is why you can search pictures with words, and recognise classes that nobody has trained.',
      'How you change the pictures decides what is learned. If you change the colour, the model learns to ignore colour. That is good for dogs, and bad for ripe tomatoes.',
      'The danger is that all vectors become equal, because then everything "belongs together". The wrong pairs prevent this, so large batches help. Afterwards, use a few labels: train only a simple layer on the finished vectors. With 1% of the labels, this is often better than training from zero with the same 1%.'],
    flow([['Picture', 'cut and recoloured twice'], ['Two vectors', 'pull together'], ['Other pictures', 'push away'], ['Good vectors', 'without labels']]),
    ['You train with random colour changes. For which task is this bad?', 'Sorting ripe and unripe tomatoes', 'Telling dogs and cats apart', 'Finding cars', 'The model has learned that colour does not matter.'],
    `import numpy as np
a = np.array([[1.0, 0.1], [0.1, 1.0]])      # two pictures, first version
b = np.array([[0.9, 0.2], [0.0, 1.0]])      # the same two, second version
unit = lambda x: x / np.linalg.norm(x, axis=1, keepdims=True)

score = unit(a) @ unit(b).T / 0.1
p = np.exp(score) / np.exp(score).sum(axis=1, keepdims=True)
print(p.argmax(axis=1))              # each one finds its own partner`, '[0 1]'),
  Q('lr-schedule', 'Why does the learning rate of large models start small, rise, and then fall?',
    'At the start, the weights are random and large steps break things. In the middle, large steps are fast. At the end, small steps find the exact place.',
    ['The rise is called warm-up. Adam needs it most, because its averages come from only a few steps at the beginning and are not reliable yet. Without it, transformers often fail completely.',
      'After that, cosine decay is common: slow at first, fast in the middle, and slow at the end. You must know the number of steps in advance.',
      'How do you find the highest value? Let it rise from very small to large over some hundred steps, and look at the loss. Take about a tenth of the value at which it explodes. If you make the batch larger, you may raise the rate as well: twice for SGD, and about 1.4 times (the square root) for Adam. If the loss jumps up in the middle, look at the rate first.'],
    plot(['0', '10', '25', '50', '75', '100'], 'learning rate', [['warm-up and cosine', [0, 1, 0.93, 0.59, 0.18, 0]]], 'Step in % of the training.'),
    ['What is the main reason for the warm-up?', 'At the start, the direction of the steps is not reliable yet', 'The graphics card must get warm first', 'The data is sorted by difficulty', 'Early gradients and the averages of Adam are still very noisy.'],
    `import math
def rate(step, total=100, warm=10, top=1.0):
    if step < warm:
        return top * step / warm
    return top * 0.5 * (1 + math.cos(math.pi * (step - warm) / (total - warm)))

print([round(rate(s), 2) for s in (0, 5, 10, 55, 100)])`, '[0.0, 0.5, 1.0, 0.5, 0.0]'),
];
