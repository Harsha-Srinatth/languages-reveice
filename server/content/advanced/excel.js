import { Q, flow, table, vs, layers, steps, bars, plot, loop } from '../kit.js';

export default [
  Q('messy-export', 'Interview task: you get an export with 5,000 rows from an old system. In 30 minutes you must say how much was sold for each city. How do you go about it?',
    'Look first, clean with formulas or Power Query on a copy, check with control numbers, and only then sum up.',
    ['The first two minutes: keep the original on its own sheet and never change it. Then count. How many rows, how many empty cells, is COUNT smaller than COUNTA in the amount column? UNIQUE on the city column shows all ways of writing at once: "Pune", "pune ", "PUNE". That is the fastest look at dirty data.',
      'Then clean in new columns, one step per column, so that everybody can follow it. TRIM and PROPER for the city. For amounts such as "1,200 Rs", take out the comma and the letters and turn the rest into a number. Decide what happens with returns and doubles, and write this decision down.',
      'At the end, the control: the sum of all cities must equal the sum of the clean column, and the number of rows must fit: used + left out = 5,000. Say in the interview how many rows you left out and why. A number without this sentence is only half an answer.'],
    flow([['Look', 'UNIQUE, COUNT, COUNTA'], ['Clean', 'one step per column'], ['Sum up', 'SUMIFS'], ['Control', 'sums and rows fit']]),
    ['Which formula shows you quickly how many ways a city is written?', 'UNIQUE on the column', 'SUM on the whole column', 'MAX on the column', 'You see every way of writing once.'],
    `A1: City | Amount
A2: 'Pune | 1,200 Rs
A3: 'pune  | 300 Rs
A4: 'GOA | 90 Rs
D2: =PROPER(TRIM(A2:A4))
E2: =VALUE(SUBSTITUTE(SUBSTITUTE(B2:B4," Rs",""),",",""))
G2: =SUMIFS(E2:E4,D2:D4,"Pune")
G3: =SUM(E2:E4)=SUMIFS(E2:E4,D2:D4,"Pune")+SUMIFS(E2:E4,D2:D4,"Goa")`, 'D2: Pune\n    Pune\n    Goa\nE2: 1200\n    300\n    90\nG2: 1500\nG3: TRUE'),
  Q('monthly-report', 'You make the same sales report every month, and it takes a day. Build it so that it takes five minutes.',
    'Separate three things: raw data, calculation, and the page that people see. The month is typed into one cell, and everything else follows from it.',
    ['Raw data come in through Power Query from a folder. Nobody copies by hand any more. The calculation sheet has only formulas and takes the month from one input cell. The report sheet shows results and has no logic of its own. If a number looks strange, you know where to search.',
      'All periods come from the one cell: start = the date, end = EOMONTH, the month before = EDATE(…,-1). SUMIFS with ">="&start and "<="&end adds the month. Never type "March" into a formula. Next month you would forget one of the twelve places.',
      'Then build in checks: sum of the report = sum of the raw data, newest date in the data = end of the month, number of rows similar to last month. If one fails, a red line appears at the top. The hour for these checks is the best one you spend. It saves you from the mail "the numbers cannot be right".'],
    layers([['Report', 'only shows'], ['Calculation', 'formulas, month from one cell'], ['Raw data', 'Power Query from a folder'], ['Checks', 'sums, dates, rows']]),
    ['Where does the month of the report stand?', 'In exactly one cell', 'In the heading of each sheet', 'In every formula that needs it', 'Then you change it in one place and forget nothing.'],
    `A1: Date | Amount
A2: 2026-02-27 | 50
A3: 2026-03-03 | 120
A4: 2026-03-31 | 80
A5: 2026-04-01 | 70
D1: 2026-03-01
E1: =SUMIFS(B2:B5,A2:A5,">="&D1,A2:A5,"<="&EOMONTH(D1,0))
E2: =SUMIFS(B2:B5,A2:A5,">="&EDATE(D1,-1),A2:A5,"<"&D1)
E3: =ROUND(E1/E2-1,2)`, 'E1: 200\nE2: 50\nE3: 3'),
  Q('loan-model', 'Build a small model: what does a loan cost each month, and what if the interest rises?',
    'Inputs in one block, calculation in another, no number typed into a formula. PMT gives the monthly payment, and a small table shows what happens at other rates.',
    ['=PMT(rate per month, number of months, -amount). The most common mistake is the unit: 9% a year is 0.75% a month, so divide by 12, and turn 5 years into 60 months. The minus before the amount makes the result positive.',
      'Then the plan for each month: interest = what is left × monthly rate, the rest of the payment pays the loan back. The control: after the last month, exactly 0 must be left. CUMIPMT gives all the interest in one number.',
      'Now the useful part: what if? A table with rates of 8, 9 and 10% shows how much hangs on your guess. Goal Seek (Data → What-If Analysis) turns the question round: which amount can I afford with 300 a month? Colour the inputs, write the unit and the source next to each one. A model that only its builder understands is worth nothing in a company.'],
    table(['Interest per year', 'Payment per month', 'Interest in total'], [['8%', '202.76', '2,165.84'], ['9%', '207.58', '2,455.01'], ['10%', '212.47', '2,748.23']], [1], 'A loan of 10,000 over 5 years.'),
    ['The interest is 12% a year. Which rate belongs into PMT for monthly payments?', '1%', '12%', '144%', '12% divided by 12 months.'],
    `A1: Amount | 10000
A2: Rate per year | 9%
A3: Years | 5
D1: =ROUND(PMT(B2/12,B3*12,-B1),2)
D2: =ROUND(-CUMIPMT(B2/12,B3*12,B1,1,B3*12,0),2)
D3: =ROUND(PV(B2/12,B3*12,-300),0)`, 'D1: 207.58\nD2: 2455.01\nD3: 14452'),
  Q('audit', 'You take over a workbook with 40 sheets, and important decisions depend on it. How do you find out whether you can trust it?',
    'Draw a map of where data go in and come out, look for breaks in the formulas, check one number from the beginning to the end, and test with extreme values.',
    ['Begin at the end: which numbers do people really use? Follow them back with "Trace Precedents". Often only 6 of the 40 sheets matter. Data → Queries & Connections and Edit Links show where data come from outside.',
      'Then look for typical wounds. A typed number in the middle of a column of formulas: Go To Special → Constants finds it, or ISFORMULA. Sums that end too early. Hidden rows and sheets. Numbers in formulas such as *1.19, which nobody has explained. Errors that IFERROR turns into 0.',
      'Then calculate one case by hand from the raw data to the result. And test the edges: what if the amount is 0, if there is one more row, if you double all inputs? Doubled inputs must double the result, or you must know why not. Write down what you find, sorted by how much money hangs on it, and not by sheet. Repair on a copy, with before and after numbers for each change.'],
    flow([['Result', 'which numbers matter?'], ['Back', 'trace the way'], ['Wounds', 'typed numbers, short sums'], ['Test', 'one case by hand, extreme values']]),
    ['A number was typed over a formula in the middle of a column. Why is that so dangerous?', 'It never changes again, and nobody sees it', 'It makes the workbook much slower', 'It deletes the other formulas', 'It looks just like its neighbours.'],
    `A1: Net | Tax | Gross
A2: 100 | 18 | =A2+B2
A3: 200 | 36 | 230
A4: 300 | 54 | =A4+B4
E1: =FILTER(ROW(C2:C4),NOT(ISFORMULA(C2:C4)))
E2: =SUM(C2:C4)-SUM(A2:B4)`, 'E1: 3\nE2: -6'),
  Q('stock-plan', 'A shop asks: "When must I order again, and how much?" Build the answer in Excel.',
    'Calculate how long the stock lasts, compare it with the delivery time plus a reserve, and let the sheet say for each item: order now or wait.',
    ['Ask about the basics first: how long does delivery take, how much is sold a day, how bad is an empty shelf? The average per day comes from the last 60 days with SUMIFS. Leave out days on which the item was not there. Otherwise you underestimate the demand, and the item runs out again.',
      'The order point is sales per day × delivery time + reserve. For the reserve, look at how much the sales jump: about 1.65 × spread per day × square root of the delivery days covers 95% of the cases, if the sales jump evenly. If the stock falls to this point, order. The amount is what you sell until the next order.',
      'Then make it useful for people: the sheet shows only the items that must be ordered today, sorted by days left, with the supplier next to it. And be honest about the limits: a holiday, a sale or a new item breaks every average. So leave a column in which the buyer can correct the number and write down why. After three months, compare who was right more often.'],
    table(['Item', 'Stock', 'Sold a day', 'Lasts', 'Order point', 'Do'], [['Tea', '40', '5', '8 days', '45', 'order'], ['Rice', '90', '4', '22.5 days', '36', 'wait']], [0]),
    ['An item was sold out for 20 of the last 60 days. You divide the sales by 60. What happens?', 'You order too little', 'You order too much', 'Nothing, the average is right', 'On 40 real days it sold more a day than you calculate.'],
    `A1: Item | Stock | A day | Delivery days | Reserve
A2: Tea | 40 | 5 | 7 | 10
A3: Rice | 90 | 4 | 7 | 8
A4: Milk | 12 | 6 | 2 | 6
G2: =C2:C4*D2:D4+E2:E4
H2: =FILTER(A2:A4,B2:B4<=C2:C4*D2:D4+E2:E4,"nothing")`, 'G2: 45\n    36\n    18\nH2: Tea\n    Milk'),
];
