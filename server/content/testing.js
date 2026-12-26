import { Q, flow, loop, vs, table, bars, layers, tree, steps, cells, plot } from './kit.js';

export default {
  id: 'testing', name: 'Software Testing', field: 'Building systems', lang: 'python',
  blurb: 'Find mistakes before users do: test cases, bug reports, automation, API and browser tests.',
  startNote: 'No experience needed for the first days. The examples use a little Python. The ideas are the same in Java or JavaScript.',
  resources: [
    ['docs', 'pytest documentation', 'pytest', 'https://docs.pytest.org/en/stable/getting-started.html', 'The usual tool for tests in Python'],
    ['docs', 'Playwright', 'Microsoft', 'https://playwright.dev/python/docs/intro', 'Tests that click through a real browser'],
    ['read', 'The practical test pyramid', 'Ham Vocke', 'https://martinfowler.com/articles/practical-test-pyramid.html', 'Which tests to write, and how many of each'],
    ['course', 'Selenium documentation', 'Selenium', 'https://www.selenium.dev/documentation/', 'The best-known tool for browser tests, often asked in interviews'],
  ],
  easy: [
    Q('what-is-testing', 'What is software testing?',
      'Checking if a program does what it should, and looking for the places where it does not.',
      ['A test compares two things: what you expected, and what really happened.',
       'Testing can show that there are mistakes. It can never prove that there are none. So you test first what would hurt most.'],
      flow([['Input', '2 + 2'], ['Program', 'runs'], ['Result', '5'], ['Compare', 'expected 4: a bug']]),
      ['All tests pass. What do you know?', 'The tested cases work', 'The program has no bugs', 'Users will like the program', 'Nobody can test every possible case.']),
    Q('manual-auto', 'When do you test by hand, and when with a program?',
      'By hand for new things and for how it feels. With a program for everything you have to check again and again.',
      ['A script checks the login in two seconds, on every change, also at night. But it only sees what you told it to look at.',
       'A person notices that a button is hard to find. So a good team does both.'],
      vs(['By hand', 'new features', 'looks and feels', 'slow to repeat'], ['Automated', 'the same check often', 'fast, day and night', 'sees only what you wrote']),
      ['The login must be checked after every change. What fits?', 'An automated test', 'A new tester each time', 'Checking it once a year', 'Repeating is what programs are good at.']),
    Q('test-case', 'What belongs in a test case?',
      'A name, what must be ready before, the steps, the data, and the expected result.',
      ['Somebody else must be able to follow it without asking you. "Test the login" is not a test case.',
       'The expected result is the most important part. Without it, nobody can say if the test passed.'],
      table(['Part', 'Example'], [['Name', 'Login with a wrong password'], ['Ready before', 'user asha@example.com exists'], ['Steps', 'open login, type mail and wrong password, click'], ['Expected', '"Wrong email or password", still logged out']]),
      ['Which part tells you if the test passed?', 'The expected result', 'The name of the tester', 'The number of steps', 'You compare what happened with it.']),
    Q('bug-report', 'How do you write a good bug report?',
      'Short title, the exact steps, what you expected, what happened, and where: version, browser, device.',
      ['The developer must see the bug on their own computer. If they cannot, it often stays open for weeks.',
       'One bug per report. Add a screenshot and the text of the error. Write what you saw, not who is to blame.'],
      steps([['Title', 'Cart shows a wrong total with two coupons', ''], ['Steps', '1. add tea 2. use SAVE10 3. use SAVE20', ''], ['Expected', 'message: only one coupon', ''], ['Actual', 'total is -5', 'Chrome 140, Android 15']]),
      ['A developer cannot repeat your bug. What was probably missing?', 'The exact steps', 'A nicer title', 'Your phone number', 'Steps and environment make a bug visible to others.']),
    Q('levels', 'What are the four levels of testing?',
      'Unit: one function. Integration: parts together. System: the whole program. Acceptance: does it do what the customer wanted?',
      ['Each level finds other mistakes. Two parts can be right alone and still not fit together, for example if one sends dollars and the other expects cents.',
       'The earlier you find a bug, the cheaper it is to repair.'],
      layers([['Acceptance', 'the customer says yes'], ['System', 'the whole program'], ['Integration', 'parts together'], ['Unit', 'one function']]),
      ['One part sends cents, and the other reads dollars. Which test finds this?', 'An integration test', 'A unit test of one part', 'A spelling check', 'Each part alone is right. Only together they fail.']),
    Q('unit-test', 'What is a unit test?',
      'A tiny program that calls one function and checks the answer.',
      ['It runs in milliseconds, needs no database and no internet, and tells you exactly which function is broken.',
       'In Python, `assert` stops the program if something is not true. Tools such as pytest collect all functions whose names begin with `test_` and run them.'],
      flow([['Test', 'price(100, 10)'], ['Function', 'calculates'], ['90', ''], ['assert', '90 == 90, passed']]),
      ['What does `assert 3 == 4` do?', 'It stops with an error', 'It changes 3 into 4', 'It prints a warning only', 'assert fails if the condition is not true.'],
      `def price(amount, percent_off):
    return amount - amount * percent_off / 100

def test_price():
    assert price(100, 10) == 90
    assert price(80, 0) == 80

test_price()
print("passed")`, 'passed'),
    Q('arrange-act-assert', 'How do you build up a test so that everybody can read it?',
      'In three parts: prepare, do one thing, check. In English: Arrange, Act, Assert.',
      ['An empty line between the parts is enough. If you need "act" three times, make three tests.',
       'Then the name of a failed test already says what is broken.'],
      flow([['Arrange', 'cart with tea'], ['Act', 'remove tea'], ['Assert', 'cart is empty']]),
      ['A test does five different things and fails. What is the problem?', 'You do not see which part broke', 'Five is too few for one test', 'Tests may not fail', 'One test should check one behaviour.'],
      `cart = {"tea": 2, "milk": 1}   # arrange

del cart["tea"]                # act

assert cart == {"milk": 1}     # assert
print("cart:", cart)`, 'cart: {\'milk\': 1}'),
    Q('boundaries', 'An age field accepts 18 to 60. Which values do you test?',
      'The edges: 17, 18, 60 and 61. And one in the middle.',
      ['Most mistakes sit at the edges, because somebody wrote `>` where `>=` was needed.',
       'This is called boundary value analysis. 30 and 31 would tell you nothing new.'],
      cells([['Age', ['17', '18', '35', '60', '61'], [0, 1, 3, 4]], ['Expected', ['no', 'yes', 'yes', 'yes', 'no']]]),
      ['A password needs 8 to 20 characters. Which lengths are the best tests?', '7, 8, 20 and 21', '10, 12, 14 and 16', '1, 2, 3 and 4', 'Just outside and just inside of both limits.'],
      `def allowed(age):
    return age > 18 and age <= 60    # the bug: 18 should be allowed

for age, expected in [(17, False), (18, True), (60, True), (61, False)]:
    result = allowed(age)
    print(age, "ok" if result == expected else "BUG")`, '17 ok\n18 BUG\n60 ok\n61 ok'),
    Q('partitions', 'There are millions of possible inputs. How do you choose a few?',
      'Put inputs that are treated alike into one group, and test one of each group.',
      ['Tickets: under 6 free, 6 to 17 half price, from 18 full price. That is three groups, plus wrong input like -1 or "abc".',
       'If one value of a group works, the others most likely work too. This is called equivalence partitioning. Together with the edges it gives a small and strong set.'],
      table(['Group', 'One test', 'Expected'], [['0 to 5', '3', 'free'], ['6 to 17', '10', 'half'], ['18 and more', '40', 'full'], ['not possible', '-1', 'error']]),
      ['Shipping is free from 500 on, otherwise it costs 40. How many valid groups are there?', '2', '500', '40', 'Below 500, and 500 or more.']),
    Q('negative', 'What is a negative test?',
      'You do something wrong on purpose and check that the program says no in a friendly way.',
      ['Empty fields, letters in a number, a file that is too large, the back button in the middle of paying.',
       'Users do all of this every day. The program must not crash, not save nonsense, and must say what to do.'],
      vs(['Positive test', 'right password', 'you get in'], ['Negative test', 'empty password', 'clear message, no crash']),
      ['Which one is a negative test for "amount to pay"?', 'Typing -50', 'Typing 50', 'Typing 500', 'A negative amount must be refused.'],
      `def pay(amount):
    if amount <= 0:
        raise ValueError("The amount must be more than 0")
    return "paid"

try:
    pay(-50)
    print("BUG: accepted")
except ValueError as e:
    print("refused:", e)`, 'refused: The amount must be more than 0'),
    Q('severity-priority', 'What is the difference between severity and priority?',
      'Severity: how much damage does the bug do? Priority: how soon must it be repaired?',
      ['The company name is misspelt on the home page: little damage, but repair it today. A crash in a menu from 2009 that nobody opens: large damage, but it can wait.',
       'The tester usually says the severity. The product owner decides the priority.'],
      table(['Bug', 'Severity', 'Priority'], [['Paying crashes', 'high', 'high'], ['Company name misspelt', 'low', 'high'], ['Crash in an old, unused page', 'high', 'low'], ['Icon one pixel off', 'low', 'low']]),
      ['The logo is wrong on the first page, on the day of the big launch. What is it?', 'Low severity, high priority', 'High severity, low priority', 'Low severity, low priority', 'Nothing breaks, but everybody sees it today.']),
    Q('bug-life', 'What happens to a bug after you report it?',
      'New, assigned, fixed, tested again, closed. If it is still there, it is opened again.',
      ['The tester closes it, not the developer. Somebody else should look at the repair.',
       'Other ends: "duplicate", "cannot repeat it", "works as planned". For each one, there should be a reason.'],
      steps([['New', 'you report it', ''], ['Assigned', 'a developer takes it', ''], ['Fixed', 'the repair is in the new version', ''], ['Retest', 'you follow the same steps again', 'still there → reopen'], ['Closed', 'it is gone', '']]),
      ['The developer says "fixed". What is next?', 'You test it again', 'You close it at once', 'You delete the report', 'Only a new test shows that it is really gone.']),
    Q('smoke-sanity', 'What is a smoke test?',
      'A few quick checks of the most important things: does it start, can I log in, can I buy? If not, all other tests can wait.',
      ['The name comes from electronics: switch it on and see if smoke comes out.',
       'A sanity test is narrower: after a small repair, you quickly check only this area. Many teams use the two words alike, so ask what they mean.'],
      vs(['Smoke test', 'whole program, very shallow', 'after each new version'], ['Sanity test', 'one area, a bit deeper', 'after a small repair']),
      ['The new version does not even start. Which test shows this first?', 'The smoke test', 'The full test of all pages', 'The test of the colours', 'It is the first and quickest one.']),
    Q('regression', 'What is regression testing?',
      'Checking that old things still work after something new was added or repaired.',
      ['Parts of a program depend on each other. A change to the discount can break the invoice.',
       'This is the best reason for automation: the old checks grow with each version, and nobody wants to click them every week. For each bug you repair, add a test, so that it never comes back unnoticed.'],
      loop([['Change', 'new discount'], ['Old tests run', 'invoice fails'], ['Repair', ''], ['Add a test', '']]),
      ['You repair a bug. What do you do so that it does not come back?', 'Write a test for it', 'Write a longer comment', 'Tell all users about it', 'The test fails as soon as the bug returns.']),
    Q('functional', 'What is the difference between functional and non-functional tests?',
      'Functional: does it do the right thing? Non-functional: does it do it well enough, for example fast, safe and easy to use?',
      ['"The search finds tea" is functional. "The search answers in one second with 1,000 users" is not.',
       'The second kind needs numbers. "Fast" cannot be tested, "under 1 second" can.'],
      vs(['Functional', 'login works', 'total is right'], ['Non-functional', 'speed', 'safety', 'easy to use']),
      ['Which requirement can be tested?', 'Opens in under 2 seconds', 'Opens really fast', 'Opens like magic', 'It has a number that you can measure.']),
    Q('black-white', 'What are black box and white box testing?',
      'Black box: you see only the outside, like a user. White box: you know the code and test its paths.',
      ['Black box finds missing things: "there is no way to change my address". White box finds paths that nobody walks: an `if` that was never tried.',
       'Grey box is in between: you use the page, but also look into the database.'],
      vs(['Black box', 'input and output', 'testers, customers'], ['White box', 'every path in the code', 'developers']),
      ['You test only with the page and the written requirements. What is this?', 'Black box', 'White box', 'Unit test', 'You do not look into the code.']),
    Q('verify-validate', 'Verification or validation?',
      'Verification: did we build it right? Validation: did we build the right thing?',
      ['A form can fit the plan in every detail and still be useless, because nobody asked the people who fill it in.',
       'Reading the requirements, reviews and unit tests verify. Showing it early to real users validates.'],
      vs(['Verification', 'against the plan', 'review, unit test'], ['Validation', 'against the real need', 'users try it']),
      ['Everything fits the plan, but users cannot do their work. What was missing?', 'Validation', 'Verification', 'More unit tests', 'Nobody checked if the plan itself was right.']),
    Q('exploratory', 'What is exploratory testing?',
      'You learn, plan and test at the same time, without a finished script, but with a goal and a time limit.',
      ['For example: "45 minutes: what happens in the cart if the connection is bad?" Write down what you did, so that you can repeat it.',
       'It finds what nobody thought of. It is not the same as clicking around.'],
      loop([['Idea', 'what if I press Back?'], ['Try', ''], ['Look', 'paid twice!'], ['New idea', '']]),
      ['What makes exploring different from clicking around?', 'A goal, a time limit and notes', 'A more expensive computer', 'A script with every single step', 'You can say afterwards what you covered.']),
    Q('pyramid', 'What does the test pyramid say?',
      'Many small, fast tests at the bottom, fewer in the middle, and only a few through the whole program.',
      ['A unit test takes milliseconds, and a browser test takes seconds and breaks more easily.',
       'If a team has only browser tests, it waits an hour for an answer. Then people stop running them.'],
      layers([['A few: whole program', 'slow, seconds each'], ['Some: parts together', ''], ['Many: units', 'fast, milliseconds each']]),
      ['A rule for discounts has 30 cases. Where do you test them?', 'In unit tests', 'In 30 browser tests', 'By hand each week', 'They are fast, and 30 of them cost nothing.']),
    Q('api-test', 'How do you test an API, without any page?',
      'Send a request and check three things: the status code, the content, and what changed afterwards.',
      ['200 fine, 201 created, 400 your data is wrong, 401 not logged in, 403 not allowed, 404 not there, 500 the server broke.',
       'Tools: Postman by hand, or a few lines of code. API tests are quicker and steadier than tests in the browser.'],
      table(['You send', 'You expect'], [['a right order', '201 and a number'], ['an order without address', '400 and a clear text'], ['no login', '401'], ['somebody else’s order', '403 or 404']]),
      ['An order without an address answers 500. Is this right?', 'No, it should be 400', 'Yes, it is an error', 'No, it should be 200', '500 means that the server itself broke.'],
      `def create_order(data):                      # stands in for a real server
    if not data.get("address"):
        return 400, {"error": "Address is missing"}
    return 201, {"id": 7}

for data in [{"item": "tea", "address": "Goa"}, {"item": "tea"}]:
    status, body = create_order(data)
    print(status, body)`, '201 {\'id\': 7}\n400 {\'error\': \'Address is missing\'}'),
    Q('browser-test', 'How does a browser test work?',
      'A program opens a real browser, clicks and types like a person, and checks what is on the page.',
      ['The best-known tools are Selenium, Playwright and Cypress.',
       'Use them for the few ways that bring in money: sign up, log in, buy. For everything else, there are quicker tests.'],
      steps([['open', 'goto("/login")', ''], ['type', 'fill the email and the password', ''], ['click', 'the button "Log in"', ''], ['check', '"Hello Asha" is on the page', '']]),
      ['Which way do you test in the browser first?', 'Buying something', 'The page with the imprint', 'Every single text', 'It matters most and uses many parts at once.'],
      `from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    page = p.chromium.launch().new_page()
    page.goto("https://shop.example/login")
    page.get_by_label("Email").fill("asha@example.com")
    page.get_by_label("Password").fill("test-only")
    page.get_by_role("button", name="Log in").click()
    expect(page.get_by_text("Hello Asha")).to_be_visible()`),
    Q('locators', 'How does the test find the right button?',
      'With a locator. Best is what people see: the name of the button. Then a special test ID. Last a path through the page.',
      ['A path like "third div, second button" breaks as soon as somebody adds a line.',
       'Finding by role and name has a second advantage: if the test cannot find the button, a screen reader cannot find it either.'],
      table(['Locator', 'How steady?'], [['role "button", name "Buy"', 'very'], ['data-testid="buy"', 'very'], ['class="btn-7f3a"', 'little'], ['/div[3]/div[2]/button', 'hardly']], [0, 1]),
      ['Which locator breaks first when the page changes?', '/div[3]/button[2]', 'the button named "Buy"', 'data-testid="buy"', 'It depends on the exact place in the page.']),
    Q('fixture', 'Ten tests need the same user. How do you avoid writing it ten times?',
      'With a fixture: a function that prepares something for a test and cleans up afterwards.',
      ['Each test should get its own fresh copy. If tests share one, the first can break the second, and the order suddenly matters.',
       'In pytest you write `@pytest.fixture`. In other tools it is called setup and teardown.'],
      loop([['Set up', 'new user'], ['Test', 'runs'], ['Clean up', 'delete the user']], 'Again for each test.'),
      ['Test B only passes if test A ran before. What is wrong?', 'They share data', 'B is too short', 'A is too fast', 'Each test must be able to run alone.'],
      `import copy

START = {"name": "Asha", "cart": []}

def fresh_user():
    return copy.deepcopy(START)      # each test gets its own copy

a = fresh_user(); a["cart"].append("tea")
b = fresh_user()
print(a["cart"], b["cart"])`, '[\'tea\'] []'),
    Q('parametrize', 'How do you test one function with many values, without copying the test?',
      'Write a table with inputs and expected results, and run the same test for each row.',
      ['In pytest: `@pytest.mark.parametrize`. Each row counts as its own test, so you see all failing rows and not only the first one.',
       'A new case is only one more line.'],
      table(['Input', 'Expected'], [['"Asha"', 'True'], ['""', 'False'], ['"  "', 'False'], ['"A"', 'True']]),
      ['You find a new special case. What do you add?', 'One row in the table', 'A new test file', 'A copy of the whole test', 'The test itself stays the same.'],
      `def valid(name):
    return len(name) > 0

rows = [("Asha", True), ("", False), ("  ", False)]
for name, expected in rows:
    print(repr(name), "ok" if valid(name) == expected else "BUG")`, '\'Asha\' ok\n\'\' ok\n\'  \' BUG'),
    Q('ci-tests', 'When should tests run?',
      'By themselves, on every change, before it is merged. If one fails, the change does not go in.',
      ['A server does this. It is called continuous integration, CI. Nobody can forget it, and "it works on my computer" no longer counts.',
       'Quick tests on every change, slow ones at night. More than ten minutes is too long: people begin something else.'],
      flow([['Push', ''], ['CI', 'runs all tests'], ['Red', 'repair first'], ['Green', 'merge']]),
      ['A test fails on the CI server. What happens to the change?', 'It waits until it is repaired', 'It is merged anyway', 'The test is deleted', 'A red test must stop a change. Otherwise it is useless.']),
  ],
  medium: [
    Q('mock', 'Your function sends a real email. How do you test it without sending one?',
      'Give it a stand-in that only remembers what was asked of it. This is called a mock or a fake.',
      ['The function gets the mailer as a parameter. In the test you pass the stand-in, and in real life the real one.',
       'Replace what is slow, costs money or changes: mail, payment, the clock. Do not replace everything. A test in which all parts are fake only tests the fakes.'],
      flow([['Test', ''], ['signup()', ''], ['Fake mailer', 'writes it down'], ['Check', 'one mail to asha@…']]),
      ['Which one should you NOT replace by a mock?', 'The function that you test', 'The payment company', 'The clock of the computer', 'Then nothing real would be left to test.'],
      `from unittest.mock import Mock

def signup(email, mailer):
    mailer.send(to=email, text="Welcome!")
    return True

mailer = Mock()
signup("asha@example.com", mailer)

mailer.send.assert_called_once_with(to="asha@example.com", text="Welcome!")
print("mails:", mailer.send.call_count)`, 'mails: 1'),
    Q('waits', 'A browser test sometimes fails because the page is not ready yet. What do you do?',
      'Wait for a condition, for example "the button is there", and not for a fixed time.',
      ['`sleep(5)` is wrong twice: mostly it is too long, and on a slow day it is still too short.',
       'Playwright waits by itself before each click. In Selenium you use WebDriverWait. Give each wait an upper limit, so that the test fails and does not hang.'],
      vs(['sleep(5)', 'always 5 seconds', 'fails after 6'], ['wait until visible', '0.3 seconds, if ready', 'up to 10, if slow']),
      ['200 tests each contain sleep(3). How much time is lost in each run?', '10 minutes', '3 seconds', '1 minute', '200 × 3 seconds = 600 seconds.'],
      `import time

def wait_until(ready, limit=2.0, step=0.05):
    end = time.monotonic() + limit
    while time.monotonic() < end:
        if ready():
            return True
        time.sleep(step)
    raise TimeoutError("not ready in time")

start = time.monotonic()
wait_until(lambda: time.monotonic() - start > 0.2)      # the page is ready after 0.2 s
print("waited less than half a second:", time.monotonic() - start < 0.5)`, 'waited less than half a second: True'),
    Q('coverage', 'What does "80% test coverage" mean?',
      'While the tests ran, 80% of the lines were carried out. It does not say that anybody checked the results.',
      ['A test without `assert` can reach 100% and still find nothing.',
       'So use it the other way round: look at what is red. Is the refund never tested? That is worth knowing. A fixed goal like 100% leads to useless tests for simple lines.'],
      bars([['lines run', 80], ['lines never run', 20]], '%'),
      ['100% coverage, but a bug reaches the users. How can that be?', 'The line ran, but nobody checked the result', 'That is impossible with 100%', 'Coverage only counts the comments', 'Coverage counts what ran, not what was compared.'],
      `def discount(age):
    if age < 18:
        return 50
    return 5        # the bug: should be 0

discount(10); discount(40)          # every line ran: 100% coverage, no check
print("bug found:", discount(40) != 0, "(only because we looked)")`, 'bug found: True (only because we looked)'),
    Q('decision-table', 'A rule depends on several conditions. How do you forget none?',
      'Make a table with all combinations of yes and no, and write the expected result next to each.',
      ['Three conditions give 2 × 2 × 2 = 8 rows. Often the table shows cases that nobody had thought about: "And what if both are true?" Ask before it is built.',
       'If there are too many conditions, test each pair at least once. Most mistakes come from one or two conditions together. This is called pairwise testing.'],
      table(['Member', 'Over 500', 'Shipping'], [['yes', 'yes', 'free'], ['yes', 'no', 'free'], ['no', 'yes', 'free'], ['no', 'no', '40']]),
      ['How many rows does a table with 4 yes-or-no conditions have?', '16', '8', '4', '2 × 2 × 2 × 2.'],
      `from itertools import product

def shipping(member, over_500):
    return 0 if member or over_500 else 40

for member, over in product([True, False], repeat=2):
    print(f"member={member!s:5} over_500={over!s:5} -> {shipping(member, over)}")`, 'member=True  over_500=True  -> 0\nmember=True  over_500=False -> 0\nmember=False over_500=True  -> 0\nmember=False over_500=False -> 40'),
    Q('page-object', 'The login page changes, and 60 browser tests fail. How do you prevent this?',
      'Put everything about a page into one class. The tests only say "log in", and only the class knows the fields.',
      ['This is called the page object pattern. If the button gets another name, you repair one line and not 60 tests.',
       'The class knows how to do something. The check of the result stays in the test, so that you see there what is tested.'],
      flow([['60 tests', 'login.enter(…)'], ['LoginPage', 'knows the fields'], ['Browser', '']]),
      ['Where does the locator of the login button belong?', 'In the page object', 'In each of the 60 tests', 'In the database', 'Then there is only one place to repair.'],
      `class LoginPage:
    def __init__(self, page):
        self.page = page

    def log_in(self, email, password):
        self.page.get_by_label("Email").fill(email)
        self.page.get_by_label("Password").fill(password)
        self.page.get_by_role("button", name="Log in").click()

def test_login(page):
    LoginPage(page).log_in("asha@example.com", "test-only")
    assert page.get_by_text("Hello Asha").is_visible()`),
  ],
  hard: [
    Q('risk', 'The release is tomorrow, and there is time for only a third of the tests. How do you choose?',
      'By risk: how likely is a mistake there, and how bad would it be? Test the highest first, and say openly what was left out.',
      ['Give each area two numbers from 1 to 5: how likely, how bad. Multiply them. Likely are areas that were just changed, that are complicated, or that had bugs before. Bad is everything about money, personal data, and things that cannot be undone. Paying was changed this week: 4 × 5 = 20. The help page: 1 × 1 = 1.',
       'Then tell the team what is tested, what is not, and what could happen. The decision about the release is not yours alone. Offer ways to lower the risk: switch the new part off with a setting, release to 5% of the users first, or have somebody watch the errors on the first evening. The answer "we must test everything" does not help anybody on this day. Next time, talk earlier about what can be left out.'],
      table(['Area', 'Likely', 'Bad', 'Risk'], [['Paying (changed)', '4', '5', '20'], ['Login', '2', '5', '10'], ['Search (new)', '4', '2', '8'], ['Help page', '1', '1', '1']], [0]),
      ['What do you do with the areas that you could not test?', 'Name them and their risk openly', 'Mark them as passed to save time', 'Say nothing, so nobody worries', 'Others need this to decide about the release.'],
      `areas = {"pay": (4, 5), "login": (2, 5), "search": (4, 2), "help": (1, 1)}
ranked = sorted(areas, key=lambda a: areas[a][0] * areas[a][1], reverse=True)
for a in ranked:
    likely, bad = areas[a]
    print(f"{a:7}{likely * bad:3}")`, 'pay     20\nlogin   10\nsearch   8\nhelp     1'),
    Q('flaky', 'Some tests fail now and then, without any change. How do you deal with them?',
      'Take them out of the main run at once, find the reason, and repair or delete them. A test that nobody believes is worse than none.',
      ['The arithmetic is cruel. If each of 300 tests fails by chance only once in 1,000 runs, a full run is green in only 74 of 100 cases. After a few weeks everybody clicks "run again", also when the bug is real.',
       'The usual reasons: fixed waiting times, tests that share data or depend on their order, the real clock (a test that fails on the 31st or at midnight), the network, and random data without a fixed seed. To find it, run the test 100 times alone, then in random order together with the others. Running a failed test again by itself is a plaster and not a cure. If you do it, count how often it was needed, and have a rule: more than twice a week means that somebody repairs it.'],
      plot('number of tests', 'green runs %', [['1 in 1,000 fails', [100, 90, 82, 74, 67, 61]]], 'From 0 to 500 tests, in steps of 100.'),
      ['A test fails only at the end of a month. What do you suspect?', 'It uses the real date', 'The computer is too slow', 'The tester made a mistake', 'Give the function a fixed date in the test.'],
      `for tests in (1, 100, 300, 500):
    green = 0.999 ** tests
    print(f"{tests:4} tests: {green:.0%} of the runs are green")`, '   1 tests: 100% of the runs are green\n 100 tests: 90% of the runs are green\n 300 tests: 74% of the runs are green\n 500 tests: 61% of the runs are green'),
    Q('load', 'How do you test if the shop survives the big sale?',
      'With a load test: many simulated users at once, with real behaviour. Look at the slow answers and the errors, not at the average.',
      ['First agree on numbers: "2,000 users at the same time, 95% of the answers under 800 ms, fewer than 0.1% errors". Then raise the load step by step and watch where the times bend upwards. Tools are k6, JMeter, Locust and Gatling. The test system must be similar to the real one, or the result says little.',
       'The average hides the problem. If 90 answers take 100 ms and 10 take 5 seconds, the average is 590 ms, which nobody ever experienced. So use percentiles: p95 is the time that 95% of the answers stay under. There are four kinds: load (the expected number), stress (more, until it breaks), spike (suddenly very many), soak (many hours, to find memory that is never given back). And never aim a load test at a system without permission: for the other side it looks like an attack.'],
      bars([['average', 590], ['p50', 100], ['p95', 5000]], ' ms', '90 answers in 100 ms, and 10 in 5 seconds.'),
      ['The memory grows for ten hours, and then the server stops. Which test finds this?', 'A soak test', 'A smoke test', 'A spike test of one minute', 'Only a long run shows it.'],
      `times = [100] * 90 + [5000] * 10
times.sort()
def percentile(p):
    return times[max(0, -(-len(times) * p // 100) - 1)]
print("average", sum(times) / len(times))
print("p50", percentile(50), "p95", percentile(95))`, 'average 590.0\np50 100 p95 5000'),
    Q('contract', 'Two teams change their services every day. How do you make sure they still fit together?',
      'With contract tests: the one who uses the service writes down what they need, and the other one checks it before each release.',
      ['Testing all services together is slow, and somebody’s part is always broken. With a contract, each side tests alone. The shop says: "I send GET /price/7 and need a field amount, a whole number." The price team runs this wish against its own service, at each change. If somebody renames amount to value, their build turns red before anything is released. A known tool is Pact.',
       'The contract contains only what is really used. If it lists all fields, each new field breaks something. Rules for safe changes: adding a field is fine. Removing or renaming needs two steps: first offer both, then wait until nobody uses the old one, then remove it. Contracts do not replace all tests of the whole. A handful of ways through the entire system is still needed, because the meaning can also be wrong: amount in cents or in rupees?'],
      flow([['Shop', 'needs: amount, whole number'], ['Contract', ''], ['Price service', 'checks it at each change']]),
      ['Which change breaks the contract?', 'Renaming amount to value', 'Adding a field currency', 'Answering a bit faster', 'The shop still asks for amount.'],
      `needs = {"amount": int}          # written by the shop

def fits(answer, needs):
    return [f for f, kind in needs.items() if not isinstance(answer.get(f), kind)]

print(fits({"amount": 4500, "currency": "INR"}, needs))
print(fits({"value": 4500}, needs))
print(fits({"amount": "4500"}, needs))`, '[]\n[\'amount\']\n[\'amount\']'),
    Q('double-click', 'A customer clicks "Pay" twice and pays twice. How do you test this kind of bug?',
      'Send the same request twice at the same time, and check that there is only one payment.',
      ['Such mistakes come from timing. Both requests ask "is it paid?", both read "no", and both pay. A normal test sends one after the other and never sees it. So start both at once, repeat it many times, and force the bad order if you can, for example with a pause between reading and writing.',
       'The repair is not a locked button, because the network can also repeat a request. Each attempt to pay gets its own key, and the server saves the key with a rule that it may exist only once. The second request then gets the answer of the first. This property is called idempotent: doing it twice has the same effect as doing it once. Test the other cases too: the answer gets lost and the phone sends again, or the same key comes with another amount. The last one must be refused.'],
      steps([['Request A reads', 'paid? no', ''], ['Request B reads', 'paid? no', ''], ['A pays', '500', ''], ['B pays', '500 again', 'the bug']]),
      ['Why does a normal test not find it?', 'It sends one request after the other', 'It uses too small an amount', 'It runs on the wrong day', 'The bug needs two at the same time.'],
      `import threading, time

def run(safe):
    paid, seen, lock = [], set(), threading.Lock()
    def pay(key):
        if safe:
            with lock:
                if key in seen: return
                seen.add(key)
        elif key in seen: return
        time.sleep(0.05)               # the bank is working
        seen.add(key); paid.append(500)
    both = [threading.Thread(target=pay, args=("order-7",)) for _ in range(2)]
    [t.start() for t in both]; [t.join() for t in both]
    return sum(paid)

print("without protection:", run(False))
print("with a key:", run(True))`, 'without protection: 1000\nwith a key: 500'),
  ],
};
