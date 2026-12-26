import { Q, flow, loop, vs, table, bars, layers, tree, steps, cells } from './kit.js';

export default {
  id: 'cyber-security', name: 'Cyber Security', field: 'Tools and cloud', lang: 'python',
  blurb: 'Protect people, programs and companies: passwords, attacks and how to stop them, and what to do in an emergency.',
  startNote: 'Everything here is for protecting. Try things out only on your own computer or on practice sites that allow it.',
  resources: [
    ['read', 'OWASP Top 10', 'OWASP', 'https://owasp.org/www-project-top-ten/', 'The ten most serious mistakes in web apps. Asked in nearly every interview'],
    ['practice', 'Web Security Academy', 'PortSwigger', 'https://portswigger.net/web-security', 'Free lessons with practice sites that you are allowed to attack'],
    ['read', 'Cheat Sheet Series', 'OWASP', 'https://cheatsheetseries.owasp.org/', 'What to do right: passwords, sessions, input and more'],
    ['practice', 'Bandit', 'OverTheWire', 'https://overthewire.org/wargames/bandit/', 'A game that teaches Linux and security, level by level'],
  ],
  easy: [
    Q('cia', 'What does security protect? What does CIA mean?',
      'Confidentiality: only the right people can read it. Integrity: nobody changes it unnoticed. Availability: it is there when you need it.',
      ['A stolen customer list breaks the first one. A changed account number on an invoice breaks the second. A website that is down breaks the third.',
       'The three can pull against each other. Data that is locked away perfectly helps nobody.'],
      table(['Goal', 'Example of damage'], [['Confidentiality', 'customer list is stolen'], ['Integrity', 'account number is changed'], ['Availability', 'the shop is down']]),
      ['Somebody secretly changes a grade in the school system. Which goal is broken?', 'Integrity', 'Confidentiality', 'Availability', 'The data is no longer correct.']),
    Q('risk', 'What is the difference between a threat, a vulnerability and a risk?',
      'Threat: what could happen. Vulnerability: the weak point. Risk: how likely it is, and how bad it would be.',
      ['A thief is a threat, and an open window is a vulnerability. Without the window, the thief is less of a problem.',
       'You can lower a risk, avoid it, pass it on (insurance), or accept it knowingly. There is no life without risk, so protect first what would hurt most.'],
      flow([['Threat', 'thief'], ['Vulnerability', 'open window'], ['Risk', 'likely × bad']]),
      ['A server has not been updated for a year. What is this?', 'A vulnerability', 'A threat', 'An insurance', 'It is a weak point that somebody can use.']),
    Q('permission', 'When may you test the security of a system?',
      'Only if it is yours, or if the owner has allowed it in writing: which systems, what kind of tests, and when.',
      ['Without permission it is a crime in most countries, also if you only wanted to help. In India, the IT Act covers this.',
       'To learn, use your own computer, practice sites, or bug bounty programs. These are companies that publish what you may test, and pay for what you find.'],
      vs(['Allowed', 'your own computer', 'practice sites', 'a written contract'], ['Not allowed', 'the site of your college', '"I only looked"', 'more than the contract says']),
      ['You notice a hole in the website of a shop by chance. What do you do?', 'Stop, and tell the shop', 'Try how far you can get', 'Post it online at once', 'Report it without going further.']),
    Q('authn-authz', 'What is the difference between authentication and authorization?',
      'Authentication: who are you? Authorization: what may you do?',
      ['At a hotel, you show your passport first. Then you get a card that opens your room, but not the others.',
       'Both must be checked on the server, on each request. A hidden button protects nothing.'],
      flow([['Who are you?', 'login'], ['May you do this?', 'roles, owner'], ['Yes', 'do it and write it down']]),
      ['You are logged in and see "403 Forbidden". What failed?', 'Authorization', 'Authentication', 'The network', 'The system knows you, but you may not do this.'],
      `users = {"asha": "admin", "ravi": "reader"}
may = {"admin": {"read", "delete"}, "reader": {"read"}}

def request(user, action):
    if user not in users:
        return 401                       # who are you?
    return 200 if action in may[users[user]] else 403

print(request("asha", "delete"), request("ravi", "delete"), request("guest", "read"))`, '200 403 401'),
    Q('passwords', 'What makes a password strong?',
      'Its length, that nobody could guess it, and that you use it only once.',
      ['Each extra letter multiplies the work of the attacker. Four random words are stronger than P@ssw0rd1 and easier to remember.',
       'If one shop loses your password, attackers try it everywhere else. So use a password manager. It makes a new one for each site and does not fill it in on a wrong address.'],
      bars([['8 small letters', 38], ['12 small letters', 56], ['16 small letters', 75], ['4 random words', 52]], ' bits', 'Each bit doubles the work.'),
      ['Which password is the strongest?', 'copper-lamp-river-eleven-moss', 'P@ssw0rd!', 'Asha1998', 'It is long and has nothing to do with you.'],
      `import math

def bits(choices, length):
    return round(length * math.log2(choices))

print("8 small letters: ", bits(26, 8), "bits")
print("16 small letters:", bits(26, 16), "bits")
print("4 random words:  ", bits(7776, 4), "bits")`, '8 small letters:  38 bits\n16 small letters: 75 bits\n4 random words:   52 bits'),
    Q('mfa', 'What is multi-factor authentication?',
      'You need two different kinds of proof: something you know, something you have, or something you are.',
      ['Password plus a code from the phone is two kinds. Password plus a secret question is only one kind twice.',
       'Codes by text message are better than nothing. An app is better. Best are passkeys and security keys, because they work only on the real address, so a fake page gets nothing.'],
      table(['Kind', 'Example'], [['You know it', 'password, PIN'], ['You have it', 'phone, security key'], ['You are it', 'fingerprint, face']]),
      ['Which one is real multi-factor?', 'Password and security key', 'Password and secret question', 'Two passwords', 'You know one, and you have the other.']),
    Q('phishing', 'How do you recognise phishing?',
      'It makes you hurry, asks for something unusual, and the address is not quite right.',
      ['"Your account will be closed today" should make you slower and not faster. Look at the real address: in `paypal.com.secure-login.example`, the owner is secure-login.example.',
       'Do not click. Open the site yourself, or call the person on a number that you already know. And report it, so that the others are warned.'],
      cells([['Address', ['paypal', '.com', '.secure-login', '.example', '/pay'], [2, 3]]], 'Marked: the real owner. Read from the first slash to the left.'),
      ['Who owns the page https://mybank.com.verify.example/login?', 'verify.example', 'mybank.com', 'login', 'The last two parts before the first slash count here.'],
      `from urllib.parse import urlsplit

def owner(url):                       # simple version, enough for .com and .example
    return ".".join(urlsplit(url).hostname.split(".")[-2:])

for url in ["https://www.mybank.com/login", "https://mybank.com.verify.example/login"]:
    print(owner(url), "ok" if owner(url) == "mybank.com" else "NOT the bank")`, 'mybank.com ok\nverify.example NOT the bank'),
    Q('social', 'What is social engineering?',
      'Attacking people instead of computers: somebody pretends to be the boss, the IT department or a delivery service.',
      ['They use good qualities: helping, trusting, respect for the boss. Today a voice on the phone can be faked too.',
       'Fixed rules help more than suspicion. For example: a new bank account is always confirmed by a call to the known number, whoever is asking. Then nobody has to be brave.'],
      flow([['"I am the boss"', 'urgent, secret'], ['Rule', 'call the known number'], ['Real boss', '"That was not me"']]),
      ['"IT" calls and wants your password to repair something. What do you do?', 'Hang up and call IT yourself', 'Give it and change it an hour later', 'Give only half of it', 'Real IT never needs your password.']),
    Q('malware', 'What kinds of malware are there?',
      'A virus sticks to files. A worm spreads by itself. A trojan pretends to be useful. Spyware watches. Ransomware locks your files and wants money.',
      ['Most of it arrives by mail attachments, fake downloads and programs without updates.',
       'Protection: updates, few rights in daily work, programs only from known places, a scanner, and backups.'],
      table(['Kind', 'What it does'], [['Virus', 'sticks to other files'], ['Worm', 'spreads by itself in the network'], ['Trojan', 'looks useful, is not'], ['Ransomware', 'locks files, wants money']]),
      ['A "free game" secretly reads your passwords. What is it?', 'A trojan', 'A worm', 'A backup', 'It pretends to be something nice.']),
    Q('backup', 'Which backup survives ransomware?',
      'One that cannot be reached from your computer. The rule is 3-2-1: three copies, on two kinds of storage, one of them somewhere else.',
      ['A disk that is always connected gets locked too. Attackers look for the backups first.',
       'A backup that you have never restored is only a hope. Practise it, and measure how long it takes.'],
      flow([['Original', ''], ['Copy 1', 'another disk'], ['Copy 2', 'far away, cannot be changed']]),
      ['What shows that a backup is good?', 'You restored it successfully', 'It is very large', 'The program shows a green tick', 'Only a real restore proves it.']),
    Q('updates', 'Why are updates so important, and what is a CVE?',
      'An update closes known holes. Each known hole gets a public number, the CVE, for example CVE-2021-44228.',
      ['As soon as the repair is out, attackers compare old and new, and know where the hole was. Then it is a race.',
       'You need a list of everything you use, also the small libraries in your program. What you do not know, you cannot update.'],
      steps([['Hole is found', 'the maker is told', ''], ['Repair and CVE', 'everybody can read about it', ''], ['Attackers', 'search for old versions', 'hours to days'], ['You', 'update', '']]),
      ['A repair for a serious hole came out today. When do you update a server on the internet?', 'As soon as possible', 'At the end of the year', 'When something happens', 'From now on, everybody knows the hole.']),
    Q('hash-encrypt', 'What is the difference between hashing and encryption?',
      'Encryption can be turned back with the key. A hash cannot be turned back. It is a fingerprint of the data.',
      ['You encrypt what you want to read later. You hash what you only want to compare: passwords, or if a file was changed.',
       'The tiniest change gives a completely different hash.'],
      vs(['Encryption', 'back with the key', 'messages, files'], ['Hash', 'no way back', 'compare, find changes']),
      ['You want to know if a large file was changed on the way. What do you use?', 'A hash', 'Encryption', 'A longer file name', 'Compare the two fingerprints.'],
      `import hashlib

for text in ["pay 100", "pay 900"]:
    print(text, hashlib.sha256(text.encode()).hexdigest()[:16])`, 'pay 100 00ee27a7cebbb049\npay 900 bfccbad52beb7ec7'),
    Q('store-passwords', 'How does a website store passwords safely?',
      'Never the password itself. Only a slow hash, with a different random value (salt) for each user.',
      ['Without a salt, equal passwords have equal hashes, and finished tables exist for them. With a salt, each one must be attacked separately.',
       'SHA-256 alone is too quick: a graphics card tries billions per second. Use Argon2, scrypt or bcrypt, which are slow on purpose.'],
      flow([['Password', ''], ['+ salt', 'random, per user'], ['Slow hash', 'Argon2'], ['Database', 'salt and hash']]),
      ['Two users have the same password. What should the database show?', 'Two different hashes', 'Two equal hashes', 'The password twice', 'Each user has their own salt.'],
      `import hashlib

def store(password, salt):
    return hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1).hex()[:16]

print("asha", store("sunshine", b"salt-of-asha"))
print("ravi", store("sunshine", b"salt-of-ravi"))`, 'asha b4d0eea23f3ee775\nravi 4766208309e2021d'),
    Q('sym-asym', 'What is the difference between symmetric and asymmetric encryption?',
      'Symmetric: one key locks and unlocks. Asymmetric: a public key locks, and only the private one unlocks.',
      ['Symmetric is very fast, but how do you give the key to the other person safely? Asymmetric solves this, but is slow.',
       'So both are used together. With HTTPS, the two sides first agree on a shared key with asymmetric methods, and then everything else runs with the fast one.'],
      vs(['Symmetric', 'one shared key', 'fast: AES'], ['Asymmetric', 'public and private key', 'slow: RSA, elliptic curves']),
      ['Asha wants to send you something secret. Which key does she use?', 'Your public key', 'Your private key', 'Her private key', 'Only you can open it with your private key.']),
    Q('signature', 'How do you prove that a message is from you and was not changed?',
      'With a digital signature: you sign with your private key, and everybody can check it with your public key.',
      ['It does not hide the message. It proves who wrote it and that nothing was changed.',
       'Updates, apps and website certificates work this way. If both sides share a secret instead, a simpler method is enough, called HMAC.'],
      flow([['Message', ''], ['Sign', 'private key'], ['Send', 'message + signature'], ['Check', 'public key']]),
      ['Which key checks a signature?', 'The public key of the sender', 'The private key of the sender', 'Your own private key', 'Everybody may check, but only one can sign.'],
      `import hashlib, hmac

secret = b"shared-between-shop-and-bank"
def sign(text): return hmac.new(secret, text.encode(), hashlib.sha256).hexdigest()

signature = sign("pay 100 to Ravi")
print(hmac.compare_digest(signature, sign("pay 100 to Ravi")))
print(hmac.compare_digest(signature, sign("pay 900 to Ravi")))`, 'True\nFalse'),
    Q('sql-injection', 'What is SQL injection, and how do you prevent it?',
      'Input of a user is glued into a database command and becomes part of the command. Prevent it by sending the values separately.',
      ['The database then never reads the value as a command, whatever is in it. This is called a prepared statement or a parameterized query.',
       'Filtering out quotes is not enough. In addition, the user of the database should have few rights, so that a mistake does less damage.'],
      vs(['Glued together', 'f"… name = \'{name}\'"', 'input becomes a command'], ['Sent separately', '"… name = ?", [name]', 'input stays a value']),
      ['What is the right protection against SQL injection?', 'Parameterized queries', 'Longer passwords', 'A hidden field for the input', 'The value never becomes part of the command.'],
      `import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE users (name TEXT)")
db.executemany("INSERT INTO users VALUES (?)", [("asha",), ("ravi",), ("meena",)])
name = "x' OR '1'='1"                       # what somebody typed

glued = db.execute(f"SELECT name FROM users WHERE name = '{name}'").fetchall()
safe = db.execute("SELECT name FROM users WHERE name = ?", [name]).fetchall()
print("glued:", len(glued), "rows. safe:", len(safe), "rows")`, 'glued: 3 rows. safe: 0 rows'),
    Q('xss', 'What is cross-site scripting (XSS)?',
      'Somebody gets their own script into your page, for example in a comment. It then runs in the browser of every visitor.',
      ['The script can do what the visitor can do: read the page, click, send. So show input always as text and never as HTML. React does this by itself, as long as you do not use `dangerouslySetInnerHTML`.',
       'A second line of defence is a Content Security Policy. It tells the browser which scripts may run at all. And `HttpOnly` keeps scripts away from the login cookie.'],
      flow([['Comment', '<script>…'], ['Page shows it as HTML', 'it runs'], ['Page shows it as text', 'harmless']]),
      ['A comment contains <b>hi</b>. What should a safe page show?', 'The characters <b>hi</b>', 'hi in bold letters', 'An empty comment', 'Input is text, not part of the page.'],
      `import html

comment = "<script>steal()</script>"
print(html.escape(comment))`, '&lt;script&gt;steal()&lt;/script&gt;'),
    Q('idor', 'You open /invoice/1001 and change it to /invoice/1002. You see the invoice of somebody else. What was forgotten?',
      'The server did not check if this invoice belongs to you. This is called broken access control.',
      ['It leads the OWASP list, because it is so easily forgotten. No scanner knows who may see what.',
       'So for each request: load the invoice only if it belongs to the logged-in user. Long random numbers make guessing harder, but they do not replace the check.'],
      vs(['Wrong', 'WHERE id = 1002'], ['Right', 'WHERE id = 1002 AND owner = me']),
      ['Where must the check happen?', 'On the server, on each request', 'In the menu of the page', 'Only once, during the login', 'Everything in the browser can be changed by the user.'],
      `invoices = {1001: ("asha", 500), 1002: ("ravi", 900)}

def get_invoice(user, number):
    owner, amount = invoices.get(number, (None, None))
    return (200, amount) if owner == user else (404, None)

print(get_invoice("asha", 1001), get_invoice("asha", 1002))`, '(200, 500) (404, None)'),
    Q('csrf', 'You are logged in at your bank and open a strange page. Can this page send money in your name?',
      'It can try: the browser may add your login cookie to requests of other pages. This is called CSRF.',
      ['Protection: cookies with `SameSite=Lax` or `Strict` are not sent along with such requests. In addition, a form contains a secret value that only the real page knows.',
       'And a GET request must never change anything. Otherwise a picture with the right address is enough.'],
      flow([['Strange page', 'sends a hidden form'], ['Browser', 'adds the cookie?'], ['Bank', 'no token: refused']]),
      ['Which cookie setting helps against CSRF?', 'SameSite', 'A long name', 'Max-Age', 'Then the cookie is not sent with requests from other sites.']),
    Q('secrets', 'A developer puts an API key into the code and pushes it to GitHub. An hour later they delete it. Is this safe?',
      'No. It stays in the history, and programs search public code for keys within minutes. Replace the key at once.',
      ['First make the old key invalid, then look at what was done with it, and only then clean up the history.',
       'Secrets belong into environment variables or a secret store. A check before each push finds most of them in time.'],
      steps([['Make the key invalid', 'now', ''], ['Look into the logs', 'was it used?', ''], ['New key', 'into the secret store', ''], ['Add a scanner', 'before each push', '']]),
      ['A key was public for five minutes. What is the first step?', 'Make it invalid', 'Delete the file', 'Hope that nobody saw it', 'Only this makes a stolen copy useless.'],
      `import re

code = 'key = "AKIAIOSFODNN7EXAMPLE"\\nname = "shop"'      # AWS's own example key
for number, line in enumerate(code.splitlines(), 1):
    if re.search(r"AKIA[0-9A-Z]{16}", line):
        print("line", number, "looks like a cloud key")`, 'line 1 looks like a cloud key'),
    Q('least-privilege', 'What does "least privilege" mean?',
      'Everybody, and each program, gets only the rights that they need for their work, and no longer than needed.',
      ['The report program may read, but not delete. If it is attacked, the data is still there.',
       'Rights collect over the years: new job, new rights, and nobody takes the old ones away. So look through them regularly, and remove accounts on the last working day.'],
      table(['Who', 'Read', 'Write', 'Delete'], [['Report program', 'yes', 'no', 'no'], ['Shop', 'yes', 'yes', 'no'], ['Database admin', 'yes', 'yes', 'yes']]),
      ['A program only shows prices. Which rights does it need?', 'Reading the prices', 'Reading and writing everything', 'All rights, to be safe', 'What it cannot do, an attacker cannot do through it.']),
    Q('depth', 'What is defence in depth?',
      'Several layers of protection, so that one mistake alone is not enough for a disaster.',
      ['Somebody clicks on the wrong mail. The second factor stops the login. If not, the few rights limit the damage. If not, the alarm rings.',
       'Ask about each layer: "And if this one fails?"'],
      layers([['People', 'training, reporting'], ['Access', 'second factor, few rights'], ['Network', 'firewall, separate parts'], ['Programs', 'updates, checks'], ['Data', 'encryption, backups']]),
      ['We have a firewall. Do we still need updates?', 'Yes, one layer can fail', 'No, one layer is enough', 'Only on weekends', 'Many attacks come through allowed ways, such as mail.']),
    Q('dos', 'What is a DoS attack, and what is a DDoS attack?',
      'Somebody sends so many requests that real users no longer get through. With DDoS, they come from thousands of devices at once.',
      ['Nothing is stolen, but the shop stands still. Often the devices belong to people who know nothing about it, such as old cameras with standard passwords.',
       'One server cannot stop this alone. A large network in front of it (CDN) filters it, limits per user protect expensive functions, and a plan says who calls whom.'],
      vs(['DoS', 'one source', 'can be blocked'], ['DDoS', 'thousands of sources', 'needs a large network in front']),
      ['Why does blocking one address not help against DDoS?', 'The requests come from thousands of addresses', 'It is not possible to block an address at all', 'The attack is encrypted', 'The others simply go on.']),
    Q('logs', 'What should be in the security log, and what should not?',
      'Who did what, when, from where, and did it work. Never passwords, card numbers or tokens.',
      ['Important are logins, failed logins, changed rights, exports of data and deleted things.',
       'Send the logs to another place at once, because the first thing an attacker cleans up are the traces. And somebody must look at them: a log that nobody reads only helps afterwards.'],
      table(['Write down', 'Do not write down'], [['user, time, address', 'password'], ['"login failed"', 'what was typed'], ['"role changed to admin"', 'card number, token']]),
      ['A login fails. What do you write into the log?', 'User, time and address', 'The wrong password too', 'Nothing, it failed', 'A wrong password is often nearly the right one.']),
    Q('zero-trust', 'What does "zero trust" mean?',
      'Nobody is trusted only because they are inside the office network. Each access is checked: who, with which device, to what.',
      ['The old picture was a castle: hard outside, soft inside. If somebody got in, they could go everywhere.',
       'It is not a product that you buy, but a way of building: strong login, healthy devices, small separated parts and short permissions.'],
      vs(['Castle', 'inside is trusted', 'one hole is enough'], ['Zero trust', 'each access is checked', 'a hole stays small']),
      ['A request comes from the office network. What does zero trust do?', 'It checks it like any other', 'It allows it without a question', 'It blocks it always', 'The place alone proves nothing.']),
  ],
  medium: [
    Q('incident-steps', 'You are sure that somebody is in your system. In which order do you act?',
      'Contain it, find out how far it goes, remove it, bring everything back safely, and learn from it. Best is what was prepared before.',
      ['Contain: separate the computer from the network, but do not switch it off, because traces in the memory would be lost. Block the accounts and keys involved.',
       'Write down everything with the time. Do not talk about it on channels that the attacker may read. And ask early who must be informed: many laws give only a short time, for example 72 hours in the EU and 6 hours to CERT-In in India.'],
      steps([['Prepare', 'plan, contacts, backups', 'before'], ['Notice', 'an alarm, a message', ''], ['Contain', 'separate, block accounts', ''], ['Remove', 'close the hole', ''], ['Bring back', 'from a clean backup', ''], ['Learn', 'what do we change?', '']]),
      ['A computer is infected. What is the first step?', 'Separate it from the network', 'Delete all its files at once', 'Install a new program', 'It stops the spreading and keeps the traces.']),
    Q('which-first', 'A scanner reports 3,000 weak points. Which ones do you repair first?',
      'Not simply the ones with the highest number. First those that are already being attacked, can be reached from the internet, and sit on important systems.',
      ['The CVSS number from 0 to 10 says how bad a hole can be in general. EPSS estimates how likely an attack is soon. The KEV list of the US agency CISA shows what is really being attacked.',
       'A 7.5 on the login server that is under attack comes before a 9.8 on a test computer without a network.'],
      table(['Hole', 'CVSS', 'Attacked?', 'Internet?', 'Order'], [['Login server', '7.5', 'yes', 'yes', '1'], ['Shop', '8.1', 'no', 'yes', '2'], ['Test computer', '9.8', 'no', 'no', '3']], [0]),
      ['Which one comes first?', '7.5, under attack, on the internet', '9.8, in a locked test network', '9.1, on a switched-off server', 'Real danger counts more than the number alone.'],
      `holes = [("test computer", 9.8, False, False), ("login server", 7.5, True, True), ("shop", 8.1, False, True)]

def order(h):
    name, cvss, attacked, internet = h
    return (attacked, internet, cvss)

for h in sorted(holes, key=order, reverse=True):
    print(h[0], h[1])`, 'login server 7.5\nshop 8.1\ntest computer 9.8'),
    Q('threat-model', 'A new feature is planned. How do you find its security problems before it is built?',
      'With a threat model: draw how the data flows, ask at each border what could go wrong, and decide what to do about it.',
      ['STRIDE helps you to forget nothing: Spoofing (pretending to be somebody), Tampering (changing), Repudiation (denying it), Information disclosure (reading), Denial of service (stopping it), Elevation of privilege (getting more rights).',
       'One hour with the developers at a whiteboard is enough for a start. The result is a short list with names, and not a thick document.'],
      table(['Letter', 'Question for "upload a photo"'], [['S', 'can I upload for somebody else?'], ['T', 'can I replace a photo?'], ['R', 'do we know who it was?'], ['I', 'does the photo contain my address?'], ['D', 'what about 10 GB?'], ['E', 'can a file run as a program?']]),
      ['When is a threat model cheapest?', 'Before the feature is built', 'After the first attack', 'One year after the release', 'A line on a drawing is quickly changed.']),
    Q('base-rate', 'An alarm is right in 99% of the cases. Why are most of its messages still false?',
      'Because real attacks are so rare. 1% false alarms of very many harmless events are more than 99% of very few attacks.',
      ['Example: 100,000 logins, 10 of them attacks. The alarm finds 10 of 10. But it also rings for 1% of the 99,990 others, which are about 1,000. So only one alarm in a hundred is real.',
       'People then stop looking. So combine signs: a new device, and a new country, and a large download. Ask about each alarm: what should somebody do now? If there is no answer, remove it.'],
      bars([['real alarms', 10], ['false alarms', 1000]], '', '100,000 logins, 10 attacks.'),
      ['What makes the messages more useful?', 'Combining several signs', 'More alarms of the same kind', 'A louder sound', 'Several rare things together are seldom chance.'],
      `logins, attacks = 100_000, 10
found = attacks * 0.99
false_alarms = (logins - attacks) * 0.01
print(f"{found / (found + false_alarms):.1%} of the alarms are real")`, '1.0% of the alarms are real'),
    Q('sessions', 'After the login, how does the server know that it is still you? What must be safe about it?',
      'The browser shows a token with each request. Whoever has it is you. So it must be random, short-lived and well hidden.',
      ['Put it into a cookie with `HttpOnly` (scripts cannot read it), `Secure` (only over HTTPS) and `SameSite`. Give a new one after the login, and make it invalid at logout, on the server.',
       'A JWT carries its data itself and is signed. So the server does not need to look anything up, but it also cannot easily take it back. So let it live for minutes only. And its content is only packed, not hidden: everybody can read it.'],
      table(['Setting', 'Protects against'], [['HttpOnly', 'theft by a script'], ['Secure', 'reading on the way'], ['SameSite', 'requests from other pages'], ['Short life', 'long use after theft']]),
      ['What may you put into a JWT?', 'The user number', 'The password', 'The card number', 'Everybody who has the token can read what is in it.'],
      `import base64, json

def part(data):
    return base64.urlsafe_b64encode(json.dumps(data).encode()).decode().rstrip("=")

token = part({"alg": "HS256"}) + "." + part({"user": 7, "role": "reader"}) + ".signature"
middle = token.split(".")[1]
print(base64.urlsafe_b64decode(middle + "=" * (-len(middle) % 4)).decode())`, '{"user": 7, "role": "reader"}'),
  ],
  hard: [
    Q('ssrf', 'Your app loads a picture from an address that the user types. What can go wrong?',
      'The user can type an address inside your own network. Your server then fetches it for them. This is called SSRF.',
      ['Your server stands behind the firewall and can reach things that nobody outside can: admin pages, databases, and in the cloud a special address (169.254.169.254) that hands out keys. In 2019, a large bank lost the data of about 100 million people in a way like this.',
       'A list of forbidden words is not enough. The same address can be written as a number, a name can point to an inside address, and an allowed page can redirect to a forbidden one. Better: allow only the few hosts that you need. If it must be any address, look up the name yourself, check each resulting address against private and local ranges, connect to exactly this checked address, and do not follow redirects without a new check. Best is to let a separate small service fetch, one that can reach the internet but nothing inside. And protect the cloud address (on AWS with IMDSv2), so that one mistake does not give away the keys.'],
      flow([['User', 'http://10.0.0.5/admin'], ['Your server', 'is inside, may go there'], ['Admin page', 'answers'], ['User', 'reads it']]),
      ['What is the best protection if only two picture services are needed?', 'Allow only these two hosts', 'Forbid the word "admin"', 'Ask the users to be careful', 'What is not on the list is not fetched.'],
      `import ipaddress

def may_fetch(address):               # after the name was looked up
    return ipaddress.ip_address(address).is_global

for a in ["8.8.8.8", "10.0.0.5", "127.0.0.1", "169.254.169.254", "::1"]:
    print(f"{a:16}", "fetch" if may_fetch(a) else "refuse")`, '8.8.8.8          fetch\n10.0.0.5         refuse\n127.0.0.1        refuse\n169.254.169.254  refuse\n::1              refuse'),
    Q('spraying', 'Accounts are locked after five wrong passwords. Still, attackers get in. How?',
      'They turn it around: one very common password for thousands of accounts. No account gets five wrong attempts. This is called password spraying.',
      ['A related way is credential stuffing: pairs of name and password that were stolen from another site. Each pair is tried only once, and some percent fit, because people use the same password again. In both cases, a counter per account sees nothing.',
       'So count differently: failed logins per source, per password (as a hash) and in total. A jump of the total over a short time is the clearest sign. Attackers use many addresses, so a limit per address alone is not enough either. What really helps: a second factor, best passkeys. Check new passwords against lists of stolen ones and refuse them. Slow down instead of locking hard, because hard locks let anybody lock out your users. And use the same answer and the same time for "unknown user" and "wrong password".'],
      table(['Attack', 'Passwords per account', 'Seen by the lock?'], [['Brute force', 'very many', 'yes'], ['Spraying', '1 or 2', 'no'], ['Stuffing', '1, the stolen one', 'no']], [1, 2]),
      ['400 accounts, each with one wrong login in ten minutes, normal is 5. What is it?', 'Password spraying', 'Brute force on one account', 'A normal Monday', 'Many accounts, few attempts each.'],
      `from collections import Counter

failed = [("asha", "9.9.9.1")] * 8 + [(f"user{i}", "9.9.9.2") for i in range(40)]
per_user = Counter(u for u, _ in failed)
users_per_source = Counter(ip for _, ip in set(failed))

print("locked by the 5-attempts rule:", [u for u, n in per_user.items() if n >= 5])
print("sources with more than 20 accounts:", [ip for ip, n in users_per_source.items() if n > 20])`, 'locked by the 5-attempts rule: [\'asha\']\nsources with more than 20 accounts: [\'9.9.9.2\']'),
    Q('supply-chain', 'Your own code is clean. How can a bad program still get into your product?',
      'Through what you use: libraries, build servers and updates. Hundreds of foreign packages run with your rights.',
      ['The ways: a package with nearly the same name (typosquatting), a stolen account of a maintainer who then publishes a bad version, a new "helper" who earns trust for years (as with xz in 2024), or an attack on the build server itself, so that the code looks clean but the finished program is not.',
       'What you do: fewer packages, and a lock file with exact versions and checksums, so that everybody builds the same thing. Do not take a new version in its first days, unless it closes a serious hole. Turn off install scripts where you can. Let the build run in a fresh environment without access to production, and give its keys a short life. Sign what you build and check the signature before you run it. Keep a list of all parts (SBOM). If tomorrow a library is in the news, you know in minutes and not weeks if you use it.'],
      flow([['400 packages', 'by strangers'], ['Build server', 'has keys'], ['Your product', 'signed'], ['Customers', 'trust you']]),
      ['What does a checksum in the lock file prevent?', 'A changed package under the same version', 'Mistakes that you make in your own program', 'Slow downloads', 'If the content differs, the installation stops.'],
      `import hashlib

lock = {"tiny-date 1.4.2": hashlib.sha256(b"good code").hexdigest()}

def install(name, content):
    ok = hashlib.sha256(content).hexdigest() == lock.get(name)
    return "installed" if ok else "STOP: not what we locked"

print(install("tiny-date 1.4.2", b"good code"))
print(install("tiny-date 1.4.2", b"good code + something new"))`, 'installed\nSTOP: not what we locked'),
    Q('timing', 'A server compares a secret token letter by letter and stops at the first difference. Why is this a weakness?',
      'The time gives something away: the more letters are right, the longer it takes. So a secret can be found piece by piece.',
      ['Instead of guessing the whole token at once, you find the first letter, then the second one, and so on. With 16 characters of 64 kinds, 64 to the power of 16 becomes 64 times 16. Over the internet the differences are tiny, but with many measurements they can be found, above all from a computer in the same data centre.',
       'So compare secrets with a function that always needs the same time, such as `hmac.compare_digest` in Python or `crypto.timingSafeEqual` in Node.js. The same idea hides in other places: a login that answers at once for unknown names, but takes 200 ms for known ones, because only then the slow hash is calculated. So calculate a hash for unknown names too. Such side channels also exist through the size of an answer, the number of results, or a different error text. The rule: from the outside, "no" should always look the same.'],
      bars([['0 letters right', 1], ['5 letters right', 6], ['10 letters right', 11], ['15 letters right', 16]], ' steps', 'Comparing letter by letter.'),
      ['How do you compare a secret token safely?', 'With a function that always takes the same time', 'With the normal ==, because it is the quickest', 'Only the first five letters', 'Then the time says nothing about the content.'],
      `def steps(a, b):                       # counts the work instead of measuring time
    n = 0
    for x, y in zip(a, b):
        n += 1
        if x != y: break
    return n

secret = "k7Qm2xZ9"
for guess in ["aaaaaaaa", "k7Qaaaaa", "k7Qm2xZa"]:
    print(guess, steps(secret, guess), "steps")
print("all at once:", f"{64 ** 8:,}", "- piece by piece:", 64 * 8)`, 'aaaaaaaa 1 steps\nk7Qaaaaa 4 steps\nk7Qm2xZa 8 steps\nall at once: 281,474,976,710,656 - piece by piece: 512'),
    Q('key-rotation', 'How do you encrypt millions of records so that you can change the key without encrypting everything again?',
      'With two levels: each record has its own data key, and a master key only encrypts the data keys. This is called envelope encryption.',
      ['The master key never leaves a protected service (KMS or HSM). The program sends the small encrypted data key there and gets it back in the clear, for a short time in memory. Next to the record stand the encrypted data and the encrypted data key, together with the number of the master key. If you change the master key, you only encrypt the small keys again: 32 bytes each, and not the terabytes of data.',
       'The number of the key version matters: old and new must work side by side for a while. And notice the limits. Changing the master key does not help if somebody has already copied data keys or data. Then the data must really be encrypted again. Encryption on the disk protects against stolen disks, but not against an attacker in your program, because the program can read everything. So write down who used which key and when, set a limit for unusual amounts, and practise the change before you need it. To delete a customer for sure, even from old backups, it is enough to destroy their key.'],
      layers([['Master key', 'in the KMS, never leaves it'], ['Data keys', 'one per record or customer, stored encrypted'], ['Data', 'encrypted with the data key']]),
      ['You change the master key. What must be encrypted again?', 'Only the small data keys', 'All the data, record by record', 'Nothing at all', 'This is why there are two levels.'],
      `records, record_kb, key_bytes = 5_000_000, 200, 32

everything = records * record_kb / 1024 / 1024          # GB
only_keys = records * key_bytes / 1024 / 1024           # MB
print(f"one level:  {everything:,.0f} GB to encrypt again")
print(f"two levels: {only_keys:,.0f} MB to encrypt again")`, 'one level:  954 GB to encrypt again\ntwo levels: 153 MB to encrypt again'),
  ],
};
