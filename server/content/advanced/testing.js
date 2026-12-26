import { Q, flow, table, layers, steps, bars, tree } from '../kit.js';

export default [
  Q('test-this', 'Interview task: here is a field for a coupon code. Test it.',
    'Ask first, then sort your ideas into groups: normal cases, edges, wrong input, together with other things, and abuse.',
    ['Good candidates ask two or three questions before the first test: Who may use a code, and how often? Does it have an end date, and in which time zone? Can codes be combined? The answers change the tests, and the interviewer wants to see that you do not guess.',
      'Then go through groups out loud, so that nothing is forgotten. Normal: a valid code lowers the total. Edges: the last minute of the last day, a total exactly at the minimum, a discount larger than the total. Input: empty, spaces around it, small letters, 500 characters, letters of another language. Together: code first and then remove an item so that the minimum is no longer reached, two browser tabs, going back after paying.',
      'Close with abuse and priorities: trying thousands of codes, using a code of another person, using the same code twice at the same time. Say which three tests you would do first and why: total never below zero, the end date, and used only once, because these cost money. This last step shows more experience than a list of 50 ideas.'],
    table(['Group', 'Example'], [['Normal', 'SAVE10 lowers 500 to 450'], ['Edges', 'discount larger than the total'], ['Input', '" save10 "'], ['Together', 'remove an item after the code'], ['Abuse', 'the same code twice at once']]),
    ['What do you do first?', 'Ask how the codes should work', 'Type in random letters', 'Write an automated test', 'Without the rules, nobody can say what is right.'],
    `CODES = {"SAVE10": 10, "ALL": 600}

def total_after(total, code):
    off = CODES.get(code.strip().upper())
    if off is None:
        raise ValueError("Unknown code")
    if code.strip().upper() == "SAVE10":
        off = total * 10 // 100
    return max(0, total - off)

for total, code in [(500, "SAVE10"), (500, " save10 "), (500, "ALL"), (500, "")]:
    try:
        print(repr(code), total_after(total, code))
    except ValueError as e:
        print(repr(code), "refused:", e)`, '\'SAVE10\' 450\n\' save10 \' 450\n\'ALL\' 0\n\'\' refused: Unknown code'),
  Q('slow-suite', '2,400 tests take three hours. Bring the answer for developers under ten minutes.',
    'Measure first, then run in parallel, move checks to a quicker level, and run only what fits on each change.',
    ['Begin with the list of the slowest tests. Mostly 5% of the tests need half of the time. Look for fixed waits, for a new login through the page in each test, and for a database that is built from zero each time. Repairing these often halves the time without losing anything.',
      'Next, run in parallel on several machines. This needs tests that do not share data: own user, own order numbers, own database schema. Divide by the time of each test and not by the number of tests, because the slowest machine decides when you are finished. One test of 12 minutes makes 10 minutes impossible, however many machines you buy. So split it.',
      'Then change the shape. 30 browser tests for 30 discount rules become one browser test and 30 unit tests. On each change run the unit tests and those that belong to the changed parts, and at night all of them. Keep a limit for the time and let the build warn if it is passed, or in a year you are back at three hours. And tell the team what you gave up: some mistakes are now found the next morning.'],
    bars([['at the start', 180], ['without fixed waits', 95], ['on 8 machines', 14], ['rules as unit tests', 8]], ' min', 'An example of the steps.'),
    ['One single test takes 12 minutes. What does buying more machines bring?', 'Never less than 12 minutes', 'Half the time with each one', 'No failing tests any more', 'One test cannot be divided among machines.'],
    `import heapq

def finish(times, machines):
    load = [0] * machines
    for t in sorted(times, reverse=True):          # longest first
        heapq.heapreplace(load, load[0] + t)
    return max(load)

times = [12, 9, 7, 6, 5, 5, 4, 3, 3, 2, 2, 2]      # minutes
for m in (1, 2, 4, 8, 16):
    print(f"{m:2} machines: {finish(times, m)} min")`, ' 1 machines: 60 min\n 2 machines: 30 min\n 4 machines: 16 min\n 8 machines: 12 min\n16 machines: 12 min'),
  Q('escaped', 'A serious bug reached the users although 1,500 tests were green. What do you do?',
    'Limit the damage first. Then write the test that would have found it, and ask why nobody thought of it, without looking for a guilty person.',
    ['In the first hour: who is affected, can the change be taken back, does data have to be repaired? Do not search for the reason while money is still being lost. Going back to the last version is nearly always quicker than a new repair.',
      'Then repeat the bug in a test. It must fail before the repair and pass afterwards. After that, look around: is the same mistake in other places? If a date was read wrongly in the invoice, look at all the places that read dates.',
      'Finally the review with the team. "Asha forgot a test" is not a reason, because the next person will forget one too. Ask why it was possible: the test data had no customer without an address, nobody was asked to test on a phone, the alarm came after four hours. Each reason gets one small step, a name and a date. Measure two numbers over time: how many bugs reach the users, and how long it takes to notice them. The second one can often be improved more quickly.'],
    steps([['Stop it', 'back to the last version', ''], ['Repeat it', 'a test that fails', ''], ['Repair', 'the test passes', ''], ['Look around', 'the same mistake elsewhere?', ''], ['Learn', 'why was it possible?', '']]),
    ['What must the new test do before the repair?', 'Fail', 'Pass', 'Be skipped', 'Otherwise it does not catch this bug.'],
    `def full_name(user):
    return user["first"] + " " + user["last"]

def full_name_fixed(user):
    return " ".join(p for p in (user.get("first"), user.get("last")) if p)

def check(f):
    try:
        return "pass" if f({"first": "Asha", "last": None}) == "Asha" else "fail"
    except TypeError:
        return "fail"

print("before the repair:", check(full_name))
print("after the repair:", check(full_name_fixed))`, 'before the repair: fail\nafter the repair: pass'),
  Q('framework', 'You start as the first automation engineer. How do you build it up?',
    'Start small with the three most important ways, make them run on every change, and only then grow.',
    ['Week one: do not choose a tool yet. Ask what breaks, what is clicked by hand before each release, and who will take care of the tests. The best tool is one that the developers also want to use, so take the language of the team. Then automate three ways: sign up, log in, buy. Let them run on the CI server at once, because a test that runs only on your computer helps nobody.',
      'The layers: tests say what is checked, page objects or API clients know how, and fixtures create the data. Create data through the API and not by clicking. That is quicker and breaks less. Settings such as the address come from outside, so that the same tests run on the test system and before a release. If something fails, save a screenshot, the log and a video: without them, nobody looks at a red test.',
      'Then grow with rules. Each bug from real life gets a test at the lowest level that can find it. A flaky test leaves the main run on the same day. Do not count tests, but hours saved and bugs found. And say no to automating everything: a page that changes each week or is used twice a year is cheaper to test by hand.'],
    layers([['Tests', 'what is checked'], ['Page objects, API clients', 'how it is done'], ['Fixtures', 'data and cleaning up'], ['CI', 'runs at each change, saves screenshots']]),
    ['How should a browser test get its test user?', 'Through the API, in the setup', 'By clicking through sign up', 'From the real customer data', 'It is quicker, and only one test depends on the sign-up page.'],
    `minutes_by_hand, runs_per_week = 20, 10
build_hours, care_minutes_per_week = 12, 15

saved = minutes_by_hand * runs_per_week - care_minutes_per_week
weeks = build_hours * 60 / saved
print(f"saves {saved} minutes a week, pays off after {weeks:.1f} weeks")

runs_per_week = 0.25                       # a page that is tested once a month
saved = minutes_by_hand * runs_per_week - care_minutes_per_week
print("worth it" if saved > 0 else "cheaper by hand")`, 'saves 185 minutes a week, pays off after 3.9 weeks\ncheaper by hand'),
  Q('property', 'How can the computer find test cases that you did not think of?',
    'Describe a rule that must always be true, and let the computer try thousands of random inputs. This is called property-based testing.',
    ['Instead of "sort([3,1,2]) gives [1,2,3]", you say: the result has the same elements, and each one is not smaller than the one before. This is true for every list. Other rules that often help: saving and loading gives the same thing back, doing it twice changes nothing, and the quick version gives the same as a slow and simple one.',
      'Tools such as Hypothesis for Python also try nasty values: empty, zero, negative, very long, unusual letters. If they find a failure, they make it smaller. From a list of 40 numbers there remain two that still show the mistake. This saves hours of searching.',
      'It does not replace examples. Examples show people what is meant, and they catch a rule that is itself wrong. Use it where there are many possible inputs and a clear rule: money, dates, reading files, sorting. Fix the seed or save the failing input, so that everybody can repeat the failure. And keep each failure it finds as a normal test.'],
    flow([['Rule', 'parts add up to the total'], ['1,000 random inputs', ''], ['Failure', '100 for 3 people'], ['Smallest one', '1 for 2 people']]),
    ['Which rule fits "split a bill among friends"?', 'All parts together are the bill', 'Each part is a round number', 'The first person pays most', 'It must be true for each amount and each number of people.'],
    `import random

def split(cents, people):
    return [round(cents / people)] * people          # the bug: cents get lost

def split_fixed(cents, people):
    part, rest = divmod(cents, people)
    return [part + 1] * rest + [part] * (people - rest)

def smallest_failure(f):
    rng, bad = random.Random(1), []
    for _ in range(1000):
        cents, people = rng.randint(1, 200), rng.randint(1, 9)
        if sum(f(cents, people)) != cents:
            bad.append((people, cents))
    return min(bad) if bad else None

print("smallest failure (people, cents):", smallest_failure(split))
print("after the repair:", smallest_failure(split_fixed))`, 'smallest failure (people, cents): (2, 1)\nafter the repair: None'),
];
