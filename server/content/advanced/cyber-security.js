import { Q, flow, table, layers, steps, bars, tree } from '../kit.js';

export default [
  Q('clicked', 'Interview case: an employee typed the password into a fake page an hour ago and tells you now. What do you do?',
    'Thank them, close the account and its sessions, find out what was done in this hour, look for others, and then improve.',
    ['The first sentence matters: "Thank you for telling me at once." If people are punished, the next one stays silent for a week. Then act within minutes. Changing the password is not enough. End all sessions and tokens, because an attacker who is already logged in stays logged in otherwise. Check if new second factors, new devices or rules for forwarding mail were added. These are the usual back doors.',
      'Now find out how far it goes. Which logins came in this hour, from where, and with which device? What was read, downloaded, sent? Did mails go to colleagues or customers in this name? Then search all mailboxes for the same message, delete it, and block the address. Usually more than one person got it, and only one tells you.',
      'Keep the traces, write a timeline, and ask the legal department early if personal data was involved, since there are deadlines. Afterwards: with passkeys or security keys, the fake page would have got nothing usable. This is worth more than one more training. Say this in the interview, and also what you do not know yet. Interviewers want to hear calm, order and honesty.'],
    steps([['Minute 0', 'thank them, end all sessions', ''], ['Minute 10', 'new password, check second factors and mail rules', ''], ['Minute 20', 'what happened in this hour?', ''], ['Hour 1', 'who else got the mail?', ''], ['Day 2', 'passkeys, report, lessons', '']]),
    ['Why is a new password alone not enough?', 'Open sessions stay valid', 'Passwords can only be changed once', 'The mail is still there', 'The attacker may already be logged in.'],
    `events = [
    ("09:02", "login", "Pune", "laptop-14"), ("10:05", "login", "Unknown city", "new device"),
    ("10:07", "mail rule added", "Unknown city", "new device"), ("10:15", "download 340 files", "Unknown city", "new device"),
    ("10:20", "mail sent", "Pune", "laptop-14"),
]
known = {"laptop-14"}
for time, what, place, device in events:
    if device not in known:
        print(time, what)`, '10:05 login\n10:07 mail rule added\n10:15 download 340 files'),
  Q('design-login', 'Design the login of a bank app. What do you plan?',
    'Strong proof that cannot be passed on, limits against guessing, safe sessions, a second question for dangerous steps, and a way back that is just as safe.',
    ['Login: a passkey first, because it is bound to the real address and nothing secret is on the server. For those who cannot, a password with at least 12 characters, checked against stolen lists, stored with Argon2, plus an app as a second factor. No rules like "one capital letter and change it each month". They lead to Summer2026! and are no longer recommended by NIST.',
      'Against guessing: limits per account, per source and in total, slower instead of locked, and the same answer for unknown names. Sessions: random, in a cookie with HttpOnly, Secure and SameSite, a new one after the login, ended on the server at logout, and short if nothing happens. A list of devices shows the user who is logged in.',
      'Being logged in is not enough for everything. For a new payee or a high amount, ask again, and show in the message what is being confirmed: "Pay 50,000 to Ravi?" This way, nobody can slip in other data. The weakest place is often the way back: "I lost my phone". If a call and a birthday are enough, all the rest was for nothing. So plan a waiting time, a message to all old contacts, and more checks. Close with what you measure: failed logins, share of passkeys, successful frauds, and people who gave up.'],
    layers([['Proof', 'passkey, or password and app'], ['Limits', 'per account, per source, in total'], ['Session', 'random, short, can be ended'], ['Dangerous steps', 'confirm with amount and name'], ['Way back', 'slow, with messages']]),
    ['Which part do attackers like most if the login is strong?', 'The "I lost my phone" way', 'The colour of the button', 'The passkey itself', 'The weakest way in decides.'],
    `def needs_extra(action, amount=0, known_payee=True, new_device=False):
    if action == "see balance":
        return new_device
    return new_device or not known_payee or amount > 20_000

print(needs_extra("see balance"))
print(needs_extra("pay", 500))
print(needs_extra("pay", 500, known_payee=False))
print(needs_extra("pay", 50_000))`, 'False\nFalse\nTrue\nTrue'),
  Q('pentest-report', 'You test the web app of a customer. How does it go, from the first call to the report?',
    'Written permission and limits, look around, test carefully, prove without damage, and write a report that somebody can work with.',
    ['Before the first test, everything is in writing: which addresses, which are forbidden, from when to when, which kinds of tests (usually no overload), a phone number for emergencies, and what happens to the data you see. The person who signs must be allowed to do so. If parts belong to a cloud provider or another company, their rules count too.',
      'Then: collect what is visible, make a list of functions and roles, and test in an order, for example the OWASP testing guide. Look above all at what scanners do not find: can user A see things of user B? Can steps be left out? Prove a weakness with as little as possible. One foreign record with your own second test account is enough. You do not need 10,000 real ones. If you find something critical, call at once and do not wait for the report. If you find traces of a real attacker, stop and tell them.',
      'The report has two readers. The first page is for the management: how bad is it, what are the three most important steps, without any special words. Then for each finding: what, where, steps to repeat it, a screenshot, the effect for this company, the severity with a reason, and how to repair it. Also say what was not tested. Offer a second test after the repairs. At the end, delete the data and take back test accounts.'],
    steps([['Permission', 'in writing, with limits', ''], ['Look around', 'functions and roles', ''], ['Test', 'carefully, with notes', 'critical: call at once'], ['Report', 'for managers and for developers', ''], ['Test again', 'is it repaired?', '']]),
    ['You can read foreign orders. How much do you prove?', 'One record, best from your own second account', 'All records, so that they believe it', 'Nothing, only say it', 'It proves the hole and touches no real customer.'],
    `scope = {"allowed": ["shop.example", "api.shop.example"], "forbidden": ["pay.shop.example"], "hours": (9, 18)}

def may_test(host, hour):
    start, end = scope["hours"]
    return host in scope["allowed"] and host not in scope["forbidden"] and start <= hour < end

for host, hour in [("api.shop.example", 10), ("pay.shop.example", 10), ("shop.example", 22), ("blog.example", 11)]:
    print(f"{host:18}{hour:3}  {'yes' if may_test(host, hour) else 'NO'}")`, 'api.shop.example   10  yes\npay.shop.example   10  NO\nshop.example       22  NO\nblog.example       11  NO'),
  Q('review-code', 'Review task: this function changes the email address of a user. Which problems do you see?',
    'Read it with four questions: who is asking, may they do this, is the input safe, and what happens if it goes wrong?',
    ['The function takes `user_id` from the request. So anybody can change the address of anybody. This is the most serious one, because with the address you can then reset the password: it is a complete takeover. The number must come from the session. In interviews, say the most dangerous thing first and explain the effect.',
      'Next, the command is glued together from text, so SQL injection is possible. Then the things that are missing: no check if it looks like an address, no question for the password again, no message to the old address (so the real owner never hears about it), no confirmation of the new one, no entry in the log. And the error message shows the database error to the outside, which helps an attacker.',
      'Show the repaired version, and then what you would do so that it does not happen again: a helper that always takes the user from the session, a rule in the linter against glued SQL, and a test in which user A tries to change user B. Good reviewers also say what is fine, ask instead of blaming, and separate "must be changed" from "would be nicer".'],
    table(['Problem', 'Effect', 'How bad'], [['Number of the user from the request', 'any account can be taken over', 'critical'], ['Glued SQL', 'whole database', 'critical'], ['No message to the old address', 'nobody notices', 'medium'], ['Database error is shown', 'helps attackers', 'low']], [0, 1]),
    ['Where must the number of the user come from?', 'From the session on the server', 'From a hidden form field', 'From the address of the page', 'Everything in the request can be changed.'],
    `import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE users (id INTEGER, email TEXT)")
db.executemany("INSERT INTO users VALUES (?, ?)", [(1, "asha@example.com"), (2, "ravi@example.com")])

def bad(request):
    db.execute(f"UPDATE users SET email = '{request['email']}' WHERE id = {request['user_id']}")

def good(session, request):
    if "@" not in request["email"]:
        raise ValueError("Please check the address")
    db.execute("UPDATE users SET email = ? WHERE id = ?", (request["email"], session["user_id"]))

ravi = {"user_id": 2}
good(ravi, {"user_id": 1, "email": "new@example.com"})
print("good:", db.execute("SELECT * FROM users").fetchall())
bad({"user_id": 1, "email": "taken@example.com"})
print("bad: ", db.execute("SELECT * FROM users").fetchall())`, 'good: [(1, \'asha@example.com\'), (2, \'new@example.com\')]\nbad:  [(1, \'taken@example.com\'), (2, \'new@example.com\')]'),
  Q('secure-pipeline', 'Your team releases ten times a day. How do you build security in, without slowing everybody down?',
    'Put quick automatic checks where people already work, block only what is really dangerous, and protect the pipeline itself.',
    ['Each check has its place. While typing: a plugin that marks unsafe code. Before the push: a scan for secrets, one second. In the pull request: checks of the code (SAST), of the libraries (SCA) and of the cloud settings, together under ten minutes. After the release to the test system: a scan from the outside (DAST), at night. In production: watch what runs. The earlier, the cheaper.',
      'The typical mistake is to switch everything on and to block everything. On the first day there are 4,000 messages, and in the second week people look for a way around it. So begin without blocking, and clean the rules. Then block only new and serious findings, not the old ones. Old ones get a plan with dates. Every exception has a name, a reason and an end date. Measure how long serious holes stay open, and how many messages were wrong.',
      'And the pipeline itself is the most attractive target: it has the keys to everything. So: short-lived keys instead of saved ones, each step with few rights, nobody can release alone, foreign pull requests get no secrets, build steps from others are fixed to an exact version, and the result is signed. Finally the people: one developer in each team who enjoys the topic and has time for it (a security champion) brings more than ten rules by mail.'],
    flow([['Typing', 'plugin'], ['Push', 'secrets'], ['Pull request', 'code, libraries, settings'], ['Test system', 'scan at night'], ['Production', 'watch']]),
    ['The first scan reports 4,000 old findings. What do you block?', 'Only new and serious ones', 'Every release until all are repaired', 'Nothing, ever', 'So nothing gets worse, and the old ones get a plan.'],
    `old = {"A-1", "A-2", "A-3"}
found = [("A-2", "high"), ("B-9", "critical"), ("B-7", "low"), ("A-1", "critical")]
exceptions = {"B-5": "2027-01-31"}

blockers = [i for i, level in found if i not in old and level in ("high", "critical") and i not in exceptions]
print("blocks the release:", blockers)
print("goes into the plan:", [i for i, _ in found if i in old])`, 'blocks the release: [\'B-9\']\ngoes into the plan: [\'A-2\', \'A-1\']'),
];
