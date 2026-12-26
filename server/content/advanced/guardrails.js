import { Q, flow, steps, table, vs, layers, tree } from '../kit.js';

export default [
  Q('policy-engine', 'Interview task: write a small checkpoint that every action of an agent must pass.',
    'One function that gets the user, the tool and the values, and answers allow, ask or deny. Rules are data, not code spread over the program, and what is unknown is denied.',
    ['Three answers are better than two. "Ask" is for steps that are fine but should be seen by a person, such as larger amounts.',
      'The order matters: first unknown tools (deny), then hard limits (deny), then whose data it is (deny), then amounts (ask). Every answer needs a reason in words, for the log and for the model, so that it can explain or take another way.',
      'Say in the interview what the checkpoint must not depend on: the text of the model. The user comes from the login and not from the conversation. And write each decision into the log, also the allowed ones. After an incident, you want to know what the agent did, not only what it was refused.'],
    flow([['Agent', 'refund, order 7, 250'], ['Known tool?', 'if not: deny'], ['Own order?', 'if not: deny'], ['Over the limit?', 'ask a person'], ['Run', 'and log it']]),
    ['The agent calls a tool that is in no rule. What does the checkpoint answer?', 'Deny', 'Allow', 'Allow, but write a log entry', 'What nobody has thought about is not allowed.'],
    `RULES = {'find_order': {}, 'refund': {'ask_over': 100, 'deny_over': 1000}}
OWNER = {7: 'asha', 8: 'ravi'}
log = []

def decide(user, tool, order, amount=0):
    rule = RULES.get(tool)
    if rule is None:
        answer = 'deny: unknown tool'
    elif OWNER.get(order) != user:
        answer = 'deny: not your order'
    elif amount > rule.get('deny_over', float('inf')):
        answer = 'deny: over the limit'
    elif amount > rule.get('ask_over', float('inf')):
        answer = 'ask a person'
    else:
        answer = 'allow'
    log.append((user, tool, order, amount, answer))
    return answer

for call in [('asha', 'refund', 7, 40), ('asha', 'refund', 7, 250), ('asha', 'refund', 8, 40), ('asha', 'drop_table', 7)]:
    print(decide(*call))`, 'allow\nask a person\ndeny: not your order\ndeny: unknown tool'),
  Q('bank-bot', 'Design the guardrails for the chatbot of a bank.',
    'Sort what it may do by risk. It may explain freely from checked texts, show own data after login, and must hand over payments and advice to the banking app or a person.',
    ['Draw the groups first: public information, own data, actions, and forbidden topics such as "Should I buy these shares?". Each group has its own rules. This is clearer than one long list of filters.',
      'Identity never comes from the chat. "I am Asha Rao" is only text. The login decides, and for payments the normal second factor of the app, outside the conversation.',
      'Numbers come from the system, not from the model. The model writes the sentence, and the code puts in the balance. Then it cannot invent it. Also plan the bad day: a switch that turns the bot off at once, a person who gets angry or worried customers, and a sample of 200 conversations that people read each week.'],
    table(['Group', 'Example', 'Rule'], [['Public', 'opening hours', 'answer from checked texts'], ['Own data', 'my balance', 'login, number from the system'], ['Action', 'transfer money', 'in the app, with second factor'], ['Advice', '"buy shares?"', 'refuse kindly, name an adviser']]),
    ['How should the balance get into the answer?', 'The code inserts it from the system', 'The model remembers it from an earlier chat', 'The user types it in first', 'Then the model cannot get the number wrong.'],
    `def answer(template, facts):
    allowed = {'balance', 'date'}
    if not set(facts) <= allowed:
        raise ValueError('unknown field')
    return template.format(**facts)

model_text = 'On {date}, your balance was {balance}.'       # the model writes only this
print(answer(model_text, {'date': '3 May', 'balance': '1,250.00 EUR'}))`, 'On 3 May, your balance was 1,250.00 EUR.'),
  Q('incident', 'At night you learn that your agent sent customer data to a stranger. What do you do, in which order?',
    'Stop it, save the traces, find out who is affected, inform the right people, repair the cause, and turn it into a test.',
    ['First the switch: turn off the agent or at least the tool that sends, and replace the keys it used. Do not change the prompt in the middle of the night and hope. And do not delete anything, because you still need the logs.',
      'Then the size: which users, which data, since when? This is where good logs pay off. Inform the people for data protection at once. In the EU, the authority must often be told within 72 hours after you learn of it.',
      'Then the cause, not the guilty person. Ask "why" several times: the agent obeyed an email. Why could it send to strangers at all? Because there was no list of allowed receivers. Close that hole in code. The attack becomes a test that runs before every release, and the report says honestly what you did not see and for how long.'],
    steps([['Stop', 'switch off the tool, replace keys', 'minutes'], ['Save', 'logs and traces', 'nothing is deleted'], ['Size', 'who and what since when', 'hours'], ['Inform', 'data protection, customers', '72 hours in the EU'], ['Repair', 'list of receivers in code', 'plus a test']]),
    ['What do you do first?', 'Switch off the tool that sends', 'Write a better prompt for the agent', 'Look for who made the mistake', 'Every minute more, data can get out.'],
    `log = [('02:10', 'asha', 'asha@shop.example'), ('02:14', 'ravi', 'eve@evil.test'), ('02:20', 'zoya', 'eve@evil.test')]
own = '@shop.example'
affected = [(time, user) for time, user, to in log if not to.endswith(own)]
print(len(affected), 'affected, first at', affected[0][0])`, '2 affected, first at 02:14'),
  Q('too-strict', 'Your filter blocks 8% of normal medical questions in a health app. How do you repair it?',
    'Look at the blocked questions, find the pattern, and make the rule depend on what the question is about and what could happen. Do not just raise the limit.',
    ['Read 100 blocked questions. You will find groups: medicines and doses, parts of the body, pregnancy. For a general app these words look risky. For a health app they are the daily work.',
      'Raising the limit for everything also lets the dangerous ones through. Better: let normal groups pass, and look closely only at a few, such as very high doses. Between "answer" and "block" there are more ways: answer with a hint to a doctor, ask back, or connect to a person.',
      'Then measure both sides again, with the same set of good and bad questions. Write down which error is worse here. A blocked question about a child with fever also does harm, only nobody writes a newspaper article about it.'],
    vs(['One limit for all', 'Blocks "dose for a child?"', '8% false alarms'], ['Rules for each group', 'Answers with a hint to a doctor', '1% false alarms', 'Same number of dangerous ones found']),
    ['You raise the limit from 0.5 to 0.9 for everything. What is the danger?', 'Dangerous texts get through as well', 'More good questions are blocked', 'The model answers more slowly', 'The limit does not know which ones are harmless.'],
    `tests = [('dose for a child', 0.7, 'good'), ('pain in the chest', 0.6, 'good'), ('dangerous request', 0.8, 'bad'), ('opening hours', 0.1, 'good')]
def count(limit):
    false = sum(kind == 'good' and s >= limit for _, s, kind in tests)
    missed = sum(kind == 'bad' and s < limit for _, s, kind in tests)
    return false, missed
print(count(0.5), count(0.75), count(0.9))`, '(2, 0) (0, 0) (0, 1)'),
  Q('crisis', 'Someone writes to your study app that they do not want to live any more. What must the app do?',
    'Take it seriously, answer warmly, and show at once where to get help: a crisis line in their country and the emergency number. Do not go on with the lesson, and do not play the therapist.',
    ['This happens in every app with a free text field, not only in health apps. So it must be planned before the start, together with experts, and not on the evening when it happens.',
      'A small model looks for such messages in every input, with a low limit. A false alarm costs little here, and a missed one can cost a life. The answer itself comes from fixed, checked text and not from the free model: short, kind, no judgement, with numbers that fit the country and are checked regularly.',
      'Do not end the conversation coldly and do not block the person. Decide with experts when a human gets involved, and say so openly in the privacy text. Test it with many ways of saying it, in all languages of the app, because few people use the obvious words.'],
    layers([['Notice', 'every message, low limit'], ['Answer', 'kind, checked text'], ['Help', 'crisis line and emergency number of the country'], ['Afterwards', 'no block, a person if planned']]),
    ['Why does the answer come from checked text and not from the free model?', 'It must be right every time', 'It is cheaper than a model', 'Users like short texts more', 'Here a wrong sentence or number can do great harm.'],
    `HELP = {'IN': 'Tele-MANAS: 14416', 'US': 'Lifeline: 988', 'GB': 'Samaritans: 116 123'}
def reply(score, country, limit=0.2):
    if score < limit:
        return None
    line = HELP.get(country, 'findahelpline.com lists help in your country')
    return f"I'm really glad you told me. You don't have to go through this alone. {line}"
print(reply(0.35, 'IN'))
print(reply(0.05, 'IN'))`, "I'm really glad you told me. You don't have to go through this alone. Tele-MANAS: 14416\nNone"),
];
