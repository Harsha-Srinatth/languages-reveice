import { Q, flow, steps, table, vs, tree, loop } from '../kit.js';

export default [
  Q('mini-server', 'Interview task: write the core of an MCP server without the SDK.',
    'Read a message, look at the method, answer with the same id. `tools/list` returns the tools, `tools/call` runs one, and an unknown method gives error -32601.',
    ['Two kinds of errors are the point of this task. If the message is wrong, answer with `error` and a code. If the tool itself fails, answer with a normal `result` and `isError: true`, so that the model can read it and try something else.',
      'Every result needs `resultType`. For a finished answer it is "complete". Messages without an id are notifications, and you must not answer them.',
      'Then say what is missing here: the version in each request, checking the arguments against the schema, `server/discover`, limits for time and size, and sign-in if it runs over HTTP. In real work, take the SDK. This task shows that you know what it does for you.'],
    flow([['Message', 'id 1, tools/call'], ['Known method?', 'if not: error -32601'], ['Run the tool', 'errors become isError'], ['Answer', 'same id']]),
    ['The method "tools/fly" does not exist. What do you answer?', 'An error with a code and the same id', 'A result with isError: true and an empty text', 'Nothing, because it is wrong', 'The message is wrong, not the tool, so it is a protocol error.'],
    `import json
TOOLS = {'add': lambda a, b: a + b}

def handle(line):
    message = json.loads(line)
    if 'id' not in message:
        return None                                    # a notification gets no answer
    answer = {'jsonrpc': '2.0', 'id': message['id']}
    if message['method'] == 'tools/list':
        return answer | {'result': {'resultType': 'complete', 'tools': sorted(TOOLS)}}
    if message['method'] == 'tools/call':
        p = message['params']
        try:
            text, failed = str(TOOLS[p['name']](**p['arguments'])), False
        except Exception as e:
            text, failed = f'{type(e).__name__}: {e}', True
        return answer | {'result': {'resultType': 'complete', 'content': [{'type': 'text', 'text': text}], 'isError': failed}}
    return answer | {'error': {'code': -32601, 'message': 'Method not found'}}

print(handle('{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"add","arguments":{"a":2,"b":3}}}')['result']['content'][0]['text'])
print(handle('{"jsonrpc":"2.0","id":2,"method":"tools/fly"}')['error'])`, "5\n{'code': -32601, 'message': 'Method not found'}"),
  Q('dangerous-tool', 'You must offer a tool that deletes customer data. How do you design it?',
    'In two steps. The first call only shows what would happen and returns a code. The second call needs this code and does it. In between, a person says yes.',
    ['The preview names things people understand: "3 customers, 41 orders, among them Asha Rao". "Delete 44 rows?" says nothing.',
      'Bind the code to exactly this action. It is valid for a few minutes, for this user and for these rows. If a new customer matches in the meantime, the code no longer fits, and the preview starts again.',
      'Then make it possible to undo. Do not delete at once, but mark as deleted and clean up after 30 days. Set a limit in the code, such as 10 customers per call, that no text in the prompt can move. And write who, when, what and which app into a log. A good question back is also whether a model should have this tool at all.'],
    steps([['Preview', 'delete_customers(city="Pune")', '3 customers, 41 orders, code 7f2a'], ['Person', 'reads and agrees', 'yes'], ['Do it', 'confirm("7f2a")', 'marked as deleted'], ['30 days', 'can be undone', 'then removed']]),
    ['Between preview and yes, a fourth customer matches. What should happen?', 'The code is refused, new preview', 'Four customers are deleted', 'Three are deleted without a word', 'The person agreed to something else than what would now happen.'],
    `import hashlib
customers = {'Asha': 'Pune', 'Ravi': 'Pune', 'Zoya': 'Goa'}

def preview(city):
    names = sorted(n for n, c in customers.items() if c == city)
    return names, hashlib.sha256(repr((city, names)).encode()).hexdigest()[:6]

def confirm(city, code):
    names, now = preview(city)
    return f'marked as deleted: {names}' if code == now else 'changed since the preview, please look again'

names, code = preview('Pune')
print(names)
customers['Kabir'] = 'Pune'
print(confirm('Pune', code))`, "['Asha', 'Ravi']\nchanged since the preview, please look again"),
  Q('never-called', 'Your MCP tool works, but the model hardly ever uses it. How do you find out why?',
    'Test it with real questions and count: right tool, wrong tool, no tool. Then improve name and description, and measure again.',
    ['Look at the reason. "No tool" mostly means that the description says what the tool is, but not when to use it. "Wrong tool" means that two of them sound alike. "Right tool, wrong values" means that a field needs an example.',
      'Write the description as you would explain it to a new colleague: what it does, when to use it, when not, what comes back. Use words that users really say. If they say "parcel", the word belongs in the text, even if your system says "shipment".',
      'Change one thing at a time, and keep some questions aside that you never look at. Otherwise you write descriptions that fit only your 30 test questions. Also add questions for which no tool is right. A description that is too loud, such as "ALWAYS use this", makes the tool appear everywhere.'],
    table(['What you see', 'Likely reason', 'Repair'], [['No tool', 'does not say when', 'add "Use it when …"'], ['Wrong tool', 'two sound alike', 'join or separate them clearly'], ['Wrong values', 'field unclear', 'add an example'], ['Too often', 'too loud', 'add "Not for …"']]),
    ['Users say "parcel", the tool says "shipment entity lookup". What do you change?', 'The description, with words of the users', 'The questions of the users', 'The database behind the tool', 'The model connects what people say with what the description says.'],
    `runs = [('track_parcel', 'track_parcel'), ('track_parcel', None), ('track_parcel', None), ('refund', 'refund'), (None, 'refund')]
kinds = {'right': 0, 'no tool': 0, 'wrong tool': 0, 'not needed': 0}
for expected, chosen in runs:
    if expected == chosen: kinds['right'] += 1
    elif chosen is None: kinds['no tool'] += 1
    elif expected is None: kinds['not needed'] += 1
    else: kinds['wrong tool'] += 1
print(kinds)`, "{'right': 2, 'no tool': 2, 'wrong tool': 0, 'not needed': 1}"),
  Q('to-stateless', 'Your MCP server from 2025 keeps data in sessions. How do you move it to the version of July 2026?',
    'Find everything that lives in the session, and give it a name that travels with the request. Then answer old and new clients side by side for a while.',
    ['Go through the session: who the user is (now from the token in each request), which abilities the client has (now in `_meta`), and what was in progress, such as a basket or an open file. For the last kind, return an id from the tool that creates it, and ask for it in the tools that use it.',
      'Questions to the user change too. A server can no longer send its own request in the middle. It ends the call with "input required" and gets the answers with the next call.',
      'The reward: any machine can answer, a restart loses nothing, and you no longer need a load balancer that remembers users. The official SDKs can serve both kinds of clients. Measure how many old clients still come, tell them early, and switch the old way off only when the number is small.'],
    vs(['Session', 'Basket in memory', 'Same machine needed', 'Restart loses it'], ['Id in the call', 'Basket in a database', 'Any machine', 'Restart changes nothing']),
    ['Why must an id such as "basket-7" be checked against the user in each call?', 'Someone could try the id of another user', 'The id becomes invalid after each call', 'The model forgets who the user is', 'An id only names the basket. It does not prove whose it is.'],
    `store = {'basket-7': {'owner': 'asha', 'items': ['tea']}}      # a database, shared by all machines

def add_item(user, basket_id, item):
    basket = store.get(basket_id)
    if not basket or basket['owner'] != user:
        return 'no such basket'                              # same text for both cases
    basket['items'].append(item)
    return basket['items']

print(add_item('asha', 'basket-7', 'milk'), '|', add_item('ravi', 'basket-7', 'milk'))`, "['tea', 'milk'] | no such basket"),
  Q('slow-tool', 'A tool needs ten minutes for a report. How do you offer it to a model?',
    'Do not let the call wait. Start the job, return an id at once, and offer a second tool that tells the state or the result.',
    ['A call that waits for ten minutes breaks somewhere: at the proxy, at the app, or because the user closes the laptop. In the version of 2026, a broken connection means that the request is lost and must be sent again.',
      'So starting must be safe to repeat. Use the values of the request as a key: the same report for the same month gives the same job and not a second one.',
      'Tell the model how to behave: "Takes about 10 minutes. Ask at most once a minute." Otherwise it asks thirty times in a row and fills its own conversation. Better still, end the turn and continue when the report is ready. MCP has an official extension for this, called tasks. It returns a handle and is asked with `tasks/get`. Use it if your clients support it.'],
    loop([['start_report', 'returns job-1'], ['report_state', 'running, 40%'], ['wait', 'at most one question a minute'], ['report_state', 'ready: link']]),
    ['The model calls start_report twice with the same month. What should happen?', 'It gets the same job id again', 'Two reports are calculated at once', 'The second call is an error', 'So a repeat after a lost connection does no harm.'],
    `jobs = {}
def start_report(month):
    key = f'report-{month}'
    if key not in jobs:
        jobs[key] = {'state': 'running'}
        return {'job': key, 'note': 'started, takes about 10 minutes'}
    return {'job': key, 'note': f"already {jobs[key]['state']}"}

print(start_report('2026-05')['note'])
print(start_report('2026-05')['note'], len(jobs))`, 'started, takes about 10 minutes\nalready running 1'),
];
